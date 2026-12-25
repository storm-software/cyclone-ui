/* -------------------------------------------------------------------

                   🗲 Storm Software - Cyclone UI

 This code was released as part of the Cyclone UI project. Cyclone UI
 is maintained by Storm Software under the Apache-2.0 license, and is
 free for commercial and private use. For more information, please visit
 our licensing page at https://stormsoftware.com/licenses/projects/cyclone-ui.

 Website:                  https://stormsoftware.com
 Repository:               https://github.com/storm-software/cyclone-ui
 Documentation:            https://docs.stormsoftware.com/projects/cyclone-ui
 Contact:                  https://stormsoftware.com/contact

 SPDX-License-Identifier:  Apache-2.0

 ------------------------------------------------------------------- */

"use client";
// React Compiler doesn't see the molecules' `.get()`s and `.set()`s as hooks: it
// caches them, so re-renders skip hooks and React throws (hook order changed).
"use no memo";

import { Alert } from "@cyclone-ui/alert";
import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { Checkbox } from "@cyclone-ui/checkbox";
import { Drawer } from "@cyclone-ui/drawer";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import {
  EmailOpenMultiple,
  FolderPlus,
  Pin,
  Plus,
  Star,
  Trash
} from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { NextButton } from "@cyclone-ui/next-button";
import { PreviousButton } from "@cyclone-ui/previous-button";
import { Select } from "@cyclone-ui/select";
import type { CallbackContext, FormAtoms } from "@cyclone-ui/state/form";
import { FormApi } from "@cyclone-ui/state/form";
import { Stepper } from "@cyclone-ui/stepper";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import type { TamaguiElement } from "@tamagui/core";
import { isWeb, View } from "@tamagui/core";
import type { ReactNode, RefObject } from "react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  EmailClientConfirm,
  EmailClientCreateFolderModal,
  EmailClientFocusFirstField,
  EmailClientIconButton,
  EmailClientToggleItem
} from "./parts";
import type {
  EmailClientCreateFolder,
  EmailClientEmail,
  EmailClientFilterRule,
  EmailClientFilterRuleField,
  EmailClientFilterRuleMark,
  EmailClientFolder
} from "./types";
import type { EmailClientFilterRuleStep } from "./utils";
import {
  describeFilterRuleCondition,
  EMAIL_CLIENT_FILTER_RULE_FIELDS,
  EMAIL_CLIENT_FILTER_RULE_MARKS,
  EMAIL_CLIENT_FILTER_RULE_STEPS,
  EMAIL_CLIENT_SYSTEM_FOLDERS,
  getFilterRuleStep,
  getFolderName,
  parseAddress
} from "./utils";

const STEPS = EMAIL_CLIENT_FILTER_RULE_STEPS;

const STEP_DETAILS: Record<
  EmailClientFilterRuleStep,
  { title: string; description: string }
> = {
  name: { title: "Name", description: "Name the filter." },
  conditions: {
    title: "Conditions",
    description: "Choose the emails it applies to."
  },
  actions: { title: "Actions", description: "Choose what happens to them." },
  preview: { title: "Preview", description: "Check the filter, then save it." }
};

const MARK_ICONS = {
  read: EmailOpenMultiple,
  starred: Star,
  pinned: Pin
} as const;

// Incoming email isn't moved to where sent and unsent email is kept.
const NOT_MOVE_TARGETS = new Set(["sent", "draft", "outbox"]);

/** The form-control focus ring's reach (ring-offset), in px. */
const RING_INSET = 7;

// At least this wide; `ActionButtons` evens the widths in a row and stretches
// them when stacked.
const ACTION_SIZE = { flexGrow: 0, minWidth: 176 } as const;

const fieldName = (id: string, part: "field" | "operator" | "value") =>
  `condition-${id}-${part}`;

type Values = Record<string, unknown>;

/** The rule the form's values describe, with the conditions in `ids` order. */
const toRule = (values: Values, ids: string[]): EmailClientFilterRule => ({
  name: String(values.name ?? "").trim(),
  match: values.match === "any" ? "any" : "all",
  conditions: ids.map(id => {
    const field = String(
      values[fieldName(id, "field")] ?? ""
    ) as EmailClientFilterRuleField;

    return {
      field,
      operator: String(values[fieldName(id, "operator")] ?? ""),
      value:
        EMAIL_CLIENT_FILTER_RULE_FIELDS[field]?.type === "text"
          ? String(values[fieldName(id, "value")] ?? "").trim()
          : ""
    };
  }),
  moveTo: String(values.moveTo ?? "") || undefined,
  markAs: (values.markAs as EmailClientFilterRuleMark[] | undefined) ?? []
});

const newCondition = (id: string, value = "") => ({
  [fieldName(id, "field")]: "sender",
  [fieldName(id, "operator")]: "contains",
  [fieldName(id, "value")]: value
});

const SelectField = ({
  name,
  label,
  options,
  required = false
}: {
  name: string;
  label: string;
  options: ReadonlyArray<readonly [value: string, label: string]>;
  required?: boolean;
}) => (
  <Field name={name} required={required}>
    <Field.Label>{label}</Field.Label>
    <Select searchable={false}>
      <Select.TextBox>
        <Select.TextBox.Value />
      </Select.TextBox>
      <Select.Items>
        {options.map(([value, text], index) => (
          <Select.Items.Item
            key={value}
            index={index}
            value={value}
            selected={false}>
            {text}
          </Select.Items.Item>
        ))}
      </Select.Items>
    </Select>
  </Field>
);

/** A label in the steps: Match, the conditions' If / And / Or, Mark as. */
const StepLabel = ({ children }: { children: ReactNode }) => (
  <BodyText size="sm" color="emphasis" fontWeight="600">
    {children}
  </BodyText>
);

/** "If" before the first condition, then "And" or "Or" by the rule's match. */
const conjunction = (index: number, match: EmailClientFilterRule["match"]) =>
  index === 0 ? "If" : match === "any" ? "Or" : "And";

const ConditionRow = ({
  id,
  index,
  removable,
  onRemove
}: {
  id: string;
  index: number;
  removable: boolean;
  onRemove: () => void;
}) => {
  const form = FormApi.use();
  const values = form.values.get() as Values;
  const setValues = form.values.set();
  const field = String(values[fieldName(id, "field")] ?? "");
  const operator = String(values[fieldName(id, "operator")] ?? "");
  const spec =
    EMAIL_CLIENT_FILTER_RULE_FIELDS[field as EmailClientFilterRuleField];

  // A new field starts on its first comparator when it lacks the one picked.
  useEffect(() => {
    if (spec && !spec.operators.some(([key]) => key === operator)) {
      setValues(previous => ({
        ...previous,
        [fieldName(id, "operator")]: spec.operators[0]![0]
      }));
    }
  }, [id, operator, setValues, spec]);

  return (
    <View
      role="group"
      aria-label={`Condition ${index + 1}`}
      flexDirection="row"
      alignItems="flex-start"
      gap="2xl">
      {/* As tall as a field, so it lines up with the first row of them. */}
      <View width={32} height={36} justifyContent="center" flexShrink={0}>
        <StepLabel>
          {conjunction(index, values.match === "any" ? "any" : "all")}
        </StepLabel>
      </View>
      <View flex={1} minWidth={0} flexDirection="row" flexWrap="wrap" gap="2xl">
        <View flexGrow={1} flexBasis={120} minWidth={0}>
          <SelectField
            name={fieldName(id, "field")}
            label="Field"
            required={true}
            options={Object.entries(EMAIL_CLIENT_FILTER_RULE_FIELDS).map(
              ([key, item]) => [key, item.label] as const
            )}
          />
        </View>
        <View flexGrow={1} flexBasis={140} minWidth={0}>
          <SelectField
            name={fieldName(id, "operator")}
            label="Comparison"
            required={true}
            options={spec?.operators ?? []}
          />
        </View>
        {spec?.type === "text" ? (
          <View flexGrow={2} flexBasis={180} minWidth={0}>
            <Field name={fieldName(id, "value")} required={true}>
              <Field.Label>Value</Field.Label>
              <Input>
                <Input.TextBox>
                  <Input.TextBox.Value
                    placeholder={
                      field === "subject" ? "e.g. Invoice" : "e.g. news@"
                    }
                  />
                </Input.TextBox>
              </Input>
            </Field>
          </View>
        ) : null}
      </View>
      {/* The only condition can't be removed: its button keeps its space,
          so the fields line up with the others' once there are more. */}
      <View
        height={36}
        justifyContent="center"
        flexShrink={0}
        visibility={removable ? "visible" : "hidden"}
        aria-hidden={removable ? undefined : true}>
        <EmailClientIconButton
          label="Remove condition"
          theme="danger"
          disabled={!removable}
          onPress={onRemove}>
          <Trash />
        </EmailClientIconButton>
      </View>
    </View>
  );
};

const Conditions = ({
  ids,
  onIdsChange
}: {
  ids: string[];
  onIdsChange: (ids: string[]) => void;
}) => {
  const form = FormApi.use();
  const { match } = form.values.get() as Values;
  const setValues = form.values.set();
  const nextIdRef = useRef(0);

  return (
    <View gap="4xl">
      <View gap="lg">
        <StepLabel>Match</StepLabel>
        <ToggleGroup
          aria-label="Match"
          size="sm"
          alignSelf="flex-start"
          allowEmpty={false}
          value={match === "any" ? "any" : "all"}
          onValueChange={next => {
            if (next === "all" || next === "any") {
              setValues(previous => ({ ...previous, match: next }));
            }
          }}>
          <ToggleGroup.Item value="all">All conditions</ToggleGroup.Item>
          <ToggleGroup.Item value="any">Any condition</ToggleGroup.Item>
        </ToggleGroup>
      </View>
      <View gap="3xl">
        {ids.map((id, index) => (
          <ConditionRow
            key={id}
            id={id}
            index={index}
            removable={ids.length > 1}
            onRemove={() => onIdsChange(ids.filter(item => item !== id))}
          />
        ))}
      </View>
      <Button
        variant="ghost"
        size="sm"
        flexGrow={0}
        alignSelf="flex-start"
        onPress={() => {
          // Unique among the ids handed in, which start from "0".
          const id = `new-${(nextIdRef.current += 1)}`;
          setValues(previous => ({ ...previous, ...newCondition(id) }));
          onIdsChange([...ids, id]);
        }}>
        <Button.Icon>
          <Plus />
        </Button.Icon>
        <Button.Text>Add condition</Button.Text>
      </Button>
    </View>
  );
};

const Actions = ({
  folders,
  attempted,
  creating: isNew,
  onCreateFolder
}: {
  folders: EmailClientFolder[];
  /** A new filter, which can also run on the emails already received. */
  creating: boolean;
  /** Next was pressed on this step: say what's missing until it's picked. */
  attempted: boolean;
  onCreateFolder?: EmailClientCreateFolder;
}) => {
  const form = FormApi.use();
  const { moveTo, markAs } = form.values.get() as Values;
  const setValues = form.values.set();
  const marks = (markAs as string[] | undefined) ?? [];
  const [creating, setCreating] = useState(false);

  return (
    <View gap="4xl">
      <SelectField
        name="moveTo"
        label="Move to"
        options={[
          ["", "Do not move"],
          ...folders.map(folder => [folder.id, folder.name] as const)
        ]}
      />
      {onCreateFolder ? (
        <>
          <Button
            variant="ghost"
            size="sm"
            flexGrow={0}
            alignSelf="flex-start"
            // Tucked under the field it adds to.
            marginTop="-xl"
            onPress={() => setCreating(true)}>
            <Button.Icon>
              <FolderPlus />
            </Button.Icon>
            <Button.Text>New folder</Button.Text>
          </Button>
          <EmailClientCreateFolderModal
            open={creating}
            onOpenChange={setCreating}
            onCreate={async (name, color) => {
              const id = await onCreateFolder(name, color);
              // Moves the emails to the new folder, once it has an id.
              if (typeof id === "string") {
                setValues(previous => ({ ...previous, moveTo: id }));
              }
            }}
          />
        </>
      ) : null}
      <View gap="lg">
        <StepLabel>Mark as</StepLabel>
        <ToggleGroup
          aria-label="Mark as"
          size="sm"
          multiple={true}
          alignSelf="flex-start"
          value={marks}
          onValueChange={next =>
            setValues(previous => ({
              ...previous,
              markAs: Array.isArray(next) ? next : []
            }))
          }>
          {EMAIL_CLIENT_FILTER_RULE_MARKS.map(([value, label]) => (
            <EmailClientToggleItem
              key={value}
              value={value}
              label={label}
              text={label}
              icon={MARK_ICONS[value]}
            />
          ))}
        </ToggleGroup>
      </View>
      {attempted && !moveTo && marks.length === 0 ? (
        <BodyText role="alert" theme="danger" size="sm" color="primary">
          Pick a folder to move the emails to, or something to mark them as.
        </BodyText>
      ) : null}
      {isNew ? (
        <Field name="applyToExisting" size="sm">
          <View flexDirection="row" alignItems="center" gap="lg">
            <Checkbox />
            <Field.Label paddingBottom={0}>
              Apply to existing messages
            </Field.Label>
          </View>
        </Field>
      ) : null}
    </View>
  );
};

/** The rule's name, conditions and actions as a list of terms. */
const Preview = ({
  rule,
  folders,
  applyToExisting
}: {
  rule: EmailClientFilterRule;
  applyToExisting: boolean;
  folders: EmailClientFolder[];
}) => {
  const marks = EMAIL_CLIENT_FILTER_RULE_MARKS.filter(([value]) =>
    rule.markAs.includes(value)
  ).map(([, label]) => label);
  const rows: Array<[string, ReactNode]> = [
    [
      "Name",
      <BodyText key="name" size="sm" color="emphasis" fontWeight="600">
        {rule.name}
      </BodyText>
    ],
    [
      "Conditions",
      rule.conditions.map((condition, index) => {
        const [label, operator, value] = describeFilterRuleCondition(condition);

        return (
          // eslint-disable-next-line react/no-array-index-key
          <BodyText key={index} size="sm" color="ink">
            <BodyText render="span" size="sm" color="subtle">
              {conjunction(index, rule.match)}{" "}
            </BodyText>
            {label} {operator}
            {value ? (
              <BodyText
                render="span"
                size="sm"
                color="emphasis"
                fontWeight="600">
                {` "${value}"`}
              </BodyText>
            ) : null}
          </BodyText>
        );
      })
    ],
    [
      "Actions",
      [
        rule.moveTo
          ? `Move to ${folders.find(folder => folder.id === rule.moveTo)?.name ?? getFolderName(rule.moveTo)}`
          : null,
        marks.length > 0 ? `Mark as ${marks.join(", ")}` : null,
        applyToExisting ? "Apply to existing messages" : null
      ]
        .filter(Boolean)
        .map(text => (
          <BodyText key={text} size="sm" color="ink">
            {text}
          </BodyText>
        ))
    ]
  ];

  return (
    <View
      render="dl"
      borderWidth={1}
      borderColor="hairline"
      borderRadius="lg"
      overflow="hidden">
      {rows.map(([term, detail], index) => (
        <View
          key={term}
          flexDirection="row max-sm:column"
          gap="2xl max-sm:xs"
          paddingHorizontal="2xl"
          paddingVertical="xl"
          backgroundColor={index % 2 === 0 ? "sunken" : "transparent"}>
          <BodyText
            render="dt"
            size="sm"
            color="subtle"
            fontWeight="600"
            width={112}
            flexShrink={0}>
            {term}
          </BodyText>
          <View render="dd" flex={1} minWidth={0} margin={0} gap="lg">
            {detail}
          </View>
        </View>
      ))}
    </View>
  );
};

interface StepsProps {
  step: EmailClientFilterRuleStep;
  onStepChange: (step: EmailClientFilterRuleStep) => void;
  ids: string[];
  onIdsChange: (ids: string[]) => void;
  folders: EmailClientFolder[];
  actionsAttempted: boolean;
  creating: boolean;
  onCreateFolder?: EmailClientCreateFolder;
  error: string | null;
}

const Steps = ({
  step,
  onStepChange,
  ids,
  onIdsChange,
  folders,
  actionsAttempted,
  creating,
  onCreateFolder,
  error
}: StepsProps) => {
  const values = FormApi.use().values.get() as Values;

  return (
    <Stepper
      value={step}
      // The header goes back to any step, but forward only as far as the
      // first step the filter isn't complete for.
      onValueChange={(next: string) => {
        const target = STEPS.indexOf(next as EmailClientFilterRuleStep);
        const missing = STEPS.indexOf(getFilterRuleStep(toRule(values, ids)));
        onStepChange(STEPS[Math.min(target, missing)]!);
      }}
      orientation="horizontal"
      size="sm"
      details="current"
      numbered={true}
      gap="6xl">
      <Stepper.Header>
        {STEPS.map(item => (
          <Stepper.Header.Item
            key={item}
            value={item}
            description={STEP_DETAILS[item].description}>
            {STEP_DETAILS[item].title}
          </Stepper.Header.Item>
        ))}
      </Stepper.Header>
      {/* The content clips its steps as they slide, so it sits out by the
          fields' focus ring and pads it back. */}
      <Stepper.Content margin={-RING_INSET} padding={RING_INSET}>
        <Stepper.Content.Item value="name">
          <EmailClientFocusFirstField />
          <Field name="name" required={true}>
            <Field.Label>Filter name</Field.Label>
            <Input>
              <Input.TextBox>
                <Input.TextBox.Value placeholder="e.g. Newsletters" />
              </Input.TextBox>
            </Input>
          </Field>
        </Stepper.Content.Item>
        <Stepper.Content.Item value="conditions">
          <EmailClientFocusFirstField />
          <Conditions ids={ids} onIdsChange={onIdsChange} />
        </Stepper.Content.Item>
        <Stepper.Content.Item value="actions">
          <EmailClientFocusFirstField />
          <Actions
            folders={folders}
            attempted={actionsAttempted}
            creating={creating}
            onCreateFolder={onCreateFolder}
          />
        </Stepper.Content.Item>
        <Stepper.Content.Item value="preview">
          <View gap="4xl">
            {error ? (
              <Alert type="danger">
                <Alert.Icon />
                <Alert.Content>
                  <Alert.Content.Heading>
                    Saving the filter failed
                  </Alert.Content.Heading>
                  <Alert.Content.Body>{error}</Alert.Content.Body>
                </Alert.Content>
              </Alert>
            ) : null}
            <Preview
              rule={toRule(values, ids)}
              folders={folders}
              applyToExisting={values.applyToExisting === true}
            />
          </View>
        </Stepper.Content.Item>
      </Stepper.Content>
    </Stepper>
  );
};

export interface EmailClientFilterRuleDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * The email the filter starts from: its first condition matches the
   * email's sender.
   */
  email?: EmailClientEmail | null;
  /** A saved filter to edit: the drawer starts with its values. */
  rule?: EmailClientFilterRule | null;
  /**
   * The folders the filter can move emails to. Sent, Drafts and the Outbox
   * are left out. Defaults to the system folders; include
   * `EMAIL_CLIENT_QUARANTINE_FOLDER` to offer Quarantine.
   */
  folders?: EmailClientFolder[];
  /**
   * Saves the filter. Return a promise to show "Saving..." until it settles;
   * if it rejects, its message shows and the drawer stays open.
   * `applyToExisting` is whether to run a new filter on the emails already
   * received too (the Actions step's checkbox, checked to start with); it's
   * always `false` for an edited one.
   */
  onSave: (
    rule: EmailClientFilterRule,
    applyToExisting: boolean
  ) => void | Promise<void>;
  /**
   * Shows a New folder button under Move to, which opens the Create folder
   * dialog. Return the new folder's id to move the emails to it.
   */
  onCreateFolder?: EmailClientCreateFolder;
}

const SYSTEM_FOLDERS: EmailClientFolder[] = [...EMAIL_CLIENT_SYSTEM_FOLDERS];

// Mounted while the drawer is open, so every opening starts over.
const FilterRuleForm = ({
  email,
  rule,
  folders = SYSTEM_FOLDERS,
  onOpenChange,
  onSave,
  onCreateFolder,
  stepRef
}: Omit<EmailClientFilterRuleDrawerProps, "open"> & {
  /** The current step, for the drawer's close confirmation. */
  stepRef: RefObject<EmailClientFilterRuleStep>;
}) => {
  const formName = `email-client-filter-rule-${useId()}`;
  const [step, setStep] = useState<EmailClientFilterRuleStep>("name");
  useEffect(() => {
    stepRef.current = step;
  }, [step, stepRef]);
  const [ids, setIds] = useState(() =>
    rule?.conditions.length ? rule.conditions.map((_, i) => String(i)) : ["0"]
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionsAttempted, setActionsAttempted] = useState(false);
  // The preview has no fields: Save takes the focus the last step's had.
  const saveRef = useRef<TamaguiElement>(null);
  useEffect(() => {
    if (step === "preview") {
      (saveRef.current as HTMLElement | null)?.focus();
    }
  }, [step]);
  const targets = folders.filter(folder => !NOT_MOVE_TARGETS.has(folder.id));
  const [initialValues] = useState(() =>
    rule
      ? {
          name: rule.name,
          match: rule.match,
          ...Object.fromEntries(
            rule.conditions.flatMap((condition, i) =>
              (["field", "operator", "value"] as const).map(part => [
                fieldName(String(i), part),
                condition[part]
              ])
            )
          ),
          moveTo: rule.moveTo ?? "",
          markAs: [...rule.markAs]
        }
      : {
          name: "",
          match: "all",
          ...newCondition("0", email ? parseAddress(email.sender).address : ""),
          moveTo: "",
          markAs: [],
          applyToExisting: true
        }
  );

  // `Form` keeps the `onSubmit` it mounted with, so it calls the latest
  // handler through this.
  const submitRef = useRef<
    (context: CallbackContext<FormAtoms<Values>>) => Promise<void>
  >(async () => {});
  useEffect(() => {
    submitRef.current = async ({ get, set, atoms }) => {
      const values = get(atoms.values);
      const rule = toRule(values, ids);
      const missing = getFilterRuleStep(rule);
      if (step === "actions" && missing === "actions") {
        setActionsAttempted(true);
        return;
      }
      // Only from the header's jumps: an earlier step is incomplete.
      if (STEPS.indexOf(missing) < STEPS.indexOf(step)) {
        setStep(missing);
        return;
      }
      if (step !== "preview") {
        // The next step's fields show their errors once it is submitted.
        set(atoms.submitAttempts, 0);
        setStep(STEPS[STEPS.indexOf(step) + 1]!);
        return;
      }

      setSaving(true);
      setError(null);
      try {
        await onSave(rule, values.applyToExisting === true);
        onOpenChange(false);
      } catch (caught) {
        setError(
          (caught instanceof Error && caught.message) ||
            "Couldn't save the filter. Try again."
        );
      } finally {
        setSaving(false);
      }
    };
  });

  return (
    <>
      <Drawer.Content>
        <Drawer.Header closable={true}>
          <Drawer.Title>{rule ? "Edit filter" : "Create filter"}</Drawer.Title>
          <Drawer.Description>
            Act on new emails that match your conditions.
          </Drawer.Description>
        </Drawer.Header>
        <Form
          name={formName}
          initialValues={initialValues}
          resetOnSubmit={false}
          onSubmit={async context => submitRef.current(context)}>
          <Steps
            step={step}
            onStepChange={setStep}
            ids={ids}
            onIdsChange={setIds}
            folders={targets}
            actionsAttempted={actionsAttempted}
            creating={!rule}
            onCreateFolder={onCreateFolder}
            error={error}
          />
        </Form>
      </Drawer.Content>
      {/* `ActionButtons` spreads the groups apart, and stacks them full width
          with Next first on phones. */}
      <Drawer.Footer>
        {step === "name" ? null : (
          <Drawer.Footer.Actions.Secondary>
            <PreviousButton
              variant="tertiary"
              {...ACTION_SIZE}
              animateShrink={false}
              disabled={saving}
              onPress={() => setStep(STEPS[STEPS.indexOf(step) - 1]!)}
            />
          </Drawer.Footer.Actions.Secondary>
        )}
        <Drawer.Footer.Actions.Primary>
          {step === "preview" ? (
            <Button
              ref={saveRef}
              variant="primary"
              {...ACTION_SIZE}
              type="submit"
              disabled={saving}
              {...({ form: formName } as object)}>
              <Button.Text>{saving ? "Saving..." : "Save filter"}</Button.Text>
            </Button>
          ) : (
            <NextButton
              variant="primary"
              {...ACTION_SIZE}
              animateShrink={false}
              type="submit"
              {...({ form: formName } as object)}
            />
          )}
        </Drawer.Footer.Actions.Primary>
      </Drawer.Footer>
    </>
  );
};

/**
 * The Create filter drawer: a stepper through the filter's name, its
 * conditions (sender, recipient, subject or attachments, all or any of them),
 * its actions (a folder to move the emails to, and read, starred or pinned)
 * and a preview to save it from.
 */
export const FilterRuleDrawer = ({
  open,
  onOpenChange,
  ...props
}: EmailClientFilterRuleDrawerProps) => {
  // Opened without a trigger, focus would land on the page when it closes.
  // Kept before the drawer takes the focus (it doesn't call
  // `onOpenAutoFocus` for side drawers).
  const returnFocusRef = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (open && typeof document !== "undefined") {
      returnFocusRef.current = document.activeElement as HTMLElement | null;
    }
  }, [open]);
  // Past the name, closing (the X, Escape or the overlay) asks first, so the
  // filter isn't lost by accident. Saving closes it without asking.
  const stepRef = useRef<EmailClientFilterRuleStep>("name");
  const [confirming, setConfirming] = useState(false);
  // Canceling returns focus where it was (the X, or a field on Escape).
  const confirmFocusRef = useRef<HTMLElement | null>(null);
  const discardingRef = useRef(false);

  return (
    <Drawer
      open={open}
      onOpenChange={(next: boolean) => {
        if (!next && stepRef.current !== "name") {
          if (isWeb) {
            confirmFocusRef.current = document.activeElement as HTMLElement;
          }
          discardingRef.current = false;
          setConfirming(true);
          return;
        }
        onOpenChange(next);
      }}>
      <Drawer.Overlay />
      <Drawer.Frame
        // Typed off `Drawer.Frame`, but passed on to the dialog content.
        {...({
          onCloseAutoFocus: (focusEvent: { cancel: () => void }) => {
            if (returnFocusRef.current?.isConnected) {
              focusEvent.cancel();
              returnFocusRef.current.focus();
            }
          }
        } as object)}>
        <FilterRuleForm
          onOpenChange={onOpenChange}
          stepRef={stepRef}
          {...props}
        />
        {/* In the drawer's tree: a dialog beside an open drawer can't take
            the pointer or the focus. */}
        <EmailClientConfirm
          open={confirming}
          onOpenChange={setConfirming}
          title={props.rule ? "Discard changes" : "Discard filter"}
          description={
            props.rule
              ? "Are you sure you want to close? Your changes to the filter won't be saved."
              : "Are you sure you want to close? The filter you're creating won't be saved."
          }
          action="Discard"
          // The drawer closes once the confirmation has: while it fades out,
          // it would keep the focus the drawer returns to its opener.
          onConfirm={() => {
            discardingRef.current = true;
            // Native dialogs don't move the focus, so they don't call
            // `onCloseAutoFocus`.
            if (!isWeb) {
              onOpenChange(false);
            }
          }}
          onCloseAutoFocus={event => {
            event.cancel();
            if (discardingRef.current) {
              onOpenChange(false);
            } else {
              confirmFocusRef.current?.focus();
            }
          }}
        />
      </Drawer.Frame>
    </Drawer>
  );
};

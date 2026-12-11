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

import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { ContextMenu } from "@cyclone-ui/context-menu";
import { DropdownButton } from "@cyclone-ui/dropdown-button";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import {
  AccountCircle,
  AiGenerate2Alt,
  Filter,
  Plus,
  Save,
  Signature,
  Trash
} from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { Reorder } from "@cyclone-ui/reorder";
import { RichTextEditor } from "@cyclone-ui/rich-text-editor";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { FormApi } from "@cyclone-ui/state/form";
import { Switch } from "@cyclone-ui/switch";
import { TextArea } from "@cyclone-ui/text-area";
import type { TamaguiElement, ViewProps } from "@tamagui/core";
import { Text, View, withStaticProperties } from "@tamagui/core";
import type { ReactNode } from "react";
import { useId, useRef, useState } from "react";
import { FilterRuleDrawer } from "./FilterRule";
import type {
  EmailClientCreateFolder,
  EmailClientFilterRule,
  EmailClientFolder,
  EmailClientMailbox
} from "./types";

const PROMPT_PLACEHOLDER = `You are an email assistant that helps manage this inbox. You read emails, draft replies, and help organize conversations.

Write like a real person. Short, direct, flowing prose. Plain text only.

(Leave empty to use the full built-in default prompt)`;

export interface EmailClientSettingsValues {
  displayName: string;
  /** The agent's system prompt; empty to use the default. */
  agentPrompt: string;
  /** The signature's HTML, added to the end of sent emails; empty for none. */
  signature: string;
  /**
   * The filters in the order they run, when `filterRules` was passed. New
   * filters have no `id`; deleted ones are left out.
   */
  filterRules?: EmailClientFilterRule[];
  /**
   * The new filters (also in `filterRules`) to run on the emails already
   * received, once they're saved. Each is listed for one save only.
   */
  applyFilterRules?: EmailClientFilterRule[];
  /** The values of custom fields passed as `children`, by field name. */
  [name: string]: unknown;
}

export interface EmailClientSettingsCardProps {
  title: ReactNode;
  /** Shown at the end of the title row, such as a toggle. */
  end?: ReactNode;
  children: ReactNode;
}

/** A bordered settings section, for grouping custom fields like the built-in ones. */
export const SettingsCard = ({
  title,
  end,
  children
}: EmailClientSettingsCardProps) => (
  <View
    render="section"
    gap="4xl"
    padding="6xl max-md:4xl"
    borderWidth={1}
    borderColor="hairline"
    borderRadius="lg">
    <View
      flexDirection="row"
      alignItems="center"
      justifyContent="space-between"
      flexWrap="wrap"
      gap="xl">
      <View flexDirection="row" alignItems="center" gap="xl">
        {typeof title === "string" ? (
          <BodyText render="h2" size="sm" color="emphasis" fontWeight="500">
            {title}
          </BodyText>
        ) : (
          title
        )}
      </View>
      {end}
    </View>
    {children}
  </View>
);

// Inside the form, so it can read and reset the prompt.
const PromptCard = ({ placeholder }: { placeholder: string }) => {
  const form = FormApi.use();
  const prompt = String(form.values.get().agentPrompt ?? "");
  const setValues = form.values.set();

  return (
    <SettingsCard
      title={
        <>
          <Text theme="discovery" display="flex" color="primary">
            <AiGenerate2Alt aria-hidden={true} size={24} color="currentColor" />
          </Text>
          <BodyText render="h2" size="md" color="emphasis" fontWeight="medium">
            AI Agent Prompt
          </BodyText>
        </>
      }
      end={
        <Button
          theme="danger"
          variant="ghost"
          size="sm"
          circular={true}
          flexGrow={0}
          disabled={prompt.length === 0}
          tooltip="Clear the prompt"
          onPress={() => setValues(values => ({ ...values, agentPrompt: "" }))}>
          <Button.Icon>
            <Trash />
          </Button.Icon>
        </Button>
      }>
      <BodyText size="xs" color="subtle">
        Customize how the AI agent behaves for this mailbox. Leave the prompt
        empty to use the built-in default prompt.
      </BodyText>
      <Field name="agentPrompt" size="sm">
        <Field.Label>System prompt</Field.Label>
        <TextArea
          rows={12}
          minHeight={240}
          placeholder={placeholder}
          fontFamily="code"
          fontWeight="400"
        />
        <Field.Details>
          The prompt is sent as the system message to the AI model. It controls
          the agent's personality, writing style, and behavior rules.
        </Field.Details>
      </Field>
    </SettingsCard>
  );
};

// Inside the form: the editor isn't a field, so it writes the form's value.
const SignatureCard = () => {
  const form = FormApi.use();
  const signature = String(form.values.get().signature ?? "");
  const setValues = form.values.set();
  // The editor is uncontrolled: it only reads its starting value.
  const [initial] = useState(signature);

  return (
    <SettingsCard
      title={
        <>
          <Signature aria-hidden={true} size={24} color="ink" />
          <BodyText render="h2" size="md" color="emphasis" fontWeight="medium">
            Signature
          </BodyText>
        </>
      }>
      <BodyText size="xs" color="subtle">
        Added to the end of the emails you send.
      </BodyText>
      <RichTextEditor
        label="Signature"
        placeholder="Write your signature…"
        minHeight={200}
        defaultValue={initial}
        onValueChange={value =>
          setValues(values => ({ ...values, signature: value }))
        }
      />
    </SettingsCard>
  );
};

// The form keeps the filters' order (the Reorder field's value, by key) and,
// apart from the fields, the filters themselves by key.
const FILTER_DATA = "filterRuleData";
// The keys of the new filters to run on existing emails once saved.
const FILTER_APPLY = "filterRuleApply";
type FilterRules = Record<string, EmailClientFilterRule>;

interface FiltersCardProps {
  folders?: EmailClientFolder[];
  onCreateFolder?: EmailClientCreateFolder;
  onApplyFilterRule?: (rule: EmailClientFilterRule) => void | Promise<void>;
}

// Inside the form: changes are saved with the rest of the settings.
const FiltersCard = ({
  folders,
  onCreateFolder,
  onApplyFilterRule
}: FiltersCardProps) => {
  const form = FormApi.use();
  const values = form.values.get();
  const setValues = form.values.set();
  const order = (values.filterRules as string[] | null) ?? [];
  const rules = (values[FILTER_DATA] as FilterRules | undefined) ?? {};
  // The filter the drawer edits; `null` creates one.
  const [editing, setEditing] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const nextKeyRef = useRef(0);
  // Deleting waits for the menu to close: its chevron goes with the row.
  const deletingRef = useRef<string | null>(null);
  const addRef = useRef<TamaguiElement>(null);

  const apply = (values[FILTER_APPLY] as string[] | undefined) ?? [];
  const update = (next: {
    order?: string[];
    rules?: FilterRules;
    apply?: string[];
  }) =>
    setValues(previous => ({
      ...previous,
      ...(next.order && { filterRules: next.order }),
      ...(next.rules && { [FILTER_DATA]: next.rules }),
      ...(next.apply && { [FILTER_APPLY]: next.apply })
    }));
  const open = (key: string | null) => {
    setEditing(key);
    setDrawerOpen(true);
  };

  return (
    <SettingsCard
      title={
        <>
          <Filter aria-hidden={true} size={24} color="ink" />
          <BodyText render="h2" size="md" color="emphasis" fontWeight="medium">
            Filters
          </BodyText>
        </>
      }
      end={
        <Button
          ref={addRef}
          variant="primary"
          size="sm"
          flexGrow={0}
          onPress={() => open(null)}>
          <Button.Icon>
            <Plus />
          </Button.Icon>
          <Button.Text>Add filter</Button.Text>
        </Button>
      }>
      <BodyText size="xs" color="subtle">
        Filters act on new emails in order, from the top. Drag a filter by its
        handle, or focus the handle and press the up and down arrow keys, to
        change when it runs.
      </BodyText>
      {order.length === 0 ? (
        <BodyText size="sm" color="ink">
          No filters yet.
        </BodyText>
      ) : (
        <Field name="filterRules" size="sm">
          <Reorder aria-label="Filters">
            {order.map(key => {
              const rule = rules[key];
              if (!rule) return null;

              return (
                <Reorder.Item key={key} value={key} label={rule.name}>
                  <View flexDirection="row" alignItems="center" gap="2xl">
                    <Switch
                      size="sm"
                      aria-label={`Enable ${rule.name}`}
                      checked={rule.enabled !== false}
                      onCheckedChange={(enabled: boolean) =>
                        update({
                          rules: { ...rules, [key]: { ...rule, enabled } }
                        })
                      }
                    />
                    <BodyText
                      flex={1}
                      minWidth={0}
                      color={rule.enabled === false ? "ink" : "emphasis"}
                      numberOfLines={1}>
                      {rule.name}
                    </BodyText>
                    <DropdownButton
                      size="xs"
                      variant="quaternary"
                      aria-label={`Edit ${rule.name}`}
                      menuLabel={`More options for ${rule.name}`}
                      onPress={() => open(key)}
                      items={
                        <>
                          {onApplyFilterRule ? (
                            <ContextMenu.Item value="apply">
                              <ContextMenu.Item.Text>
                                Apply to existing messages
                              </ContextMenu.Item.Text>
                            </ContextMenu.Item>
                          ) : null}
                          <ContextMenu.Item value="delete" theme="danger">
                            <ContextMenu.Item.Text>
                              Delete
                            </ContextMenu.Item.Text>
                          </ContextMenu.Item>
                        </>
                      }
                      onValueChange={action => {
                        if (action === "apply") void onApplyFilterRule?.(rule);
                        else if (action === "delete") deletingRef.current = key;
                      }}
                      onCloseAutoFocus={event => {
                        const deleting = deletingRef.current;
                        if (deleting === null) return;
                        deletingRef.current = null;
                        event.cancel();
                        const { [deleting]: _deleted, ...rest } = rules;
                        update({
                          order: order.filter(item => item !== deleting),
                          rules: rest
                        });
                        (addRef.current as HTMLElement | null)?.focus();
                      }}>
                      <Button.Text>Edit</Button.Text>
                    </DropdownButton>
                  </View>
                </Reorder.Item>
              );
            })}
          </Reorder>
        </Field>
      )}
      {/* React passes events up through portals: the drawer form's submits
          would otherwise reach the settings form too. */}
      <View
        display="contents"
        {...({
          onSubmit: (event: Event) => event.stopPropagation(),
          onReset: (event: Event) => event.stopPropagation()
        } as object)}>
        <FilterRuleDrawer
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          rule={editing === null ? null : rules[editing]}
          folders={folders}
          onCreateFolder={onCreateFolder}
          onSave={(rule, applyToExisting) => {
            if (editing !== null) {
              update({
                rules: { ...rules, [editing]: { ...rules[editing], ...rule } }
              });
              return;
            }
            const key = `new-${(nextKeyRef.current += 1)}`;
            update({
              order: [...order, key],
              rules: { ...rules, [key]: { ...rule, enabled: true } },
              ...(applyToExisting && { apply: [...apply, key] })
            });
          }}
        />
      </View>
    </SettingsCard>
  );
};

export interface EmailClientSettingsProps extends ViewProps {
  mailbox: EmailClientMailbox;
  /** The current display name. Defaults to the mailbox's name. */
  displayName?: string;
  /** The agent's current system prompt; empty for the default. */
  agentPrompt?: string;
  /** Shown in the empty prompt box, such as a summary of the default. */
  promptPlaceholder?: string;
  /** The current signature's HTML; empty for none. */
  signature?: string;
  /**
   * The starting values of custom fields passed as `children`, by field name.
   */
  initialValues?: Record<string, unknown>;
  /**
   * The saved filters, in the order they run. Shows a Filters section to
   * add, edit, turn on or off, delete and reorder them; the changes reach
   * `onSave` as `filterRules`.
   */
  filterRules?: EmailClientFilterRule[];
  /** The folders a filter can move emails to. Defaults to the system folders. */
  folders?: EmailClientFolder[];
  /** Shows a New folder button in the filter drawer. */
  onCreateFolder?: EmailClientCreateFolder;
  /** Shows an "Apply to existing messages" item in each filter's menu. */
  onApplyFilterRule?: (rule: EmailClientFilterRule) => void | Promise<void>;
  /**
   * Custom fields (`Field`s, usually in a `Settings.Card`), shown after the
   * built-in sections. Their values are passed to `onSave` by field name.
   */
  children?: ReactNode;
  /** Saves the settings. Return a promise to show "Saving..." until it settles. */
  onSave: (values: EmailClientSettingsValues) => void | Promise<void>;
}

/**
 * A mailbox's settings: its display name (the address can't change) and the
 * AI agent's system prompt (empty for the default), with a Clear button, the
 * signature (in a rich text editor), its
 * filters (given `filterRules`) in a reorderable list, followed by any custom
 * fields passed as `children`.
 */
const SettingsRoot = ({
  mailbox,
  displayName = mailbox.name,
  agentPrompt = "",
  promptPlaceholder = PROMPT_PLACEHOLDER,
  signature = "",
  initialValues,
  filterRules,
  folders,
  onCreateFolder,
  onApplyFilterRule,
  children,
  onSave,
  ...props
}: EmailClientSettingsProps) => {
  const formName = `email-client-settings-${useId()}`;
  const [saving, setSaving] = useState(false);
  // Keyed by index: a filter's `id` may be missing, or not unique.
  const [filterValues] = useState(() =>
    filterRules
      ? {
          filterRules: filterRules.map((_, i) => String(i)),
          [FILTER_DATA]: Object.fromEntries(
            filterRules.map((rule, i) => [String(i), rule])
          )
        }
      : {}
  );

  return (
    <View flex={1} minHeight={0} backgroundColor="canvas" {...props}>
      <ScrollView size="lg" flex={1} minHeight={0}>
        <View width="100%" padding="7xl max-md:4xl" gap="6xl">
          <BodyText render="h1" size="lg" color="emphasis" fontWeight="600">
            Settings
          </BodyText>
          <Form
            name={formName}
            initialValues={{
              ...initialValues,
              ...filterValues,
              displayName,
              email: mailbox.email,
              agentPrompt,
              signature
            }}
            resetOnSubmit={false}
            onSubmit={async ({ get, set, atoms }) => {
              // The address is shown read only, not saved.
              const {
                email: _email,
                filterRules: order,
                [FILTER_DATA]: rules,
                [FILTER_APPLY]: apply,
                ...values
              } = get(atoms.values);
              const toRules = (keys: string[]) =>
                keys.flatMap(key => (rules as FilterRules)[key] ?? []);
              const keys = (order as string[] | null) ?? [];
              setSaving(true);
              try {
                await onSave({
                  ...values,
                  ...(filterRules && {
                    filterRules: toRules(keys),
                    applyFilterRules: toRules(
                      keys.filter(key =>
                        (apply as string[] | undefined)?.includes(key)
                      )
                    )
                  }),
                  displayName: String(values.displayName ?? "").trim(),
                  agentPrompt: String(values.agentPrompt ?? "").trim(),
                  signature: String(values.signature ?? "")
                });
                set(atoms.values, previous => ({
                  ...previous,
                  [FILTER_APPLY]: []
                }));
              } finally {
                setSaving(false);
              }
            }}>
            <View gap="6xl" width="100%">
              <SettingsCard
                title={
                  <>
                    <AccountCircle aria-hidden={true} size={24} color="ink" />
                    <BodyText
                      render="h2"
                      size="md"
                      color="emphasis"
                      fontWeight="medium">
                      Account
                    </BodyText>
                  </>
                }>
                <Field name="displayName" size="sm">
                  <Field.Label>Display Name</Field.Label>
                  <Input>
                    <Input.TextBox>
                      <Input.TextBox.Value />
                    </Input.TextBox>
                  </Input>
                </Field>
                <Field name="email" size="sm" disabled={true}>
                  <Field.Label>Email</Field.Label>
                  <Input>
                    <Input.TextBox>
                      <Input.TextBox.Value />
                    </Input.TextBox>
                  </Input>
                </Field>
              </SettingsCard>
              <PromptCard placeholder={promptPlaceholder} />
              <SignatureCard />
              {filterRules ? (
                <FiltersCard
                  folders={folders}
                  onCreateFolder={onCreateFolder}
                  onApplyFilterRule={onApplyFilterRule}
                />
              ) : null}
              {children}
              <View alignItems="flex-end">
                <Form.Submit asChild={true}>
                  <Button
                    variant="primary"
                    size="sm"
                    flexGrow={0}
                    disabled={saving}>
                    <Button.Icon>
                      <Save />
                    </Button.Icon>
                    <Button.Text>
                      {saving ? "Saving..." : "Save Changes"}
                    </Button.Text>
                  </Button>
                </Form.Submit>
              </View>
            </View>
          </Form>
        </View>
      </ScrollView>
    </View>
  );
};

export const Settings = withStaticProperties(SettingsRoot, {
  Card: SettingsCard
});

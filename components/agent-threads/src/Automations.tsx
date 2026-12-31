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

import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { Container } from "@cyclone-ui/container";
import { Empty } from "@cyclone-ui/empty";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import {
  Calendar,
  CloseCircle,
  ConfirmCircle,
  Edit,
  Lightning,
  Menu,
  Play,
  Plus,
  QuestionCircle,
  Trash
} from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { Modal } from "@cyclone-ui/modal";
import { NumberInput } from "@cyclone-ui/number-input";
import { Reorder } from "@cyclone-ui/reorder";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { Select } from "@cyclone-ui/select";
import { FormApi } from "@cyclone-ui/state/form";
import { Switch } from "@cyclone-ui/switch";
import { TextArea } from "@cyclone-ui/text-area";
import { TimePicker } from "@cyclone-ui/time-picker";
import { isWeb, View } from "@tamagui/core";
import { useEffect, useId, useRef, useState } from "react";
import {
  ActionButton,
  Choices,
  describeDevice,
  DeviceLabel,
  IconButton,
  PaneHeader,
  PaneIcon,
  PaneTitle,
  resolveAgent,
  SettingsMenus,
  ThemedIcon,
  useAgentThreads
} from "./parts";
import type {
  AgentThreadAutomation,
  AgentThreadAutomationDraft,
  AgentThreadAutomationPreview,
  AgentThreadAutomationTemplate,
  AgentThreadsAutomationEvent,
  AgentThreadsDevice,
  AgentThreadSettings,
  AgentThreadsProps,
  AgentThreadTrigger
} from "./types";
import {
  changeModel,
  formatTrigger,
  getDevice,
  getDeviceProjects,
  getErrorMessage,
  getNumberError,
  WEEKDAYS
} from "./utils";

const REPEATS = [
  { value: "hourly", label: "Every hour" },
  { value: "daily", label: "Every day" },
  { value: "weekdays", label: "Weekdays" },
  { value: "weekly", label: "Every week" }
];

const WEEKDAY_OPTIONS = WEEKDAYS.map((label, value) => ({
  value: String(value),
  label
}));

const STARTS = [
  { id: "schedule", name: "On a schedule" },
  { id: "event", name: "On an event" }
];

// Not a source's id.
const ALL_SOURCES = "\0all";

type Values = Record<string, unknown>;

/**
 * A field of its own for each device or event, so each keeps what was picked
 * for it. Field names are paths, so an id's dots can't be in them.
 */
const fieldFor = (name: string, id = "") =>
  `${name}-${id.replaceAll(/[^\w-]/g, "_")}`;

const SelectField = ({
  name,
  label,
  details,
  options
}: {
  name: string;
  label: string;
  details?: string;
  options: { value: string; label: string; disabled?: boolean }[];
}) => (
  <Field size="sm" name={name} required={true}>
    <Field.Label variant="above">{label}</Field.Label>
    <Select>
      <Select.TextBox>
        <Select.TextBox.Value />
      </Select.TextBox>
      <Select.Items>
        {options.map((option, index) => (
          <Select.Items.Item
            key={option.value}
            index={index}
            value={option.value}
            disabled={option.disabled}
            selected={false}>
            {option.label}
          </Select.Items.Item>
        ))}
      </Select.Items>
    </Select>
    {details ? <Field.Details>{details}</Field.Details> : null}
  </Field>
);

const NumberField = ({
  name,
  label,
  min = -Infinity,
  max = Infinity
}: {
  name: string;
  label: string;
  min?: number;
  max?: number;
}) => (
  <Field
    size="sm"
    name={name}
    required={true}
    validate={{
      onChange: [
        (value: unknown) => {
          // Empty is up to `required`.
          if (value === "" || value === undefined || value === null) return [];
          const message = getNumberError(value, min, max);

          return message ? [{ type: "danger" as const, message }] : [];
        }
      ]
    }}>
    <Field.Label variant="above">{label}</Field.Label>
    <NumberInput>
      <NumberInput.TextBox>
        <NumberInput.TextBox.Value />
      </NumberInput.TextBox>
    </NumberInput>
  </Field>
);

/** An event's sources that an automation on the device can watch. */
const getSources = (
  event?: AgentThreadsAutomationEvent,
  device?: AgentThreadsDevice
) =>
  event?.sources?.filter(
    source => !source.deviceId || source.deviceId === device?.id
  ) ?? [];

/** What the form holds: the fields every device and event has of its own too. */
const getInitialValues = (
  { devices = [], projects = [], automationEvents = [] }: AgentThreadsProps,
  automation?: AgentThreadAutomation,
  template?: AgentThreadAutomationTemplate
): Values => {
  const lists = { devices, projects };
  const start = automation ?? template;
  const trigger = start?.trigger;
  const schedule = trigger?.type === "schedule" ? trigger : undefined;
  const watched = trigger?.type === "event" ? trigger : undefined;
  // A new one starts on a device that can be reached.
  const home = automation
    ? getDevice(lists, automation)
    : (projects
        .map(project => getDevice(lists, { projectId: project.id }))
        .find(device => device?.status === "online") ??
      devices.find(device => device.status === "online"));

  return {
    automationName: start?.name ?? "",
    prompt: start?.prompt ?? "",
    device: home?.id ?? "",
    ...Object.fromEntries(
      [undefined, ...devices].map(device => {
        const ids = getDeviceProjects(projects, device).map(({ id }) => id);

        return [
          fieldFor("project", device?.id),
          ids.find(id => id === automation?.projectId) ?? ids[0] ?? ""
        ];
      })
    ),
    starts: trigger?.type ?? "schedule",
    repeat: schedule?.repeat ?? "daily",
    weekday: String(schedule?.weekday ?? 1),
    time: schedule?.time ?? "09:00",
    // An event that is gone has to be picked again.
    event:
      (watched
        ? automationEvents.find(({ id }) => id === watched.event)
        : automationEvents[0]
      )?.id ?? "",
    ...Object.fromEntries(
      automationEvents.flatMap(event => {
        const own = watched?.event === event.id ? watched : undefined;

        return [
          [
            fieldFor("value", event.id),
            String(own?.value ?? event.value?.defaultValue ?? "")
          ],
          [
            fieldFor("limited", event.id),
            own ? own.withinHours !== undefined : true
          ],
          [
            fieldFor("hours", event.id),
            String(own?.withinHours ?? event.withinHours ?? "")
          ],
          [fieldFor("sources", event.id), own?.sources ?? []]
        ];
      })
    )
  };
};

/** What the form's values pick, of what there is to pick from. */
const readValues = (
  values: Values,
  { devices = [], projects = [], automationEvents = [] }: AgentThreadsProps
) => {
  const several = devices.length > 1;
  const device = devices.find(item => item.id === values.device);
  const projectField = fieldFor("project", several ? device?.id : undefined);
  const event = automationEvents.find(item => item.id === values.event);
  const sources = getSources(event, device);
  const picked = (values[fieldFor("sources", event?.id)] ?? []) as string[];

  return {
    several,
    device,
    projectField,
    projects: several ? getDeviceProjects(projects, device) : projects,
    event,
    sources,
    // Without those of another device.
    picked: sources.map(({ id }) => id).filter(id => picked.includes(id)),
    limited: Boolean(values[fieldFor("limited", event?.id)])
  };
};

const readTrigger = (
  values: Values,
  props: AgentThreadsProps
): AgentThreadTrigger => {
  if (values.starts === "event") {
    const { event, picked, limited } = readValues(values, props);

    return {
      type: "event",
      event: String(values.event),
      value: event?.value
        ? Number(values[fieldFor("value", event.id)])
        : undefined,
      withinHours:
        event?.withinHours !== undefined && limited
          ? Number(values[fieldFor("hours", event.id)])
          : undefined,
      sources: picked.length > 0 ? picked : undefined
    };
  }
  const repeat = values.repeat as "hourly" | "daily" | "weekdays" | "weekly";

  return {
    type: "schedule",
    repeat,
    time: repeat === "hourly" ? undefined : String(values.time ?? "09:00"),
    weekday: repeat === "weekly" ? Number(values.weekday) : undefined
  };
};

/** The automation that the form describes. */
const readAutomation = (
  values: Values,
  props: AgentThreadsProps,
  settings: AgentThreadSettings,
  automation?: AgentThreadAutomation
): AgentThreadAutomationDraft => {
  const { device, projectField } = readValues(values, props);

  return {
    ...automation,
    name: String(values.automationName).trim(),
    prompt: String(values.prompt).trim(),
    projectId: values[projectField] ? String(values[projectField]) : undefined,
    deviceId: device?.id,
    settings,
    trigger: readTrigger(values, props),
    enabled: automation?.enabled ?? true
  };
};

/** Why the form's event can't be checked yet, if it can't. */
const getEventError = (values: Values, props: AgentThreadsProps) => {
  const { event, limited } = readValues(values, props);
  if (!event) return "Pick an event first.";
  const { id, value, withinHours } = event;
  const limitError =
    value &&
    getNumberError(values[fieldFor("value", id)], value.min, value.max);
  const hoursError =
    withinHours !== undefined && limited
      ? getNumberError(values[fieldFor("hours", id)], 1)
      : undefined;

  return limitError
    ? `Limit: ${limitError}`
    : hoursError && `Hours: ${hoursError}`;
};

/** The value and the time an event starts at, and what it is watched on. */
const EventFields = ({
  values,
  onChange
}: {
  values: Values;
  onChange: (changes: Values) => void;
}) => {
  const { props } = useAgentThreads();
  const { automationEvents = [] } = props;
  const { event, sources, picked, limited } = readValues(values, props);
  const unit = event?.value?.unit;

  return (
    <>
      <SelectField
        name="event"
        label="Event"
        details={event?.description}
        options={automationEvents.map(({ id, name }) => ({
          value: id,
          label: name
        }))}
      />
      {event && sources.length > 0 ? (
        <Choices
          label="Watch"
          options={[{ id: ALL_SOURCES, name: "All" }, ...sources]}
          selected={picked.length > 0 ? picked : [ALL_SOURCES]}
          onSelect={id =>
            onChange({
              [fieldFor("sources", event.id)]:
                id === ALL_SOURCES
                  ? []
                  : picked.includes(id)
                    ? picked.filter(item => item !== id)
                    : [...picked, id]
            })
          }
        />
      ) : null}
      {event?.value ? (
        <NumberField
          key={fieldFor("value", event.id)}
          name={fieldFor("value", event.id)}
          label={`Start when ${event.value.comparison}${unit ? ` (${unit})` : ""}`}
          min={event.value.min}
          max={event.value.max}
        />
      ) : null}
      {event?.withinHours === undefined ? null : (
        <>
          <Choices
            label="When"
            options={[
              { id: "limited", name: "Shortly before it resets" },
              { id: "any", name: "Any time" }
            ]}
            selected={[limited ? "limited" : "any"]}
            onSelect={id =>
              onChange({ [fieldFor("limited", event.id)]: id === "limited" })
            }
          />
          {limited ? (
            <NumberField
              key={fieldFor("hours", event.id)}
              name={fieldFor("hours", event.id)}
              label="Hours before it resets"
              min={1}
            />
          ) : null}
        </>
      )}
    </>
  );
};

const AutomationFields = () => {
  const { props } = useAgentThreads();
  const { devices = [], automationEvents = [] } = props;
  const form = FormApi.use();
  const values = form.values.get() as Values;
  const setValues = form.values.set();
  const change = (changes: Values) =>
    setValues(previous => ({ ...previous, ...changes }));
  const { several, device, projectField, projects } = readValues(values, props);
  const onEvent = values.starts === "event";

  return (
    <>
      <Field size="sm" name="automationName" required={true}>
        <Field.Label variant="above">Name</Field.Label>
        <Input>
          <Input.TextBox>
            <Input.TextBox.Value placeholder="Triage new issues" />
          </Input.TextBox>
        </Input>
      </Field>
      <Field size="sm" name="prompt" required={true}>
        <Field.Label variant="above">Prompt</Field.Label>
        <TextArea placeholder="What the agent should do" rows={4} />
      </Field>
      {several ? (
        <SelectField
          name="device"
          label="Device"
          options={devices.map(item => ({
            value: item.id,
            label: describeDevice(item),
            // It can't be saved there now, unless it already is there.
            disabled: item.status !== "online" && item.id !== device?.id
          }))}
        />
      ) : null}
      {projects.length > 0 ? (
        <SelectField
          key={projectField}
          name={projectField}
          label="Project"
          options={projects.map(project => ({
            value: project.id,
            label: project.name
          }))}
        />
      ) : null}
      {automationEvents.length > 0 || onEvent ? (
        <Choices
          label="Starts"
          options={STARTS}
          selected={[onEvent ? "event" : "schedule"]}
          onSelect={starts => change({ starts })}
        />
      ) : null}
      {onEvent ? (
        <EventFields values={values} onChange={change} />
      ) : (
        <>
          <SelectField name="repeat" label="Repeat" options={REPEATS} />
          {values.repeat === "weekly" ? (
            <SelectField name="weekday" label="Day" options={WEEKDAY_OPTIONS} />
          ) : null}
          {values.repeat === "hourly" ? null : (
            <Field size="sm" name="time">
              <Field.Label variant="above">Time</Field.Label>
              <TimePicker />
            </Field>
          )}
        </>
      )}
    </>
  );
};

/** What was checked, and what would start. */
const Preview = ({ checks = [], starts }: AgentThreadAutomationPreview) => (
  <>
    {checks.map(({ name, passed, reason }) => {
      const [label, theme, icon] =
        passed === undefined
          ? (["Not known", undefined, <QuestionCircle key="icon" />] as const)
          : passed
            ? (["Met", "success", <ConfirmCircle key="icon" />] as const)
            : (["Not met", "warning", <CloseCircle key="icon" />] as const);

      return (
        <View key={name} flexDirection="row" alignItems="center" gap="lg">
          <View role="img" aria-label={label} theme={theme}>
            <ThemedIcon color={theme ? "primary" : "subtle"}>{icon}</ThemedIcon>
          </View>
          <BodyText size="xs" color="emphasis" flex={1} minWidth={0}>
            {reason ? `${name}: ${reason}` : name}
          </BodyText>
        </View>
      );
    })}
    <BodyText size="sm" color="primary">
      {starts.length > 0
        ? `It would start now: ${starts.join(", ")}.`
        : "It wouldn't start now."}
    </BodyText>
  </>
);

/** Shows what the automation in the form would do now, without saving it. */
const CheckNow = ({
  automation,
  settings
}: {
  automation?: AgentThreadAutomation;
  settings: AgentThreadSettings;
}) => {
  const { props } = useAgentThreads();
  const { onAutomationCheck } = props;
  const values = FormApi.use().values.get() as Values;
  const [result, setResult] = useState<{
    key: string;
    preview?: AgentThreadAutomationPreview;
    error?: string;
  }>();
  const resultRef = useRef<HTMLElement>(null);
  useEffect(() => {
    // It comes in at the end of the form, which can be out of view.
    if (isWeb && result)
      resultRef.current?.scrollIntoView({ block: "nearest" });
  }, [result]);
  if (!onAutomationCheck || values.starts !== "event") return null;

  const draft = readAutomation(values, props, settings, automation);
  // A result is only of what was checked: any change to the form hides it.
  const key = JSON.stringify(draft);
  const shown = result?.key === key ? result : undefined;

  return (
    <View>
      <ActionButton
        alignSelf="flex-start"
        onAction={async () => {
          const error = getEventError(values, props);
          if (error) {
            setResult({ key, error });

            return;
          }
          try {
            setResult({ key, preview: await onAutomationCheck(draft) });
          } catch (error_) {
            // Here, as the dialog covers the page's.
            setResult({ key, error: getErrorMessage(error_) });
          }
        }}>
        Check now
      </ActionButton>
      {/* Always there, so screen readers announce what comes into it. */}
      <View
        ref={resultRef as never}
        role="status"
        aria-label="Check result"
        gap="lg"
        paddingTop={shown ? "xl" : 0}>
        {shown?.preview ? <Preview {...shown.preview} /> : null}
        {shown?.error ? (
          <BodyText size="sm" theme="danger" color="primary">
            {shown.error}
          </BodyText>
        ) : null}
      </View>
    </View>
  );
};

/** Adds an automation, or edits `automation`. */
const AutomationDialog = ({
  automation,
  onClose
}: {
  automation?: AgentThreadAutomation;
  onClose: () => void;
}) => {
  const { props, run } = useAgentThreads();
  const { agents, automationTemplates = [], onAutomationSave } = props;
  const [template, setTemplate] = useState<AgentThreadAutomationTemplate>();
  const formName = `agent-threads-automation-${useId()}`;
  const agent = agents[0];
  const [settings, setSettings] = useState<AgentThreadSettings | undefined>(
    () =>
      automation?.settings ??
      (agent?.models[0]
        ? changeModel(
            { permission: "supervised", plan: false },
            agent,
            agent.models[0].id
          )
        : undefined)
  );

  return (
    <Modal open={true} onOpenChange={open => !open && onClose()}>
      <Modal.Frame maxWidth={560}>
        <Modal.Content>
          <Modal.Header closable={true}>
            <Modal.Title>
              {automation ? "Edit automation" : "New automation"}
            </Modal.Title>
            <Modal.Description>
              Each run starts a new thread with this prompt.
            </Modal.Description>
          </Modal.Header>
          {!automation && automationTemplates.length > 0 ? (
            <View paddingBottom="4xl">
              <Choices
                label="Start from a template"
                options={automationTemplates.map(({ name }) => ({
                  id: name,
                  name
                }))}
                selected={template ? [template.name] : []}
                onSelect={name =>
                  setTemplate(
                    automationTemplates.find(item => item.name === name)
                  )
                }
              />
            </View>
          ) : null}
          <Form
            // A form reads its initial values once, so a template starts a
            // new one.
            key={template?.name ?? ""}
            name={formName}
            initialValues={getInitialValues(props, automation, template)}
            onSubmit={async ({ get, atoms }) => {
              if (!settings) return;
              const values = get(atoms.values) as Values;
              // Closed first, so an error shows on the page.
              onClose();
              await run(() =>
                onAutomationSave?.(
                  readAutomation(values, props, settings, automation)
                )
              );
            }}>
            <View gap="4xl">
              <AutomationFields />
              {settings ? (
                <View
                  role="group"
                  aria-label="Agent"
                  flexDirection="row"
                  flexWrap="wrap"
                  alignItems="center"
                  gap="md">
                  <SettingsMenus
                    settings={settings}
                    onChange={setSettings}
                    agents={agents}
                  />
                </View>
              ) : null}
              {settings ? (
                <CheckNow automation={automation} settings={settings} />
              ) : null}
            </View>
          </Form>
        </Modal.Content>
        <Modal.Footer>
          <Modal.Footer.Actions.Secondary>
            <Button variant="quaternary" size="sm" onPress={onClose}>
              <Button.Text>Cancel</Button.Text>
            </Button>
          </Modal.Footer.Actions.Secondary>
          <Modal.Footer.Actions.Primary>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              {...{ form: formName }}>
              <Button.Text>
                {automation ? "Save" : "Add automation"}
              </Button.Text>
            </Button>
          </Modal.Footer.Actions.Primary>
        </Modal.Footer>
      </Modal.Frame>
    </Modal>
  );
};

/** When an automation runs or is checked next, or that it won't be. */
const describeNext = ({
  enabled,
  nextRunAt,
  trigger
}: AgentThreadAutomation) =>
  !enabled
    ? "Paused"
    : nextRunAt === undefined
      ? "On"
      : `Next ${trigger.type === "event" ? "check" : "run"} ${new Date(
          nextRunAt
        ).toLocaleString(undefined, {
          weekday: "short",
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit"
        })}`;

/** An automation: what it does and when, a switch, and its buttons. */
const AutomationRow = ({
  automation,
  onEdit
}: {
  automation: AgentThreadAutomation;
  onEdit: () => void;
}) => {
  const { props, run, confirm } = useAgentThreads();
  const {
    automationEvents,
    projects,
    devices = [],
    agents,
    onAutomationSave,
    onAutomationRun,
    onAutomationDelete
  } = props;
  const device = devices.length > 1 ? getDevice(props, automation) : undefined;

  return (
    <View
      role="group"
      aria-label={automation.name}
      flexDirection="row"
      flexWrap="wrap"
      alignItems="center"
      gap="xl">
      <ThemedIcon size={20}>
        {automation.trigger.type === "event" ? <Lightning /> : <Calendar />}
      </ThemedIcon>
      <View flex={1} minWidth={200} gap="xs">
        <BodyText size="sm" color="primary" fontWeight="600">
          {automation.name}
        </BodyText>
        <BodyText size="xs" color="emphasis">
          {formatTrigger(automation.trigger, automationEvents)}
        </BodyText>
        <View
          flexDirection="row"
          flexWrap="wrap"
          alignItems="center"
          columnGap="xl">
          {device ? <DeviceLabel device={device} /> : null}
          <BodyText size="xs" color="subtle">
            {[
              projects?.find(item => item.id === automation.projectId)?.name,
              resolveAgent(agents, automation.settings.agent).name
            ]
              .filter(Boolean)
              .join(" · ")}
          </BodyText>
        </View>
        <BodyText size="xs" color="subtle">
          {[describeNext(automation), automation.note]
            .filter(Boolean)
            .join(" · ")}
        </BodyText>
      </View>
      {/* Together, so a phone wraps them as one row. */}
      <View flexDirection="row" alignItems="center" gap="xl" marginLeft="auto">
        {onAutomationRun ? (
          <IconButton
            label={`Run ${automation.name} now`}
            tooltip="Run now"
            onPress={() => void run(() => onAutomationRun(automation))}>
            <Play />
          </IconButton>
        ) : null}
        {onAutomationSave ? (
          <IconButton
            label={`Edit ${automation.name}`}
            tooltip="Edit"
            onPress={onEdit}>
            <Edit />
          </IconButton>
        ) : null}
        {onAutomationDelete ? (
          <IconButton
            label={`Delete ${automation.name}`}
            tooltip="Delete"
            onPress={() =>
              confirm({
                title: `Delete "${automation.name}"?`,
                description: "It won't run again. The threads it started stay.",
                action: "Delete",
                onConfirm: () => onAutomationDelete(automation)
              })
            }>
            <Trash />
          </IconButton>
        ) : null}
        {onAutomationSave ? (
          <Switch
            size="sm"
            aria-label={`Run ${automation.name} automatically`}
            checked={automation.enabled}
            onCheckedChange={(enabled: boolean) =>
              void run(() => onAutomationSave({ ...automation, enabled }))
            }
          />
        ) : null}
      </View>
    </View>
  );
};

/** The automations, in the order they start in. */
export const Automations = ({
  onOpenSidebar
}: {
  onOpenSidebar: () => void;
}) => {
  const { props, run } = useAgentThreads();
  const {
    automations = [],
    automationEvents = [],
    onAutomationSave,
    onAutomationsReorder
  } = props;
  const [dialog, setDialog] = useState<{
    automation?: AgentThreadAutomation;
  }>();
  const [order, setOrder] = useState<string[]>();
  const canReorder = onAutomationsReorder && automations.length > 1;
  const renderRow = (automation: AgentThreadAutomation) => (
    <AutomationRow
      automation={automation}
      onEdit={() => setDialog({ automation })}
    />
  );

  return (
    <>
      <PaneHeader pageHeader={true}>
        <View display="none max-md:flex">
          <IconButton label="Open threads" onPress={onOpenSidebar}>
            <Menu />
          </IconButton>
        </View>
        <PaneIcon>
          <Lightning />
        </PaneIcon>
        <PaneTitle>Automations</PaneTitle>
        {onAutomationSave ? (
          <Button
            variant="primary"
            size="sm"
            flexGrow={0}
            onPress={() => setDialog({})}>
            <Button.Icon>
              <Plus />
            </Button.Icon>
            <Button.Text>New automation</Button.Text>
          </Button>
        ) : null}
      </PaneHeader>
      <ScrollView size="lg" flex={1} minHeight={0}>
        <View
          padding="4xl"
          gap="xl"
          width="100%"
          maxWidth={820}
          alignSelf="center">
          {automations.length === 0 ? (
            <Empty>
              <Empty.Header>
                <Empty.Media variant="icon">
                  <Lightning />
                </Empty.Media>
                <Empty.Title>No automations</Empty.Title>
                <Empty.Description>
                  {automationEvents.length > 0
                    ? "Start a thread with the same prompt on a schedule, or when something happens."
                    : "Start a thread every day, or every week, with the same prompt."}
                </Empty.Description>
              </Empty.Header>
            </Empty>
          ) : null}
          {canReorder ? (
            <>
              <BodyText size="xs" color="subtle">
                When several could start at once, the first in the list goes
                first.
              </BodyText>
              <Reorder
                aria-label="Automations"
                value={order ?? automations.map(({ id }) => id)}
                onValueChange={async (ids: string[]) => {
                  // Shows the new order until the props have it.
                  setOrder(ids);
                  await run(() => onAutomationsReorder(ids));
                  setOrder(current => (current === ids ? undefined : current));
                }}>
                {automations.map(automation => (
                  <Reorder.Item
                    key={automation.id}
                    value={automation.id}
                    label={automation.name}>
                    <View paddingVertical="lg" paddingRight="xl">
                      {renderRow(automation)}
                    </View>
                  </Reorder.Item>
                ))}
              </Reorder>
            </>
          ) : (
            automations.map(automation => (
              <Container key={automation.id} variant="tertiary" padding="3xl">
                {renderRow(automation)}
              </Container>
            ))
          )}
        </View>
      </ScrollView>
      {dialog ? (
        <AutomationDialog
          automation={dialog.automation}
          onClose={() => setDialog(undefined)}
        />
      ) : null}
    </>
  );
};

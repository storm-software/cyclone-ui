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
import { Calendar, Edit, Menu, Play, Plus, Trash } from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { Modal } from "@cyclone-ui/modal";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { Select } from "@cyclone-ui/select";
import { Switch } from "@cyclone-ui/switch";
import { TextArea } from "@cyclone-ui/text-area";
import { TimePicker } from "@cyclone-ui/time-picker";
import { View } from "@tamagui/core";
import { useId, useState } from "react";
import {
  IconButton,
  PaneHeader,
  PaneIcon,
  PaneTitle,
  resolveAgent,
  SettingsMenus,
  useAgentThreads
} from "./parts";
import type { AgentThreadSchedule, AgentThreadScheduleTemplate } from "./types";
import { changeModel, formatSchedule, WEEKDAYS } from "./utils";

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

const SelectField = ({
  name,
  label,
  options
}: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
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
            selected={false}>
            {option.label}
          </Select.Items.Item>
        ))}
      </Select.Items>
    </Select>
  </Field>
);

/** Adds a scheduled task, or edits `schedule`. */
const ScheduleDialog = ({
  schedule,
  onClose
}: {
  schedule?: AgentThreadSchedule;
  onClose: () => void;
}) => {
  const { props, run } = useAgentThreads();
  const {
    agents,
    projects = [],
    scheduleTemplates = [],
    onScheduleSave
  } = props;
  const [template, setTemplate] = useState<AgentThreadScheduleTemplate>();
  // What fills the form: the task being edited, or the template picked.
  const start = schedule ?? template;
  const formName = `agent-threads-schedule-${useId()}`;
  const agent = agents[0];
  const [settings, setSettings] = useState(
    () =>
      schedule?.settings ??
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
              {schedule ? "Edit scheduled task" : "New scheduled task"}
            </Modal.Title>
            <Modal.Description>
              Each run starts a new thread with this prompt.
            </Modal.Description>
          </Modal.Header>
          {!schedule && scheduleTemplates.length > 0 ? (
            <View
              role="group"
              aria-label="Start from a template"
              gap="md"
              paddingBottom="4xl">
              <BodyText size="sm" color="subtle">
                Start from a template
              </BodyText>
              <View flexDirection="row" flexWrap="wrap" gap="md">
                {scheduleTemplates.map(item => (
                  <Button
                    key={item.name}
                    variant={item === template ? "secondary" : "outlined"}
                    size="sm"
                    flexGrow={0}
                    aria-pressed={item === template}
                    onPress={() => setTemplate(item)}>
                    <Button.Text>{item.name}</Button.Text>
                  </Button>
                ))}
              </View>
            </View>
          ) : null}
          <Form
            // A form reads its initial values once, so a template starts a
            // new one.
            key={template?.name ?? ""}
            name={formName}
            initialValues={{
              scheduleName: start?.name ?? "",
              prompt: start?.prompt ?? "",
              project: schedule?.projectId ?? projects[0]?.id ?? "",
              repeat: start?.repeat ?? "daily",
              weekday: String(start?.weekday ?? 1),
              time: start?.time ?? "09:00"
            }}
            onSubmit={async ({ get, atoms }) => {
              if (!settings) return;
              const values = get(atoms.values) as Record<string, unknown>;
              const repeat = values.repeat as AgentThreadSchedule["repeat"];
              // Closed first, so an error shows on the page.
              onClose();
              await run(() =>
                onScheduleSave?.({
                  ...schedule,
                  name: String(values.scheduleName).trim(),
                  prompt: String(values.prompt).trim(),
                  projectId: values.project
                    ? String(values.project)
                    : undefined,
                  settings,
                  repeat,
                  time:
                    repeat === "hourly"
                      ? undefined
                      : String(values.time ?? "09:00"),
                  weekday:
                    repeat === "weekly" ? Number(values.weekday) : undefined,
                  enabled: schedule?.enabled ?? true
                })
              );
            }}>
            <View gap="4xl">
              <Field size="sm" name="scheduleName" required={true}>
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
              {projects.length > 0 ? (
                <SelectField
                  name="project"
                  label="Project"
                  options={projects.map(project => ({
                    value: project.id,
                    label: project.name
                  }))}
                />
              ) : null}
              <SelectField name="repeat" label="Repeat" options={REPEATS} />
              <SelectField
                name="weekday"
                label="Day (every week only)"
                options={WEEKDAY_OPTIONS}
              />
              <Field size="sm" name="time">
                <Field.Label variant="above">Time</Field.Label>
                <TimePicker />
              </Field>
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
              {...({ form: formName } as object)}>
              <Button.Text>{schedule ? "Save" : "Add task"}</Button.Text>
            </Button>
          </Modal.Footer.Actions.Primary>
        </Modal.Footer>
      </Modal.Frame>
    </Modal>
  );
};

/** The scheduled tasks, each with a switch, and buttons to run or change it. */
export const Schedules = ({ onOpenSidebar }: { onOpenSidebar: () => void }) => {
  const { props, run, confirm } = useAgentThreads();
  const {
    schedules = [],
    projects,
    agents,
    onScheduleSave,
    onScheduleRun,
    onScheduleDelete
  } = props;
  const [dialog, setDialog] = useState<{ schedule?: AgentThreadSchedule }>();

  return (
    <>
      <PaneHeader pageHeader={true}>
        <View display="none max-md:flex">
          <IconButton label="Open threads" onPress={onOpenSidebar}>
            <Menu />
          </IconButton>
        </View>
        <PaneIcon>
          <Calendar />
        </PaneIcon>
        <PaneTitle>Scheduled tasks</PaneTitle>
        {onScheduleSave ? (
          <Button
            variant="primary"
            size="sm"
            flexGrow={0}
            onPress={() => setDialog({})}>
            <Button.Icon>
              <Plus />
            </Button.Icon>
            <Button.Text>New task</Button.Text>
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
          {schedules.length === 0 ? (
            <Empty>
              <Empty.Header>
                <Empty.Media variant="icon">
                  <Calendar />
                </Empty.Media>
                <Empty.Title>No scheduled tasks</Empty.Title>
                <Empty.Description>
                  Start a thread every day, or every week, with the same prompt.
                </Empty.Description>
              </Empty.Header>
            </Empty>
          ) : null}
          {schedules.map(schedule => (
            <Container
              key={schedule.id}
              variant="tertiary"
              role="group"
              aria-label={schedule.name}
              flexDirection="row"
              flexWrap="wrap"
              alignItems="center"
              gap="xl"
              padding="3xl">
              <View flex={1} minWidth={200} gap="xs">
                <BodyText size="sm" color="primary" fontWeight="600">
                  {schedule.name}
                </BodyText>
                <BodyText size="xs" color="subtle">
                  {[
                    formatSchedule(schedule),
                    projects?.find(item => item.id === schedule.projectId)
                      ?.name,
                    resolveAgent(agents, schedule.settings.agent).name
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </BodyText>
                <BodyText size="xs" color="subtle">
                  {!schedule.enabled
                    ? "Paused"
                    : schedule.nextRunAt === undefined
                      ? "On"
                      : `Next run ${new Date(schedule.nextRunAt).toLocaleString(
                          undefined,
                          {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit"
                          }
                        )}`}
                </BodyText>
              </View>
              {onScheduleRun ? (
                <IconButton
                  label={`Run ${schedule.name} now`}
                  tooltip="Run now"
                  onPress={() => void run(() => onScheduleRun(schedule))}>
                  <Play />
                </IconButton>
              ) : null}
              {onScheduleSave ? (
                <IconButton
                  label={`Edit ${schedule.name}`}
                  tooltip="Edit"
                  onPress={() => setDialog({ schedule })}>
                  <Edit />
                </IconButton>
              ) : null}
              {onScheduleDelete ? (
                <IconButton
                  label={`Delete ${schedule.name}`}
                  tooltip="Delete"
                  onPress={() =>
                    confirm({
                      title: `Delete "${schedule.name}"?`,
                      description:
                        "It won't run again. The threads it started stay.",
                      action: "Delete",
                      onConfirm: () => onScheduleDelete(schedule)
                    })
                  }>
                  <Trash />
                </IconButton>
              ) : null}
              {onScheduleSave ? (
                <Switch
                  size="sm"
                  aria-label={`Run ${schedule.name} on schedule`}
                  checked={schedule.enabled}
                  onCheckedChange={(enabled: boolean) =>
                    void run(() => onScheduleSave({ ...schedule, enabled }))
                  }
                />
              ) : null}
            </Container>
          ))}
        </View>
      </ScrollView>
      {dialog ? (
        <ScheduleDialog
          schedule={dialog.schedule}
          onClose={() => setDialog(undefined)}
        />
      ) : null}
    </>
  );
};

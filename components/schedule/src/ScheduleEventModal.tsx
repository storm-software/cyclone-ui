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

import { Button } from "@cyclone-ui/button";
import { DatePicker } from "@cyclone-ui/date-picker";
import { Field } from "@cyclone-ui/field";
import { FilePicker } from "@cyclone-ui/file-picker";
import { Form } from "@cyclone-ui/form";
import { Link } from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { Modal } from "@cyclone-ui/modal";
import type { ClientFileResult } from "@cyclone-ui/state";
import { FormApi } from "@cyclone-ui/state/form";
import { TextArea } from "@cyclone-ui/text-area";
import { TimePicker } from "@cyclone-ui/time-picker";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import type { UserPickerUser } from "@cyclone-ui/user-picker";
import { UserPicker } from "@cyclone-ui/user-picker";
import { isWeb, View } from "@tamagui/core";
import { useControllableState } from "@tamagui/use-controllable-state";
import type { ReactNode } from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ScheduleEvent } from "./Schedule";
import type { ScheduleDateInput } from "./utils";
import { startOfDay } from "./utils";

export interface ScheduleEventModalProps {
  /** The button that opens the form, unless `open` controls it. */
  children?: ReactNode;
  /** Whether the form is open. Makes it controlled. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * The date the form starts with.
   *
   * @defaultValue Today
   */
  defaultDate?: ScheduleDateInput;
  /**
   * The event to edit. The form starts with its values, and saving keeps its
   * `id` and `theme`.
   */
  event?: ScheduleEvent;
  /** Called with the new event, or the edited one, when the form is saved. */
  onSave: (event: ScheduleEvent) => void;
  /**
   * People the Attendees field suggests by name or address. An attendee who
   * is one of them shows their avatar.
   */
  users?: readonly UserPickerUser[];
}

interface ScheduleEventValues {
  title: string;
  attendees: string[];
  date: Date | null;
  // `HH:mm`
  start: string | null;
  end: string | null;
  attachments: ClientFileResult[];
  link: string;
  notes: string;
}

// Half and full days are working days.
const DURATIONS = [
  [15, "15 min"],
  [30, "30 min"],
  [45, "45 min"],
  [60, "1 hour"],
  [90, "90 min"],
  [120, "2 hours"],
  [180, "3 hours"],
  [240, "Half day"],
  [480, "Full day"]
] as const;

// An `HH:mm` time and its minutes after midnight.
const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);

  return hours! * 60 + minutes!;
};
const toTime = (minutes: number) =>
  [Math.floor(minutes / 60), minutes % 60]
    .map(part => String(part).padStart(2, "0"))
    .join(":");

// A date's `HH:mm` time.
const timeOf = (date: ScheduleDateInput) =>
  new Date(date).toTimeString().slice(0, 5);

const at = (date: Date, time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  const next = new Date(date);
  next.setHours(hours!, minutes, 0, 0);

  return next;
};

// `autoFocus` is a no-op in a dialog, which focuses its frame after the
// children mount; a passive effect runs after that.
const FocusFirstField = () => {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    // On native it would open the keyboard over the dialog.
    if (!isWeb) {
      return;
    }
    ref.current
      ?.closest('[role="dialog"], dialog')
      ?.querySelector<HTMLElement>("input:not([disabled])")
      ?.focus();
  }, []);

  return <View ref={ref as never} display="none" />;
};

// Ends has to come after Starts, so its check reruns as Starts changes.
const EndField = () => {
  const start = (FormApi.use().values.get() as Partial<ScheduleEventValues>)
    .start;
  const validate = useMemo(
    () => ({
      onChange: [
        (end: string | null) =>
          start && end && end <= start
            ? [{ type: "danger" as const, message: "Ends after it starts" }]
            : []
      ]
    }),
    [start]
  );

  return (
    <Field name="end" required={true} validate={validate}>
      <Field.Label>Ends</Field.Label>
      <TimePicker />
    </Field>
  );
};

// A grid of five tiles a row, with every corner rounded; four on native, which
// breaks "Custom" in two where it doesn't fit.
const DURATION_BASIS = isWeb ? "18%" : "22%";

// Picking a duration moves Ends to that long after Starts. The selection
// follows Starts and Ends, or stays on Custom once it is chosen. A duration
// that would run past midnight is disabled.
const DurationField = () => {
  const form = FormApi.use();
  const { start, end } = form.values.get() as Partial<ScheduleEventValues>;
  const setValues = form.values.set();
  const [custom, setCustom] = useState(false);
  const from = start ? toMinutes(start) : null;
  const length = from !== null && end ? toMinutes(end) - from : null;
  const value =
    !custom && DURATIONS.some(([minutes]) => minutes === length)
      ? String(length)
      : "custom";

  return (
    <Field name="duration">
      <Field.Label>Duration</Field.Label>
      <ToggleGroup
        aria-label="Duration"
        size="sm"
        variant="tertiary"
        borderless={true}
        fluid={true}
        flexWrap="wrap"
        allowEmpty={false}
        value={value}
        onValueChange={next => {
          setCustom(next === "custom");
          if (next !== "custom" && from !== null) {
            setValues(values => ({
              ...values,
              end: toTime(from + Number(next))
            }));
          }
        }}>
        {[
          ...DURATIONS.map(([minutes, label]) => (
            <ToggleGroup.Item
              key={minutes}
              value={String(minutes)}
              disabled={from === null || from + minutes >= 24 * 60}
              flexBasis={DURATION_BASIS}
              squareCorners={undefined}>
              {label}
            </ToggleGroup.Item>
          )),
          <ToggleGroup.Item
            key="custom"
            value="custom"
            flexBasis={DURATION_BASIS}
            squareCorners={undefined}>
            Custom
          </ToggleGroup.Item>
        ]}
      </ToggleGroup>
    </Field>
  );
};

/**
 * The New appointment form in a modal, opened by its `children` button: a name,
 * attendees, the date with start and end times, up to three attachments, a
 * meeting link and notes. A duration sets the end time from the start. With
 * an `event`, it is the Edit appointment form instead. Saving it calls
 * `onSave` with the event.
 */
export const ScheduleEventModal = ({
  children,
  open: openProp,
  onOpenChange,
  defaultDate,
  event,
  onSave,
  users
}: ScheduleEventModalProps) => {
  const [open, setOpen] = useControllableState({
    prop: openProp,
    defaultProp: false,
    onChange: onOpenChange
  });
  const [today] = useState(() => new Date());
  const formName = `schedule-event-${useId()}`;

  return (
    <Modal open={open} onOpenChange={setOpen}>
      {children ? (
        <Modal.Trigger asChild={true}>{children}</Modal.Trigger>
      ) : null}
      <Modal.Frame maxWidth={560}>
        <Modal.Content>
          <Modal.Header closable={true}>
            <Modal.Title>
              {event ? "Edit appointment" : "New appointment"}
            </Modal.Title>
            <Modal.Description>
              {event
                ? "Everyone invited sees the changes right away."
                : "Everyone invited gets a hold on their calendar right away."}
            </Modal.Description>
          </Modal.Header>
          <FocusFirstField />
          <Form
            name={formName}
            initialValues={{
              title: event?.title ?? "",
              attendees: event?.attendees ?? [],
              date: startOfDay(event?.start ?? defaultDate ?? today),
              start: event ? timeOf(event.start) : "09:00",
              end: event ? timeOf(event.end) : "10:00",
              attachments: event?.attachments ?? [],
              link: event?.link ?? "",
              notes: event?.notes ?? ""
            }}
            onSubmit={({ get, atoms }) => {
              const values = get(atoms.values) as ScheduleEventValues;
              onSave({
                ...event,
                id:
                  event?.id ??
                  `${Date.now()}-${Math.random().toString(36).slice(2)}`,
                title: values.title.trim(),
                start: at(values.date!, values.start!),
                end: at(values.date!, values.end!),
                attendees: values.attendees,
                attachments: values.attachments,
                link: values.link.trim() || undefined,
                notes: values.notes.trim() || undefined
              });
              setOpen(false);
            }}>
            <View gap="6xl">
              <Field name="title" required={true}>
                <Field.Label>Name</Field.Label>
                <Input>
                  <Input.TextBox>
                    <Input.TextBox.Value placeholder="Weekly platform sync" />
                  </Input.TextBox>
                </Input>
              </Field>
              <Field name="attendees">
                <Field.Label>Attendees</Field.Label>
                <UserPicker placeholder="Add someone" users={users} />
              </Field>
              <Field name="date" required={true}>
                <Field.Label>Date</Field.Label>
                <DatePicker />
              </Field>
              {/* Side by side only while both times fit. */}
              <View flexDirection="row" flexWrap="wrap" gap="4xl">
                <View flexGrow={1} flexBasis={180}>
                  <Field name="start" required={true}>
                    <Field.Label>Starts</Field.Label>
                    <TimePicker />
                  </Field>
                </View>
                <View flexGrow={1} flexBasis={180}>
                  <EndField />
                </View>
              </View>
              <DurationField />
              <Field name="attachments">
                <Field.Label>Attachments</Field.Label>
                <FilePicker variant="simple" max={3}>
                  <FilePicker.Files />
                  <FilePicker.Trigger>
                    <FilePicker.Trigger.Button>
                      Attach
                    </FilePicker.Trigger.Button>
                  </FilePicker.Trigger>
                </FilePicker>
                <Field.Details>
                  Agenda or brief, up to three files
                </Field.Details>
              </Field>
              <Field name="link">
                <Field.Label>Meeting link</Field.Label>
                <Input>
                  <Input.TextBox>
                    <Input.TextBox.Value placeholder="Paste a room link" />
                    <Field.Icon position="end" aria-hidden={true}>
                      <Link aria-hidden={true} animated={true} />
                    </Field.Icon>
                  </Input.TextBox>
                </Input>
              </Field>
              <Field name="notes">
                <Field.Label>Notes</Field.Label>
                <TextArea
                  placeholder="What should people read before joining?"
                  rows={3}
                />
              </Field>
            </View>
          </Form>
        </Modal.Content>
        <Modal.Footer>
          <Modal.Footer.Actions.Secondary>
            <Button variant="quaternary" size="sm" onPress={() => setOpen(false)}>
              <Button.Text>Close</Button.Text>
            </Button>
          </Modal.Footer.Actions.Secondary>
          <Modal.Footer.Actions.Primary>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              {...({ form: formName } as object)}>
              <Button.Text>
                {event ? "Save changes" : "Create appointment"}
              </Button.Text>
            </Button>
          </Modal.Footer.Actions.Primary>
        </Modal.Footer>
      </Modal.Frame>
    </Modal>
  );
};

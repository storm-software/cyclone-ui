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

import { AlertDialog } from "@cyclone-ui/alert-dialog";
import { Attachment } from "@cyclone-ui/attachment";
import { BodyText } from "@cyclone-ui/body-text";
import { ActionButtons, Button } from "@cyclone-ui/button";
import { Drawer } from "@cyclone-ui/drawer";
import { FileViewerDialog } from "@cyclone-ui/file-viewer-dialog";
import { Trash } from "@cyclone-ui/icons";
import type { ClientFileResult } from "@cyclone-ui/state";
import type { UserPickerUser } from "@cyclone-ui/user-picker";
import { isSameAddress, parseAddress } from "@cyclone-ui/user-picker/utils";
import { View } from "@tamagui/core";
import type { ReactNode } from "react";
import { useRef, useState } from "react";
import type { ScheduleEvent } from "./Schedule";
import { ScheduleEventModal } from "./ScheduleEventModal";
import { formatDateRange } from "./utils";

export interface ScheduleEventDrawerProps {
  /** The event to show. */
  event?: ScheduleEvent;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the edited event when the Edit appointment form is saved. */
  onSave: (event: ScheduleEvent) => void;
  /** Called with the event once its removal is confirmed. */
  onRemove: (event: ScheduleEvent) => void;
  /** The locale for its date and times. Defaults to the browser's. */
  locale?: string;
  /** People the Edit form suggests, and whose names attendees show as. */
  users?: readonly UserPickerUser[];
}

const Detail = ({
  label,
  children
}: {
  label: string;
  children: ReactNode;
}) => (
  <View gap="lg">
    <BodyText size="xs" color="subtle">
      {label}
    </BodyText>
    {children}
  </View>
);

/**
 * An event's details in a drawer: its name, date and times, attendees, meeting
 * link, notes and attachments. Edit opens the Edit appointment form,
 * Remove asks before removing the event, and an attachment opens in the file
 * viewer; the drawer comes back when any of them closes. `Schedule` opens it when an event is pressed.
 */
export const ScheduleEventDrawer = ({
  event,
  open,
  onOpenChange,
  onSave,
  onRemove,
  locale,
  users
}: ScheduleEventDrawerProps) => {
  // Edit, Remove and the file viewer take the drawer's place (a dialog over the open drawer
  // would fight its focus trap), and it comes back when they close.
  const [step, setStep] = useState<"edit" | "remove" | "file" | null>(null);
  const [file, setFile] = useState<ClientFileResult>();
  // Opened without a trigger, focus would land on the page when it closes.
  // What had focus when it opened for this event gets it back once the
  // drawer closes for good, not when one of those takes its place (the
  // drawer's close handler runs before an effect could see the new `step`).
  const returnFocusRef = useRef<{ id: string; element: HTMLElement }>(null);
  const stepRef = useRef(step);
  const goTo = (next: typeof step) => {
    stepRef.current = next;
    setStep(next);
  };
  if (!event) {
    return null;
  }

  const { title, start, end, attendees, link, notes, attachments } = event;

  return (
    <>
      <Drawer size="sm" open={open && !step} onOpenChange={onOpenChange}>
        <Drawer.Overlay />
        <Drawer.Frame
          // Typed off `Drawer.Frame`, but passed on to the dialog content.
          {...({
            onOpenAutoFocus: () => {
              if (
                typeof document !== "undefined" &&
                returnFocusRef.current?.id !== event.id
              ) {
                returnFocusRef.current = {
                  id: event.id,
                  element: document.activeElement as HTMLElement
                };
              }
            },
            onCloseAutoFocus: (focusEvent: { cancel: () => void }) => {
              const element = returnFocusRef.current?.element;
              if (!stepRef.current && element?.isConnected) {
                focusEvent.cancel();
                element.focus();
              }
            }
          } as object)}>
          <Drawer.Content>
            <Drawer.Header closable={true}>
              <Drawer.Title>{title}</Drawer.Title>
              <Drawer.Description>
                {formatDateRange(
                  new Intl.DateTimeFormat(locale, {
                    dateStyle: "full",
                    timeStyle: "short"
                  }),
                  new Date(start),
                  new Date(end)
                )}
              </Drawer.Description>
            </Drawer.Header>
            {attendees?.length ? (
              <Detail label="Attendees">
                <BodyText size="sm">
                  {attendees
                    .map(
                      attendee =>
                        users?.find(user => isSameAddress(user.email, attendee))
                          ?.name ??
                        parseAddress(attendee).name ??
                        attendee
                    )
                    .join(", ")}
                </BodyText>
              </Detail>
            ) : null}
            {link ? (
              <Detail label="Meeting link">
                {/* Only web links open; anything else (such as a script) is text. */}
                {/^https?:\/\//i.test(link) ? (
                  <BodyText
                    size="sm"
                    render="a"
                    color="link"
                    textDecorationLine="underline"
                    wordBreak="break-all"
                    {...{
                      href: link,
                      target: "_blank",
                      rel: "noopener noreferrer"
                    }}>
                    {link}
                  </BodyText>
                ) : (
                  <BodyText size="sm" wordBreak="break-all">
                    {link}
                  </BodyText>
                )}
              </Detail>
            ) : null}
            {notes ? (
              <Detail label="Notes">
                <BodyText size="sm" whiteSpace="pre-wrap">
                  {notes}
                </BodyText>
              </Detail>
            ) : null}
            {attachments?.length ? (
              <Detail label="Attachments">
                <View role="list" gap="lg">
                  {attachments.map(attachment => {
                    const { id, ...fields } = attachment;

                    return (
                      <View key={id} role="listitem">
                        <Attachment
                          {...fields}
                          controlSize="sm"
                          onOpen={() => {
                            setFile(attachment);
                            goTo("file");
                          }}
                        />
                      </View>
                    );
                  })}
                </View>
              </Detail>
            ) : null}
          </Drawer.Content>
          <Drawer.Footer>
            <Drawer.Footer.Actions.Secondary>
              <Button
                theme="danger"
                variant="quaternary"
                size="sm"
                onPress={() => goTo("remove")}>
                <Button.Icon>
                  <Trash animated={true} />
                </Button.Icon>
                <Button.Text>Remove</Button.Text>
              </Button>
            </Drawer.Footer.Actions.Secondary>
            <Drawer.Footer.Actions.Primary>
              <Button variant="primary" size="sm" onPress={() => goTo("edit")}>
                <Button.Text>Edit</Button.Text>
              </Button>
            </Drawer.Footer.Actions.Primary>
          </Drawer.Footer>
        </Drawer.Frame>
      </Drawer>
      <ScheduleEventModal
        event={event}
        open={open && step === "edit"}
        onOpenChange={next => !next && goTo(null)}
        onSave={onSave}
        users={users}
      />
      <FileViewerDialog
        open={open && step === "file"}
        onOpenChange={(next: boolean) => !next && goTo(null)}
        uri={file?.uri}
        name={file?.name}
        mimeType={file?.mimeType}
        size={file?.size}
      />
      <AlertDialog
        theme="danger"
        open={open && step === "remove"}
        onOpenChange={(next: boolean) => !next && goTo(null)}>
        <AlertDialog.Container>
          <AlertDialog.Container.Icon />
          <AlertDialog.Container.Content>
            <AlertDialog.Container.Content.Heading>
              Remove this appointment?
            </AlertDialog.Container.Content.Heading>
            <AlertDialog.Container.Content.Body>
              {title} comes off the calendar for everyone invited.
            </AlertDialog.Container.Content.Body>
            <ActionButtons gap="xl" marginTop="xl">
              <ActionButtons.Secondary>
                <AlertDialog.Container.Close>
                  <AlertDialog.Container.Close.Text>
                    Close
                  </AlertDialog.Container.Close.Text>
                </AlertDialog.Container.Close>
              </ActionButtons.Secondary>
              <ActionButtons.Primary>
                <AlertDialog.Container.Action
                  onPress={() => {
                    goTo(null);
                    onRemove(event);
                  }}>
                  <AlertDialog.Container.Action.Text>
                    Remove
                  </AlertDialog.Container.Action.Text>
                </AlertDialog.Container.Action>
              </ActionButtons.Primary>
            </ActionButtons>
          </AlertDialog.Container.Content>
        </AlertDialog.Container>
      </AlertDialog>
    </>
  );
};

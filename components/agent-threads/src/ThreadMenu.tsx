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

import { ContextMenu } from "@cyclone-ui/context-menu";
import {
  Archive,
  ArchiveX,
  Clock,
  ConfirmCircle,
  DotsHorizontal,
  ForkRight,
  Pin,
  PinOff,
  Trash,
  Undo
} from "@cyclone-ui/icons";
import { useGetThemedIcon } from "@tamagui/helpers-tamagui";
import type { ReactNode } from "react";
import { useRef, useState } from "react";
import { IconButton, useAgentThreads } from "./parts";
import type { AgentThread } from "./types";
import { getSnoozeOptions } from "./utils";

interface MenuItem {
  id: string;
  label: string;
  icon: ReactNode;
  danger?: boolean;
  onSelect: () => void;
}

/** A thread's menu: pin, settle, snooze, fork, archive and delete. */
export const ThreadMenu = ({ thread }: { thread: AgentThread }) => {
  const {
    props,
    now,
    run,
    confirm,
    clearDraft,
    open: openThread
  } = useAgentThreads();
  const [open, setOpen] = useState(false);
  // Icons default to black; these follow the item's text color.
  const getThemedIcon = useGetThemedIcon({ size: 16, color: "currentColor" });
  // Set when a choice opens a dialog, which keeps focus: the menu doesn't
  // return it to its button.
  const opensDialogRef = useRef(false);
  const {
    onPinnedChange,
    onSettledChange,
    onSnooze,
    onFork,
    onArchivedChange,
    onDelete
  } = props;
  const snoozed =
    thread.snoozedUntil !== undefined && new Date(thread.snoozedUntil) > now;

  const items: MenuItem[] = [];
  if (onPinnedChange) {
    items.push({
      id: "pin",
      label: thread.pinned ? "Unpin" : "Pin",
      icon: thread.pinned ? <PinOff /> : <Pin />,
      onSelect: () => void run(() => onPinnedChange(thread, !thread.pinned))
    });
  }
  if (onSettledChange) {
    items.push({
      id: "settle",
      label: thread.settled ? "Unsettle" : "Settle",
      icon: thread.settled ? <Undo /> : <ConfirmCircle />,
      onSelect: () => void run(() => onSettledChange(thread, !thread.settled))
    });
  }
  if (onSnooze) {
    if (snoozed) {
      items.push({
        id: "wake",
        label: "Wake now",
        icon: <Clock />,
        onSelect: () => void run(() => onSnooze(thread, null))
      });
    } else {
      for (const option of getSnoozeOptions(now)) {
        items.push({
          id: `snooze-${option.id}`,
          label: option.label,
          icon: <Clock />,
          onSelect: () => void run(() => onSnooze(thread, option.until))
        });
      }
    }
  }

  if (onFork) {
    items.push({
      id: "fork",
      label: "Fork",
      icon: <ForkRight />,
      onSelect: () =>
        void run(async () => {
          const id = await onFork(thread);
          if (id) openThread(id);
        })
    });
  }

  if (onArchivedChange) {
    items.push({
      id: "archive",
      label: thread.archived ? "Unarchive" : "Archive",
      icon: thread.archived ? <ArchiveX /> : <Archive />,
      onSelect: () => void run(() => onArchivedChange(thread, !thread.archived))
    });
  }

  if (onDelete) {
    items.push({
      id: "delete",
      label: "Delete",
      icon: <Trash />,
      danger: true,
      onSelect: () => {
        opensDialogRef.current = true;
        confirm({
          title: `Delete "${thread.title}"?`,
          description:
            "This deletes the chat for good. Archive it instead to keep it.",
          action: "Delete",
          onConfirm: async () => {
            await onDelete(thread);
            clearDraft(thread.id);
          }
        });
      }
    });
  }

  if (items.length === 0) return null;

  return (
    <ContextMenu
      size="sm"
      placement="bottom-end"
      open={open}
      onOpenChange={setOpen}
      onValueChange={(value: string) => {
        setOpen(false);
        items.find(item => item.id === value)?.onSelect();
      }}>
      <ContextMenu.Trigger asChild={true}>
        <IconButton label={`Options for ${thread.title}`} tooltip="Options">
          <DotsHorizontal />
        </IconButton>
      </ContextMenu.Trigger>
      <ContextMenu.Content
        onCloseAutoFocus={event => {
          if (opensDialogRef.current) {
            opensDialogRef.current = false;
            event.cancel();
          }
        }}>
        <ContextMenu.Content.ScrollView>
          {items.map(item => (
            <ContextMenu.Item
              key={item.id}
              value={item.id}
              theme={item.danger ? "danger" : undefined}>
              <ContextMenu.Item.Icon>
                {getThemedIcon(item.icon)}
              </ContextMenu.Item.Icon>
              <ContextMenu.Item.Text>{item.label}</ContextMenu.Item.Text>
            </ContextMenu.Item>
          ))}
        </ContextMenu.Content.ScrollView>
      </ContextMenu.Content>
    </ContextMenu>
  );
};

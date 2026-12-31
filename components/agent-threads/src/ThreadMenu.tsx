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
import { isWeb, View } from "@tamagui/core";
import { useGetThemedIcon } from "@tamagui/helpers-tamagui";
import type { ReactNode } from "react";
import { useRef, useState } from "react";
import { IconButton, useAgentThreads } from "./parts";
import type { AgentThread } from "./types";
import { getSnoozeOptions } from "./utils";

interface MenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  /** Whether it moves the focus, which then doesn't return to the button. */
  movesFocus?: boolean;
  onSelect: () => void;
}

/** An Options button, and its menu. */
export const OptionsMenu = ({
  label,
  items,
  open,
  onOpenChange
}: {
  /** The button's accessible name. */
  label: string;
  items: MenuItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  // Icons default to black; these follow the item's text color.
  const getThemedIcon = useGetThemedIcon({ size: 16, color: "currentColor" });
  const movesFocusRef = useRef(false);

  return (
    <ContextMenu
      size="sm"
      separator={false}
      placement="bottom-end"
      open={open}
      onOpenChange={onOpenChange}
      onValueChange={(value: string) => {
        onOpenChange(false);
        const item = items.find(({ id }) => id === value);
        movesFocusRef.current = Boolean(item?.movesFocus);
        item?.onSelect();
      }}>
      <ContextMenu.Trigger asChild={true}>
        <IconButton label={label} tooltip="Options">
          <DotsHorizontal />
        </IconButton>
      </ContextMenu.Trigger>
      <ContextMenu.Content
        onCloseAutoFocus={event => {
          if (movesFocusRef.current) {
            movesFocusRef.current = false;
            event.cancel();
          }
        }}>
        <ContextMenu.Content.ScrollView>
          {items.map(item => (
            <ContextMenu.Item
              key={item.id}
              value={item.id}
              theme={item.danger ? "danger" : undefined}>
              {item.icon ? (
                <ContextMenu.Item.Icon>
                  {getThemedIcon(item.icon)}
                </ContextMenu.Item.Icon>
              ) : null}
              <ContextMenu.Item.Text>{item.label}</ContextMenu.Item.Text>
            </ContextMenu.Item>
          ))}
        </ContextMenu.Content.ScrollView>
      </ContextMenu.Content>
    </ContextMenu>
  );
};

/** A thread's menu: pin, settle, snooze, fork, archive, your own and delete. */
export const ThreadMenu = ({
  thread,
  over
}: {
  thread: AgentThread;
  /**
   * The background of the `thread` group's row that the button floats over. It
   * then only shows while the row is hovered, it has focus or its menu is open.
   */
  over?: string;
}) => {
  const {
    props,
    now,
    run,
    confirm,
    clearDraft,
    open: openThread
  } = useAgentThreads();
  const [open, setOpen] = useState(false);
  const {
    onPinnedChange,
    onSettledChange,
    onSnooze,
    onFork,
    onArchivedChange,
    onDelete,
    menuOptions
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
      icon: <ForkRight variant="bold" />,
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

  for (const option of menuOptions?.(thread) ?? []) {
    items.push({
      ...option,
      // Its id can't be mistaken for one of those above.
      id: `custom-${option.id}`,
      onSelect: () => void run(option.onSelect)
    });
  }

  if (onDelete) {
    items.push({
      id: "delete",
      label: "Delete",
      icon: <Trash />,
      danger: true,
      // To the dialog.
      movesFocus: true,
      onSelect: () => {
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

  const menu = (
    <OptionsMenu
      label={`Options for ${thread.title}`}
      items={items}
      open={open}
      onOpenChange={setOpen}
    />
  );

  return over ? (
    <View
      // Touch screens can't hover, so there it sits beside the text instead.
      position={"absolute touchable:relative" as never}
      top="0 touchable:auto"
      bottom="0 touchable:auto"
      right={0}
      justifyContent="center"
      paddingHorizontal="md"
      borderRadius="md"
      backgroundColor={`${over}/70 touchable:transparent` as never}
      {...(isWeb && { backdropFilter: "blur(6px)" })}
      opacity={open ? 1 : "0 group-hover/thread:1 focus-within:1 touchable:1"}>
      {menu}
    </View>
  ) : (
    menu
  );
};

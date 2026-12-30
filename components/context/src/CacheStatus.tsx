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

import type { ButtonProps } from "@cyclone-ui/button";
import { Button } from "@cyclone-ui/button";
import { ContextMenu, getContextMenuSize } from "@cyclone-ui/context-menu";
import { ArchiveStack, FileExport, Fire } from "@cyclone-ui/icons";
import type { TamaguiElement } from "@tamagui/core";
import { useMedia, View } from "@tamagui/core";
import { forwardRef, useState, useSyncExternalStore } from "react";
import { ContextRow, formatUsd } from "./Context";

const MINUTE = 60_000;

/** The size of the button and its menu. */
const SIZE = "sm";

/** The remaining minutes below which the cache is about to go cold. */
const WARNING_MINUTES = 10;

const subscribeToClock = (onTick: () => void) => {
  const timer = setInterval(onTick, 1000);

  return () => clearInterval(timer);
};

/**
 * The minutes until a time, rounded up, so 0 means it has passed. `null`
 * without a valid time, and on the server, whose clock can differ.
 */
const useMinutesLeft = (until: Date | number | string | undefined) => {
  const time = until === undefined ? Number.NaN : new Date(until).getTime();

  return useSyncExternalStore(
    subscribeToClock,
    () =>
      Number.isNaN(time)
        ? null
        : Math.max(0, Math.ceil((time - Date.now()) / MINUTE)),
    () => null
  );
};

export type CacheStatusProps = Omit<
  ButtonProps,
  "children" | "tooltip" | "theme"
> & {
  /**
   * When the prompt cache goes cold: the end of the last turn plus the cache's
   * lifetime. Without it, nothing shows unless `processing` is set.
   */
  expiresAt?: Date | number | string;
  /** Whether a turn is in progress, which keeps the cache warm. */
  processing?: boolean;
  /**
   * What a new message costs once the cache is cold, in US dollars: the price
   * to write the whole conversation to the cache again.
   */
  rewarmCost?: number;
  /** The conversation's cost so far, in US dollars. Shown in the menu. */
  cost?: number;
  /** Shows Keep warm in the menu, which should send a small message. */
  onKeepWarm?: () => void;
  /** Shows Compact in the menu, which should summarize the conversation. */
  onCompact?: () => void;
  /**
   * Shows Handoff in the menu, which should write a summary to continue from
   * in a new conversation.
   */
  onHandoff?: () => void;
  /**
   * Leaves out "Cache warm" and "Cache cold", to save room. They stay in the
   * accessible name.
   */
  hideLabel?: boolean;
};

/**
 * Whether the conversation's prompt cache is still warm, to show beside a
 * `Context`. During a turn it reads "Cache warm". After it, the minutes left
 * count down, and pressing them opens a menu with the costs, Keep warm,
 * Compact and Handoff.
 * Once the cache is cold, a tooltip says what a new message costs.
 */
export const CacheStatus = forwardRef<TamaguiElement, CacheStatusProps>(
  (
    {
      expiresAt,
      processing = false,
      rewarmCost,
      cost,
      onKeepWarm,
      onCompact,
      onHandoff,
      hideLabel = false,
      ...props
    },
    forwardedRef
  ) => {
    const minutes = useMinutesLeft(expiresAt);
    const [open, setOpen] = useState(false);
    // Touch screens have no tooltips: there, a press shows the cost instead.
    const touchable = useMedia().touchable ?? false;

    if (!processing && minutes === null) return null;

    const cold = !processing && minutes === 0;
    const theme =
      processing || minutes === null || minutes >= WARNING_MINUTES
        ? "success"
        : cold
          ? "danger"
          : "warning";
    const label = processing
      ? "Cache warm"
      : cold
        ? "Cache cold"
        : `${minutes}m`;
    const coldMessage =
      rewarmCost === undefined
        ? "The cache is cold: a new message sends the whole conversation again"
        : `The cache is cold: a new message costs about ${formatUsd(rewarmCost)}`;

    const button = (
      <Button
        ref={forwardedRef}
        variant="ghost"
        size={SIZE}
        // As in `Context.Trigger`: it keeps its own size in a row.
        flexGrow={0}
        aria-label={
          processing
            ? label
            : cold
              ? `${label}. ${coldMessage}`
              : `Cache warm, ${label} left`
        }
        // Nothing to press during a turn.
        {...(processing && {
          render: "span",
          role: "img",
          pointerEvents: "none"
        })}
        {...props}
        // The text keeps its usual color while there is nothing to do.
        theme={theme === "success" ? undefined : theme}
        tooltip={cold ? coldMessage : undefined}>
        <View
          aria-hidden={true}
          // Above the button's hover background, like its text.
          zIndex="20"
          theme={theme}
          width={8}
          height={8}
          flexShrink={0}
          borderRadius={1000_000_000}
          backgroundColor="primary"
        />
        {hideLabel && (processing || cold) ? null : (
          <Button.Text fontVariant={["tabular-nums"]}>{label}</Button.Text>
        )}
      </Button>
    );

    if (processing || (cold && !touchable)) return button;

    const { itemFramePaddingHorizontal, itemPaddingHorizontal } =
      getContextMenuSize(SIZE);
    const actions = cold
      ? []
      : [
          { label: "Keep warm", Icon: Fire, onSelect: onKeepWarm },
          { label: "Compact", Icon: ArchiveStack, onSelect: onCompact },
          { label: "Handoff", Icon: FileExport, onSelect: onHandoff }
        ].filter(({ onSelect }) => onSelect);
    const hasActions = actions.length > 0;

    return (
      <ContextMenu
        size={SIZE}
        separator={false}
        placement="top-end"
        open={open}
        onOpenChange={setOpen}>
        <ContextMenu.Trigger asChild={true}>{button}</ContextMenu.Trigger>
        <ContextMenu.Content minWidth={240}>
          <View
            // Lines the costs up with the item's text.
            paddingHorizontal={
              itemFramePaddingHorizontal + itemPaddingHorizontal
            }
            paddingTop="md"
            paddingBottom={hasActions ? "xl" : "md"}
            gap="md"
            borderBottomWidth={hasActions ? 1 : 0}
            borderBottomColor="hairline">
            {cost === undefined ? null : (
              <ContextRow label="Current cost" value={formatUsd(cost)} />
            )}
            {rewarmCost === undefined ? null : (
              <ContextRow
                label={cold ? "Next message" : "Next message once cold"}
                value={formatUsd(rewarmCost)}
              />
            )}
          </View>
          {/* Without separators, the list's last highlight fills the bottom. */}
          <ContextMenu.Content.ScrollView>
            {actions.map(({ label: name, Icon, onSelect }) => (
              <ContextMenu.Item
                key={name}
                onPress={() => {
                  setOpen(false);
                  onSelect?.();
                }}>
                <ContextMenu.Item.Icon>
                  <Icon size={16} color="currentColor" />
                </ContextMenu.Item.Icon>
                <ContextMenu.Item.Label>{name}</ContextMenu.Item.Label>
              </ContextMenu.Item>
            ))}
          </ContextMenu.Content.ScrollView>
        </ContextMenu.Content>
      </ContextMenu>
    );
  }
);

CacheStatus.displayName = "CacheStatus";

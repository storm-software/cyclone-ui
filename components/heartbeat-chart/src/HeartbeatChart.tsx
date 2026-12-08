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

import { Badge } from "@cyclone-ui/badge";
import { BodyText } from "@cyclone-ui/body-text";
import { EyebrowText } from "@cyclone-ui/eyebrow-text";
import { Popover } from "@cyclone-ui/popover";
import type { ColorTokens, TamaguiElement, ViewProps } from "@tamagui/core";
import { View } from "@tamagui/core";
import type { ReactNode, RefObject } from "react";
import { memo, useCallback, useRef, useState } from "react";

/**
 * The health of one tick: `up`, `degraded` (slow or partly failing), `down`,
 * or `none` (no checks ran, such as before the monitor existed).
 */
export type HeartbeatStatus = "up" | "degraded" | "down" | "none";

export interface HeartbeatChartTick {
  status: HeartbeatStatus;
  /** When the tick happened, such as "Nov 14". It names the tick for screen readers. */
  label?: string;
  /** The card's headline, such as "Webhook delivery returned 502s". */
  title?: ReactNode;
  /** Details under the title, such as how long it lasted and where. */
  description?: ReactNode;
  /** A link or button under a divider, such as "Open incident INC-0214". */
  action?: ReactNode;
}

export interface HeartbeatChartProps extends Omit<ViewProps, "children"> {
  /** The ticks, oldest first. Each one is a bar. */
  data: HeartbeatChartTick[];
  /** The words for each status, in the card and the bars' accessible names. */
  statusLabels?: Partial<Record<HeartbeatStatus, string>>;
}

/**
 * Each status's bar: its `theme`, the `color` it fills with in that theme,
 * and the `ring` color around the bar whose card is open. Use it to draw a
 * matching legend.
 */
export const HEARTBEAT_STATUS_COLORS: Record<
  HeartbeatStatus,
  { color: ColorTokens; theme: string; ring: ColorTokens }
> = {
  up: { color: "primary", theme: "success", ring: "data-green-subtle" },
  degraded: { color: "primary", theme: "warning", ring: "data-yellow-subtle" },
  down: { color: "primary", theme: "danger", ring: "data-red-subtle" },
  none: { color: "subtle", theme: "base", ring: "data-neutral-emphasis" }
};

const STATUS_LABELS: Record<HeartbeatStatus, string> = {
  up: "Up",
  degraded: "Degraded",
  down: "Down",
  none: "No data"
};

// Every bar triggers the one popover; a scope lets them share it.
const SCOPE = "HeartbeatChart";

// Waits a moment so a pointer passing over the chart doesn't flash the card,
// and lingers so the pointer can cross the gap to it.
const HOVER = { delay: { open: 150, close: 100 } };

const FOCUSABLE = "a[href], button:not([disabled])";

const KEYS: Record<string, (index: number, last: number) => number> = {
  ArrowLeft: index => Math.max(index - 1, 0),
  ArrowRight: (index, last) => Math.min(index + 1, last),
  Home: () => 0,
  End: (_, last) => last
};

// Reading the flag clears it.
const take = (ref: RefObject<boolean>) => {
  const value = ref.current;
  ref.current = false;
  return value;
};

interface HeartbeatBarProps {
  tick: HeartbeatChartTick;
  index: number;
  name: string;
  tabbable: boolean;
  highlighted: boolean;
  onActivate: (index: number) => void;
  onPress: (index: number) => void;
}

// Memoized: hovering re-renders the chart, and only the bars whose state
// changed should follow.
const HeartbeatBar = memo(
  ({
    tick,
    index,
    name,
    tabbable,
    highlighted,
    onActivate,
    onPress
  }: HeartbeatBarProps) => {
    const { color, theme, ring } = HEARTBEAT_STATUS_COLORS[tick.status];

    return (
      <Popover.Trigger
        scope={SCOPE}
        // A press opens rather than toggles: hovering already opened it.
        disablePressTrigger={true}
        role="button"
        aria-label={name}
        aria-haspopup="dialog"
        tabIndex={tabbable ? 0 : -1}
        data-index={index}
        // The whole column is the target, gaps included, so the pointer
        // never falls between two bars.
        flex={1}
        minWidth={0}
        height="100%"
        alignItems="center"
        cursor="pointer"
        borderRadius="xs"
        outlineStyle="focus-visible:solid"
        outlineWidth="focus-visible:2px"
        outlineColor="focus-visible:primary-active"
        onMouseEnter={() => onActivate(index)}
        onFocus={() => onActivate(index)}
        onPress={() => onPress(index)}>
        <View
          theme={theme}
          width="60%"
          height="100%"
          borderRadius="xs"
          backgroundColor={color}
          {...(highlighted && {
            outlineStyle: "solid",
            outlineWidth: 2,
            outlineColor: ring
          })}
        />
      </Popover.Trigger>
    );
  }
);

HeartbeatBar.displayName = "HeartbeatBar";

/**
 * A row of bars, one per tick (such as a day), colored by the health of a
 * monitored service. Hovering, focusing or pressing a bar opens a card with
 * its details. The arrow keys, `Home` and `End` move between bars, and
 * `Enter` moves focus into the card. Name the chart with `aria-label`, such
 * as "API gateway, last 90 days".
 */
export const HeartbeatChart = ({
  data,
  statusLabels,
  ...props
}: HeartbeatChartProps) => {
  const labels = { ...STATUS_LABELS, ...statusLabels };
  const [open, setOpen] = useState(false);
  // The bar the card shows, and the one `Tab` reaches: the latest at first.
  const [active, setActive] = useState(data.length - 1);
  const rowRef = useRef<TamaguiElement>(null);
  const bodyRef = useRef<TamaguiElement>(null);
  // Whether this open moves focus into the card.
  const focusOnOpenRef = useRef(false);
  // Whether the reader moved into the card with the keyboard.
  const enteredRef = useRef(false);
  // `data` can shrink under it.
  const current = Math.min(active, data.length - 1);
  const tick = data[current];

  // Stable, so the memoized bars don't re-render.
  const openAt = useCallback(
    (index: number) => {
      setActive(index);
      setOpen(true);
    },
    [setOpen]
  );

  const focusBar = (index: number) =>
    (rowRef.current as HTMLElement | null)
      ?.querySelector<HTMLElement>(`[data-index="${index}"]`)
      ?.focus();

  return (
    <Popover
      scope={SCOPE}
      hoverable={HOVER}
      placement="bottom"
      offset={8}
      // A small card fits a phone.
      shouldAdapt={false}
      open={open}
      onOpenChange={setOpen}>
      <View
        ref={rowRef}
        role="group"
        flexDirection="row"
        height="8xl"
        onKeyDown={event => {
          const { key } = event.nativeEvent;
          const move = KEYS[key];
          if (move) {
            event.preventDefault();
            focusBar(move(current, data.length - 1));
          } else if (key === "Enter" || key === " ") {
            event.preventDefault();
            enteredRef.current = true;
            const body = bodyRef.current as HTMLElement | null;
            const target = body?.querySelector<HTMLElement>(FOCUSABLE);
            if (open && target) {
              target.focus();
            } else {
              focusOnOpenRef.current = true;
              setOpen(true);
            }
          }
        }}
        {...props}>
        {data.map((item, index) => (
          <HeartbeatBar
            // eslint-disable-next-line react/no-array-index-key -- A tick's place is its identity.
            key={index}
            tick={item}
            index={index}
            name={[item.label, labels[item.status]].filter(Boolean).join(": ")}
            tabbable={index === current}
            highlighted={open && index === current}
            onActivate={setActive}
            onPress={openAt}
          />
        ))}
      </View>
      <Popover.Content
        scope={SCOPE}
        padding={0}
        // Not a dialog that holds focus: hovering or focusing a bar leaves
        // focus there, and only `Enter` moves it in.
        trapFocus={false}
        onOpenAutoFocus={event => {
          if (!take(focusOnOpenRef)) event.cancel();
        }}
        // Return focus to the bar only if the reader moved into the card and
        // focus didn't move on to something else.
        onCloseAutoFocus={event => {
          const current = globalThis.document?.activeElement;
          const body = bodyRef.current as HTMLElement | null;
          if (
            !take(enteredRef) ||
            (current && current !== document.body && !body?.contains(current))
          ) {
            event.cancel();
          }
        }}>
        {tick && (
          <View ref={bodyRef} width={300} maxWidth="100%">
            <View padding="3xl" gap="2xl">
              <View flexDirection="row" alignItems="center" gap="3xl">
                <Badge
                  theme={HEARTBEAT_STATUS_COLORS[tick.status].theme}
                  pulse={true}
                  variant="dot"
                />

                <EyebrowText
                  theme={HEARTBEAT_STATUS_COLORS[tick.status].theme}
                  render="p"
                  color="primary"
                  fontFamily="code"
                  letterSpacing={1}>
                  {[labels[tick.status], tick.label]
                    .filter(Boolean)
                    .join(" · ")}
                </EyebrowText>
              </View>
              <View gap="md">
                {tick.title ? (
                  <BodyText color="emphasis" fontWeight="semibold">
                    {tick.title}
                  </BodyText>
                ) : null}
                {tick.description ? (
                  <BodyText size="sm" color="subtle">
                    {tick.description}
                  </BodyText>
                ) : null}
              </View>
            </View>
            {tick.action ? (
              <View
                // The action keeps its own width, so a link's focus ring
                // hugs its text.
                alignItems="flex-start"
                paddingHorizontal="3xl"
                paddingTop="xl"
                paddingBottom="2xl"
                borderTopWidth={1}
                borderColor="hairline">
                {tick.action}
              </View>
            ) : null}
          </View>
        )}
      </Popover.Content>
    </Popover>
  );
};

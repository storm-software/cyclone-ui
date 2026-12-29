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

// The `@tamagui/tailwind` variant of Progress.tsx, installed in its place by
// `cyclone-ui init --style tailwind`. Keep the exports in sync.

import { BodyText } from "@cyclone-ui/body-text";
import { Tooltip } from "@cyclone-ui/tooltip";
import type { ColorTokens, ThemeTokens, TransitionProp } from "@tamagui/core";
import { isWeb, useTheme } from "@tamagui/core";
import type { TailwindViewElement } from "@tamagui/tailwind";
import { styled, View } from "@tamagui/tailwind";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { forwardRef, useEffect, useRef, useState } from "react";

// The track heights of `@tamagui/progress`: the default is a quarter of the
// `10xl` size token, and the minimum width is 20 track heights.
const ProgressFrame = styled(
  View,
  "h-[11px] w-full min-w-[220px] overflow-hidden bg-hairline focus-visible:outline-[2px] focus-visible:outline-offset-[2px] focus-visible:outline-solid focus-visible:outline-primary-active",
  {
    displayName: "Progress",
    variants: {
      size: {
        xs: "h-[4px] min-w-[80px]",
        sm: "h-[6px] min-w-[120px]",
        md: "h-[9px] min-w-[180px]",
        lg: "h-[12px] min-w-[240px]",
        xl: "h-[16px] min-w-[320px]"
      },
      variant: {
        solid: "",
        dashed: "flex-row overflow-visible bg-transparent"
      }
    }
  }
);

export interface ProgressProps extends Omit<
  ComponentPropsWithoutRef<typeof ProgressFrame>,
  "children"
> {
  value?: number | null;
  max?: number;
  getValueLabel?: (value: number, max: number) => string;
  color?: ColorTokens | ThemeTokens;
  /**
   * `solid` fills a continuous bar. `dashed` splits the track into segments
   * that light up (with a brief scale pop) as the value increases.
   */
  variant?: "solid" | "dashed";
  /**
   * The number of dashed segments. By default, as many as fit the track's
   * width while keeping each segment a tall pill.
   */
  segments?: number;
  /**
   * Additional info about the progress, such as "32 of 80 files uploaded". It
   * shows in a `Tooltip` when the pointer hovers over the bar, or keyboard
   * focus lands on it (a tooltip makes the bar focusable). While it shows, the
   * fill takes the hovered shade of its color.
   */
  tooltip?: ReactNode;
  /**
   * Called when the `tooltip` opens or closes, such as to dim what is drawn
   * beside the bar.
   */
  onTooltipOpenChange?: (open: boolean) => void;
}

// The same value handling and ARIA output as `@tamagui/progress`.
const DEFAULT_MAX = 100;

const isValidNumber = (value: unknown): value is number =>
  typeof value === "number" && !Number.isNaN(value);

const defaultGetValueLabel = (value: number, max: number) =>
  `${Math.round((value / max) * 100)}%`;

// A dashed segment's pitch (segment + gap) and gap, as multiples of the
// track height, so segments stay tall pills at any width.
const SEGMENT_PITCH = 0.8;
const SEGMENT_GAP = 0.35;
const POP_DURATION = 150;

// When several segments fill in one update, they light one after another.
// Each update picks a step so its sweep takes at most `MAX_STAGGER` ms.
// Emptying is immediate.
const STAGGER = 40;
const MAX_STAGGER = 600;

const useStaggeredCount = (target: number) => {
  const [state, setState] = useState({ lit: target, target, step: STAGGER });
  if (state.target !== target) {
    setState({
      lit: Math.min(state.lit, target),
      target,
      step: Math.min(STAGGER, MAX_STAGGER / Math.max(1, target - state.lit))
    });
  }

  useEffect(() => {
    if (state.lit >= state.target) return;

    const timeout = setTimeout(
      () => setState(current => ({ ...current, lit: current.lit + 1 })),
      state.step
    );

    return () => clearTimeout(timeout);
  }, [state]);

  return Math.min(state.lit, target);
};

const fade: { transition: TransitionProp } = { transition: "150ms" };

const ProgressSegment = ({
  filled,
  color,
  height,
  style
}: {
  filled: boolean;
  color: ColorTokens | ThemeTokens;
  height: number;
  style?: { backgroundImage: string };
}) => {
  const [popping, setPopping] = useState(false);
  const wasFilledRef = useRef(filled);

  useEffect(() => {
    const filling = filled && !wasFilledRef.current;
    wasFilledRef.current = filled;
    if (!filling) return;

    setPopping(true);
    const timeout = setTimeout(() => setPopping(false), POP_DURATION);

    return () => {
      clearTimeout(timeout);
      setPopping(false);
    };
  }, [filled]);

  return (
    <View
      {...fade}
      style={style}
      className={`h-full flex-1 rounded-[${height}px] mx-[${(height * SEGMENT_GAP) / 2}px] bg-${filled ? color : "hairline"} ${popping ? "scale-[1.3]" : "scale-100"}`}
    />
  );
};

// `@tamagui/tailwind` leaves `transition` out of its props, but its runtime
// animates class changes with it like any Tamagui component. Only the slide
// animates: the indicator's width is a layout jump.
const slide: { transition: TransitionProp } = {
  transition: { transform: "bouncy" }
};

/** How long the pointer rests on the bar before its `tooltip` shows. */
const TOOLTIP_DELAY = { open: 200 };

/**
 * The fill while the `tooltip` is open: the color's `-hovered` shade or, for a
 * color without one (`data-*` and brand colors), a mix with the theme's ink,
 * which is brighter in dark mode and deeper in light mode. Native never opens
 * a tooltip, so this only needs to be CSS.
 */
const getHoveredColor = (
  color: string,
  theme: ReturnType<typeof useTheme>
): string =>
  theme[`${color}-hovered`]
    ? `var(--${color}-hovered)`
    : `color-mix(in oklab, ${theme[color] ? `var(--${color})` : color} 75%, var(--ink-active))`;

/**
 * Lays the hovered color over the fill. Not `background`: clearing that
 * shorthand also clears the `backgroundColor` the animation driver sets inline.
 */
const getHoveredFill = (color: string) => ({
  backgroundImage: `linear-gradient(${color}, ${color})`
});

export const Progress = forwardRef<TailwindViewElement, ProgressProps>(
  (
    {
      color = "primary",
      value: valueProp = 0,
      max: maxProp = DEFAULT_MAX,
      getValueLabel = defaultGetValueLabel,
      variant = "solid",
      segments,
      tooltip,
      onTooltipOpenChange,
      onLayout,
      ...props
    },
    forwardedRef
  ) => {
    const max = isValidNumber(maxProp) && maxProp > 0 ? maxProp : DEFAULT_MAX;
    const value =
      isValidNumber(valueProp) && valueProp >= 0 && valueProp <= max
        ? Math.round(valueProp)
        : null;
    const state =
      value === null ? "indeterminate" : value === max ? "complete" : "loading";
    const progressRatio = (value ?? 0) / max;
    // Native can't translate by a percentage, so it measures the track. The
    // dashed variant measures everywhere to fit its segments.
    const [tooltipOpen, setTooltipOpen] = useState(false);
    const hovered = Boolean(tooltip) && tooltipOpen;
    const theme = useTheme();
    const hoveredFill = hovered
      ? getHoveredFill(getHoveredColor(color, theme))
      : undefined;
    const [track, setTrack] = useState({ width: 0, height: 0 });
    const { width } = track;
    const dashed = variant === "dashed";
    const count = !dashed
      ? 0
      : segments
        ? Math.max(1, Math.round(segments))
        : track.height
          ? Math.max(
              1,
              Math.floor(track.width / (track.height * SEGMENT_PITCH))
            )
          : 0;
    const filled = useStaggeredCount(Math.round(progressRatio * count));

    // The indicator is twice the track's width so a bouncy slide can overshoot
    // without showing past the right edge. A translate percentage is of its own
    // width: -100% hides it, -50% fills the track.
    const x = isWeb
      ? `${-100 + progressRatio * 50}%`
      : `${Math.ceil(-width * (2 - progressRatio))}px`;

    const bar = (
      <ProgressFrame
        ref={forwardedRef}
        role="progressbar"
        aria-valuemax={max}
        aria-valuemin={0}
        aria-valuenow={value ?? undefined}
        aria-valuetext={value === null ? undefined : getValueLabel(value, max)}
        data-state={state}
        data-value={value ?? undefined}
        data-max={max}
        // A `tooltip` makes the bar focusable, so the keyboard can open it too.
        tabIndex={tooltip ? 0 : undefined}
        {...props}
        variant={variant}
        onLayout={event => {
          if (!isWeb || dashed) {
            const layout = event.nativeEvent.layout;
            setTrack({
              width: Math.round(layout.width),
              height: Math.round(layout.height)
            });
          }
          onLayout?.(event);
        }}>
        {dashed ? (
          Array.from({ length: count }, (_, index) => (
            <ProgressSegment
              key={index}
              filled={index < filled}
              color={color}
              height={track.height}
              style={index < filled ? hoveredFill : undefined}
            />
          ))
        ) : (
          <View
            data-state={state}
            data-value={value ?? undefined}
            data-max={max}
            {...((isWeb || width > 0) && slide)}
            style={hoveredFill}
            className={`h-full w-[200%] bg-${color} translate-x-[${x}] ${!isWeb && width === 0 ? "opacity-0" : ""}`}
          />
        )}
      </ProgressFrame>
    );

    if (!tooltip) {
      return bar;
    }

    return (
      <Tooltip
        delay={TOOLTIP_DELAY}
        open={tooltipOpen}
        onOpenChange={open => {
          setTooltipOpen(open);
          onTooltipOpenChange?.(open);
        }}
        placement="top">
        {/* The trigger marks its child `aria-expanded`, but the bar doesn't
            expand anything. */}
        <Tooltip.Trigger asChild={true} aria-expanded={undefined}>
          {bar}
        </Tooltip.Trigger>
        <Tooltip.Content>
          <View className="px-3xl py-2xl">
            {typeof tooltip === "string" ? (
              <BodyText color="emphasis">{tooltip}</BodyText>
            ) : (
              tooltip
            )}
          </View>
        </Tooltip.Content>
      </Tooltip>
    );
  }
);

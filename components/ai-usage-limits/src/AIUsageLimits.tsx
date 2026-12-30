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
import { EyebrowText } from "@cyclone-ui/eyebrow-text";
import type { BrandName } from "@cyclone-ui/helpers/brand-colors";
import { BRAND_COLORS } from "@cyclone-ui/helpers/brand-colors";
import { getBrandColor } from "@cyclone-ui/helpers/get-brand-color";
import type { IconProps } from "@cyclone-ui/icons";
import { Progress } from "@cyclone-ui/progress";
import { ToggleText } from "@cyclone-ui/toggle";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import { Tooltip, TooltipGroup } from "@cyclone-ui/tooltip";
import type { ColorTokens, ViewProps } from "@tamagui/core";
import { Text, useThemeName, View } from "@tamagui/core";
import type { ComponentType, ReactNode } from "react";
import { useEffect, useState } from "react";

export interface AIUsageLimit {
  /** What is metered, such as a model's tokens or the monthly spend. */
  label: string;
  /**
   * Shown before the label, such as the model's logo from `@cyclone-ui/icons`
   * (`Claude`, `Gemini`) or `Wallet` for a spend cap. A logo is painted in its
   * brand color, and so is the limit's meter.
   */
  icon?: ComponentType<IconProps>;
  /** How much of the limit this period has used. */
  used: number;
  /** The period's cap. Leave it out for usage without a cap. */
  limit?: number;
  /** When the period's usage resets. */
  resetsAt?: Date | string | number;
  /**
   * When the period began, such as seven days before `resetsAt` for a weekly
   * limit. With `resetsAt` it gives the period's length, which `pace` needs.
   */
  startsAt?: Date | string | number;
  /**
   * Usage in earlier periods, oldest first, drawn as bars beside a provider's
   * first limit.
   */
  history?: number[];
  /**
   * How `used` and `limit` are formatted, such as
   * `{ style: "currency", currency: "USD" }` for a spend cap. Grouped digits
   * by default, compact (`12.4M`) from 100,000.
   */
  format?: Intl.NumberFormatOptions;
}

export interface AIUsageProvider {
  /** The provider's name, which labels its tab. Unique. */
  name: string;
  /**
   * The provider's logo, such as `Anthropic` or `OpenAI` from
   * `@cyclone-ui/icons`, shown in its tab and, in its brand color, before its
   * name. Its brand color also paints the meters of limits without a logo of
   * their own.
   */
  icon?: ComponentType<IconProps>;
  /** Shown after the name under the title, such as `Team plan`. */
  plan?: string;
  /**
   * The provider's limits, such as one per model and a spend cap. The first
   * is featured with a large count.
   */
  /**
   * When the provider was last used. Shows how long ago that was under its
   * title: `Seen 3 hours 50 minutes ago`.
   */
  lastSeenAt?: Date | string | number;
  limits: AIUsageLimit[];
}

export interface AIUsageLimitsProps extends Omit<ViewProps, "children"> {
  /** One tab per provider, when there is more than one. */
  providers: AIUsageProvider[];
  /** Text displayed above the providers' title. */
  eyebrow?: string;
  /** Shown beside the providers' title, such as a Details link. */
  action?: ReactNode;
  /** Shown under the providers' limits, such as an upgrade prompt. */
  footer?: ReactNode;
  /**
   * Shows the time left in each limit's period (`Resets in 1d 2h 24m`) and
   * whether its usage is over, under or on pace for it: on pace is about half
   * the limit halfway through the period. The meter shows the share expected by
   * now as a paler bar, under the used part or, once usage has reached that
   * share, on top of it, with a tooltip of its own. Applies to limits with a `limit`, a
   * `startsAt` and a `resetsAt`.
   *
   * @defaultValue false
   */
  pace?: boolean;
}

const resetDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric"
});

// The icons are decorative: the label beside them names the same thing.
const LabelIcon = ({
  icon: Icon,
  size = 14,
  brandColor
}: {
  icon: ComponentType<IconProps>;
  size?: number;
  brandColor?: boolean;
}) => (
  <Icon
    aria-hidden={true}
    size={size}
    color="currentColor"
    brandColor={brandColor}
    animated={false}
    variant="filled"
  />
);

// An optional icon before a label: a logo in its brand color, others in the
// label's color.
const Label = ({
  icon,
  size,
  color,
  fontWeight = "medium",
  children
}: {
  icon?: ComponentType<IconProps>;
  size: "xs" | "sm" | "md" | "lg" | "xl";
  fontWeight?: "normal" | "medium" | "semibold" | "bold";
  color: ColorTokens;
  children: ReactNode;
}) => (
  <View
    flexDirection="row"
    alignItems="center"
    gap="xl"
    flexShrink={1}
    minWidth={0}>
    {icon && (
      <Text display="flex" color={color}>
        <LabelIcon
          icon={icon}
          brandColor={true}
          size={
            size === "sm"
              ? 20
              : size === "md"
                ? 24
                : size === "lg"
                  ? 28
                  : size === "xl"
                    ? 32
                    : 16
          }
        />
      </Text>
    )}
    <BodyText
      size={size}
      color={color}
      numberOfLines={1}
      fontWeight={fontWeight}>
      {children}
    </BodyText>
  </View>
);

const getFormatter = ({ used, limit, format }: AIUsageLimit) =>
  new Intl.NumberFormat(
    "en-US",
    format ??
      (Math.max(used, limit ?? 0) >= 100_000
        ? { notation: "compact", maximumFractionDigits: 1 }
        : undefined)
  );

// The meters' tooltips give amounts in full: `1,842,000`, not `1.8M`.
const getExactFormatter = ({ format }: AIUsageLimit) =>
  new Intl.NumberFormat("en-US", format ?? { maximumFractionDigits: 1 });

// `1,842,000 of 2,000,000 used, 158,000 left`
const getUsageTooltip = (limit: AIUsageLimit, max: number) => {
  const format = getExactFormatter(limit);
  const left = max - limit.used;

  return `${format.format(limit.used)} of ${format.format(max)} used, ${format.format(Math.abs(left))} ${left < 0 ? "over the limit" : "left"}`;
};

// The brand color of the first icon that is a logo from `@cyclone-ui/icons`, or
// the theme's primary color without one.
const useMeterColor = (
  ...icons: (ComponentType<IconProps> | undefined)[]
): ColorTokens => {
  const theme = useThemeName();
  const brand = icons
    .map(icon => icon?.displayName)
    .find((name): name is BrandName => !!name && name in BRAND_COLORS);

  return brand ? getBrandColor(brand, { theme }) : "primary";
};

// Warns from 90% of a limit and turns red past it.
const getTheme = (ratio: number) =>
  ratio >= 1 ? "danger" : ratio >= 0.9 ? "warning" : undefined;

// A cap of 0 or less counts as none.
const getMax = ({ limit }: AIUsageLimit) =>
  limit != null && limit > 0 ? limit : undefined;

// `1d 2h 24m`, `2h 5m` or `26m`: the units that aren't zero.
const formatRemaining = (milliseconds: number) => {
  const minutes = Math.floor(milliseconds / 60_000);

  return (
    [
      [Math.floor(minutes / 1440), "d"],
      [Math.floor(minutes / 60) % 24, "h"],
      [minutes % 60, "m"]
    ]
      .filter(([value]) => value)
      .map(([value, unit]) => `${value}${unit}`)
      .join(" ") || "<1m"
  );
};

// `3 hours 50 minutes ago`: the largest unit that isn't zero and the one below
// it. A date ahead of the clock is `just now`.
const formatLastSeen = (milliseconds: number) => {
  const minutes = Math.floor(milliseconds / 60_000);
  const units: [number, string][] = [
    [Math.floor(minutes / 1440), "day"],
    [Math.floor(minutes / 60) % 24, "hour"],
    [minutes % 60, "minute"]
  ];
  const first = units.findIndex(([value]) => value > 0);
  if (first === -1) {
    return "just now";
  }

  return `${units
    .slice(first, first + 2)
    .filter(([value]) => value > 0)
    .map(([value, unit]) => `${value} ${unit}${value === 1 ? "" : "s"}`)
    .join(" ")} ago`;
};

const PACE_LABELS = { over: "Over pace", under: "Under pace", on: "On pace" };

// ponytail: "around" is a fixed 5 points of the limit; make it a prop if a
// consumer needs another tolerance.
const PACE_TOLERANCE = 0.05;

// How a limit's usage compares, at `now`, to spending it evenly over its
// period. Nothing for a limit without a cap or a period, or whose period is
// over.
const getPace = (limit: AIUsageLimit, now: number) => {
  const max = getMax(limit);
  if (!max || limit.startsAt == null || limit.resetsAt == null) {
    return undefined;
  }

  const start = new Date(limit.startsAt).getTime();
  const end = new Date(limit.resetsAt).getTime();
  // Also false for a date that doesn't parse.
  if (!(end > start && now < end)) {
    return undefined;
  }

  const expected = Math.max((now - start) / (end - start), 0);
  const difference = limit.used / max - expected;

  return {
    remaining: end - now,
    expected,
    status:
      Math.abs(difference) <= PACE_TOLERANCE
        ? ("on" as const)
        : difference > 0
          ? ("over" as const)
          : ("under" as const)
  };
};

// The time, by the minute: the times shown have minutes at most. Only what
// `pace` and `lastSeenAt` show calls it, so the clock runs only for them.
const useNow = () => {
  // ponytail: the server's clock can be a minute behind the client's at
  // hydration; take `now` as a prop if that mismatch shows up.
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60_000);

    return () => clearInterval(interval);
  }, []);

  return now;
};

const LastSeen = ({ date }: { date: Date | string | number }) => {
  const elapsed = Math.max(useNow() - new Date(date).getTime(), 0);

  // A date that doesn't parse shows nothing.
  return Number.isNaN(elapsed) ? null : (
    <BodyText size="xxs" color="subtle" fontVariant={["tabular-nums"]}>
      {`Seen ${formatLastSeen(elapsed)}`}
    </BodyText>
  );
};

// The same as the `Progress` tooltip's.
const TOOLTIP_DELAY = { open: 200 };

// The meters are 4 to 6px tall, so the pointer also reaches them this far above
// and below. The focus ring is drawn inside this margin, flush with the
// section's ends.
const HOVER_MARGIN = 4;
const FOCUS_RING_OFFSET = "focus-visible:-2px";

// How much of the track's color covers a bar: the pace bar is always paler than
// the used part. While either one's tooltip shows, that one gets stronger and
// the other is dimmed.
const PACE_COVER = { rest: 0.4, open: 0.15, dimmed: 0.7 };
const USED_COVER = { rest: 0, dimmed: 0.45 };
// How much of the theme's strongest ink covers the used part while its tooltip
// shows, like the hovered fill of a `Progress` with a tooltip.
const USED_HIGHLIGHT = 0.25;

// `1,200,000 expected by now, 642,000 over pace`
const getPaceTooltip = (
  limit: AIUsageLimit,
  max: number,
  { expected, status }: NonNullable<ReturnType<typeof getPace>>
) => {
  const format = getExactFormatter(limit);
  // From the whole percentage that the text under the meter shows.
  const amount = (Math.round(expected * 100) / 100) * max;
  const difference = format.format(Math.abs(limit.used - amount));

  return `${format.format(amount)} expected by now, ${status === "on" ? "on pace" : `${difference} ${status} pace`}`;
};

type MeterSection = "used" | "pace" | "left";

// A section of the meter that shows, from `start` to `end` (0 to 1), with a
// tooltip anchored to it. Without a `label` only the pointer reaches it.
const SectionTooltip = ({
  start,
  end,
  label,
  tooltip,
  open,
  onOpenChange
}: {
  start: number;
  end: number;
  label?: string;
  tooltip: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) =>
  end > start && (
    <Tooltip
      delay={TOOLTIP_DELAY}
      open={open}
      onOpenChange={onOpenChange}
      placement="top">
      {/* The trigger marks its child `aria-expanded`, but the section doesn't
          expand anything. */}
      <Tooltip.Trigger asChild={true} aria-expanded={undefined}>
        <View
          {...(label
            ? { role: "img", "aria-label": label, tabIndex: 0 }
            : { "aria-hidden": true })}
          position="absolute"
          zIndex={2}
          top={-HOVER_MARGIN}
          bottom={-HOVER_MARGIN}
          left={`${start * 100}%`}
          width={`${(end - start) * 100}%`}
          outlineColor="focus-visible:primary-active"
          outlineOffset={FOCUS_RING_OFFSET}
          outlineStyle="focus-visible:solid"
          outlineWidth="focus-visible:2px"
        />
      </Tooltip.Trigger>
      <Tooltip.Content>
        <View paddingVertical="2xl" paddingHorizontal="3xl">
          <BodyText color="emphasis">{tooltip}</BodyText>
        </View>
      </Tooltip.Content>
    </Tooltip>
  );

interface MeterSectionsProps {
  limit: AIUsageLimit;
  max: number;
  /** The pace bar's color. */
  color: ColorTokens;
}

// What is drawn on a meter's `Progress`: a tooltip for each section and, with
// `pace`, the share of the limit expected by now. That is a paler bar under the
// used part, or over it once usage has reached that share. The text under the
// meter says the same.
const MeterSections = ({
  limit,
  max,
  color,
  pace
}: MeterSectionsProps & { pace?: ReturnType<typeof getPace> }) => {
  const [open, setOpen] = useState<MeterSection>();
  const getOpenProps = (section: MeterSection) => ({
    open: open === section,
    onOpenChange: (next: boolean) =>
      setOpen(current =>
        next ? section : current === section ? undefined : current
      )
  });

  const used = Math.min(Math.max(limit.used / max, 0), 1);
  const expected = pace?.expected ?? 0;
  const under = used < expected;
  // The used part that shows: all of it, or what is past the pace bar.
  const usedStart = under ? 0 : expected;
  const usageTooltip = getUsageTooltip(limit, max);
  const usageLabel = `${limit.label} usage`;

  return (
    <>
      {expected > 0 && (
        // Backed by the track's color, so it is as pale over the used part.
        <View
          aria-hidden={true}
          position="absolute"
          zIndex={under ? 0 : 1}
          top={0}
          bottom={0}
          left={0}
          width={`${expected * 100}%`}
          backgroundColor={color}>
          <View
            flex={1}
            backgroundColor="emphasis"
            transition="150ms"
            opacity={
              open === "pace"
                ? PACE_COVER.open
                : open === "used"
                  ? PACE_COVER.dimmed
                  : PACE_COVER.rest
            }
          />
        </View>
      )}
      <View
        aria-hidden={true}
        position="absolute"
        zIndex={1}
        top={0}
        bottom={0}
        left={`${usedStart * 100}%`}
        width={`${(used - usedStart) * 100}%`}>
        <View
          position="absolute"
          inset={0}
          backgroundColor="sunken"
          transition="150ms"
          opacity={open === "pace" ? USED_COVER.dimmed : USED_COVER.rest}
        />
        <View
          position="absolute"
          inset={0}
          backgroundColor="ink-active"
          transition="150ms"
          opacity={open === "used" ? USED_HIGHLIGHT : 0}
        />
      </View>
      <SectionTooltip
        start={usedStart}
        end={used}
        label={usageLabel}
        tooltip={usageTooltip}
        {...getOpenProps("used")}
      />
      {pace && (
        <SectionTooltip
          start={under ? used : 0}
          end={expected}
          label={`${limit.label} pace`}
          tooltip={getPaceTooltip(limit, max, pace)}
          {...getOpenProps("pace")}
        />
      )}
      {/* The keyboard gets the same text from the used part, if that shows. */}
      <SectionTooltip
        start={Math.max(used, expected)}
        end={1}
        label={used > usedStart ? undefined : usageLabel}
        tooltip={usageTooltip}
        {...getOpenProps("left")}
      />
    </>
  );
};

const PacedMeterSections = (props: MeterSectionsProps) => (
  <MeterSections {...props} pace={getPace(props.limit, useNow())} />
);

// The time left in a limit's period and how its usage compares to it, or
// `children` for a limit that has no pace.
const Pace = ({
  limit,
  children
}: {
  limit: AIUsageLimit;
  children?: ReactNode;
}) => {
  const pace = getPace(limit, useNow());
  if (!pace) {
    return children;
  }

  const theme = pace.status === "over" ? "warning" : undefined;

  return (
    <>
      <BodyText size="xxs" color="subtle" fontVariant={["tabular-nums"]}>
        {`Resets in ${formatRemaining(pace.remaining)}`}
      </BodyText>
      <BodyText
        size="xxs"
        fontWeight="medium"
        theme={theme}
        color={theme ? "primary" : "emphasis"}
        fontVariant={["tabular-nums"]}>
        {`${PACE_LABELS[pace.status]} (${Math.round(pace.expected * 100)}% expected)`}
      </BodyText>
    </>
  );
};

const Meter = ({
  limit,
  max,
  size,
  providerIcon,
  pace
}: {
  limit: AIUsageLimit;
  max: number;
  size: "xs" | "sm";
  providerIcon?: ComponentType<IconProps>;
  pace?: boolean;
}) => {
  const brandColor = useMeterColor(limit.icon, providerIcon);
  const theme = getTheme(limit.used / max);
  const Sections = pace ? PacedMeterSections : MeterSections;

  return (
    // The track is drawn here, so the pace bar fits between it and the used
    // part when it isn't on top. `zIndex` keeps the layers inside the meter.
    <View
      position="relative"
      zIndex={0}
      theme={theme}
      backgroundColor="hairline">
      <Progress
        position="relative"
        zIndex={1}
        backgroundColor="transparent"
        // Over the limit stays full: an out-of-range value is indeterminate.
        value={Math.min(limit.used, max)}
        max={max}
        size={size}
        color={theme ? "primary" : brandColor}
        aria-label={`${limit.label} used`}
      />
      {/* Moving to the next section shows its tooltip without the delay. */}
      <TooltipGroup delay={TOOLTIP_DELAY}>
        <Sections limit={limit} max={max} color={brandColor} />
      </TooltipGroup>
    </View>
  );
};

const Sparkline = ({
  values,
  color = "emphasis"
}: {
  values: number[];
  color?: ColorTokens;
}) => {
  const max = Math.max(...values, 1);

  return (
    <View
      aria-hidden={true}
      flexDirection="row"
      alignItems="flex-end"
      gap="md"
      height={28}
      flexShrink={0}>
      {values.map((value, index) => (
        <View
          // eslint-disable-next-line react/no-array-index-key -- Periods have no ids.
          key={index}
          width={4}
          minHeight={2}
          height={`${(value / max) * 100}%`}
          borderRadius={1}
          backgroundColor={index === values.length - 1 ? color : "hairline"}
        />
      ))}
    </View>
  );
};

const FeaturedLimit = ({
  brandColor,
  limit,
  providerIcon,
  pace
}: {
  brandColor: ColorTokens;
  limit: AIUsageLimit;
  providerIcon?: ComponentType<IconProps>;
  pace?: boolean;
}) => {
  const format = getFormatter(limit);
  const max = getMax(limit);
  const ratio = max ? limit.used / max : 0;
  const theme = getTheme(ratio);

  const resets = limit.resetsAt != null && (
    <BodyText size="xxs" color="subtle">
      {`Resets ${resetDate.format(new Date(limit.resetsAt))}`}
    </BodyText>
  );

  return (
    <View gap="2xl" padding="4xl">
      <View
        flexDirection="row"
        alignItems="flex-end"
        justifyContent="space-between"
        gap="3xl">
        <View gap="sm" minWidth={0}>
          <Label
            icon={limit.icon}
            size="xs"
            fontWeight="semibold"
            color={brandColor}>
            {limit.label}
          </Label>
          <View flexDirection="row" alignItems="baseline" gap="lg">
            <BodyText
              size="2xl"
              color="emphasis"
              fontVariant={["tabular-nums"]}>
              {format.format(limit.used)}
            </BodyText>
            <BodyText size="xxs" color="subtle" fontVariant={["tabular-nums"]}>
              {max ? `/ ${format.format(max)}` : "Unlimited"}
            </BodyText>
          </View>
        </View>
        {limit.history && limit.history.length > 0 && (
          <Sparkline values={limit.history} color={brandColor} />
        )}
      </View>
      {max !== undefined && (
        <Meter
          limit={limit}
          max={max}
          size="sm"
          providerIcon={providerIcon}
          pace={pace}
        />
      )}
      {(max !== undefined || limit.resetsAt != null) && (
        <View flexDirection="row" flexWrap="wrap" columnGap="2xl">
          {max !== undefined && (
            <BodyText
              size="xxs"
              theme={theme}
              color={theme ? "primary" : "subtle"}
              fontVariant={["tabular-nums"]}>
              {`${Math.round(ratio * 100)}% used`}
            </BodyText>
          )}
          {pace ? <Pace limit={limit}>{resets}</Pace> : resets}
        </View>
      )}
    </View>
  );
};

const LimitRow = ({
  limit,
  providerIcon,
  pace
}: {
  limit: AIUsageLimit;
  providerIcon?: ComponentType<IconProps>;
  pace?: boolean;
}) => {
  const format = getFormatter(limit);
  const max = getMax(limit);

  return (
    <View gap="lg">
      <View
        flexDirection="row"
        // Not `baseline`: an icon before the label would set the label's.
        alignItems="center"
        justifyContent="space-between"
        gap="2xl">
        <Label icon={limit.icon} size="xs" color="emphasis">
          {limit.label}
        </Label>
        <BodyText
          size="xxs"
          color="subtle"
          flexShrink={0}
          fontVariant={["tabular-nums"]}>
          <BodyText
            render="span"
            size="xxs"
            color="ink"
            fontWeight="medium"
            fontVariant={["tabular-nums"]}>
            {format.format(limit.used)}
          </BodyText>
          {max ? ` / ${format.format(max)}` : " · Unlimited"}
        </BodyText>
      </View>
      {max !== undefined && (
        <Meter
          limit={limit}
          max={max}
          size="xs"
          providerIcon={providerIcon}
          pace={pace}
        />
      )}
      {pace && (
        <View flexDirection="row" flexWrap="wrap" columnGap="2xl">
          <Pace limit={limit} />
        </View>
      )}
    </View>
  );
};

/**
 * A compact card of plan limits and usage across AI providers and models:
 * the first limit large, with a usage history, percentage and reset date,
 * and the others as rows with a meter. Meters use the brand color of the
 * limit's or provider's logo, and turn amber from 90% of a limit and red past
 * it. Several providers get tabs.
 */
export function AIUsageLimits({
  providers,
  eyebrow,
  action,
  footer,
  pace,
  ...props
}: AIUsageLimitsProps) {
  const [selected, setSelected] = useState(providers[0]?.name);
  const provider =
    providers.find(item => item.name === selected) ?? providers[0];
  const [featured, ...rest] = provider?.limits ?? [];
  const brandColor = useMeterColor(provider?.icon);

  return (
    <View gap="2xl" {...props}>
      <View
        flexDirection="row"
        alignItems="flex-end"
        justifyContent="space-between"
        gap="xl">
        <View gap="md" minWidth={0}>
          {eyebrow && <EyebrowText color="subtle">{eyebrow}</EyebrowText>}
          {provider && (
            <Label
              icon={provider.icon}
              size="xl"
              fontWeight="medium"
              color="emphasis">
              {[provider.name, provider.plan].filter(Boolean).join(" · ")}
            </Label>
          )}
          {provider?.lastSeenAt != null && (
            <LastSeen date={provider.lastSeenAt} />
          )}
        </View>
        {action}
      </View>
      {providers.length > 1 && (
        <ToggleGroup
          aria-label="Provider"
          size="sm"
          allowEmpty={false}
          alignSelf="flex-start"
          value={provider?.name}
          onValueChange={value => setSelected(value as string)}>
          {providers.map(item => (
            <ToggleGroup.Item key={item.name} value={item.name}>
              {(pressed: boolean) => (
                <View flexDirection="row" alignItems="center" gap="lg">
                  {item.icon && (
                    // The label's text, so the icon takes its colors.
                    <ToggleText textSize="sm" active={pressed} display="flex">
                      <LabelIcon icon={item.icon} />
                    </ToggleText>
                  )}
                  <ToggleText textSize="sm" active={pressed}>
                    {item.name}
                  </ToggleText>
                </View>
              )}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup>
      )}
      {featured && (
        <View
          backgroundColor="surface"
          borderWidth={1}
          borderColor="hairline"
          borderRadius="container"
          overflow="hidden">
          <FeaturedLimit
            brandColor={brandColor}
            limit={featured}
            providerIcon={provider?.icon}
            pace={pace}
          />
          {rest.length > 0 && (
            <View
              gap="4xl"
              padding="4xl"
              borderTopWidth={1}
              borderColor="hairline">
              {rest.map(limit => (
                <LimitRow
                  key={limit.label}
                  limit={limit}
                  providerIcon={provider?.icon}
                  pace={pace}
                />
              ))}
            </View>
          )}
          {footer != null && (
            <View
              paddingHorizontal="4xl"
              paddingVertical="3xl"
              borderTopWidth={1}
              borderColor="hairline">
              {footer}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

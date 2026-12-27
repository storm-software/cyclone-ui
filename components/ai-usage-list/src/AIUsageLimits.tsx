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
import type { IconProps } from "@cyclone-ui/icons";
import { Progress } from "@cyclone-ui/progress";
import { ToggleText } from "@cyclone-ui/toggle";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import type { ViewProps } from "@tamagui/core";
import { Text, View } from "@tamagui/core";
import type { ComponentType, ReactNode } from "react";
import { useEffect, useState } from "react";

export interface AIUsageLimit {
  /** What is metered, such as a model's tokens or the monthly spend. */
  label: string;
  /**
   * Shown before the label, such as the model's logo from `@cyclone-ui/icons`
   * (`Claude`, `Gemini`) or `Wallet` for a spend cap. A logo is painted in its
   * brand color.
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
   * `@cyclone-ui/icons`, shown in its brand color in its tab and before its name.
   */
  icon?: ComponentType<IconProps>;
  /** Shown after the name under the title, such as `Team plan`. */
  plan?: string;
  /**
   * The provider's limits, such as one per model and a spend cap. The first
   * is featured with a large count.
   */
  limits: AIUsageLimit[];
}

export interface AIUsageLimitsProps extends Omit<ViewProps, "children"> {
  /** One tab per provider, when there is more than one. */
  providers: AIUsageProvider[];
  /** @defaultValue "Plan usage" */
  title?: string;
  /** Shown beside the title, such as a Details link. */
  action?: ReactNode;
  /** Shown under the limits, such as an upgrade prompt. */
  footer?: ReactNode;
  /**
   * Shows the time left in each limit's period (`Resets in 1d 2h 24m`) and
   * whether its usage is over, under or on pace for it: on pace is about half
   * the limit halfway through the period. Applies to limits with a `limit`, a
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
  size = 14
}: {
  icon: ComponentType<IconProps>;
  size?: number;
}) => (
  <Icon
    aria-hidden={true}
    size={size}
    color="currentColor"
    brandColor={true}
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
  children
}: {
  icon?: ComponentType<IconProps>;
  size: "xs" | "sm" | "md" | "lg";
  color: "ink" | "subtle" | "emphasis";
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
          size={
            size === "sm" ? 20 : size === "md" ? 24 : size === "lg" ? 28 : 16
          }
        />
      </Text>
    )}
    <BodyText size={size} color={color} numberOfLines={1}>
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

// The time, by the minute: the time left shows minutes at most. Only what
// `pace` shows calls it, so the clock starts when `pace` turns on.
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

// A tick over a meter at the share of the limit expected by now. The text
// under the meter says the same.
const PaceTick = ({ limit }: { limit: AIUsageLimit }) => {
  const pace = getPace(limit, useNow());

  return pace ? (
    <View
      aria-hidden={true}
      position="absolute"
      // Taller than the bar, so it shows over the filled part too.
      top={-3}
      bottom={-3}
      left={`${pace.expected * 100}%`}
      width={2}
      marginLeft={-1}
      borderRadius={1}
      backgroundColor="emphasis"
    />
  ) : null;
};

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
        theme={theme}
        color={theme ? "primary" : "subtle"}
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
  pace
}: {
  limit: AIUsageLimit;
  max: number;
  size: "xs" | "sm";
  pace?: boolean;
}) => (
  <View position="relative">
    <Progress
      // Over the limit stays full: an out-of-range value is indeterminate.
      value={Math.min(limit.used, max)}
      max={max}
      size={size}
      theme={getTheme(limit.used / max)}
      aria-label={`${limit.label} used`}
    />
    {pace && <PaceTick limit={limit} />}
  </View>
);

const Sparkline = ({ values }: { values: number[] }) => {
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
          backgroundColor={index === values.length - 1 ? "subtle" : "hairline"}
        />
      ))}
    </View>
  );
};

const FeaturedLimit = ({
  limit,
  pace
}: {
  limit: AIUsageLimit;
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
          <Label icon={limit.icon} size="xs" color="subtle">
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
          <Sparkline values={limit.history} />
        )}
      </View>
      {max !== undefined && (
        <Meter limit={limit} max={max} size="sm" pace={pace} />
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

const LimitRow = ({ limit, pace }: { limit: AIUsageLimit; pace?: boolean }) => {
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
        <Label icon={limit.icon} size="xs" color="ink">
          {limit.label}
        </Label>
        <BodyText
          size="xxs"
          color="subtle"
          flexShrink={0}
          fontVariant={["tabular-nums"]}>
          {max
            ? `${format.format(limit.used)} / ${format.format(max)}`
            : `${format.format(limit.used)} · Unlimited`}
        </BodyText>
      </View>
      {max !== undefined && (
        <Meter limit={limit} max={max} size="xs" pace={pace} />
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
 * and the others as rows with a meter. Meters turn amber from 90% of a limit
 * and red past it. Several providers get tabs.
 */
export function AIUsageLimits({
  providers,
  title = "Plan Usage",
  action,
  footer,
  pace,
  ...props
}: AIUsageLimitsProps) {
  const [selected, setSelected] = useState(providers[0]?.name);
  const provider =
    providers.find(item => item.name === selected) ?? providers[0];
  const [featured, ...rest] = provider?.limits ?? [];

  return (
    <View gap="3xl" {...props}>
      <View
        flexDirection="row"
        alignItems="flex-end"
        justifyContent="space-between"
        gap="2xl">
        <View gap="md" minWidth={0}>
          <EyebrowText render="h2" size="xs" color="subtle">
            {title}
          </EyebrowText>
          {provider && (
            <Label icon={provider.icon} size="lg" color="emphasis">
              {[provider.name, provider.plan].filter(Boolean).join(" · ")}
            </Label>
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
          borderWidth={1}
          borderColor="hairline"
          borderRadius="container"
          overflow="hidden">
          <FeaturedLimit limit={featured} pace={pace} />
          {rest.length > 0 && (
            <View
              gap="4xl"
              padding="4xl"
              borderTopWidth={1}
              borderColor="hairline">
              {rest.map(limit => (
                <LimitRow key={limit.label} limit={limit} pace={pace} />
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

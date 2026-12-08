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

import { AreaChart } from "@cyclone-ui/area-chart";
import { Badge } from "@cyclone-ui/badge";
import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { ArrowOutward, Update } from "@cyclone-ui/icons";
import type { SystemStatusService } from "@cyclone-ui/system-status";
import { SystemStatus } from "@cyclone-ui/system-status";
import { ToggleText } from "@cyclone-ui/toggle";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import type { ColorTokens, ViewProps } from "@tamagui/core";
import { View } from "@tamagui/core";
import { useControllableState } from "@tamagui/use-controllable-state";
import type { ReactNode } from "react";
import { useEffect, useId, useState } from "react";

type DateInput = Date | string | number;

// A stable empty default, so the props' identity doesn't change each render.
const NONE: never[] = [];

export interface SystemMonitorMetric {
  /** What it measures, such as "Error rate". */
  label: string;
  /** The current value, formatted, such as "0.43%". */
  value: string;
  /** The change from the previous period, in percent, such as 8.1 or -1.3. */
  change?: number;
  /** A line under the value, such as "vs previous day: 0.42%". */
  comparison?: string;
}

export interface SystemMonitorChart {
  /** Such as "Request throughput". */
  title: string;
  /** A headline figure, such as the window's total. */
  total?: string;
  /** What the figure is, such as "total, last 24h". */
  caption?: string;
  /** The points, oldest first, with their axis labels. */
  data: { label: string; value: number }[];
}

export type SystemMonitorIncidentSeverity = "critical" | "major" | "minor";

export interface SystemMonitorIncident {
  id: string;
  title: string;
  severity: SystemMonitorIncidentSeverity;
  /** The service it hit, such as "payments-edge". */
  service?: string;
  /** When it started. */
  date: DateInput;
  description?: string;
  /** Where the incident's page is. The whole entry links to it. */
  href: string;
}

export interface SystemMonitorProps extends Omit<ViewProps, "children"> {
  /** @defaultValue "Platform health" */
  title?: string;
  description?: ReactNode;
  /** Shows a pulsing Live mark beside the title. */
  live?: boolean;
  /** The windows to pick from, such as `["1h", "24h", "7d"]`. */
  ranges?: string[];
  /** The picked window. Makes it controlled; pass `onRangeChange` too. */
  range?: string;
  /** The window picked at first when uncontrolled. Defaults to the first. */
  defaultRange?: string;
  /** Called with the window picked, to load its metrics and chart. */
  onRangeChange?: (range: string) => void;
  /** Adds a Refresh button. */
  onRefresh?: () => void;
  /** Headline metrics, such as requests, error rate and latency. */
  metrics?: SystemMonitorMetric[];
  /** A chart of one series over the window, such as throughput. */
  chart?: SystemMonitorChart;
  /** Recent incidents, newest first. Each links to its page. */
  incidents?: SystemMonitorIncident[];
  /** The services, shown in a `SystemStatus` below. */
  services?: SystemStatusService[];
  /**
   * Fills the page edge to edge: drops the outer border and rounded corners,
   * for a full-screen layout.
   *
   * @defaultValue false
   */
  fullScreen?: boolean;
}

const SEVERITIES: Record<
  SystemMonitorIncidentSeverity,
  { label: string; theme: string; color: ColorTokens }
> = {
  critical: { label: "Critical", theme: "danger", color: "primary" },
  major: { label: "Major", theme: "warning", color: "primary" },
  minor: { label: "Minor", theme: "base", color: "subtle" }
};

// Pulls the dot into the flow: a `Badge` without children would center it on
// the root's corner.
const LIVE_DOT_SLOT_PROPS = {
  badge: { position: "relative", top: 0, right: 0, x: 0, y: 0 }
} as const;

/** A 24-hour time, with the date in front when it isn't on `now`'s day. */
const formatTime = (date: Date, now: Date) => {
  const time = date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });

  return date.toDateString() === now.toDateString()
    ? time
    : `${date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric"
      })}, ${time}`;
};

/** A time that ticks each minute, so a dashboard left open stays current. */
const useNow = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);

    return () => clearInterval(id);
  }, []);

  return now;
};

const Change = ({ change }: { change: number }) => (
  <View flexDirection="row" alignItems="center" gap="sm">
    <View
      role="img"
      aria-label={change < 0 ? "Down" : "Up"}
      display="flex"
      rotate={change < 0 ? "90deg" : "0deg"}>
      <ArrowOutward
        aria-hidden={true}
        size={12}
        color="subtle"
        animated={false}
      />
    </View>
    <BodyText
      render="span"
      size="xs"
      color="ink"
      fontFamily="code"
      fontWeight="normal"
      lineHeight={1.6}>
      {Math.abs(change)}%
    </BodyText>
  </View>
);

const Metric = ({ metric }: { metric: SystemMonitorMetric }) => (
  <View
    role="listitem"
    flexGrow={1}
    // One row on wide screens, two columns on tablets, stacked on phones.
    flexBasis="zero max-md:40% max-sm:100%"
    gap="md"
    paddingHorizontal="3xl"
    paddingVertical="3xl"
    backgroundColor="canvas">
    <BodyText size="sm" color="ink">
      {metric.label}
    </BodyText>
    <View flexDirection="row" alignItems="center" gap="xl">
      <BodyText
        size="xl"
        color="emphasis"
        fontFamily="code"
        fontWeight="normal"
        lineHeight={1.4}>
        {metric.value}
      </BodyText>
      {metric.change === undefined ? null : <Change change={metric.change} />}
    </View>
    {metric.comparison ? (
      <BodyText size="xs" color="subtle">
        {metric.comparison}
      </BodyText>
    ) : null}
  </View>
);

const Incident = ({
  incident,
  now
}: {
  incident: SystemMonitorIncident;
  now: Date;
}) => {
  const id = useId();
  const severity = SEVERITIES[incident.severity];
  const date = new Date(incident.date);

  return (
    <View role="listitem" borderTopWidth={1} borderColor="hairline">
      <View
        render="a"
        {...({ href: incident.href } as object)}
        // Named by the title and severity; the rest describes it.
        aria-labelledby={`${id}-title ${id}-severity`}
        aria-describedby={`${id}-meta${incident.description ? ` ${id}-description` : ""}`}
        gap="md"
        paddingHorizontal="3xl"
        paddingVertical="2xl"
        textDecorationLine="none"
        cursor="pointer"
        backgroundColor="transparent hover:floating-hovered"
        outlineStyle="solid"
        outlineColor="primary"
        outlineOffset={-2}
        outlineWidth="0px focus-visible:2px">
        <View
          flexDirection="row"
          flexWrap="wrap"
          alignItems="center"
          columnGap="xl">
          <BodyText
            id={`${id}-title`}
            render="span"
            color="emphasis"
            fontWeight="medium">
            {incident.title}
          </BodyText>
          <BodyText
            id={`${id}-severity`}
            render="span"
            theme={severity.theme}
            size="sm"
            color={severity.color}>
            {severity.label}
          </BodyText>
        </View>
        <View
          id={`${id}-meta`}
          flexDirection="row"
          flexWrap="wrap"
          columnGap="2xl">
          {incident.service ? (
            <BodyText
              render="span"
              size="sm"
              color="subtle"
              fontFamily="code"
              fontWeight="normal"
              lineHeight={1.6}>
              {incident.service}
            </BodyText>
          ) : null}
          <BodyText
            render="time"
            {...({ dateTime: date.toISOString() } as object)}
            size="sm"
            color="subtle"
            fontFamily="code"
            fontWeight="normal"
            lineHeight={1.6}>
            {formatTime(date, now)}
          </BodyText>
        </View>
        {incident.description ? (
          <BodyText id={`${id}-description`} size="sm" color="ink">
            {incident.description}
          </BodyText>
        ) : null}
      </View>
    </View>
  );
};

/**
 * A system health dashboard: a header with a Live mark, a choice of window
 * (such as 1h, 24h and 7d) and a Refresh button, headline metrics with their
 * change from the previous period, a chart of one series (such as request
 * throughput) beside recent incident activity, where each incident links to
 * its page, and a `SystemStatus` of every service's uptime below.
 */
export const SystemMonitor = ({
  title = "Platform health",
  description,
  live = false,
  ranges = NONE,
  range: rangeProp,
  defaultRange,
  onRangeChange,
  onRefresh,
  metrics = NONE,
  chart,
  incidents = NONE,
  services,
  fullScreen = false,
  ...props
}: SystemMonitorProps) => {
  const now = useNow();
  const [range, setRange] = useControllableState<string>({
    prop: rangeProp,
    defaultProp: defaultRange ?? ranges[0] ?? "",
    onChange: onRangeChange
  });

  return (
    <View gap={fullScreen ? 0 : "5xl"} {...props}>
      <View
        borderRadius={fullScreen ? 0 : "container"}
        borderWidth={fullScreen ? 0 : 1}
        borderColor="hairline"
        backgroundColor="elevated"
        overflow="hidden"
        paddingBottom="lg">
        <View
          render="header"
          flexDirection="row max-sm:column"
          alignItems="flex-start max-sm:stretch"
          justifyContent="space-between"
          gap="3xl"
          paddingHorizontal="5xl"
          paddingTop="4xl"
          paddingBottom="3xl">
          <View gap="xs" minWidth={0} flexShrink={1}>
            <View flexDirection="row" alignItems="center" gap="2xl">
              <BodyText
                render="h2"
                size="lg"
                color="emphasis"
                fontWeight="medium">
                {title}
              </BodyText>
              {live ? (
                <View flexDirection="row" alignItems="center" gap="lg">
                  <Badge
                    variant="dot"
                    color="success"
                    pulse={true}
                    slotProps={LIVE_DOT_SLOT_PROPS}
                  />
                  <BodyText render="span" size="sm" color="ink">
                    Live
                  </BodyText>
                </View>
              ) : null}
            </View>
            {description ? (
              <BodyText size="sm" color="subtle">
                {description}
              </BodyText>
            ) : null}
          </View>
          <View flexDirection="row" alignItems="center" gap="lg" flexShrink={0}>
            {ranges.length > 1 ? (
              <ToggleGroup
                aria-label="Window"
                size="sm"
                variant="elevated"
                borderless={true}
                allowEmpty={false}
                value={range}
                onValueChange={value => setRange(value as string)}>
                {ranges.map(item => (
                  <ToggleGroup.Item key={item} value={item}>
                    {(pressed: boolean) => (
                      <ToggleText textSize="sm" active={pressed}>
                        {item}
                      </ToggleText>
                    )}
                  </ToggleGroup.Item>
                ))}
              </ToggleGroup>
            ) : null}
            {onRefresh ? (
              <Button
                variant="outlined"
                size="sm"
                circular={true}
                flexGrow={0}
                tooltip="Refresh"
                aria-label="Refresh"
                onPress={onRefresh}>
                <Button.Icon>
                  <Update />
                </Button.Icon>
              </Button>
            ) : null}
          </View>
        </View>
        {metrics.length > 0 ? (
          <View
            role="list"
            aria-label="Metrics"
            flexDirection="row"
            flexWrap="wrap"
            // The gaps show the hairline behind the tiles as dividers.
            gap={1}
            marginHorizontal="lg"
            marginBottom="lg"
            borderRadius="card"
            borderWidth={1}
            borderColor="hairline"
            backgroundColor="hairline"
            overflow="hidden">
            {metrics.map(metric => (
              <Metric key={metric.label} metric={metric} />
            ))}
          </View>
        ) : null}
        {chart || incidents.length > 0 ? (
          <View
            flexDirection="row max-md:column"
            gap={1}
            marginHorizontal="lg"
            borderRadius="card"
            borderWidth={1}
            borderColor="hairline"
            backgroundColor="hairline"
            overflow="hidden">
            {chart ? (
              <View
                render="section"
                flexGrow={1}
                flexShrink={1}
                flexBasis="zero max-md:auto"
                minWidth={0}
                gap="2xl"
                padding="3xl"
                backgroundColor="canvas">
                <View
                  flexDirection="row"
                  justifyContent="space-between"
                  gap="3xl">
                  <View gap="xs">
                    <BodyText
                      render="h3"
                      size="sm"
                      color="emphasis"
                      fontWeight="medium">
                      {chart.title}
                    </BodyText>
                    {chart.total ? (
                      <BodyText
                        size="xl"
                        color="emphasis"
                        fontFamily="code"
                        fontWeight="normal"
                        lineHeight={1.4}>
                        {chart.total}
                      </BodyText>
                    ) : null}
                  </View>
                  {chart.caption ? (
                    <BodyText size="sm" color="subtle">
                      {chart.caption}
                    </BodyText>
                  ) : null}
                </View>
                <AreaChart
                  data={chart.data}
                  config={{
                    value: { label: chart.title, colors: ["emphasis"] }
                  }}
                  height="300px max-sm:200px"
                  aria-label={chart.title}>
                  <AreaChart.Grid />
                  <AreaChart.XAxis dataKey="label" />
                  <AreaChart.Tooltip />
                  <AreaChart.Area
                    dataKey="value"
                    variant="gradient"
                    strokeVariant="solid"
                    strokeWidth={2}
                  />
                </AreaChart>
              </View>
            ) : null}
            {incidents.length > 0 ? (
              <View
                render="section"
                width={chart ? "360px max-md:auto" : "100%"}
                backgroundColor="canvas">
                <BodyText
                  render="h3"
                  size="sm"
                  color="emphasis"
                  fontWeight="medium"
                  padding="3xl">
                  Incident activity
                </BodyText>
                <View role="list" aria-label="Incident activity">
                  {incidents.map(incident => (
                    <Incident key={incident.id} incident={incident} now={now} />
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
      {services ? (
        <SystemStatus
          services={services}
          fullScreen={fullScreen}
          // One surface, split by a hairline instead of the gap.
          {...(fullScreen && { borderTopWidth: 1 })}
        />
      ) : null}
    </View>
  );
};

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
import type {
  HeartbeatChartTick,
  HeartbeatStatus
} from "@cyclone-ui/heartbeat-chart";
import {
  HEARTBEAT_STATUS_COLORS,
  HeartbeatChart
} from "@cyclone-ui/heartbeat-chart";
import { ChevronRight } from "@cyclone-ui/icons";
import { Link } from "@cyclone-ui/link";
import { ToggleText } from "@cyclone-ui/toggle";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import type { ViewProps } from "@tamagui/core";
import { Text, View } from "@tamagui/core";
import { useId, useState } from "react";
import type { SystemStatusLevel } from "./utils";
import { formatUptime, getSystemStatusLevel, getUptime } from "./utils";

/** The incident a tick is part of. */
export interface SystemStatusIncident {
  /** Its reference, such as "INC-2841", shown as the link's text. */
  id: string;
  href: string;
}

export interface SystemStatusTick extends Omit<HeartbeatChartTick, "action"> {
  /**
   * How much of the tick the service was up, as a percentage. Defaults to
   * 100, or 0 for a `down` tick.
   */
  uptime?: number;
  /** Links the tick's card, and its line in the expanded service, to it. */
  incident?: SystemStatusIncident;
}

export interface SystemStatusService {
  id: string;
  name: string;
  /** A line beside the name, such as its host. */
  description?: string;
  /** One tick per day, oldest first, ending today. */
  data: SystemStatusTick[];
}

export interface SystemStatusProps extends Omit<ViewProps, "children"> {
  services: SystemStatusService[];
  /**
   * The history windows to pick from, in days. The largest shows first.
   *
   * @defaultValue [30, 60, 90]
   */
  ranges?: number[];
  /** Replaces the headline worked out from each service's latest tick. */
  title?: string;
  /**
   * Fills the page edge to edge: drops the outer border and rounded corners,
   * for a full-screen layout.
   *
   * @defaultValue false
   */
  fullScreen?: boolean;
}

const STATUS_LABELS: Record<HeartbeatStatus, string> = {
  up: "Operational",
  degraded: "Degraded",
  down: "Outage",
  none: "No data"
};

const LEVELS: Record<
  SystemStatusLevel,
  { title: string; status: HeartbeatStatus }
> = {
  operational: { title: "All systems operational", status: "up" },
  degraded: { title: "Degraded performance", status: "degraded" },
  "partial-outage": { title: "Partial outage", status: "down" },
  "major-outage": { title: "Major outage", status: "down" },
  unknown: { title: "No status data", status: "none" }
};

const RANGES = [30, 60, 90];

const LEGEND: HeartbeatStatus[] = ["up", "degraded", "down"];

const Swatch = ({
  status,
  size
}: {
  status: HeartbeatStatus;
  size: number;
}) => (
  <View
    theme={HEARTBEAT_STATUS_COLORS[status].theme}
    width={size}
    height={size}
    borderRadius="xs"
    backgroundColor={HEARTBEAT_STATUS_COLORS[status].color}
  />
);

const toChartTick = ({
  incident,
  uptime: _uptime,
  ...tick
}: SystemStatusTick): HeartbeatChartTick => ({
  ...tick,
  action: incident ? (
    <Link href={incident.href} size="sm">
      Open incident {incident.id} →
    </Link>
  ) : undefined
});

interface RowProps {
  service: SystemStatusService;
  range: number;
}

const Row = ({ service, range }: RowProps) => {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const recent = service.data.slice(-range);
  // Short histories start with empty days, so every row's bars line up.
  const ticks: SystemStatusTick[] = [
    ...Array.from({ length: range - recent.length }, (): SystemStatusTick => ({
      status: "none"
    })),
    ...recent
  ];
  const uptime = getUptime(recent);
  const incidents = recent
    .filter(tick => tick.status === "degraded" || tick.status === "down")
    .reverse();

  return (
    <View
      role="listitem"
      gap="lg"
      paddingHorizontal="2xl"
      paddingVertical="2xl"
      borderTopWidth={1}
      borderColor="hairline"
      marginTop={-1}>
      <View
        render="button"
        {...({ type: "button" } as object)}
        aria-expanded={expanded}
        aria-controls={expanded ? `${id}-incidents` : undefined}
        flexDirection="row"
        alignItems="center"
        gap="xl"
        paddingVertical="sm"
        paddingHorizontal="xl"
        cursor="pointer"
        borderWidth={0}
        borderRadius="trigger"
        backgroundColor="transparent hover:floating-hovered"
        outlineStyle="solid"
        outlineColor="primary"
        outlineWidth="0px focus-visible:2px"
        onPress={() => setExpanded(open => !open)}>
        <Text display="flex" color="subtle">
          {/* Android ignores a rotation on a `Text`, so a `View` in it turns. */}
          <View rotate={expanded ? "90deg" : "0deg"} transition="150ms">
            <ChevronRight
              aria-hidden={true}
              size={16}
              color="currentColor"
              animated={false}
            />
          </View>
        </Text>
        <BodyText
          render="span"
          color="emphasis"
          fontWeight="medium"
          numberOfLines={1}>
          {service.name}
        </BodyText>
        {service.description ? (
          <BodyText
            render="span"
            size="sm"
            color="subtle"
            fontFamily="code"
            fontWeight="normal"
            lineHeight={1.6}
            numberOfLines={1}
            flexShrink={1}
            display="flex max-sm:none">
            {service.description}
          </BodyText>
        ) : null}
        <BodyText
          render="span"
          size="sm"
          color="subtle"
          marginLeft="auto"
          flexShrink={0}
          fontVariant={["tabular-nums"]}>
          {uptime === undefined ? "No data" : `${formatUptime(uptime)} uptime`}
        </BodyText>
      </View>
      <HeartbeatChart
        data={ticks.map(toChartTick)}
        statusLabels={STATUS_LABELS}
        aria-label={`${service.name}, last ${range} days`}
      />
      {expanded ? (
        <View id={`${id}-incidents`} paddingTop="lg">
          {incidents.length === 0 ? (
            <BodyText size="sm" color="subtle" paddingHorizontal="sm">
              No incidents in the last {range} days.
            </BodyText>
          ) : (
            <View role="list" aria-label={`${service.name} incidents`} gap="lg">
              {incidents.map((tick, index) => (
                <View
                  // eslint-disable-next-line react/no-array-index-key -- Ticks have no id.
                  key={index}
                  role="listitem"
                  flexDirection="row"
                  alignItems="baseline"
                  gap="3xl"
                  paddingHorizontal="sm">
                  <BodyText
                    size="sm"
                    color="subtle"
                    fontFamily="code"
                    fontWeight="normal"
                    lineHeight={1.6}
                    minWidth={64}
                    flexShrink={0}
                    numberOfLines={1}>
                    {tick.label}
                  </BodyText>
                  <View flex={1} minWidth={0}>
                    <BodyText size="sm" color="ink">
                      {tick.title ?? STATUS_LABELS[tick.status]}
                    </BodyText>
                    {tick.description ? (
                      <BodyText size="xs" color="subtle">
                        {tick.description}
                      </BodyText>
                    ) : null}
                  </View>
                  {tick.incident ? (
                    <Link
                      href={tick.incident.href}
                      size="sm"
                      fontFamily="code"
                      fontWeight="normal"
                      flexShrink={0}
                      aria-label={`Incident ${tick.incident.id}`}>
                      {tick.incident.id}
                    </Link>
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
};

/**
 * A status page for a system's services: a headline for their health right
 * now (such as "All systems operational") with the average uptime, a choice
 * of history window (30, 60 or 90 days), and a row per service with its
 * uptime and a `HeartbeatChart` of its days. A day's card links to its
 * incident, and pressing a service lists its degraded and down days with
 * their incident links.
 */
export const SystemStatus = ({
  services,
  ranges = RANGES,
  title,
  fullScreen = false,
  ...props
}: SystemStatusProps) => {
  // Without ranges to pick from, the longest history shows.
  const [range, setRange] = useState(() =>
    Math.max(
      ...(ranges.length > 0
        ? ranges
        : services.map(service => service.data.length)),
      1
    )
  );
  const level =
    LEVELS[
      getSystemStatusLevel(
        services.map(service => service.data.at(-1)?.status ?? "none")
      )
    ];
  const uptimes = services
    .map(service => getUptime(service.data.slice(-range)))
    .filter(value => value !== undefined);
  const average =
    uptimes.length > 0
      ? uptimes.reduce((sum, value) => sum + value, 0) / uptimes.length
      : undefined;

  return (
    <View
      flexDirection="column"
      borderRadius={fullScreen ? 0 : "container"}
      borderWidth={fullScreen ? 0 : 1}
      borderColor="hairline"
      backgroundColor="elevated"
      overflow="hidden"
      {...props}>
      <View
        render="header"
        flexDirection="row"
        flexWrap="wrap"
        alignItems="flex-start"
        justifyContent="space-between"
        gap="3xl"
        paddingHorizontal="5xl"
        paddingTop="4xl"
        paddingBottom="3xl">
        <View gap="xs" flexShrink={1} minWidth={0}>
          <View flexDirection="row" alignItems="center" gap="xl">
            <Swatch status={level.status} size={10} />
            <BodyText
              render="h2"
              size="lg"
              color="emphasis"
              fontWeight="medium">
              {title ?? level.title}
            </BodyText>
          </View>
          {average === undefined ? null : (
            <BodyText size="sm" color="subtle">
              {formatUptime(average, 3)} average uptime over {range} days
            </BodyText>
          )}
        </View>
        {ranges.length > 1 ? (
          <ToggleGroup
            aria-label="History"
            size="sm"
            allowEmpty={false}
            flexShrink={0}
            value={String(range)}
            onValueChange={value => setRange(Number(value))}>
            {ranges.map(days => (
              <ToggleGroup.Item
                key={days}
                value={String(days)}
                aria-label={`${days} days`}>
                {(pressed: boolean) => (
                  <ToggleText textSize="sm" active={pressed}>
                    {days}d
                  </ToggleText>
                )}
              </ToggleGroup.Item>
            ))}
          </ToggleGroup>
        ) : null}
      </View>
      <View
        role="list"
        aria-label="Services"
        marginHorizontal="lg"
        borderRadius="card"
        borderWidth={1}
        borderColor="hairline"
        backgroundColor="canvas"
        overflow="hidden">
        {services.map(service => (
          <Row key={service.id} service={service} range={range} />
        ))}
      </View>
      <View
        render="footer"
        flexDirection="row"
        flexWrap="wrap"
        alignItems="center"
        justifyContent="space-between"
        rowGap="lg"
        columnGap="4xl"
        paddingHorizontal="5xl"
        paddingVertical="3xl">
        <BodyText size="sm" color="subtle" display="flex max-sm:none">
          {range} days ago
        </BodyText>
        <View
          role="list"
          aria-label="Legend"
          flexDirection="row"
          flexWrap="wrap"
          columnGap="4xl"
          rowGap="sm">
          {LEGEND.map(status => (
            <View
              key={status}
              role="listitem"
              flexDirection="row"
              alignItems="center"
              gap="lg">
              <Swatch status={status} size={8} />
              <BodyText size="sm" color="subtle">
                {STATUS_LABELS[status]}
              </BodyText>
            </View>
          ))}
        </View>
        <BodyText size="sm" color="subtle" display="flex max-sm:none">
          Today
        </BodyText>
      </View>
    </View>
  );
};

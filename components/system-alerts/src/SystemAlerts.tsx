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
import { Button } from "@cyclone-ui/button";
import { Empty } from "@cyclone-ui/empty";
import { BellOff, ChevronRight, Confirm, Dot } from "@cyclone-ui/icons";
import { Link } from "@cyclone-ui/link";
import { SearchInput } from "@cyclone-ui/search-input";
import { ToggleText } from "@cyclone-ui/toggle";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import type { ColorTokens, ViewProps } from "@tamagui/core";
import { Text, View } from "@tamagui/core";
import type { ReactNode } from "react";
import { useEffect, useId, useState } from "react";
import {
  formatAlertDuration,
  formatAlertTime,
  isAlertBreach,
  matchesAlertQuery
} from "./utils";

type DateInput = Date | string | number;

export type SystemAlertSeverity = "critical" | "warning" | "info";

/**
 * `firing` breaks its rule now, `pending` breaks it but not yet for the
 * rule's full duration, and `resolved` no longer breaks it.
 */
export type SystemAlertState = "firing" | "pending" | "resolved";

/** The incident an alert is attached to. */
export interface SystemAlertIncident {
  /** Its reference, such as "INC-2841", shown as the link's text. */
  id: string;
  href: string;
}

export interface SystemAlert {
  id: string;
  /** The rule's name, such as "Checkout p99 above budget". */
  title: string;
  severity: SystemAlertSeverity;
  state: SystemAlertState;
  /** The service it watches, such as "payments-edge". */
  service: string;
  /** The rule, such as `p99 latency > 8s for 5m`. */
  condition?: string;
  /** The latest value, formatted, such as "11.4s". */
  value?: string;
  /** When it started pending or firing. Shows how long it has. */
  since: DateInput;
  /** When it resolved, shown in place of the duration. */
  resolvedAt?: DateInput;
  /** Until when its notifications are silenced. */
  silencedUntil?: DateInput;
  /** Shown when the alert is expanded, such as the runbook's first step. */
  description?: ReactNode;
  /** The latest samples, oldest first, drawn as small bars. */
  history?: number[];
  /** Colors the samples that cross it in the severity's color. */
  threshold?: number;
  /**
   * Whether a sample crosses `threshold` by going above it or below it.
   *
   * @defaultValue "above"
   */
  thresholdDirection?: "above" | "below";
  /** Links the alert to its incident. */
  incident?: SystemAlertIncident;
}

export interface SystemAlertsProps extends Omit<ViewProps, "children"> {
  /** The alerts, in the order to list them. */
  alerts: SystemAlert[];
  /** @defaultValue "Alerts" */
  title?: string;
  /** How often the rules run, such as "30s", shown under the title. */
  evaluationInterval?: string;
  /** Adds a Mark resolved button to expanded pending and firing alerts. */
  onResolve?: (alert: SystemAlert) => void;
  /**
   * Adds a Silence button to expanded pending and firing alerts that aren't
   * silenced yet.
   */
  onSilence?: (alert: SystemAlert) => void;
  /**
   * How long `onSilence` silences an alert for, shown on its button.
   *
   * @defaultValue "2h"
   */
  silenceDuration?: string;
  /** Adds a Silence firing button to the header. */
  onSilenceAll?: () => void;
  /**
   * Fills the page edge to edge: drops the outer border and rounded corners,
   * for a full-screen layout.
   *
   * @defaultValue false
   */
  fullScreen?: boolean;
}

type AlertFilter = "all" | SystemAlertState;

const FILTERS: { value: AlertFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "firing", label: "Firing" },
  { value: "pending", label: "Pending" },
  { value: "resolved", label: "Resolved" }
];

interface Tone {
  label: string;
  theme: string;
  color: ColorTokens;
}

const SEVERITIES: Record<SystemAlertSeverity, Tone> = {
  critical: { label: "Critical", theme: "danger", color: "primary" },
  warning: { label: "Warning", theme: "warning", color: "primary" },
  info: { label: "Info", theme: "info", color: "primary" }
};

const isSilenced = (alert: SystemAlert, now: Date) =>
  alert.silencedUntil !== undefined &&
  new Date(alert.silencedUntil).getTime() > now.getTime();

/** A time that ticks each minute, so durations stay current. */
const useNow = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);

    return () => clearInterval(id);
  }, []);

  return now;
};

/** The latest samples as bars, scaled between the lowest and highest. */
const Sparkline = ({ alert }: { alert: SystemAlert }) => {
  const history = alert.history ?? [];
  const { threshold } = alert;
  const bounds = threshold === undefined ? history : [...history, threshold];
  const low = Math.min(...bounds);
  // All samples equal: draw them at the floor rather than divide by zero.
  const range = Math.max(Math.max(...bounds) - low, Number.EPSILON);
  const { theme } = SEVERITIES[alert.severity];

  return (
    <View
      aria-hidden={true}
      display="flex max-sm:none"
      flexDirection="row"
      alignItems="flex-end"
      gap={2}
      height={24}
      flexShrink={0}>
      {history.map((value, index) => {
        const breach =
          alert.state !== "resolved" &&
          isAlertBreach(value, threshold, alert.thresholdDirection);

        return (
          <View
            // eslint-disable-next-line react/no-array-index-key -- A sample's place is its identity.
            key={index}
            theme={breach ? theme : undefined}
            width={3}
            height={`${15 + ((value - low) / range) * 85}%`}
            borderRadius={1}
            backgroundColor={breach ? "primary" : "data-neutral-subtle"}
          />
        );
      })}
    </View>
  );
};

interface RowProps {
  alert: SystemAlert;
  now: Date;
  expanded: boolean;
  onToggle: () => void;
  onResolve?: (alert: SystemAlert) => void;
  onSilence?: (alert: SystemAlert) => void;
  silenceDuration: string;
}

const Row = ({
  alert,
  now,
  expanded,
  onToggle,
  onResolve,
  onSilence,
  silenceDuration
}: RowProps) => {
  const id = useId();
  const tone = SEVERITIES[alert.severity];
  const silenced = isSilenced(alert, now);
  const open = alert.state !== "resolved";
  const resolve = open ? onResolve : undefined;
  const silence = open && !silenced ? onSilence : undefined;
  const expandable =
    Boolean(alert.description) ||
    resolve !== undefined ||
    silence !== undefined;

  return (
    <View
      role="listitem"
      borderTopWidth={1}
      borderColor="hairline"
      // The first row sits on the list's top edge.
      marginTop={-1}>
      <View
        position="relative"
        isolation="isolate"
        flexDirection="row"
        alignItems="center"
        gap="2xl"
        paddingLeft="2xl"
        paddingRight="4xl"
        paddingVertical="2xl">
        {/* Covers the row so all of it toggles, under the content; only the
            incident link takes the pointer above it. */}
        {expandable ? (
          <View
            render="button"
            {...({ type: "button" } as object)}
            aria-expanded={expanded}
            aria-controls={expanded ? `${id}-details` : undefined}
            aria-labelledby={`${id}-title ${id}-severity`}
            position="absolute"
            top={0}
            left={0}
            right={0}
            bottom={0}
            zIndex={-1}
            cursor="pointer"
            borderWidth={0}
            backgroundColor="transparent hover:floating-hovered"
            outlineStyle="solid"
            outlineColor="primary"
            outlineOffset={-2}
            outlineWidth="0px focus-visible:2px"
            onPress={onToggle}
          />
        ) : null}
        <Text
          display="flex"
          color="subtle"
          pointerEvents="none"
          opacity={expandable ? 1 : 0}>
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
        <View flex={1} minWidth={0} gap="xs" pointerEvents="none">
          <View
            flexDirection="row"
            flexWrap="wrap"
            alignItems="center"
            columnGap="xl">
            <BodyText id={`${id}-title`} color="emphasis" fontWeight="medium">
              {alert.title}
            </BodyText>
            <Dot variant="filled" animated={false} size={16} color="subtle" />
            <BodyText
              id={`${id}-severity`}
              render="span"
              theme={tone.theme}
              size="sm"
              fontWeight="medium"
              color={tone.color}>
              {tone.label}
            </BodyText>
            {silenced ? (
              <View
                role="img"
                aria-label={`Silenced until ${formatAlertTime(new Date(alert.silencedUntil!), now)}`}
                display="flex">
                <BellOff
                  aria-hidden={true}
                  size={14}
                  color="subtle"
                  animated={true}
                />
              </View>
            ) : null}
          </View>
          <View
            flexDirection="row"
            flexWrap="wrap"
            alignItems="center"
            columnGap="2xl">
            <BodyText
              render="span"
              size="sm"
              color="subtle"
              fontFamily="code"
              fontWeight="normal"
              lineHeight={1.6}>
              {alert.service}
            </BodyText>
            {alert.condition ? (
              <BodyText
                render="span"
                size="sm"
                color="subtle"
                fontFamily="code"
                fontWeight="normal"
                lineHeight={1.6}>
                {alert.condition}
              </BodyText>
            ) : null}
            {alert.incident ? (
              <Link
                href={alert.incident.href}
                size="sm"
                fontFamily="code"
                fontWeight="normal"
                lineHeight={1.6}
                pointerEvents="auto"
                aria-label={`Incident ${alert.incident.id}`}>
                {alert.incident.id}
              </Link>
            ) : null}
          </View>
        </View>
        {alert.history?.length ? <Sparkline alert={alert} /> : null}
        <View
          alignItems="flex-end"
          gap="xs"
          // Wide enough for "resolved 14:02", so the bars line up.
          minWidth="120px max-sm:auto"
          flexShrink={0}
          pointerEvents="none">
          {alert.value ? (
            <BodyText
              theme={alert.state === "firing" ? tone.theme : undefined}
              color={alert.state === "firing" ? tone.color : "emphasis"}
              fontFamily="code"
              fontWeight="normal"
              lineHeight={1.6}>
              {alert.value}
            </BodyText>
          ) : null}
          <BodyText
            size="xs"
            color="subtle"
            fontFamily="code"
            fontWeight="normal"
            lineHeight={1.6}>
            {alert.state === "resolved"
              ? alert.resolvedAt === undefined
                ? "resolved"
                : `resolved ${formatAlertTime(new Date(alert.resolvedAt), now)}`
              : formatAlertDuration(
                  now.getTime() - new Date(alert.since).getTime()
                )}
          </BodyText>
        </View>
      </View>
      {expanded && expandable ? (
        <View
          id={`${id}-details`}
          gap="2xl"
          paddingLeft="9xl"
          paddingRight="4xl"
          paddingBottom="3xl">
          {alert.description ? (
            <BodyText size="sm" color="ink">
              {alert.description}
            </BodyText>
          ) : null}
          {resolve !== undefined || silence !== undefined ? (
            <View flexDirection="row" flexWrap="wrap" gap="lg">
              {resolve ? (
                <Button
                  variant="quaternary"
                  size="sm"
                  flexGrow={0}
                  onPress={() => resolve(alert)}>
                  <Button.Icon>
                    <Confirm />
                  </Button.Icon>
                  <Button.Text>Mark resolved</Button.Text>
                </Button>
              ) : null}
              {silence ? (
                <Button
                  variant="quaternary"
                  size="sm"
                  flexGrow={0}
                  onPress={() => silence(alert)}>
                  <Button.Icon>
                    <BellOff />
                  </Button.Icon>
                  <Button.Text>Silence {silenceDuration}</Button.Text>
                </Button>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

/**
 * An inbox of recent system alerts: counts of firing and pending alerts in
 * the header, All, Firing, Pending and Resolved filters, and a search over
 * rules and services. Each alert shows its severity, service and rule, a
 * link to its incident when it has one, its latest samples as small bars
 * (those that cross the threshold in the severity's color), its value and
 * how long it has fired. Pressing an alert shows its details, with Mark
 * resolved and Silence buttons when those callbacks are given.
 */
export const SystemAlerts = ({
  alerts,
  title = "Alerts",
  evaluationInterval,
  onResolve,
  onSilence,
  silenceDuration = "2h",
  onSilenceAll,
  fullScreen = false,
  ...props
}: SystemAlertsProps) => {
  const now = useNow();
  const [filter, setFilter] = useState<AlertFilter>("all");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const count = (state: AlertFilter) =>
    state === "all"
      ? alerts.length
      : alerts.filter(alert => alert.state === state).length;
  const firing = count("firing");
  const pending = count("pending");
  const unsilenced = alerts.some(
    alert => alert.state === "firing" && !isSilenced(alert, now)
  );
  const visible = alerts.filter(
    alert =>
      (filter === "all" || alert.state === filter) &&
      matchesAlertQuery(alert, query)
  );

  return (
    <View
      flexDirection="column"
      minHeight={0}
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
          <BodyText render="h2" size="lg" color="emphasis" fontWeight="medium">
            {title}
          </BodyText>
          <View flexDirection="row" flexWrap="wrap" columnGap="4xl">
            <BodyText
              render="span"
              size="sm"
              color="subtle"
              fontFamily="code"
              fontWeight="normal"
              lineHeight={1.6}>
              {firing} firing
            </BodyText>
            <BodyText
              render="span"
              size="sm"
              color="subtle"
              fontFamily="code"
              fontWeight="normal"
              lineHeight={1.6}>
              {pending} pending
            </BodyText>
            {evaluationInterval ? (
              <BodyText
                render="span"
                size="sm"
                color="subtle"
                fontFamily="code"
                fontWeight="normal"
                lineHeight={1.6}>
                evaluated every {evaluationInterval}
              </BodyText>
            ) : null}
          </View>
        </View>
        {onSilenceAll ? (
          <Button
            variant="quaternary"
            size="sm"
            flexGrow={0}
            disabled={!unsilenced}
            onPress={onSilenceAll}>
            <Button.Icon>
              <BellOff />
            </Button.Icon>
            <Button.Text>Silence firing</Button.Text>
          </Button>
        ) : null}
      </View>
      <View
        flexDirection="row max-sm:column"
        alignItems="center max-sm:stretch"
        gap="2xl"
        paddingHorizontal="5xl"
        paddingBottom="3xl">
        <ToggleGroup
          aria-label="Filter alerts"
          size="sm"
          allowEmpty={false}
          alignSelf="flex-start"
          value={filter}
          onValueChange={value => {
            setFilter(value as AlertFilter);
            setExpandedId(null);
          }}>
          {FILTERS.map(item => (
            <ToggleGroup.Item key={item.value} value={item.value}>
              {(pressed: boolean) => (
                <View flexDirection="row" alignItems="center" gap="lg">
                  <ToggleText textSize="sm" active={pressed}>
                    {item.label}
                  </ToggleText>
                  <ToggleText
                    textSize="sm"
                    active={pressed}
                    fontWeight="400"
                    opacity={0.7}
                    fontVariant={["tabular-nums"]}>
                    {count(item.value)}
                  </ToggleText>
                </View>
              )}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup>
        <SearchInput
          size="sm"
          width="280px max-sm:100%"
          onChange={(event: CustomEvent<string>) =>
            setQuery(event.detail ?? "")
          }>
          <SearchInput.TextBox
            aria-label="Search alerts"
            placeholder="Search rule or service"
          />
        </SearchInput>
      </View>
      <View
        marginHorizontal="lg"
        borderRadius="card"
        borderWidth={1}
        borderColor="hairline"
        backgroundColor="canvas"
        overflow="hidden">
        {visible.length === 0 ? (
          <Empty paddingVertical="7xl">
            <Empty.Header>
              <Empty.Media variant="icon">
                <BellOff animated={true} />
              </Empty.Media>
              <Empty.Title>
                {alerts.length === 0 ? "No alerts" : "No matching alerts"}
              </Empty.Title>
              <Empty.Description>
                {alerts.length === 0
                  ? "Alerts show up here when a rule starts pending or firing."
                  : query
                    ? "Try another search."
                    : "No alert is in this state."}
              </Empty.Description>
            </Empty.Header>
          </Empty>
        ) : (
          <View role="list" aria-label={title}>
            {visible.map(alert => (
              <Row
                key={alert.id}
                alert={alert}
                now={now}
                expanded={expandedId === alert.id}
                onToggle={() =>
                  setExpandedId(current =>
                    current === alert.id ? null : alert.id
                  )
                }
                onResolve={onResolve}
                onSilence={onSilence}
                silenceDuration={silenceDuration}
              />
            ))}
          </View>
        )}
      </View>
      <BodyText
        role="status"
        size="sm"
        color="subtle"
        paddingHorizontal="5xl"
        paddingVertical="3xl">
        Showing {visible.length} of {alerts.length} alerts
      </BodyText>
    </View>
  );
};

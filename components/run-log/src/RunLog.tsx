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

import type { BodyTextProps } from "@cyclone-ui/body-text";
import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { Close, Confirm, Square } from "@cyclone-ui/icons";
import { SpinCube } from "@cyclone-ui/icons/vectors/SpinCube";
import type { ScrollViewProps } from "@cyclone-ui/scroll-view";
import { ScrollView, useNativeFollowEnd } from "@cyclone-ui/scroll-view";
import { Tabs } from "@cyclone-ui/tabs";
import { ToggleText } from "@cyclone-ui/toggle";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import type { ViewProps } from "@tamagui/core";
import { isWeb, Text, useMedia, View } from "@tamagui/core";
import type { ReactNode, Ref } from "react";
import { useLayoutEffect, useRef, useState } from "react";
import { formatRunDuration, formatRunTime } from "./utils";

/** How the run stands: still `running`, `done`, failed (`error`) or `stopped`. */
export type RunLogStatus = "running" | "done" | "error" | "stopped";

/** How a step stands: not started (`pending`), `running`, `done` or failed (`error`). */
export type RunLogStepStatus = "pending" | "running" | "done" | "error";

/** A log line's severity. */
export type RunLogLevel = "error" | "warn" | "info" | "debug";

/** The tabs: the steps' statuses, or the log stream. */
export type RunLogTab = "steps" | "log";

export interface RunLogStep {
  id: string;
  /** What the step does, such as `Matched transactions to ledger`. */
  title: string;
  /** @defaultValue "pending" */
  status?: RunLogStepStatus;
  /** How long the step took, or has taken so far, in milliseconds. */
  duration?: number;
}

export interface RunLogLine {
  id: string;
  /**
   * When the line was written: milliseconds since the run started (shown as
   * `0:05.2`), or a time to show as is, such as `09:04:00`.
   */
  time: number | string;
  /** @defaultValue "info" */
  level?: RunLogLevel;
  /** Where the line came from, such as a service or a connector. */
  source?: string;
  message: string;
}

export interface RunLogProps extends Omit<ViewProps, "children"> {
  /** What the run does, such as `Reconcile October invoices`. */
  title: string;
  /**
   * How the run stands: `running`, `done`, failed (`error`) or `stopped`.
   *
   * @defaultValue "running"
   */
  status?: RunLogStatus;
  /** How long the run has taken, in milliseconds, shown after the status. */
  elapsed?: number;
  /** The run's steps, in order, for the Steps tab. */
  steps?: RunLogStep[];
  /** The run's log, oldest first, for the Log tab. */
  lines?: RunLogLine[];
  /** Shows a Stop button while the run is running. */
  onStop?: () => void;
  /**
   * The tab shown first.
   *
   * @defaultValue "steps"
   */
  defaultTab?: RunLogTab;
  /**
   * Fills the page edge to edge: drops the rounded corners, for a full-screen
   * layout.
   *
   * @defaultValue false
   */
  fullScreen?: boolean;
}

const RUN_LABELS: Record<RunLogStatus, string> = {
  running: "Running",
  done: "Done",
  error: "Failed",
  stopped: "Stopped"
};

const STEP_LABELS: Record<RunLogStepStatus, string> = {
  pending: "Pending",
  running: "Running",
  done: "Done",
  error: "Failed"
};

type LevelFilter = RunLogLevel | "all";

const LEVELS: { value: LevelFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "error", label: "Error" },
  { value: "warn", label: "Warn" },
  { value: "info", label: "Info" },
  { value: "debug", label: "Debug" }
];

const LEVEL_COLORS: Record<RunLogLevel, { theme?: string; color: string }> = {
  error: { theme: "danger", color: "primary" },
  warn: { theme: "warning", color: "primary" },
  info: { theme: "info", color: "primary" },
  debug: { color: "subtle" }
};

// ponytail: fixed panel height; take a prop if a layout needs the block to
// fill its container instead.
const PANEL_MAX_HEIGHT = 360;

const STATUS_ICONS: Record<RunLogStatus | RunLogStepStatus, ReactNode> = {
  running: <SpinCube size={14} color="currentColor" />,
  done: <Confirm size={14} color="currentColor" animated={true} />,
  error: <Close size={14} color="currentColor" animated={true} />,
  stopped: <Square size={14} color="currentColor" animated={true} />,
  pending: null
};

// A View can't carry `color` in v3, so this Text hands it to the icon's
// `currentColor`.
const StatusIcon = ({
  status
}: {
  status: RunLogStatus | RunLogStepStatus;
}) => (
  <Text
    display="flex"
    theme={status === "error" ? "danger" : undefined}
    color={status === "error" || status === "done" ? "primary" : "subtle"}>
    {STATUS_ICONS[status]}
  </Text>
);

const plural = (count: number, word: string) =>
  `${count} ${count === 1 ? word : `${word}s`}`;

const CodeText = (props: BodyTextProps) => (
  <BodyText
    size="xs"
    fontFamily="code"
    fontWeight="light"
    lineHeight="none"
    {...props}
  />
);

// `lineHeight` is a multiple of the font size: the code font's own is
// cramped for rows of text.
const LogText = (props: BodyTextProps) => (
  <CodeText lineHeight={1.7} {...props} />
);

const Panel = ({
  children,
  scrollRef,
  ...props
}: Pick<ScrollViewProps, "onScroll" | "onContentSizeChange" | "onLayout"> & {
  children: ReactNode;
  scrollRef?: Ref<HTMLElement>;
}) => (
  <View
    borderWidth={1}
    borderColor="hairline"
    borderRadius="card"
    backgroundColor="sunken"
    overflow="hidden">
    <ScrollView
      size="lg"
      // Typed as the native ScrollView's methods; on the web it is the node.
      ref={scrollRef as never}
      maxHeight={PANEL_MAX_HEIGHT}
      scrollEventThrottle={16}
      // Its parents scroll too: Android gives them the gesture without it.
      nestedScrollEnabled={true}
      {...props}>
      {children}
    </ScrollView>
  </View>
);

const Steps = ({ steps }: { steps: RunLogStep[] }) => (
  <Panel>
    <View render="ol" flexDirection="column" margin={0} padding="lg">
      {steps.map(step => {
        const status = step.status ?? "pending";

        return (
          <View
            key={step.id}
            render="li"
            flexDirection="row"
            alignItems="center"
            gap="2xl"
            paddingVertical="lg"
            paddingHorizontal="xl"
            aria-current={status === "running" ? "step" : undefined}>
            <View
              role="img"
              aria-label={STEP_LABELS[status]}
              width={14}
              height={14}
              flexShrink={0}>
              <StatusIcon status={status} />
            </View>
            <BodyText
              flex={1}
              minWidth={0}
              size="sm"
              color={
                status === "running"
                  ? "emphasis"
                  : status === "pending"
                    ? "subtle"
                    : "ink"
              }>
              {step.title}
            </BodyText>
            {step.duration === undefined ? null : (
              <CodeText color="subtle">
                {formatRunDuration(step.duration)}
              </CodeText>
            )}
          </View>
        );
      })}
    </View>
  </Panel>
);

const Log = ({ lines }: { lines: RunLogLine[] }) => {
  const [level, setLevel] = useState<LevelFilter>("all");
  // On the web, the ScrollView's ref is its scrolling DOM node.
  const scrollRef = useRef<HTMLElement>(null);
  // Follows new lines while the reader is at the end, like a terminal.
  const followingRef = useRef(true);

  const visible =
    level === "all"
      ? lines
      : lines.filter(line => (line.level ?? "info") === level);
  // On small screens the source leads the message instead of taking a column.
  const compact = Boolean((useMedia() as Record<string, boolean>)["max-sm"]);
  const sourceColumn = !compact && lines.some(line => line.source);

  // Before paint, so a new line never shows above the fold.
  useLayoutEffect(() => {
    const node = scrollRef.current;
    if (isWeb && node && followingRef.current) {
      node.scrollTop = node.scrollHeight;
    }
  }, [visible]);
  const followProps = useNativeFollowEnd(scrollRef);

  return (
    <View gap="xl">
      <View
        flexDirection="row"
        flexWrap="wrap"
        alignItems="center"
        justifyContent="space-between"
        gap="xl">
        <ToggleGroup
          aria-label="Filter the log by level"
          size="sm"
          allowEmpty={false}
          value={level}
          onValueChange={value => setLevel(value as LevelFilter)}>
          {LEVELS.map(item => (
            <ToggleGroup.Item key={item.value} value={item.value}>
              {(pressed: boolean) => (
                <ToggleText textSize="sm" active={pressed}>
                  {item.label}
                </ToggleText>
              )}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup>
        <BodyText size="xs" color="subtle" fontVariant={["tabular-nums"]}>
          {level === "all"
            ? plural(lines.length, "line")
            : `${visible.length} of ${plural(lines.length, "line")}`}
        </BodyText>
      </View>
      <Panel
        scrollRef={scrollRef}
        onScroll={() => {
          const node = scrollRef.current;
          if (node) {
            followingRef.current =
              node.scrollTop + node.clientHeight >= node.scrollHeight - 8;
          }
        }}
        {...followProps}>
        {visible.length === 0 ? (
          <BodyText size="sm" color="subtle" padding="4xl" textAlign="center">
            {lines.length === 0 ? "Nothing logged yet." : "No matching lines."}
          </BodyText>
        ) : (
          <View
            render="ol"
            role="log"
            // Native has no grid: each line lays its cells out in a row there.
            display={isWeb ? "grid" : "flex"}
            gridTemplateColumns={
              sourceColumn
                ? "auto auto auto minmax(0, 1fr)"
                : "auto auto minmax(0, 1fr)"
            }
            columnGap="2xl"
            margin={0}
            padding="lg">
            {visible.map(line => {
              const lineLevel = line.level ?? "info";
              const { theme, color } = LEVEL_COLORS[lineLevel];

              return (
                <View
                  key={line.id}
                  render="li"
                  {...(isWeb
                    ? { display: "grid" }
                    : { flexDirection: "row", gap: "2xl" })}
                  // The row spans the list's columns and lines its cells up
                  // with every other row's.
                  style={{
                    gridColumn: "1 / -1",
                    gridTemplateColumns: "subgrid"
                  }}
                  alignItems="baseline"
                  paddingVertical="sm"
                  paddingHorizontal="xl"
                  borderRadius="sm"
                  {...(lineLevel === "error" && {
                    theme: "danger",
                    backgroundColor: "primary/15"
                  })}>
                  <LogText color="subtle" fontVariant={["tabular-nums"]}>
                    {typeof line.time === "number"
                      ? formatRunTime(line.time)
                      : line.time}
                  </LogText>
                  <Text
                    theme={theme}
                    display="flex"
                    // Lines the messages up without the grid.
                    {...(!isWeb && { minWidth: 40 })}>
                    <LogText color={color}>
                      {LEVELS.find(item => item.value === lineLevel)?.label}
                    </LogText>
                  </Text>
                  {sourceColumn ? (
                    <LogText color="subtle">{line.source}</LogText>
                  ) : null}
                  <LogText
                    {...(!isWeb && { flex: 1 })}
                    color={lineLevel === "error" ? "emphasis" : "ink"}
                    wordBreak="break-word">
                    {!sourceColumn && line.source ? (
                      <LogText render="span" color="subtle">
                        {`${line.source} `}
                      </LogText>
                    ) : null}
                    {line.message}
                  </LogText>
                </View>
              );
            })}
          </View>
        )}
      </Panel>
    </View>
  );
};

const NO_STEPS: RunLogStep[] = [];
const NO_LINES: RunLogLine[] = [];

/**
 * A run's progress: a header with its title, status, elapsed time and a Stop
 * button, and Steps and Log tabs. Steps lists each step with its status and
 * duration. Log streams the run's lines in the code font, following new
 * lines while scrolled to the end, with All, Error, Warn, Info and Debug
 * filters.
 */
export const RunLog = ({
  title,
  status = "running",
  elapsed,
  steps = NO_STEPS,
  lines = NO_LINES,
  onStop,
  defaultTab = "steps",
  fullScreen = false,
  ...props
}: RunLogProps) => (
  <View
    gap="3xl"
    padding="5xl"
    borderRadius={fullScreen ? 0 : "container"}
    backgroundColor="elevated"
    {...props}>
    <View
      render="header"
      flexDirection="row"
      alignItems="flex-start"
      justifyContent="space-between"
      gap="3xl">
      <View gap="sm" minWidth={0} flexShrink={1}>
        <BodyText render="h2" size="md" color="emphasis" fontWeight="medium">
          {title}
        </BodyText>
        <View flexDirection="row" alignItems="center" gap="2xl">
          <View role="status" flexDirection="row" alignItems="center" gap="xl">
            <StatusIcon status={status} />
            <BodyText size="sm" color="ink">
              {RUN_LABELS[status]}
            </BodyText>
          </View>
          {elapsed === undefined ? null : (
            <CodeText color="subtle" marginTop="lg">
              {formatRunDuration(elapsed)}
            </CodeText>
          )}
        </View>
      </View>
      {status === "running" && onStop ? (
        <Button variant="secondary" size="sm" flexGrow={0} onPress={onStop}>
          <Button.Icon>
            <Square animated={true} />
          </Button.Icon>
          <Button.Text>Stop</Button.Text>
        </Button>
      ) : null}
    </View>
    <Tabs defaultValue={defaultTab} height="auto">
      <Tabs.Header alignSelf="flex-start">
        <Tabs.Header.Item key="steps" value="steps" minWidth={96}>
          Steps
        </Tabs.Header.Item>
        <Tabs.Header.Item key="log" value="log" minWidth={96}>
          Log
        </Tabs.Header.Item>
      </Tabs.Header>
      <Tabs.Content>
        <Tabs.Content.Item value="steps" paddingTop="xl">
          <Steps steps={steps} />
        </Tabs.Content.Item>
        <Tabs.Content.Item value="log" paddingTop="xl">
          <Log lines={lines} />
        </Tabs.Content.Item>
      </Tabs.Content>
    </Tabs>
  </View>
);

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

import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import { useEffect, useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type {
  RunLogLine,
  RunLogProps,
  RunLogStep,
  RunLogStepStatus
} from "./RunLog";
import { RunLog } from "./RunLog";

const STEP_TITLES: [string, number][] = [
  ["Loaded October general ledger", 400],
  ["Pulled bank statement export", 1_300],
  ["Normalized 1,284 transactions", 2_100],
  ["Split multi-currency lines", 1_700],
  ["Matched transactions to ledger", 3_600],
  ["Flagged 12 unmatched entries", 800],
  ["Grouped duplicates by reference", 500],
  ["Reconciling flagged entries", 9_800],
  ["Resolve foreign-exchange rounding", 0],
  ["Post adjustments to the ledger", 0],
  ["Generate the reconciliation report", 0],
  ["Notify the finance team", 0]
];

const getSteps = (
  running: number,
  last: RunLogStepStatus = "running"
): RunLogStep[] =>
  STEP_TITLES.map(([title, duration], index) => ({
    id: String(index),
    title,
    status: index < running ? "done" : index === running ? last : "pending",
    duration: index <= running ? duration : undefined
  }));

const LINES: RunLogLine[] = [
  [0, "info", "Starting run for workspace acme-analytics"],
  [600, "info", "Loaded 3 source connectors"],
  [1_400, "debug", "postgres pool size 8, timeout 30s"],
  [2_100, "info", "Connector postgres queued 1,284 rows"],
  [2_900, "info", "Connector halcyon queued 642 records"],
  [3_700, "info", "Fetching postgres batch 1 of 3"],
  [4_500, "info", "Fetched 512 rows in 0.8s"],
  [5_200, "warn", "Rate limit hit on halcyon, backing off 2s"],
  [7_300, "info", "Resumed halcyon after backoff"],
  [8_000, "info", "Fetched 642 halcyon records"],
  [8_800, "info", "Transforming records to the canonical schema"],
  [9_600, "debug", "Dropped 14 rows that failed validation"],
  [10_400, "warn", "Missing owner on 6 accounts, defaulting to unassigned"],
  [11_200, "info", "Writing batch to the warehouse"],
  [12_000, "error", "Write to reporting.accounts timed out after 30s"],
  [12_400, "info", "Retrying write with a smaller batch size"],
  [13_900, "info", "Write succeeded on retry"],
  [14_600, "info", "Indexed 2,244 documents"],
  [17_100, "info", "Matching 12 flagged entries against open invoices"],
  [19_200, "debug", "Candidate match INV-20931 scored 0.82"]
].map(([time, level, message], index) => ({
  id: String(index),
  time: time as number,
  level: level as RunLogLine["level"],
  message: message as string
}));

const meta: Meta<RunLogProps> = {
  title: "Blocks/RunLog",
  component: RunLog,
  tags: ["autodocs"],
  args: {
    title: "Reconcile October invoices",
    status: "running",
    elapsed: 20_200,
    steps: getSteps(7),
    lines: LINES,
    onStop: fn(),
    borderWidth: 1,
    borderColor: "hairline"
  },
  decorators: [
    (Story, { args }) =>
      args.fullScreen ? (
        <Story />
      ) : (
        <View padding="xl" maxWidth={840} width="100%" alignSelf="center">
          <Story />
        </View>
      )
  ]
} satisfies Meta<RunLogProps>;

export default meta;
type Story = StoryObj<RunLogProps>;

export const Base: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("status")).toHaveTextContent("Running");
    await expect(canvas.getAllByRole("listitem")).toHaveLength(12);
    await expect(
      canvas.getByText("Reconciling flagged entries").closest("li")
    ).toHaveAttribute("aria-current", "step");
    await userEvent.click(canvas.getByRole("button", { name: "Stop" }));
    await expect(args.onStop).toHaveBeenCalledOnce();

    // The Log tab lists every line; the level filters narrow it.
    await userEvent.click(canvas.getByRole("tab", { name: "Log" }));
    const log = await canvas.findByRole("log");
    await expect(within(log).getAllByRole("listitem")).toHaveLength(20);
    await expect(canvas.getByText("20 lines")).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Warn" }));
    await expect(within(log).getAllByRole("listitem")).toHaveLength(2);
    await expect(canvas.getByText("2 of 20 lines")).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Error" }));
    await expect(within(log).getAllByRole("listitem")).toHaveLength(1);
    await expect(
      within(log).getByText("Write to reporting.accounts timed out after 30s")
    ).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "All" }));
    await expect(within(log).getAllByRole("listitem")).toHaveLength(20);
  }
};

// Plays the run back: a step finishes and a line arrives on a timer, and the
// log follows the new lines while scrolled to the end.
const LiveRun = (args: RunLogProps) => {
  const [tick, setTick] = useState(0);
  const [stopped, setStopped] = useState(false);
  const done = tick >= LINES.length;

  useEffect(() => {
    if (stopped || done) return;
    const id = setTimeout(() => setTick(tick + 1), 600);

    return () => clearTimeout(id);
  }, [tick, stopped, done]);

  const running = Math.min(Math.floor(tick / 2), STEP_TITLES.length);

  return (
    <RunLog
      {...args}
      status={stopped ? "stopped" : done ? "done" : "running"}
      elapsed={LINES[Math.min(tick, LINES.length - 1)]!.time as number}
      steps={
        done
          ? getSteps(STEP_TITLES.length)
          : getSteps(running, stopped ? "error" : "running")
      }
      lines={LINES.slice(0, tick + 1)}
      onStop={() => {
        setStopped(true);
        args.onStop?.();
      }}
    />
  );
};

export const Streaming: Story = {
  args: { defaultTab: "log" },
  render: args => <LiveRun {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const log = await canvas.findByRole("log");
    const scroller = log.closest(".cyclone-scroll-view")!;
    const count = () => within(log).getAllByRole("listitem").length;
    const atEnd = () =>
      scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 8;

    // Once the lines overflow, new ones stay in view at the end.
    await waitFor(async () => expect(count()).toBeGreaterThan(16), {
      timeout: 20_000,
      interval: 200
    });
    await expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);
    await expect(atEnd()).toBe(true);

    // Scrolled back up, the reader stays where they are as lines arrive.
    scroller.scrollTop = 0;
    scroller.dispatchEvent(new Event("scroll"));
    const seen = count();
    await waitFor(async () => expect(count()).toBeGreaterThan(seen), {
      timeout: 5_000,
      interval: 100
    });
    await expect(scroller.scrollTop).toBe(0);

    await userEvent.click(canvas.getByRole("button", { name: "Stop" }));
    await expect(canvas.getByRole("status")).toHaveTextContent("Stopped");
    await expect(canvas.queryByRole("button", { name: "Stop" })).toBeNull();
  }
};

export const Failed: Story = {
  args: {
    status: "error",
    elapsed: 12_000,
    steps: getSteps(4, "error"),
    lines: LINES.slice(0, 15)
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("status")).toHaveTextContent("Failed");
    await expect(canvas.queryByRole("button", { name: "Stop" })).toBeNull();
    await expect(canvas.getByRole("img", { name: "Failed" })).toBeVisible();
  }
};

const SERVICES = [
  "api-gateway",
  "catalog-api",
  "invoice-worker",
  "payments-edge"
];

export const WithSources: Story = {
  args: {
    title: "Live tail",
    elapsed: undefined,
    defaultTab: "log",
    lines: LINES.map((line, index) => ({
      ...line,
      time: `09:${String(4 + Math.floor((index * 7) / 60)).padStart(2, "0")}:${String((index * 7) % 60).padStart(2, "0")}`,
      source: SERVICES[index % SERVICES.length]
    }))
  },
  play: async ({ canvasElement }) => {
    const log = await within(canvasElement).findByRole("log");

    await expect(within(log).getAllByText("payments-edge")).toHaveLength(5);
    await expect(within(log).getByText("09:04:00")).toBeVisible();
  }
};

/**
 * `fullScreen`: edge to edge, without the outer border and rounded corners,
 * for a page that is all run.
 */
export const FullScreen: Story = {
  args: { fullScreen: true },
  parameters: { layout: "fullscreen" }
};

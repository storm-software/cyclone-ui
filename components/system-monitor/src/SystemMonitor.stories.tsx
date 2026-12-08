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

import type {
  SystemStatusService,
  SystemStatusTick
} from "@cyclone-ui/system-status";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type {
  SystemMonitorChart,
  SystemMonitorMetric,
  SystemMonitorProps
} from "./SystemMonitor";
import { SystemMonitor } from "./SystemMonitor";

const today = new Date(2026, 11, 7, 9, 41);

/** A smooth wave of `count` points, rising toward the end. */
const wave = (count: number, base: number, label: (index: number) => string) =>
  Array.from({ length: count }, (_, index) => ({
    label: label(index),
    value: Math.round(
      base * (1 + 0.35 * Math.sin(index / (count / 7)) + (index / count) ** 3)
    )
  }));

const WINDOWS: Record<
  string,
  { metrics: SystemMonitorMetric[]; chart: SystemMonitorChart }
> = {
  "1h": {
    metrics: [
      {
        label: "Requests",
        value: "61.2k",
        change: 2.4,
        comparison: "vs previous hour: 59.8k"
      },
      {
        label: "Error rate",
        value: "0.51%",
        change: 9.6,
        comparison: "vs previous hour: 0.47%"
      },
      {
        label: "p95 latency",
        value: "342ms",
        change: 4.1,
        comparison: "vs previous hour: 328ms"
      },
      {
        label: "Saturation",
        value: "63%",
        change: -1.6,
        comparison: "vs previous hour: 64%"
      }
    ],
    chart: {
      title: "Request throughput",
      total: "1,338",
      caption: "per minute, last hour",
      data: wave(
        12,
        1100,
        index =>
          `${String(8 + Math.floor((45 + index * 5) / 60)).padStart(2, "0")}:${String((45 + index * 5) % 60).padStart(2, "0")}`
      )
    }
  },
  "24h": {
    metrics: [
      {
        label: "Requests",
        value: "1458.1k",
        change: 8.1,
        comparison: "vs previous day: 1348.8k"
      },
      {
        label: "Error rate",
        value: "0.43%",
        change: 2.4,
        comparison: "vs previous day: 0.42%"
      },
      {
        label: "p95 latency",
        value: "310ms",
        change: -1.3,
        comparison: "vs previous day: 314ms"
      },
      {
        label: "Saturation",
        value: "60%",
        change: -3.2,
        comparison: "vs previous day: 62%"
      }
    ],
    chart: {
      title: "Request throughput",
      total: "31,982",
      caption: "per hour, last 24h",
      data: wave(24, 1100, index => `${String(index).padStart(2, "0")}:00`)
    }
  },
  "7d": {
    metrics: [
      {
        label: "Requests",
        value: "9.86M",
        change: 5.7,
        comparison: "vs previous week: 9.33M"
      },
      {
        label: "Error rate",
        value: "0.39%",
        change: -6.1,
        comparison: "vs previous week: 0.42%"
      },
      {
        label: "p95 latency",
        value: "301ms",
        change: -2.9,
        comparison: "vs previous week: 310ms"
      },
      {
        label: "Saturation",
        value: "58%",
        change: 1.7,
        comparison: "vs previous week: 57%"
      }
    ],
    chart: {
      title: "Request throughput",
      total: "1.41M",
      caption: "per day, last 7d",
      data: wave(7, 190_000, index =>
        new Date(2026, 11, 1 + index).toLocaleDateString("en-US", {
          weekday: "short"
        })
      )
    }
  }
};

const DAYS = 90;

const dayLabel = (index: number) =>
  new Date(2026, 11, 7 - (DAYS - 1 - index)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric"
  });

/** 90 days ending today, `up` unless listed in `events`. */
const service = (
  id: string,
  name: string,
  description: string,
  events: Record<number, Partial<SystemStatusTick>>
): SystemStatusService => ({
  id,
  name,
  description,
  data: Array.from({ length: DAYS }, (_, index) => ({
    status: "up",
    title: "No incidents",
    description: "All checks passed.",
    label: dayLabel(index),
    ...events[index]
  }))
});

const slow = (minutes: number): SystemStatusTick => ({
  status: "degraded",
  title: "Responses slower than 1s",
  description: `For ${minutes} min, from 1 of 9 regions`
});

const outage = (
  minutes: number,
  title: string,
  incident: string
): SystemStatusTick => ({
  status: "down",
  title,
  description: `For ${minutes} min`,
  uptime: 100 - minutes / 14.4,
  incident: { id: incident, href: `#incidents/${incident}` }
});

const services: SystemStatusService[] = [
  service("api", "API gateway", "api.kettle.ci", {
    23: outage(18, "Gateway returned 503s", "INC-2790"),
    63: slow(11)
  }),
  service("payments", "Payments", "pay.kettle.ci", {
    40: slow(13),
    67: outage(37, "Checkout latency above budget", "INC-2814"),
    89: {
      ...slow(37),
      title: "Checkout API timeouts",
      incident: { id: "INC-2841", href: "#incidents/INC-2841" }
    }
  }),
  service("invoices", "Invoice worker", "invoices.kettle.ci", {
    56: outage(23, "Vendor 503s caused a retry storm", "INC-2803"),
    89: {
      ...slow(12),
      title: "Retry storm contained",
      incident: { id: "INC-2840", href: "#incidents/INC-2840" }
    }
  }),
  service("search", "Search", "search.kettle.ci", {
    20: outage(5, "Query timeouts", "INC-2771"),
    89: {
      ...slow(11),
      title: "Search index degraded",
      incident: { id: "INC-2838", href: "#incidents/INC-2838" }
    }
  })
];

const at = (hours: number, minutes: number) =>
  new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
    hours,
    minutes
  );

const meta = {
  title: "Blocks/SystemMonitor",
  component: SystemMonitor,
  tags: ["autodocs"],
  args: {
    description:
      "Traffic, errors and saturation across every production service.",
    live: true,
    ranges: ["1h", "24h", "7d"],
    defaultRange: "24h",
    onRefresh: fn(),
    incidents: [
      {
        id: "INC-2841",
        title: "Checkout API timeouts",
        severity: "critical",
        service: "payments-edge",
        date: at(9, 12),
        description:
          "The charge endpoint exceeded its 8s budget on six consecutive calls, holding four orders at authorisation.",
        href: "#incidents/INC-2841"
      },
      {
        id: "INC-2840",
        title: "Retry storm contained",
        severity: "major",
        service: "invoice-worker",
        date: at(8, 47),
        description:
          "Backoff was applied after a vendor 503 spike, capping retries and draining the queued backlog.",
        href: "#incidents/INC-2840"
      },
      {
        id: "INC-2838",
        title: "Search index degraded",
        severity: "minor",
        service: "search-api",
        date: at(8, 5),
        description:
          "Read latency on the embeddings index rose to 1.9s, slowing lookups for eleven minutes before recovering.",
        href: "#incidents/INC-2838"
      }
    ],
    services,
    maxWidth: 1100
  }
} satisfies Meta<typeof SystemMonitor>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Loads each window's metrics and chart, as an app would. */
const Windowed = (props: SystemMonitorProps) => {
  const [range, setRange] = useState(props.defaultRange ?? "24h");

  return (
    <SystemMonitor
      {...props}
      range={range}
      onRangeChange={setRange}
      metrics={WINDOWS[range]!.metrics}
      chart={WINDOWS[range]!.chart}
    />
  );
};

export const Base: Story = {
  render: args => <Windowed {...args} />,
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("heading", { name: "Platform health" })
    ).toBeVisible();
    await expect(
      within(canvas.getByRole("list", { name: "Metrics" })).getAllByRole(
        "listitem"
      )
    ).toHaveLength(4);

    // Every incident links to its page.
    const activity = within(
      canvas.getByRole("list", { name: "Incident activity" })
    );
    await expect(
      activity.getAllByRole("link").map(link => link.getAttribute("href"))
    ).toEqual([
      "#incidents/INC-2841",
      "#incidents/INC-2840",
      "#incidents/INC-2838"
    ]);

    // Picking a window loads its metrics.
    await userEvent.click(canvas.getByRole("button", { name: "7d" }));
    await waitFor(async () => expect(canvas.getByText("9.86M")).toBeVisible());

    await userEvent.click(canvas.getByRole("button", { name: "Refresh" }));
    await expect(args.onRefresh).toHaveBeenCalledOnce();

    // Every service's status sits below.
    await expect(
      canvas.getByRole("heading", { name: "Degraded performance" })
    ).toBeVisible();
    await expect(
      within(canvas.getByRole("list", { name: "Services" })).getAllByRole(
        "listitem"
      )
    ).toHaveLength(4);
  }
};

/** Without services, just the overview. */
export const Overview: Story = {
  render: args => <Windowed {...args} />,
  args: { services: undefined, live: false, onRefresh: undefined }
};

/**
 * `fullScreen`: edge to edge, without the outer border and rounded corners,
 * as one surface split by a hairline, for a page that is all dashboard.
 */
export const FullScreen: Story = {
  render: args => <Windowed {...args} />,
  args: { fullScreen: true, maxWidth: "100%" },
  parameters: { layout: "fullscreen" }
};

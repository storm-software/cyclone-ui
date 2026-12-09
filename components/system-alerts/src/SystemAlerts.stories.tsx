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
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type { SystemAlert, SystemAlertsProps } from "./SystemAlerts";
import { SystemAlerts } from "./SystemAlerts";

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);

/** `count` samples wobbling around `base`, ending in `tail`. */
const samples = (base: number, spread: number, count: number, tail: number[]) =>
  Array.from(
    { length: count - tail.length },
    (_, index) =>
      base + spread * Math.sin(index * 1.7) + (spread / 2) * Math.cos(index)
  ).concat(tail);

const alerts: SystemAlert[] = [
  {
    id: "checkout-p99",
    title: "Checkout p99 above budget",
    severity: "critical",
    state: "firing",
    service: "payments-edge",
    condition: "p99 latency > 8s for 5m",
    value: "11.4s",
    since: minutesAgo(38),
    history: samples(3, 1, 30, [6.2, 8.4, 9.1, 10.2, 10.9, 11.4]),
    threshold: 8,
    description:
      "Drain the failing region, then raise the charge worker pool to 240.",
    incident: { id: "INC-2841", href: "#incidents/INC-2841" }
  },
  {
    id: "error-rate",
    title: "Error rate spike",
    severity: "critical",
    state: "firing",
    service: "api-gateway",
    condition: "5xx rate > 2% for 3m",
    value: "4.1%",
    since: minutesAgo(12),
    history: samples(0.8, 0.4, 30, [1.4, 2.6, 3.4, 3.9, 4.4, 4.1]),
    threshold: 2,
    description:
      "Check the last deploy, and roll back if the spike matches its release marker.",
    incident: { id: "INC-2842", href: "#incidents/INC-2842" }
  },
  {
    id: "queue-depth",
    title: "Queue depth climbing",
    severity: "warning",
    state: "pending",
    service: "invoice-worker",
    condition: "depth > 5,000 for 10m",
    value: "7,318",
    since: minutesAgo(64),
    history: samples(3200, 900, 30, [4800, 5200, 6100, 6800, 7318]),
    threshold: 5000,
    description: "Scale the invoice workers out if the vendor API is healthy."
  },
  {
    id: "disk-usage",
    title: "Disk usage nearing limit",
    severity: "warning",
    state: "pending",
    service: "search-api",
    condition: "disk > 85% for 15m",
    value: "88%",
    since: minutesAgo(22),
    history: samples(78, 3, 30, [84, 86, 87, 88]),
    threshold: 85
  },
  {
    id: "certificate",
    title: "Certificate expiring",
    severity: "info",
    state: "firing",
    service: "edge-proxy",
    condition: "expiry < 14d",
    value: "9 days",
    since: minutesAgo(2 * 24 * 60),
    history: Array.from({ length: 30 }, (_, index) => 38 - index),
    threshold: 14,
    thresholdDirection: "below",
    description: "Renewal is automatic; check the ACME job if it fails twice."
  },
  {
    id: "cache-hit",
    title: "Cache hit ratio dropped",
    severity: "warning",
    state: "resolved",
    service: "catalog-api",
    condition: "hit ratio < 90% for 10m",
    value: "94%",
    since: minutesAgo(95),
    resolvedAt: minutesAgo(58),
    history: samples(91, 4, 30, [93, 94, 94]),
    threshold: 90,
    thresholdDirection: "below"
  },
  {
    id: "replication-lag",
    title: "Replication lag",
    severity: "critical",
    state: "resolved",
    service: "orders-db",
    condition: "lag > 30s for 5m",
    value: "4s",
    since: minutesAgo(250),
    resolvedAt: minutesAgo(193),
    history: samples(12, 8, 30, [6, 4, 4]),
    threshold: 30,
    incident: { id: "INC-2839", href: "#incidents/INC-2839" }
  }
];

const meta = {
  title: "Blocks/SystemAlerts",
  component: SystemAlerts,
  tags: ["autodocs"],
  args: {
    alerts,
    evaluationInterval: "30s",
    maxWidth: 1000
  }
} satisfies Meta<typeof SystemAlerts>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Keeps the alerts in state, as an app would. */
const Stateful = (props: SystemAlertsProps) => {
  const [list, setList] = useState(props.alerts);
  const update = (
    match: (alert: SystemAlert) => boolean,
    change: Partial<SystemAlert>
  ) =>
    setList(current =>
      current.map(alert => (match(alert) ? { ...alert, ...change } : alert))
    );
  const twoHours = () => new Date(Date.now() + 2 * 60 * 60_000);

  return (
    <SystemAlerts
      {...props}
      alerts={list}
      onResolve={alert =>
        update(item => item.id === alert.id, {
          state: "resolved",
          resolvedAt: new Date()
        })
      }
      onSilence={alert =>
        update(item => item.id === alert.id, { silencedUntil: twoHours() })
      }
      onSilenceAll={() =>
        update(item => item.state === "firing", { silencedUntil: twoHours() })
      }
    />
  );
};

export const Base: Story = {
  render: args => <Stateful {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = () => canvas.getByRole("list", { name: "Alerts" });

    await expect(canvas.getByText("3 firing")).toBeVisible();
    await expect(within(list()).getAllByRole("listitem")).toHaveLength(7);
    await expect(
      canvas.getByRole("link", { name: "Incident INC-2841" })
    ).toHaveAttribute("href", "#incidents/INC-2841");

    // Filters and the search narrow the list.
    await userEvent.click(canvas.getByRole("button", { name: /^Firing \d+$/ }));
    await expect(within(list()).getAllByRole("listitem")).toHaveLength(3);
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Showing 3 of 7 alerts"
    );
    await userEvent.click(canvas.getByRole("button", { name: /^All \d+$/ }));
    await userEvent.type(
      canvas.getByRole("combobox", { name: "Search alerts" }),
      "invoice"
    );
    await waitFor(async () =>
      expect(within(list()).getAllByRole("listitem")).toHaveLength(1)
    );
    await userEvent.clear(
      canvas.getByRole("combobox", { name: "Search alerts" })
    );
    await waitFor(async () =>
      expect(within(list()).getAllByRole("listitem")).toHaveLength(7)
    );

    // Pressing an alert shows its details and actions.
    const toggle = canvas.getByRole("button", {
      name: "Error rate spike Critical"
    });
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(
      canvas.getByText(/roll back if the spike matches/)
    ).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Mark resolved" })
    );
    await waitFor(async () =>
      expect(canvas.getByText("2 firing")).toBeVisible()
    );

    // Silencing the firing alerts disables the button.
    await userEvent.click(
      canvas.getByRole("button", { name: "Silence firing" })
    );
    await waitFor(async () =>
      expect(
        canvas.getByRole("button", { name: "Silence firing" })
      ).toBeDisabled()
    );
    await expect(
      canvas.getAllByRole("img", { name: /Silenced until/ })
    ).toHaveLength(2);
  }
};

/** Without callbacks, alerts expand to their details only. */
export const ReadOnly: Story = {};

export const Empty: Story = {
  args: { alerts: [] }
};

/**
 * `fullScreen`: edge to edge, without the outer border and rounded corners,
 * for a page that is all alerts.
 */
export const FullScreen: Story = {
  args: { fullScreen: true, maxWidth: "100%" },
  parameters: { layout: "fullscreen" }
};

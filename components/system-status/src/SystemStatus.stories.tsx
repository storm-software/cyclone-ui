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
import { expect, userEvent, waitFor, within } from "storybook/test";
import type { SystemStatusService, SystemStatusTick } from "./SystemStatus";
import { SystemStatus } from "./SystemStatus";

const DAYS = 90;
const today = new Date(2026, 11, 7);

const dayLabel = (index: number) =>
  new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - (DAYS - 1 - index)
  ).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** Slower responses for `minutes`, which doesn't count against uptime. */
const slow = (minutes: number): SystemStatusTick => ({
  status: "degraded",
  title: "Responses slower than 1s",
  description: `For ${minutes} min, from 1 of 9 regions`
});

/** An outage of `minutes`, linked to its incident. */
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

/** 90 days ending today, `up` unless listed in `events`. */
const service = (
  id: string,
  name: string,
  description: string,
  events: Record<number, Partial<SystemStatusTick>>,
  since = 0
): SystemStatusService => ({
  id,
  name,
  description,
  data: Array.from({ length: DAYS - since }, (_, offset) => {
    const index = offset + since;

    return {
      status: "up",
      title: "No incidents",
      description: "All checks passed.",
      label: dayLabel(index),
      ...events[index]
    };
  })
});

const services: SystemStatusService[] = [
  service("api", "API", "api.kettle.ci", {
    4: slow(14),
    23: outage(18, "Gateway returned 503s", "INC-0187"),
    34: slow(9),
    37: outage(6, "TLS handshakes failed", "INC-0192"),
    63: slow(11),
    75: slow(5)
  }),
  service("dashboard", "Dashboard", "app.kettle.ci", {
    17: outage(11, "Sign-in loop after deploy", "INC-0174"),
    28: slow(7),
    31: outage(4, "Static assets 404ed", "INC-0181"),
    58: slow(12),
    68: slow(3),
    88: slow(6)
  }),
  service("payments", "Payments", "pay.kettle.ci", {
    12: slow(8),
    22: slow(5),
    40: slow(13),
    50: slow(4),
    67: outage(37, "Checkout latency above budget", "INC-0214"),
    78: {
      ...slow(12),
      incident: { id: "INC-0221", href: "#incidents/INC-0221" }
    },
    80: outage(12, "Vendor 503s caused a retry storm", "INC-0224")
  }),
  service("webhooks", "Webhooks", "hooks.kettle.ci", {
    3: slow(6),
    13: slow(9),
    30: slow(4),
    40: slow(15),
    56: outage(23, "Webhook delivery returned 502s", "INC-0203"),
    66: slow(7),
    69: outage(9, "Delivery queue stalled", "INC-0210")
  }),
  service("search", "Search", "search.kettle.ci", {
    7: outage(14, "Index unavailable during reindex", "INC-0166"),
    17: slow(10),
    20: outage(5, "Query timeouts", "INC-0172"),
    44: slow(19),
    54: slow(3),
    71: slow(8)
  }),
  service(
    "cdn",
    "Asset CDN",
    "cdn.kettle.ci",
    { 52: slow(4), 79: slow(6) },
    // Added 30 days in: its first days have no data.
    30
  )
];

const meta = {
  title: "Blocks/SystemStatus",
  component: SystemStatus,
  tags: ["autodocs"],
  args: {
    services,
    maxWidth: 1000
  }
} satisfies Meta<typeof SystemStatus>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Base: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await expect(
      canvas.getByRole("heading", { name: "All systems operational" })
    ).toBeVisible();

    // A down day's card links to its incident.
    await userEvent.hover(
      canvas
        .getByRole("group", { name: "Payments, last 90 days" })
        .querySelector<HTMLElement>(`[aria-label="${dayLabel(67)}: Outage"]`)!
    );
    await waitFor(async () =>
      expect(
        page.getByRole("link", { name: "Open incident INC-0214 →" })
      ).toBeVisible()
    );
    await expect(
      page.getByRole("link", { name: "Open incident INC-0214 →" })
    ).toHaveAttribute("href", "#incidents/INC-0214");

    // Pressing a service lists its incidents, newest first.
    const payments = canvas.getByRole("button", { name: /^Payments/ });
    await userEvent.click(payments);
    await expect(payments).toHaveAttribute("aria-expanded", "true");
    const incidents = within(
      canvas.getByRole("list", { name: "Payments incidents" })
    );
    await expect(incidents.getAllByRole("listitem")).toHaveLength(7);
    await expect(
      incidents.getAllByRole("link").map(link => link.textContent)
    ).toEqual(["INC-0224", "INC-0221", "INC-0214"]);

    // A shorter window shows fewer days.
    await userEvent.click(canvas.getByRole("button", { name: "30 days" }));
    await expect(
      within(
        canvas.getByRole("group", { name: "Payments, last 30 days" })
      ).getAllByRole("button")
    ).toHaveLength(30);
    await expect(incidents.getAllByRole("listitem")).toHaveLength(3);
  }
};

/** A service down today makes the headline a partial outage. */
export const Outage: Story = {
  args: {
    services: services.map(item =>
      item.id === "webhooks"
        ? {
            ...item,
            data: [
              ...item.data.slice(0, -1),
              {
                ...outage(41, "Webhook delivery failing", "INC-0231"),
                label: dayLabel(DAYS - 1)
              }
            ]
          }
        : item
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("heading", { name: "Partial outage" })
    ).toBeVisible();
  }
};

/**
 * `fullScreen`: edge to edge, without the outer border and rounded corners,
 * for a status page.
 */
export const FullScreen: Story = {
  args: { fullScreen: true, maxWidth: "100%" },
  parameters: { layout: "fullscreen" }
};

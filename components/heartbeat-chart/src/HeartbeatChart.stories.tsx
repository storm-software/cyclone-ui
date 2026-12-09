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

import { BodyText } from "@cyclone-ui/body-text";
import { EyebrowText } from "@cyclone-ui/eyebrow-text";
import { Link } from "@cyclone-ui/link";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import type { ReactNode } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type { HeartbeatChartTick } from "./HeartbeatChart";
import { HeartbeatChart } from "./HeartbeatChart";

const DAYS = 90;
const today = new Date(2026, 11, 6);

const dayLabel = (index: number) =>
  new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - (DAYS - 1 - index)
  ).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** 90 daily ticks, oldest first: `up` unless listed in `incidents`. */
const heartbeats = (
  incidents: Record<number, Partial<HeartbeatChartTick>> = {},
  since = 0
): HeartbeatChartTick[] =>
  Array.from({ length: DAYS }, (_, index) => ({
    ...(index < since
      ? { status: "none", description: "The monitor didn't exist yet." }
      : {
          status: "up",
          title: "No incidents",
          description: "All checks passed."
        }),
    label: dayLabel(index),
    ...incidents[index]
  }));

const slow = (minutes: number): Partial<HeartbeatChartTick> => ({
  status: "degraded",
  title: "Responses slower than 1s",
  description: `For ${minutes} min, from 1 of 9 regions`
});

const webhookDelivery = heartbeats({
  21: slow(12),
  // Nov 14
  67: {
    status: "down",
    title: "Webhook delivery returned 502s",
    description: "For 23 min, from 3 of 9 regions",
    action: (
      <Link href="#incidents/INC-0214" size="sm">
        Open incident INC-0214 →
      </Link>
    )
  },
  68: slow(4)
});

const meta = {
  title: "Charts/HeartbeatChart",
  component: HeartbeatChart,
  tags: ["autodocs"],
  args: {
    data: webhookDelivery,
    "aria-label": "Webhook delivery, last 90 days",
    maxWidth: 820
  }
} satisfies Meta<typeof HeartbeatChart>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Base: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await userEvent.hover(canvas.getByRole("button", { name: "Nov 14: Down" }));
    await waitFor(async () =>
      expect(page.getByText("Webhook delivery returned 502s")).toBeVisible()
    );
    await expect(page.getByText("Down · Nov 14")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Open incident INC-0214 →" })
    ).toBeVisible();

    // Moving to the next bar shows its tick in the same card.
    await userEvent.hover(
      canvas.getByRole("button", { name: "Nov 15: Degraded" })
    );
    await waitFor(async () =>
      expect(page.getByText("For 4 min, from 1 of 9 regions")).toBeVisible()
    );
  }
};

export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    // `Tab` reaches one bar, the latest.
    await userEvent.tab();
    await expect(
      canvas.getByRole("button", { name: "Dec 6: Up" })
    ).toHaveFocus();

    await userEvent.keyboard("{Home}");
    await expect(
      canvas.getByRole("button", { name: "Sep 8: Up" })
    ).toHaveFocus();

    await userEvent.keyboard("{End}");
    for (let step = 0; step < 22; step++) {
      await userEvent.keyboard("{ArrowLeft}");
    }
    await expect(
      canvas.getByRole("button", { name: "Nov 14: Down" })
    ).toHaveFocus();
    await waitFor(async () =>
      expect(page.getByText("Webhook delivery returned 502s")).toBeVisible()
    );

    // `Enter` moves into the card.
    await userEvent.keyboard("{Enter}");
    await waitFor(async () =>
      expect(
        page.getByRole("link", { name: "Open incident INC-0214 →" })
      ).toHaveFocus()
    );
  }
};

interface Monitor {
  name: string;
  host: string;
  status: HeartbeatChartTick["status"];
  uptime: string;
  p50: string;
  data: HeartbeatChartTick[];
}

const monitors: Monitor[] = [
  {
    name: "API gateway",
    host: "api.kettle.ci/health",
    status: "up",
    uptime: "99.99%",
    p50: "142 ms",
    data: heartbeats({ 23: slow(6), 34: slow(9), 35: slow(3) })
  },
  {
    name: "Webhook delivery",
    host: "hooks.kettle.ci",
    status: "down",
    uptime: "99.95%",
    p50: "188 ms",
    data: webhookDelivery
  },
  {
    name: "Build runners EU",
    host: "runners-eu.kettle.ci",
    status: "degraded",
    uptime: "99.97%",
    p50: "211 ms",
    data: heartbeats({
      3: slow(14),
      15: slow(8),
      27: slow(5),
      42: slow(11),
      45: slow(7),
      72: slow(9),
      83: slow(16)
    })
  },
  {
    name: "Docs site",
    host: "docs.kettle.ci",
    status: "up",
    uptime: "100%",
    p50: "61 ms",
    data: heartbeats({ 60: slow(2), 81: slow(4) }, 14)
  }
];

const STATUS_DOT = {
  up: "data-green-emphasis",
  degraded: "data-yellow-emphasis",
  down: "data-red-emphasis",
  none: "data-neutral-subtle"
} as const;

const Columns = ({
  start,
  chart,
  uptime,
  p50
}: Record<"start" | "chart" | "uptime" | "p50", ReactNode>) => (
  <View
    flexDirection="row max-sm:column"
    alignItems="center max-sm:stretch"
    gap="4xl max-sm:xl">
    <View width="200px max-md:150px max-sm:auto">{start}</View>
    <View flexGrow={1} minWidth={0}>
      {chart}
    </View>
    <View width={64} alignItems="flex-end" display="flex max-sm:none">
      {uptime}
    </View>
    <View width={64} alignItems="flex-end" display="flex max-sm:none">
      {p50}
    </View>
  </View>
);

/** A list of monitors with their last 90 days, as on a status dashboard. */
export const Monitors: Story = {
  render: () => (
    <View
      width="100%"
      maxWidth={1100}
      borderWidth={1}
      borderColor="hairline"
      borderRadius="card">
      <View paddingHorizontal="4xl" paddingVertical="xl">
        <Columns
          start={
            <EyebrowText render="span" display="flex max-sm:none">
              Monitor
            </EyebrowText>
          }
          chart={
            <View flexDirection="row" justifyContent="space-between">
              <EyebrowText render="span">90 days ago</EyebrowText>
              <EyebrowText render="span">Today</EyebrowText>
            </View>
          }
          uptime={<EyebrowText render="span">Uptime</EyebrowText>}
          p50={<EyebrowText render="span">P50</EyebrowText>}
        />
      </View>
      {monitors.map(monitor => (
        <View
          key={monitor.name}
          paddingHorizontal="4xl"
          paddingVertical="2xl"
          borderTopWidth={1}
          borderColor="hairline">
          <Columns
            start={
              <View flexDirection="row" alignItems="center" gap="xl">
                <View
                  width={8}
                  height={8}
                  borderRadius="full"
                  backgroundColor={STATUS_DOT[monitor.status]}
                />
                <View flexShrink={1}>
                  <BodyText color="emphasis" fontWeight="semibold">
                    {monitor.name}
                  </BodyText>
                  <BodyText
                    size="xs"
                    color="subtle"
                    fontFamily="code"
                    fontWeight="normal">
                    {monitor.host}
                  </BodyText>
                </View>
              </View>
            }
            chart={
              <HeartbeatChart
                data={monitor.data}
                aria-label={`${monitor.name}, last 90 days`}
              />
            }
            uptime={
              <BodyText size="sm" color="emphasis" fontFamily="code">
                {monitor.uptime}
              </BodyText>
            }
            p50={
              <BodyText size="sm" color="subtle" fontFamily="code">
                {monitor.p50}
              </BodyText>
            }
          />
        </View>
      ))}
    </View>
  )
};

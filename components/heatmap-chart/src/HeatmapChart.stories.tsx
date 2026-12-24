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
import type { ChartConfig } from "@cyclone-ui/chart";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type { HeatmapDatum, HeatmapSelection } from "./HeatmapChart";
import { HeatmapChart } from "./HeatmapChart";

const DAY_MS = 86_400_000;

// Seeded, so every render (and screenshot) draws the same days
const seeded = (seed: number) => {
  let state = seed;

  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
};

const isoDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);

// A year of contributions: busy weekdays, quiet weekends
const getContributions = (seed: number) => {
  const random = seeded(seed);
  const end = Date.UTC(2025, 11, 31);
  const data: HeatmapDatum[] = [];
  for (let i = 364; i >= 0; i--) {
    const day = new Date(end - i * DAY_MS);
    const weekend = day.getUTCDay() === 0 || day.getUTCDay() === 6;
    if (random() >= (weekend ? 0.3 : 0.8)) continue;
    data.push({
      date: isoDate(day.getTime()),
      value: Math.round(random() * (weekend ? 6 : 14)) + 1
    });
  }
  return data;
};

// Deploys on weekdays, busier in the second half of the year
const getDeploys = (seed: number) => {
  const random = seeded(seed);
  const data: HeatmapDatum[] = [];
  for (let month = 0; month < 12; month++) {
    const days = new Date(Date.UTC(2025, month + 1, 0)).getUTCDate();
    for (let day = 1; day <= days; day++) {
      const date = Date.UTC(2025, month, day);
      const weekday = new Date(date).getUTCDay();
      if (weekday === 0 || weekday === 6) continue;
      if (random() >= 0.4 + month * 0.04) continue;
      data.push({
        date: isoDate(date),
        value: Math.ceil(random() * (2 + month))
      });
    }
  }
  return data;
};

// Workout minutes, with rest days scattered through
const getWorkouts = (seed: number) => {
  const random = seeded(seed);
  const end = Date.UTC(2025, 11, 31);
  const data: HeatmapDatum[] = [];
  for (let i = 364; i >= 0; i--) {
    if (random() >= 0.55) continue;
    data.push({
      date: isoDate(end - i * DAY_MS),
      value: Math.ceil(random() * 90)
    });
  }
  return data;
};

// One quarter of daily sales, so the larger cells have room
const getSales = (seed: number) => {
  const random = seeded(seed);
  const start = Date.UTC(2025, 9, 1);
  const data: HeatmapDatum[] = [];
  for (let i = 0; i < 92; i++) {
    if (random() < 0.12) continue;
    data.push({
      date: isoDate(start + i * DAY_MS),
      value: Math.round(random() * 4200) + 300
    });
  }
  return data;
};

// Errors per day: mostly quiet, with the odd incident spike
const getErrors = (seed: number) => {
  const random = seeded(seed);
  const end = Date.UTC(2025, 11, 31);
  const data: HeatmapDatum[] = [];
  for (let i = 364; i >= 0; i--) {
    const roll = random();
    if (roll < 0.45) continue;
    data.push({
      date: isoDate(end - i * DAY_MS),
      value:
        roll > 0.96 ? Math.ceil(random() * 40) + 10 : Math.ceil(random() * 5)
    });
  }
  return data;
};

const contributions = getContributions(7);

// One color: the chart ramps it by opacity into four levels
const contributionsConfig = {
  contributions: { label: "Contributions", colors: ["data-green-emphasis"] }
} satisfies ChartConfig;

// Several colors: each is a level, lightest first
const errorsConfig = {
  errors: {
    label: "Errors",
    colors: [
      "data-yellow-emphasis",
      "data-orange-emphasis",
      "data-red-emphasis"
    ]
  }
} satisfies ChartConfig;

const currency = (value: number) => `$${value.toLocaleString()}`;

// Every story composes its own chart in `render`, so the meta takes no args.
const meta: Meta = {
  title: "Charts/HeatmapChart",
  component: HeatmapChart,
  tags: ["autodocs"],
  parameters: {
    layout: "centered"
  },
  decorators: [
    Story => (
      <View
        width={760}
        maxWidth="90vw"
        padding="4xl"
        borderWidth={1}
        borderColor="hairline"
        borderRadius="card"
        backgroundColor="elevated">
        <Story />
      </View>
    )
  ]
};

export default meta;

type Story = StoryObj;

export const Base: Story = {
  render: () => (
    <HeatmapChart data={contributions} config={contributionsConfig}>
      <HeatmapChart.Cell dataKey="contributions" />
      <HeatmapChart.MonthLabel />
      <HeatmapChart.DayLabel />
      <HeatmapChart.Tooltip />
      <HeatmapChart.Legend />
    </HeatmapChart>
  )
};

const clickableContributions = getContributions(3);

const ClickableHeatmap = () => {
  const [selection, setSelection] = useState<HeatmapSelection | null>(null);

  return (
    <View gap="xl">
      <HeatmapChart
        data={clickableContributions}
        config={contributionsConfig}
        onSelectionChange={setSelection}>
        <HeatmapChart.Cell dataKey="contributions" isClickable />
        <HeatmapChart.MonthLabel />
        <HeatmapChart.DayLabel />
        <HeatmapChart.Tooltip />
      </HeatmapChart>
      <BodyText size="xs" color="subtle">
        {selection
          ? `${selection.value} contributions on ${selection.date}`
          : "Click a day to select it."}
      </BodyText>
    </View>
  );
};

// Click, `Enter` or `Space` selects a day; the arrow keys, `Home` and `End`
// move between days.
export const Clickable: Story = {
  render: () => <ClickableHeatmap />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const cell = (date: string) =>
      canvas.getByRole("button", { name: new RegExp(`^${date}:`) });

    // Recharts keys cells by position, so the first layout pass remounts
    // them: wait until the same cell survives a poll.
    let previous: HTMLElement | undefined;
    await waitFor(
      () => {
        const current = cell("Jun 3, 2025");
        const isStable = current === previous;
        previous = current;
        if (!isStable) throw new Error("The cells are still mounting");
      },
      { interval: 250 }
    );

    await userEvent.click(cell("Jun 3, 2025"));
    await expect(cell("Jun 3, 2025")).toHaveAttribute("aria-pressed", "true");
    await expect(canvas.getByText(/contributions on 2025-06-03/)).toBeVisible();

    // A week to the right, then select it from the keyboard
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(cell("Jun 10, 2025")).toHaveFocus());
    await userEvent.keyboard("{Enter}");
    await expect(cell("Jun 10, 2025")).toHaveAttribute("aria-pressed", "true");
    await expect(cell("Jun 3, 2025")).toHaveAttribute("aria-pressed", "false");
    await expect(canvas.getByText(/contributions on 2025-06-10/)).toBeVisible();

    // Selecting it again clears the selection
    await userEvent.keyboard(" ");
    await expect(canvas.getByText("Click a day to select it.")).toBeVisible();
  }
};

export const LoadingState: Story = {
  render: () => (
    <HeatmapChart data={[]} range={2025} config={contributionsConfig} isLoading>
      <HeatmapChart.Cell dataKey="contributions" />
      <HeatmapChart.MonthLabel />
      <HeatmapChart.DayLabel />
      <HeatmapChart.Tooltip />
      <HeatmapChart.Legend />
    </HeatmapChart>
  )
};

// A calendar year, with levels splitting the min to max span evenly
export const CalendarYear: Story = {
  render: () => (
    <HeatmapChart
      data={getDeploys(41)}
      config={{
        deploys: { label: "Deploys", colors: ["data-purple-emphasis"] }
      }}
      range={2025}
      scale="linear">
      <HeatmapChart.Cell dataKey="deploys" />
      <HeatmapChart.MonthLabel />
      <HeatmapChart.DayLabel />
      <HeatmapChart.Tooltip />
      <HeatmapChart.Legend align="left" />
    </HeatmapChart>
  )
};

export const MondayStart: Story = {
  render: () => (
    <HeatmapChart
      data={getWorkouts(23)}
      config={{ minutes: { label: "Minutes", colors: ["data-blue-emphasis"] } }}
      weekStart="monday">
      <HeatmapChart.Cell dataKey="minutes" />
      <HeatmapChart.MonthLabel />
      <HeatmapChart.DayLabel
        labels={["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]}
      />
      <HeatmapChart.Tooltip valueFormatter={value => `${value} min`} />
      <HeatmapChart.Legend />
    </HeatmapChart>
  )
};

export const RoundedCells: Story = {
  render: () => (
    <HeatmapChart
      data={getSales(5)}
      config={{ sales: { label: "Sales", colors: ["data-orange-emphasis"] } }}
      range={["2025-10-01", "2025-12-31"]}>
      <HeatmapChart.Cell dataKey="sales" radius={6} gap={5} />
      <HeatmapChart.MonthLabel />
      <HeatmapChart.DayLabel />
      <HeatmapChart.Tooltip valueFormatter={currency} />
      <HeatmapChart.Legend />
    </HeatmapChart>
  )
};

// Two thresholds make three levels, one per color
export const Thresholds: Story = {
  render: () => (
    <HeatmapChart
      data={getErrors(19)}
      config={errorsConfig}
      thresholds={[3, 10]}>
      <HeatmapChart.Cell dataKey="errors" />
      <HeatmapChart.MonthLabel />
      <HeatmapChart.DayLabel />
      <HeatmapChart.Tooltip />
      <HeatmapChart.Legend lessLabel="Quiet" moreLabel="Incident" />
    </HeatmapChart>
  )
};

// A fixed cell size, and a frosted-glass tooltip pinned to the top
export const FixedCellSize: Story = {
  render: () => (
    <HeatmapChart
      data={contributions}
      config={contributionsConfig}
      range="2025-12"
      cellSize={24}>
      <HeatmapChart.Cell dataKey="contributions" radius={4} />
      <HeatmapChart.MonthLabel />
      <HeatmapChart.DayLabel />
      <HeatmapChart.Tooltip
        variant="frosted-glass"
        position="fixed"
        roundness="xl"
        dateFormatter={date =>
          new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
            timeZone: "UTC"
          })
        }
      />
      <HeatmapChart.Legend />
    </HeatmapChart>
  )
};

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

import type { ChartConfig } from "@cyclone-ui/chart";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { YStack } from "@tamagui/stacks";
import { CandlestickChart } from "./CandlestickChart";

// Seeded random walk, so every render (and screenshot) draws the same prices
const getPrices = (count: number, start: number, volatility: number) => {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const round = (value: number) => Number(value.toFixed(4));

  let close = start;
  const closes: number[] = [];

  return Array.from({ length: count }, (_, index) => {
    const open = close + (random() - 0.5) * volatility * 0.4;
    close =
      open +
      (random() - 0.48) * volatility +
      Math.sin(index / 6) * volatility * 0.3;
    closes.push(close);
    const recent = closes.slice(-10);

    return {
      date: new Date(Date.UTC(2026, 8, 1 + index)).toISOString().slice(0, 10),
      open: round(open),
      high: round(Math.max(open, close) + random() * volatility * 0.6),
      low: round(Math.min(open, close) - random() * volatility * 0.6),
      close: round(close),
      volume: Math.round((20 + random() * 80) * 100_000),
      // 10-day moving average of the close, once there are 10 days
      average:
        recent.length === 10
          ? round(recent.reduce((sum, value) => sum + value, 0) / 10)
          : null
    };
  });
};

const stockData = getPrices(60, 182, 4);
const exchangeRateData = getPrices(40, 1.54, 0.008);

const stockConfig = {
  average: { label: "10-day average", colors: ["data-blue-emphasis"] }
} satisfies ChartConfig;

const glowConfig = {
  down: { colors: ["data-purple-emphasis"] },
  volume: { label: "Volume", colors: ["data-neutral-emphasis"] },
  average: { label: "10-day average", colors: ["ink"] }
} satisfies ChartConfig;

const dateFormat = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  timeZone: "UTC"
});
const shortDate = (value: unknown) =>
  dateFormat.format(new Date(String(value)));
const currency = (value: number) => `$${value.toFixed(2)}`;
const fourDecimals = (value: number) => value.toFixed(4);

// Every story composes its own chart in `render`, so the meta takes no args.
const meta: Meta = {
  title: "Charts/CandlestickChart",
  component: CandlestickChart,
  tags: ["autodocs"],
  parameters: {
    layout: "centered"
  },
  decorators: [
    Story => (
      <YStack
        width={640}
        maxWidth="90vw"
        padding="4xl"
        borderWidth={1}
        borderColor="hairline"
        borderRadius="card"
        backgroundColor="elevated">
        <Story />
      </YStack>
    )
  ]
};

export default meta;

type Story = StoryObj;

export const Base: Story = {
  render: () => (
    <CandlestickChart
      data={stockData}
      config={stockConfig}
      xDataKey="date"
      formatValue={currency}
      formatLabel={shortDate}>
      <CandlestickChart.Grid />
      <CandlestickChart.XAxis tickFormatter={shortDate} />
      <CandlestickChart.YAxis tickFormatter={currency} />
      <CandlestickChart.Brush formatLabel={shortDate} />
      <CandlestickChart.Volume />
      <CandlestickChart.Candles />
      <CandlestickChart.Line dataKey="average" />
      <CandlestickChart.Crosshair />
      <CandlestickChart.Tooltip />
    </CandlestickChart>
  )
};

// Price-axis crosshair badges at exchange-rate precision
export const Crosshair: Story = {
  render: () => (
    <CandlestickChart
      data={exchangeRateData}
      xDataKey="date"
      formatValue={fourDecimals}
      formatLabel={shortDate}>
      <CandlestickChart.Grid vertical />
      <CandlestickChart.XAxis tickFormatter={shortDate} />
      <CandlestickChart.YAxis tickFormatter={fourDecimals} />
      <CandlestickChart.Candles />
      <CandlestickChart.Crosshair />
      <CandlestickChart.Tooltip cursor={false} />
    </CandlestickChart>
  )
};

export const Glowing: Story = {
  render: () => (
    <CandlestickChart
      data={stockData}
      config={glowConfig}
      xDataKey="date"
      formatValue={currency}
      formatLabel={shortDate}>
      <CandlestickChart.Grid />
      <CandlestickChart.Volume heightRatio={0.15} />
      <CandlestickChart.Candles glow />
      <CandlestickChart.Line dataKey="average" curveType="basis" />
      <CandlestickChart.Tooltip />
    </CandlestickChart>
  )
};

export const Loading: Story = {
  render: () => (
    <CandlestickChart data={[] as typeof stockData} xDataKey="date" isLoading>
      <CandlestickChart.Grid />
      <CandlestickChart.XAxis />
      <CandlestickChart.YAxis />
      <CandlestickChart.Candles />
      <CandlestickChart.Tooltip />
    </CandlestickChart>
  )
};

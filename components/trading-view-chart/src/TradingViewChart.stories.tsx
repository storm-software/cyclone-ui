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
import {
  AreaSeries,
  BarSeries,
  BaselineSeries,
  CandlestickSeries,
  HistogramSeries,
  LineSeries
} from "lightweight-charts";
import { useEffect } from "react";
import { fireEvent, waitFor, within } from "storybook/test";
import { TradingViewChart, useTradingViewChart } from "./TradingViewChart";

// Seeded random walk, so every render (and screenshot) draws the same prices
const getPrices = (count: number, start: number, volatility: number) => {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const round = (value: number) => Number(value.toFixed(4));

  let close = start;

  return Array.from({ length: count }, (_, index) => {
    const open = close + (random() - 0.5) * volatility * 0.4;
    close =
      open +
      (random() - 0.48) * volatility +
      Math.sin(index / 6) * volatility * 0.3;

    return {
      time: new Date(Date.UTC(2026, 5, 1 + index)).toISOString().slice(0, 10),
      open: round(open),
      high: round(Math.max(open, close) + random() * volatility * 0.6),
      low: round(Math.min(open, close) - random() * volatility * 0.6),
      close: round(close),
      volume: Math.round((20 + random() * 80) * 100_000)
    };
  });
};

const prices = getPrices(120, 182, 4);
const candles = prices.map(({ volume: _, ...row }) => row);
const volume = prices.map(row => ({ time: row.time, value: row.volume }));
const closes = prices.map(row => ({ time: row.time, value: row.close }));
// 20-day moving average of the close, once there are 20 days
const average = prices.slice(19).map((row, index) => ({
  time: row.time,
  value:
    prices.slice(index, index + 20).reduce((sum, { close }) => sum + close, 0) /
    20
}));
const indexCloses = getPrices(120, 176, 3).map(row => ({
  time: row.time,
  value: row.close + 6
}));
const exchangeRate = getPrices(120, 1.54, 0.008).map(row => ({
  time: row.time,
  value: row.close
}));

const stockConfig = {
  price: { label: "ACME" },
  volume: { label: "Volume", colors: ["data-neutral-emphasis/30"] },
  average: { label: "20-day average", colors: ["data-blue-emphasis"] }
} satisfies ChartConfig;

const linesConfig = {
  stock: { label: "ACME" },
  index: { label: "Sector index" }
} satisfies ChartConfig;

// Volume along the bottom fifth, under the candles on its own scale
const volumeOptions = {
  priceScaleId: "",
  priceFormat: { type: "volume" },
  lastValueVisible: false,
  priceLineVisible: false
} as const;
const volumeScale = { scaleMargins: { top: 0.8, bottom: 0 } };
const paneVolumeOptions = { priceFormat: { type: "volume" } } as const;
const priceScale = { scaleMargins: { top: 0.1, bottom: 0.25 } };
const fourDecimals = {
  priceFormat: { type: "price", precision: 4, minMove: 0.0001 }
} as const;
const baselineOptions = {
  ...fourDecimals,
  baseValue: { type: "price", price: 1.6 }
} as const;

// Every story composes its own chart in `render`, so the meta takes no args.
const meta: Meta = {
  title: "Charts/TradingViewChart",
  component: TradingViewChart,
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
    <TradingViewChart aria-label="ACME daily prices" config={stockConfig}>
      <TradingViewChart.Series
        type={CandlestickSeries}
        dataKey="price"
        data={candles}
        priceScale={priceScale}
      />
      <TradingViewChart.Series
        type={HistogramSeries}
        dataKey="volume"
        data={volume}
        options={volumeOptions}
        priceScale={volumeScale}
      />
      <TradingViewChart.Series
        type={LineSeries}
        dataKey="average"
        data={average}
      />
      <TradingViewChart.Tooltip />
    </TradingViewChart>
  ),
  play: async ({ canvasElement }) => {
    const chart = await within(canvasElement).findByRole("img", {
      name: "ACME daily prices"
    });
    // The pane's top canvas takes the pointer events
    const pane = await waitFor(() => {
      const canvas = chart.querySelector("td canvas:last-of-type");
      if (!canvas) throw new Error("The chart hasn't drawn its pane yet");
      return canvas;
    });
    const { left, top, width, height } = pane.getBoundingClientRect();
    const point = { clientX: left + width * 0.75, clientY: top + height / 2 };
    await fireEvent.mouseEnter(pane, point);
    await fireEvent.mouseMove(pane, point);

    const tooltip = within(chart);
    await tooltip.findByText("Open");
    await tooltip.findByText("20-day average");
  }
};

export const Area: Story = {
  render: () => (
    <TradingViewChart aria-label="ACME closing prices" config={stockConfig}>
      <TradingViewChart.Series
        type={AreaSeries}
        dataKey="price"
        data={closes}
      />
      <TradingViewChart.Tooltip />
    </TradingViewChart>
  )
};

export const Lines: Story = {
  render: () => (
    <TradingViewChart
      aria-label="ACME and its sector index"
      config={linesConfig}>
      <TradingViewChart.Series
        type={LineSeries}
        dataKey="stock"
        data={closes}
      />
      <TradingViewChart.Series
        type={LineSeries}
        dataKey="index"
        data={indexCloses}
      />
      <TradingViewChart.Tooltip />
    </TradingViewChart>
  )
};

/** Above and below a base value, in the `up` and `down` colors. */
export const Baseline: Story = {
  render: () => (
    <TradingViewChart aria-label="GBP to USD exchange rate">
      <TradingViewChart.Series
        type={BaselineSeries}
        data={exchangeRate}
        options={baselineOptions}
      />
      <TradingViewChart.Tooltip />
    </TradingViewChart>
  )
};

// Gives the volume pane a quarter of the height; any Lightweight Charts API
// is reachable from a child through `useTradingViewChart`.
const PaneHeights = () => {
  const { chart } = useTradingViewChart();

  useEffect(() => {
    chart?.panes()[1]?.setStretchFactor(1 / 3);
  }, [chart]);

  return null;
};

/** Open, high, low and close bars, with the volume in a pane of its own. */
export const Panes: Story = {
  render: () => (
    <TradingViewChart aria-label="ACME daily bars" config={stockConfig}>
      <TradingViewChart.Series
        type={BarSeries}
        dataKey="price"
        data={candles}
      />
      <TradingViewChart.Series
        type={HistogramSeries}
        dataKey="volume"
        data={volume}
        options={paneVolumeOptions}
        paneIndex={1}
      />
      <PaneHeights />
      <TradingViewChart.Tooltip />
    </TradingViewChart>
  )
};

export const Loading: Story = {
  render: () => (
    <TradingViewChart aria-label="ACME daily prices" isLoading>
      <TradingViewChart.Series type={CandlestickSeries} data={candles} />
    </TradingViewChart>
  )
};

export const AttributionLogoOff: Story = {
  render: () => (
    <TradingViewChart aria-label="ACME daily prices" attributionLogo={false}>
      <TradingViewChart.Series type={CandlestickSeries} data={candles} />
    </TradingViewChart>
  )
};

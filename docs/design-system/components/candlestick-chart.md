---
title: Candlestick Chart
description: Reference for the CandlestickChart component, which draws open, high, low and close prices as candles.
documentType: reference
tags: [component, chart]
component:
  name: candlestick-chart
  package: "@cyclone-ui/candlestick-chart"
  stories:
    - title: Charts/CandlestickChart
      file: components/candlestick-chart/src/CandlestickChart.stories.tsx
---

# Candlestick Chart

`CandlestickChart` draws open, high, low and close (OHLC) prices as candles. Use it to show how a price moved over time, such as a stock or an exchange rate.

Hovering a candle shows a crosshair, with the pointer's price on the price axis and the candle's date on the x axis, and a tooltip with the candle's prices. The chart also supports volume bars, overlay lines such as moving averages, a glow, a zoom brush, and a loading state.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add candlestick-chart
pnpm install
```

- **File:** `CandlestickChart.tsx`. The CLI writes it to `<path>/candlestick-chart/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Chart](./chart.md), [Number Text](./number-text.md), and [Spinner](./spinner.md). Imports between copied components become relative paths.
- **Adds to `package.json`:** `motion` and `recharts`.

## Import

```tsx
import { CandlestickChart } from "@cyclone-ui/candlestick-chart";
```

Place the parts inside `CandlestickChart`. Outside it they throw.

## Usage

```tsx
const data = [
  { date: "2026-09-01", open: 182.1, high: 184.8, low: 180.8, close: 182.6, volume: 6_300_000 },
  { date: "2026-09-02", open: 182.6, high: 186.2, low: 182.0, close: 185.9, volume: 4_100_000 }
];

<CandlestickChart data={data} xDataKey="date">
  <CandlestickChart.Grid />
  <CandlestickChart.XAxis />
  <CandlestickChart.YAxis />
  <CandlestickChart.Volume />
  <CandlestickChart.Candles />
  <CandlestickChart.Crosshair />
  <CandlestickChart.Tooltip />
</CandlestickChart>
```

Each row needs `open`, `high`, `low` and `close` numbers. `volume` is optional.

`config` is optional and merges over the defaults:

| Key | Default | Used for |
| --- | --- | --- |
| `up` | `colors: ["data-green-emphasis"]` | Candles that close at or above their open. |
| `down` | `colors: ["data-red-emphasis"]` | Candles that close below their open. |
| `open`, `high`, `low` | `label: "Open"`, `"High"`, `"Low"` | Tooltip row labels. |
| `close` | `label: "Close"`, `colors: ["data-neutral-emphasis"]` | The tooltip row label and the brush preview color. |
| `volume` | `label: "Volume"` | The tooltip row label. Set `colors` to draw every volume bar in one color instead of the candle colors. |

Add a key for each `Line` series, with its label and color.

## Anatomy

```tsx
<CandlestickChart>
  <CandlestickChart.Grid />
  <CandlestickChart.XAxis />
  <CandlestickChart.YAxis />
  <CandlestickChart.Volume />
  <CandlestickChart.Candles />
  <CandlestickChart.Line />
  <CandlestickChart.Crosshair />
  <CandlestickChart.Tooltip />
  <CandlestickChart.Brush />
</CandlestickChart>
```

| Part | Renders | Purpose |
| --- | --- | --- |
| `CandlestickChart` | A [`ChartContainer`](./chart.md#props) (a Tamagui `YStack` around a Recharts `ResponsiveContainer`) that holds a Recharts `ComposedChart` with `accessibilityLayer`. SVG `<defs>` hold the intro reveal `<mask>`. | Owns the data, the merged config, the price-axis floor, the loading state, and the brush range. |
| `CandlestickChart.Candles` | A Recharts `Bar` over each row's low-to-high range, with a custom shape: an SVG `<g>` with a wick `<rect>` and a body `<rect>`. A glow adds an SVG `<filter>`. | The candles. |
| `CandlestickChart.Volume` | A Recharts `Bar` on its own hidden `XAxis` and `YAxis`, so the bars overlay the candles instead of sitting beside them. | Volume bars along the bottom of the plot. |
| `CandlestickChart.Line` | A Recharts `Line` on the price axis, without dots. | An overlay series, such as a moving average. |
| `CandlestickChart.XAxis`, `CandlestickChart.YAxis`, `CandlestickChart.Grid` | A Recharts `XAxis`, `YAxis`, and `CartesianGrid` | Axes and grid. They pass Recharts props through. Axes hide while the chart loads. |
| `CandlestickChart.Crosshair` | An SVG `<g>` in the Recharts cursor layer: two dashed lines and two badges (a `<rect>` with a `<text>`) | Hover lines with the pointer's price and the hovered date. |
| `CandlestickChart.Tooltip` | A Recharts `Tooltip` with Tamagui stacks and `BodyText` | The hovered candle's date, change, prices, volume, and line values. |
| `CandlestickChart.Brush` | Nothing by itself. The root draws a `ChartBrushView` (an area preview of `close`) under the chart. Its two handles have `role="slider"`. | Zoom range. |

Without an `XAxis` or `YAxis`, the root adds a hidden one: the x axis names the hovered date, and the price axis keeps the candles off a zero baseline.

While the chart loads, the series, axes, crosshair, and tooltip are hidden and the root draws a `LoadingIndicator`.

`CandlestickChartCandles`, `CandlestickChartVolume`, `CandlestickChartLine`, `CandlestickChartXAxis`, `CandlestickChartYAxis`, `CandlestickChartGrid`, `CandlestickChartCrosshair`, `CandlestickChartTooltip`, and `CandlestickChartBrush` are also exported by name. Use them in React Server Components, which cannot read `CandlestickChart.Candles` from a client module.

## Examples

The examples are the stories in [`CandlestickChart.stories.tsx`](../../../components/candlestick-chart/src/CandlestickChart.stories.tsx). The prices are a seeded random walk, so every render draws the same candles.

| Stories | What they show |
| --- | --- |
| `Base` | 60 days of stock prices with volume, a 10-day moving average, the crosshair, the tooltip, and a brush. Prices are formatted as dollars. |
| `Crosshair` | Exchange-rate prices at four decimals on a full grid, with the crosshair and a tooltip without Recharts' cursor. |
| `Glowing` | `glow` on the candles, purple falling candles, neutral volume bars, and a `basis` curve average, without axes. |
| `Loading` | The loading state (`isLoading` with empty data). |

## Props

### CandlestickChart

`CandlestickChart` also accepts `ChartContainer` props except `config`, `children`, and `footer`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `TData[]` | - | The rows. Each needs `open`, `high`, `low` and `close`. Required. |
| `xDataKey` | `keyof TData & string` | - | The category key, such as the date. The axes, tooltip, crosshair, and brush read it. Required. |
| `config` | `ChartConfig` | - | Colors and labels, merged over the defaults. See [Usage](#usage). |
| `children` | `ReactNode` | - | The composed parts. Required. |
| `formatValue` | `(value: number) => string` | up to 2 decimals or 5 significant digits | Formats prices in the tooltip and the crosshair badge. Pass the same function to `YAxis` `tickFormatter` to match the axis. |
| `formatLabel` | `(label: string \| number) => string` | `String` | Formats the x value in the tooltip and the crosshair badge. |
| `animationType` | `ChartAnimationType` | `"left-to-right"` | Intro wipe for every series. When the user prefers reduced motion, the intro is off. |
| `barCategoryGap` | `number \| string` | `"25%"` | Gap between candles. |
| `isLoading` | `boolean` | `false` | Hides the series and shows the loading indicator. |
| `chartProps` | Recharts `ComposedChart` props | - | Extra props for the Recharts composed chart. |

### CandlestickChart.Candles

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `glow` | `boolean` | `false` | Adds a soft glow in each candle's color. |
| `radius` | `number` | `1` | Corner radius of the bodies in pixels. |
| `maxBarSize` | `number` | `16` | The widest a candle gets when there are few of them. |
| `barProps` | Recharts `Bar` props | - | Extra props for the Recharts bar. |

A candle whose open equals its close still gets a 1 px body.

### CandlestickChart.Volume

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `heightRatio` | `number` | `0.2` | Share of the plot height the tallest bar takes. The price axis leaves the same share free. |
| `opacity` | `number` | `0.3` | Fill opacity of the bars. |

### CandlestickChart.Line

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `dataKey` | `string` | - | Series key. Required. Rows without a value leave a gap. |
| `curveType` | Recharts `CurveType` | `"monotone"` | Curve for this line. |
| `strokeVariant` | `"solid" \| "dashed"` | `"solid"` | The stroke style. |
| `lineProps` | Recharts `Line` props | - | Extra props for the Recharts line. |

The line stroke is 2 px wide, in the series' first config color.

### CandlestickChart.Crosshair

`Crosshair` takes no props. The price badge sits over the `YAxis` labels, or inside the plot when the axis is hidden. Both badges stay inside the chart's edges.

### CandlestickChart.Tooltip

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `defaultIndex` | `number` | - | The data index shown with no hover. |
| `cursor` | `boolean` | `false` | Shows Recharts' own hover line. `Crosshair` usually replaces it. |

### CandlestickChart.XAxis, CandlestickChart.YAxis, and CandlestickChart.Grid

The axes take Recharts `XAxis` and `YAxis` props. They default to `tickLine={false}`, `axisLine={false}`, and `tickMargin={8}`. `XAxis` also defaults to `dataKey` from `xDataKey` and `minTickGap={24}`.

`YAxis` defaults to `orientation="right"` and `width="auto"`. Its domain hugs the price range with round tick values, and leaves room for `Volume`. It measures its width again once web fonts load, so long labels aren't clipped.

`Grid` takes Recharts `CartesianGrid` props. It defaults to `vertical={false}` and `strokeDasharray="3 3"`.

### CandlestickChart.Brush

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `height` | `number` | `56` | Preview strip height in pixels. |
| `formatLabel` | `(value: unknown, index: number) => string` | - | Formats the range-handle labels. |
| `onChange` | `(range: ChartBrushRange) => void` | - | Fires as the range moves. |

## Related

- [Chart](./chart.md)
- [Bar chart](./bar-chart.md)
- [Composed chart](./composed-chart.md)

## Source

- [`components/candlestick-chart/src/CandlestickChart.tsx`](../../../components/candlestick-chart/src/CandlestickChart.tsx)
- [`components/candlestick-chart/src/CandlestickChart.stories.tsx`](../../../components/candlestick-chart/src/CandlestickChart.stories.tsx) (title: `Charts/CandlestickChart`)

---
title: TradingView Chart
description: Reference for the TradingViewChart component, which draws a TradingView Lightweight Charts chart in the Cyclone chart style.
documentType: reference
tags: [component, chart]
component:
  name: trading-view-chart
  package: "@cyclone-ui/trading-view-chart"
  stories:
    - title: Charts/TradingViewChart
      file: components/trading-view-chart/src/TradingViewChart.stories.tsx
---

# TradingView Chart

`TradingViewChart` draws a [TradingView Lightweight Charts](https://tradingview.github.io/lightweight-charts/) chart in the same style as the other Cyclone charts: theme text, a dashed hairline grid, a primary crosshair, and series colors from the shared `ChartConfig`. Use it for interactive financial charts that pan and zoom, such as stock prices with volume.

It takes any Lightweight Charts series type (candlestick, bar, line, area, baseline, histogram, or a custom series), several panes, overlay price scales, a hover tooltip, and a loading state. Lightweight Charts draws on a canvas, so the chart is web only, and it follows light and dark themes without remounting.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add trading-view-chart
pnpm install
```

- **File:** `TradingViewChart.tsx`. The CLI writes it to `<path>/trading-view-chart/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Chart](./chart.md), [Number Text](./number-text.md), and [Spinner](./spinner.md). Imports between copied components become relative paths.
- **Adds to `package.json`:** `lightweight-charts`.

## Import

```tsx
import { TradingViewChart } from "@cyclone-ui/trading-view-chart";
import { CandlestickSeries, HistogramSeries } from "lightweight-charts";
```

Place the parts inside `TradingViewChart`. Outside it they throw.

## Usage

```tsx
const candles = [
  { time: "2026-06-01", open: 182.1, high: 184.8, low: 180.8, close: 182.6 },
  { time: "2026-06-02", open: 182.6, high: 186.2, low: 182.0, close: 185.9 }
];
const volume = [
  { time: "2026-06-01", value: 6_300_000 },
  { time: "2026-06-02", value: 4_100_000 }
];

const config = {
  price: { label: "ACME" },
  volume: { label: "Volume", colors: ["data-neutral-emphasis/30"] }
} satisfies ChartConfig;

<TradingViewChart aria-label="ACME daily prices" config={config}>
  <TradingViewChart.Series type={CandlestickSeries} dataKey="price" data={candles} />
  <TradingViewChart.Series
    type={HistogramSeries}
    dataKey="volume"
    data={volume}
    options={{ priceScaleId: "", priceFormat: { type: "volume" } }}
    priceScale={{ scaleMargins: { top: 0.8, bottom: 0 } }}
  />
  <TradingViewChart.Tooltip />
</TradingViewChart>
```

Rows follow Lightweight Charts: unique `time` values (`"YYYY-MM-DD"` strings or UTC timestamps in seconds) in ascending order. Keep `data`, `options`, and `priceScale` objects stable between renders (module constants or `useMemo`): a new `data` array calls `setData` and refits the time scale. For live updates, call `update` on the series from its `ref`.

`config` is optional and merges over the defaults:

| Key | Default | Used for |
| --- | --- | --- |
| `up` | `colors: ["data-green-emphasis"]` | Rising candlesticks and bars, and baseline values above the base. |
| `down` | `colors: ["data-red-emphasis"]` | Falling candlesticks and bars, and baseline values below the base. |
| `open`, `high`, `low`, `close` | `label: "Open"`, `"High"`, `"Low"`, `"Close"` | Tooltip row labels. |

Add a key for each line, area, or histogram series, with its label and color, and pass it as the series' `dataKey`. A series without a config color takes the data palette color at its key's position in `config`. Colors are theme keys, color tokens, or CSS colors; a `key/NN` suffix sets the opacity, as in Tamagui (`"data-neutral-emphasis/30"`). The canvas can't read CSS variables, so theme keys are resolved to their values and re-applied when the theme changes.

## Anatomy

```tsx
<TradingViewChart>
  <TradingViewChart.Series />
  <TradingViewChart.Tooltip />
</TradingViewChart>
```

| Part | Renders | Purpose |
| --- | --- | --- |
| `TradingViewChart` | A Tamagui `YStack` with `role="img"` (16:9 unless it gets a height) around the `<div>` Lightweight Charts draws into, with `autoSize`. | Creates the chart once web fonts load, applies the Cyclone theme and then `options`, and removes the chart on unmount. |
| `TradingViewChart.Series` | Nothing in React: it adds a series to the chart. | One series of any Lightweight Charts type. |
| `TradingViewChart.Tooltip` | Tamagui stacks and `BodyText`, positioned over the chart. | The hovered time and each series' value, following the crosshair. |

`TradingViewChartSeries` and `TradingViewChartTooltip` are also exported by name. Use them in React Server Components, which cannot read `TradingViewChart.Series` from a client module.

For anything the parts don't cover (markers, price lines, primitives, pane sizes, time-scale events), read the chart from a child with `useTradingViewChart()`, or the series from `Series`' `ref`:

```tsx
const PaneHeights = () => {
  const { chart } = useTradingViewChart();

  useEffect(() => {
    chart?.panes()[1]?.setStretchFactor(1 / 3);
  }, [chart]);

  return null;
};
```

## Theme

| Chart part | Cyclone style |
| --- | --- |
| Background | Transparent, so the surface behind the chart shows. |
| Scale text | `subtle`, in the body font at the `xxs` size. |
| Grid | Dashed horizontal `hairline` lines, no vertical lines. Scale borders are hidden. |
| Crosshair | Dashed `primary` lines with `primary` labels, in normal (free) mode. |
| Pane separators | `hairline`. |
| Candlestick and bar series | `up` and `down` bodies, borders, and wicks. |
| Line and area series | The series color, 2 px wide. Areas fade from 40% to 0% of it. |
| Baseline series | `up` above the base and `down` below, with fading fills. |
| Histogram series | The series color. |

The TradingView attribution logo stays on, as the Lightweight Charts license asks for a link to tradingview.com. Turn it off with `options={{ layout: { attributionLogo: false } }}` only if your app links to TradingView elsewhere.

## Examples

The examples are the stories in [`TradingViewChart.stories.tsx`](../../../components/trading-view-chart/src/TradingViewChart.stories.tsx). The prices are a seeded random walk, so every render draws the same chart.

| Stories | What they show |
| --- | --- |
| `Base` | 120 days of candles with volume on an overlay scale, a 20-day moving average, and the tooltip. Its play function hovers the chart and checks the tooltip. |
| `Area` | One area series. |
| `Lines` | Two line series in the data palette colors. |
| `Baseline` | An exchange rate above and below a base value, at four decimals. |
| `Panes` | Open, high, low, and close bars, with the volume in a second pane sized by `useTradingViewChart`. |
| `Loading` | The loading state (`isLoading`). |

## Props

### TradingViewChart

`TradingViewChart` also accepts Tamagui `YStack` props except `children`, such as `height` and `aria-label`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `config` | `ChartConfig` | - | Colors and labels, merged over the defaults. See [Usage](#usage). |
| `options` | `DeepPartial<ChartOptions>` | - | Lightweight Charts chart options, applied over the Cyclone theme. |
| `isLoading` | `boolean` | `false` | Hides the series and shows the loading indicator. |
| `children` | `ReactNode` | - | The composed parts. |

### TradingViewChart.Series

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `type` | `SeriesDefinition<T>` | - | A Lightweight Charts series type, such as `CandlestickSeries` or a custom series definition. Required. |
| `data` | `SeriesDataItemTypeMap[T][]` | - | The rows, in ascending time order. Required. |
| `dataKey` | `string` | - | The `config` key that colors and labels the series. |
| `options` | `SeriesPartialOptionsMap[T]` | - | Lightweight Charts series options, applied over the theme colors. |
| `priceScale` | `DeepPartial<PriceScaleOptions>` | - | Options of the series' price scale, such as `scaleMargins`. |
| `paneIndex` | `number` | `0` | The pane to draw in. A new index adds a pane below. |
| `ref` | `Ref<ISeriesApi<T> \| null>` | - | The series API, for markers, price lines, and live `update` calls. |

Changing `type`, `paneIndex`, or `dataKey` replaces the series.

### TradingViewChart.Tooltip

`Tooltip` takes no props. It lists open, high, low, and close (with the change since the open) for candlestick and bar series, and one value for the others, formatted by each series' own price format. It sits at the top of the chart beside the crosshair and moves to the pointer's left on the right half.

## Related

- [Chart](./chart.md)
- [Candlestick chart](./candlestick-chart.md)
- [Line chart](./line-chart.md)

## Source

- [`components/trading-view-chart/src/TradingViewChart.tsx`](../../../components/trading-view-chart/src/TradingViewChart.tsx)
- [`components/trading-view-chart/src/TradingViewChart.stories.tsx`](../../../components/trading-view-chart/src/TradingViewChart.stories.tsx) (title: `Charts/TradingViewChart`)

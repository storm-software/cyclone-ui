---
title: Heatmap Chart
description: Reference for the HeatmapChart component, a GitHub-style calendar heatmap with one square per day colored by its value.
documentType: reference
tags: [component, chart, heatmap, calendar, recharts]
component:
  name: heatmap-chart
  package: "@cyclone-ui/heatmap-chart"
  stories:
    - title: Charts/HeatmapChart
      file: components/heatmap-chart/src/HeatmapChart.stories.tsx
---

# Heatmap Chart

`HeatmapChart` is a calendar heatmap in the shape of the GitHub contribution graph: one square per day, one column per week, and a color from a ramp that gets stronger as the day's value grows. Use it to show daily activity over a year, a quarter, or a month, such as contributions, deploys, workouts, or sales.

It is built on [Recharts](https://recharts.org) and the shared [Chart](./chart.md) parts, and ported from the [EvilCharts](https://evilcharts.com/docs/recharts/heatmap-chart) heatmap. Like the other Cyclone charts, it renders SVG on the web only.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add heatmap-chart
pnpm install
```

- **Files:** `HeatmapChart.tsx` and `utilities.ts`. The CLI writes them to `<path>/heatmap-chart/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md) and [Chart](./chart.md). Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core`, `motion`, and `recharts`.

## Import

```tsx
import { HeatmapChart } from "@cyclone-ui/heatmap-chart";
```

## Usage

```tsx
import type { ChartConfig } from "@cyclone-ui/chart";
import type { HeatmapDatum } from "@cyclone-ui/heatmap-chart";
import { HeatmapChart } from "@cyclone-ui/heatmap-chart";

const data: HeatmapDatum[] = [
  { date: "2025-06-02", value: 4 },
  { date: "2025-06-03", value: 11 }
  // …one entry per day that has a value
];

const config = {
  contributions: { label: "Contributions", colors: ["data-green-emphasis"] }
} satisfies ChartConfig;

<HeatmapChart data={data} config={config}>
  <HeatmapChart.Cell dataKey="contributions" />
  <HeatmapChart.MonthLabel />
  <HeatmapChart.DayLabel />
  <HeatmapChart.Tooltip />
  <HeatmapChart.Legend />
</HeatmapChart>;
```

The chart fills its parent's width. Without a `height`, it takes an aspect ratio that fits the grid at 640 px wide (and exactly, with a fixed `cellSize`). With a `height`, the cells fit the width, capped by the height, and the rows are centered vertically.

Keep `data` stable between renders (module level, state, or `useMemo`). A new array remounts every cell, which drops keyboard focus.

## Colors and levels

The config entry that `<HeatmapChart.Cell dataKey>` names gives the color ramp, with theme keys such as `data-green-emphasis`, so the ramp follows the light and dark themes:

- **One color** is split into four levels by opacity (25%, 50%, 75%, and 100%).
- **Several colors** make one level each, lightest first.

Days with no value are drawn as an empty cell in `ink` at 8% opacity. Values on the same date are added together, and days outside the range are dropped.

Without `thresholds`, `scale` decides where the levels split: `quantile` (default) spreads the non-zero days evenly across the levels, like GitHub, so a few huge days don't wash out the rest, and `linear` splits the min to max span evenly. `thresholds` sets the boundaries directly: `n` thresholds make `n + 1` levels, and a value equal to a threshold falls in the level above it.

## Anatomy

| Part | Renders | Purpose |
| ---- | ------- | ------- |
| `HeatmapChart` | The Chart `ChartContainer` with a Recharts `ScatterChart` | Owns the date window, the value to level mapping, the selection, and the loading skeleton. Props other than its own go to the container. |
| `HeatmapChart.Cell` | Nothing itself | Configures the cells: the config key, corner radius, gap, and whether days can be selected. Each day is an SVG `rect`. |
| `HeatmapChart.MonthLabel` | The top axis | Month names above the first week of each month. A label closer than 3 columns to the next is dropped. |
| `HeatmapChart.DayLabel` | The left axis | Weekday names beside the rows, in `subtle`. |
| `HeatmapChart.Tooltip` | A Recharts tooltip | The hovered day's date, then a swatch of its color, the series label, and its value. Hidden while loading. |
| `HeatmapChart.Legend` | A row under the chart | The "Less" label, a swatch per level (empty first), and the "More" label. Hidden while loading. |

`Cell`, `MonthLabel`, `DayLabel`, and `Legend` render nothing themselves: the root reads their props. Leave out any part except `Cell` to hide it.

## Examples

The examples are the stories in [`HeatmapChart.stories.tsx`](../../../components/heatmap-chart/src/HeatmapChart.stories.tsx).

| Story | What it shows |
| ----- | ------------- |
| `Base` | A year of contributions with every part. |
| `Clickable` | `isClickable` cells and `onSelectionChange`. The play clicks a day, moves a week right with the arrow keys, selects it with `Enter`, and clears it with `Space`. |
| `LoadingState` | `isLoading`: the skeleton grid with a shimmer sweep and the loading badge. |
| `CalendarYear` | `range={2025}` with `scale="linear"` and the legend on the left. |
| `MondayStart` | `weekStart="monday"` with a label on every row and a minutes `valueFormatter`. |
| `RoundedCells` | A quarter (`range={["2025-10-01", "2025-12-31"]}`) with `radius={6}`, `gap={5}`, and a currency formatter. |
| `Thresholds` | `thresholds={[3, 10]}` with a three-color ramp and "Quiet" and "Incident" legend labels. |
| `FixedCellSize` | One month at `cellSize={24}`, with a frosted-glass tooltip pinned to the top and a long `dateFormatter`. |

## Props

`HeatmapChart` accepts the `ChartContainer` props (Tamagui `YStack` props such as `height`) except `config`, `children`, and `footer`, plus:

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `data` | `HeatmapDatum[]` | — | One `{ date, value }` per day that has a value. `date` is an ISO date (`YYYY-MM-DD`). |
| `config` | `ChartConfig` | — | The label and colors of the series that `Cell` names. |
| `children` | `ReactNode` | — | The composed parts. |
| `range` | `number \| string \| [string, string]` | The 365 days ending on the latest date in `data` (or today) | A year (`2025`), a month (`"2025-03"`), or an inclusive pair of ISO dates. |
| `weekStart` | `"sunday" \| "monday"` | `"sunday"` | The day in each column's top row. |
| `cellSize` | `number` | — | A fixed cell size in pixels, gap included. Omitted, square cells fit the width, capped by the height. |
| `scale` | `"quantile" \| "linear"` | `"quantile"` | How values map to levels when there are no `thresholds`. |
| `thresholds` | `number[]` | — | Ascending level boundaries. |
| `defaultSelectedDate` | `string \| null` | `null` | The date selected on the first render. |
| `onSelectionChange` | `(selection: HeatmapSelection \| null) => void` | — | Called with `{ date, value }` when a day is selected, or `null` when it is cleared. Needs `isClickable` on `Cell`. |
| `isLoading` | `boolean` | `false` | Shows the loading skeleton. |
| `animation` | `boolean` | `true` | Master switch for the intro, which reveals the cells column by column. |
| `animationType` | `"none" \| "default"` | `"default"` | `"none"` turns the intro off. The OS "reduce motion" setting does too, and also parks the loading shimmer. |
| `chartProps` | `ComponentProps<typeof ScatterChart>` | — | Escape hatch for the Recharts `ScatterChart`, except `data`, `children`, and `margin`. |

`HeatmapChart.Cell`:

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `dataKey` | `string` | — | The config key whose colors form the ramp. |
| `radius` | `number` | `2` | Corner radius of each cell, in pixels. |
| `gap` | `number` | `3` | Space between cells, in pixels. |
| `isClickable` | `boolean` | `false` | Lets a click, `Enter`, or `Space` select a day, and adds keyboard navigation. Selecting the selected day clears it. |

`HeatmapChart.MonthLabel`:

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `labels` | `string[]` | `["Jan", …, "Dec"]` | Twelve month names, January first. |

`HeatmapChart.DayLabel`:

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `labels` | `string[]` | `["", "Mon", "", "Wed", "", "Fri", ""]` | Seven day names, Sunday first whatever the `weekStart`. An empty string hides that row's label. |

`HeatmapChart.Tooltip`:

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `variant` | `"default" \| "frosted-glass"` | `"default"` | The tooltip surface. |
| `roundness` | `"sm" \| "md" \| "lg" \| "xl"` | The `tooltip` radius token | Corner radius. |
| `position` | `"variable" \| "fixed"` | `"variable"` | `variable` follows the hovered cell; `fixed` pins the tooltip to the top and tracks only the cell's x position. |
| `dateFormatter` | `(date: string) => string` | "Mar 3, 2026" (en-US, UTC) | Formats the title. |
| `valueFormatter` | `(value: number) => string` | `value.toLocaleString()` | Formats the value. |

`HeatmapChart.Legend`:

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `align` | `"left" \| "right"` | `"right"` | The side the ramp sits on. |
| `lessLabel` | `string` | `"Less"` | The text before the ramp. |
| `moreLabel` | `string` | `"More"` | The text after the ramp. |

The package also exports the `HeatmapChartProps`, `HeatmapDatum`, `HeatmapRange`, `HeatmapWeekStart`, `HeatmapScale`, `HeatmapSelection`, `HeatmapAnimationType`, `HeatmapTooltipPosition`, and part props types.

## Accessibility

- Without `isClickable`, the cells are decorative and the tooltip is pointer-only, so describe the data in text near the chart.
- With `isClickable`, each day is a toggle `button` named from its date, value, and series label ("Jun 3, 2025: 3 Contributions"), with `aria-pressed` on the selected day.
- Only one day is in the tab order: the last one focused, else the selected day, else the latest day. `Up` and `Down` move a day, `Left` and `Right` move a week, and `Home` and `End` jump to the first and last day. Clicking a day focuses it, so the keys carry on from there.
- The focused day gets a 2 px ring in `primary-active`; the selected day keeps a 1.5 px `ink` ring, and the other days dim to 55%.

## Related

- [Chart](./chart.md)
- [Heartbeat Chart](./heartbeat-chart.md)
- [Bar Chart](./bar-chart.md)

## Source

- [`components/heatmap-chart/src/HeatmapChart.tsx`](../../../components/heatmap-chart/src/HeatmapChart.tsx)
- [`components/heatmap-chart/src/utilities.ts`](../../../components/heatmap-chart/src/utilities.ts)
- [`components/heatmap-chart/src/HeatmapChart.stories.tsx`](../../../components/heatmap-chart/src/HeatmapChart.stories.tsx) (title: `Charts/HeatmapChart`)

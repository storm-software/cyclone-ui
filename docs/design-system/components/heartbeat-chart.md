---
title: Heartbeat Chart
description: Reference for the HeartbeatChart component, a row of uptime bars colored by a service's health, with a details card for each bar.
documentType: reference
tags: [component, chart, uptime, status, monitoring]
component:
  name: heartbeat-chart
  package: "@cyclone-ui/heartbeat-chart"
  stories:
    - title: Charts/HeartbeatChart
      file: components/heartbeat-chart/src/HeartbeatChart.stories.tsx
---

# Heartbeat Chart

`HeartbeatChart` draws a row of bars, one per tick (usually a day), colored by the health of a monitored service: up, degraded, down, or no data. Use it on status pages and in monitor lists to show the last 30 or 90 days at a glance.

Hovering, focusing, or pressing a bar opens a card with that tick's status and date, a title, a description, and an optional action, such as a link to the incident. All the bars share one [Popover](./popover.md), so the card follows the pointer from bar to bar without closing, and the pointer can move into the card to reach its action.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add heartbeat-chart
pnpm install
```

- **File:** `HeartbeatChart.tsx`. The CLI writes it to `<path>/heartbeat-chart/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Badge](./badge.md), [Body Text](./body-text.md), [Eyebrow Text](./eyebrow-text.md), and [Popover](./popover.md). Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core`.

## Import

```tsx
import { HeartbeatChart } from "@cyclone-ui/heartbeat-chart";
```

## Usage

```tsx
import type { HeartbeatChartTick } from "@cyclone-ui/heartbeat-chart";
import { HeartbeatChart } from "@cyclone-ui/heartbeat-chart";
import { Link } from "@cyclone-ui/link";

const data: HeartbeatChartTick[] = [
  // …oldest first
  {
    status: "down",
    label: "Nov 14",
    title: "Webhook delivery returned 502s",
    description: "For 23 min, from 3 of 9 regions",
    action: (
      <Link href="/incidents/INC-0214" size="sm">
        Open incident INC-0214 →
      </Link>
    )
  },
  { status: "up", label: "Nov 15", title: "No incidents" }
];

<HeartbeatChart data={data} aria-label="Webhook delivery, last 90 days" />;
```

The chart fills its parent's width. Each bar takes an equal share of it, so 90 bars need about 270 px or more to stay readable.

## Anatomy

| Part | Renders | Purpose |
| ---- | ------- | ------- |
| `HeartbeatChart` | A Tamagui `View` with `role="group"`, `8xl` (32 px) tall | The row of bars, and the `Popover` they share. Props other than `data` and `statusLabels` go to this row. |
| Bar | A `Popover.Trigger` with `role="button"` | One per tick. The whole column, gaps included, is the hover target. The visible bar is 60% of the column wide, in the status color: `primary` in the `success`, `warning`, or `danger` theme, or `subtle` for no data. The bar the card shows gets a 2 px ring in `data-green-subtle`, `data-yellow-subtle`, `data-red-subtle`, or `data-neutral-emphasis`. |
| Card | `Popover.Content`, 300 px wide | The status and `label` as an [Eyebrow Text](./eyebrow-text.md) with a status-colored [Badge](./badge.md) dot, the `title` (semibold), the `description` (`sm`, `subtle`), and the `action` under a hairline divider. Parts that a tick leaves out are skipped. |

## Examples

The examples are the stories in [`HeartbeatChart.stories.tsx`](../../../components/heartbeat-chart/src/HeartbeatChart.stories.tsx).

| Story | What it shows |
| ----- | ------------- |
| `Base` | 90 days of one monitor with two slow days and an outage with a link to its incident. The play hovers the outage, then the next day. |
| `Keyboard` | `Tab` to the latest bar, `Home`, `End` and the arrow keys, then `Enter` into the card's link. |
| `Monitors` | A list of monitors as on a status dashboard: a status dot, the name and host, the chart under "90 days ago" and "Today" headers, uptime, and p50 latency. One monitor started 14 days in, so its first bars show no data. On small screens the name stacks above the chart and the numbers hide. |

## Props

`HeartbeatChart` accepts all props of a Tamagui `View` except `children`, plus:

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `data` | `HeartbeatChartTick[]` | — | The ticks, oldest first. Each one is a bar. |
| `statusLabels` | `Partial<Record<HeartbeatStatus, string>>` | `{ up: "Up", degraded: "Degraded", down: "Down", none: "No data" }` | The words for each status, in the card and in the bars' accessible names. Pass the ones to translate. |

`HeartbeatChartTick`:

| Field | Type | Description |
| ----- | ---- | ----------- |
| `status` | `"up" \| "degraded" \| "down" \| "none"` | The tick's health. `none` means no checks ran, such as before the monitor existed. |
| `label` | `string` | When the tick happened, such as "Nov 14". It follows the status in the card and names the bar for screen readers. |
| `title` | `ReactNode` | The card's headline. |
| `description` | `ReactNode` | Details under the title, such as how long it lasted and where. |
| `action` | `ReactNode` | A link or button under a divider. |

The package also exports the `HeartbeatChartProps`, `HeartbeatChartTick`, and `HeartbeatStatus` types, and `HEARTBEAT_STATUS_COLORS`. For each status, it holds the `theme`, the fill `color` in that theme, and the `ring` color of the bar whose card is open. Use it to draw a legend that matches the bars, as [System Status](./system-status.md) does.

## Accessibility

- Name the chart with `aria-label`, such as "API gateway, last 90 days". The row is a `group`, and each bar is a `button` named from its `label` and status ("Nov 14: Down").
- Only one bar is in the tab order: the latest at first, then the last one hovered or focused. The arrow keys move between bars, and `Home` and `End` jump to the first and last.
- Focusing a bar with the keyboard opens its card. `Enter` or `Space` moves focus to the first link or button in the card, `Escape` closes it, and focus goes back to the bar.
- The status color is never the only cue: the card and the bar's name spell the status out.

## Related

- [Popover](./popover.md)
- [System Status](./system-status.md) for a status page with a chart per service.
- [Bar Chart](./bar-chart.md)
- [Data Table](./data-table.md)

## Source

- [`components/heartbeat-chart/src/HeartbeatChart.tsx`](../../../components/heartbeat-chart/src/HeartbeatChart.tsx)
- [`components/heartbeat-chart/src/HeartbeatChart.stories.tsx`](../../../components/heartbeat-chart/src/HeartbeatChart.stories.tsx) (title: `Charts/HeartbeatChart`)

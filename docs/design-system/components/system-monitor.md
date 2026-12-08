---
title: System Monitor
description: A platform health dashboard with a Live mark, a window picker and Refresh button, headline metrics with their change, a chart beside recent incident activity, and a System Status below.
documentType: reference
tags: [component, dashboard, monitoring, metrics, block]
component:
  name: system-monitor
  package: "@cyclone-ui/system-monitor"
  stories:
    - title: Blocks/SystemMonitor
      file: components/system-monitor/src/SystemMonitor.stories.tsx
---

# System Monitor

`SystemMonitor` is a health dashboard for a platform. The header has the title, an optional pulsing Live mark, a description, buttons to pick a window such as 1h, 24h, or 7d, and a Refresh button. Below it are headline metrics, such as requests, error rate, and latency, each with its change from the previous period.

Under the metrics, a chart of one series over the window, such as request throughput, sits beside the recent incident activity. Each incident entry is a link to the incident's page: pressing anywhere on it follows the link. A [System Status](./system-status.md) with every service's uptime goes below the dashboard.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add system-monitor
pnpm install
```

- **File:** `SystemMonitor.tsx`. The CLI writes it to `<path>/system-monitor/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Area Chart](./area-chart.md), [Badge](./badge.md), [Body Text](./body-text.md), [Button](./button.md), [Icons](../icons/index.md), [System Status](./system-status.md), [Toggle](./toggle.md), and [Toggle Group](./toggle-group.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core` and `@tamagui/use-controllable-state`.

## Import

```tsx
import { SystemMonitor } from "@cyclone-ui/system-monitor";
import type { SystemMonitorChart, SystemMonitorMetric } from "@cyclone-ui/system-monitor";
```

## Usage

```tsx
const metrics: SystemMonitorMetric[] = [
  { label: "Requests", value: "1458.1k", change: 8.1, comparison: "vs previous day: 1348.8k" },
  { label: "Error rate", value: "0.43%", change: 2.4, comparison: "vs previous day: 0.42%" },
  { label: "p95 latency", value: "310ms", change: -1.3, comparison: "vs previous day: 314ms" }
];

const chart: SystemMonitorChart = {
  title: "Request throughput",
  total: "31,982",
  caption: "per hour, last 24h",
  data: [
    { label: "00:00", value: 1180 },
    { label: "01:00", value: 1240 }
    // …
  ]
};

<SystemMonitor
  description="Traffic, errors and saturation across every production service."
  live={true}
  onRefresh={refresh}
  metrics={metrics}
  chart={chart}
  incidents={[
    {
      id: "INC-2841",
      title: "Checkout API timeouts",
      severity: "critical",
      service: "payments-edge",
      date: "2026-12-07T09:12:00Z",
      description: "The charge endpoint exceeded its 8s budget on six consecutive calls.",
      href: "/incidents/INC-2841"
    }
  ]}
  services={services}
/>;
```

`services` takes the same `SystemStatusService[]` as [System Status](./system-status.md#props), and the status below shows them with its default 30, 60, and 90 day windows.

### Windows

The component doesn't load data. Pass `ranges` to show the window buttons, and load the window's `metrics` and `chart` when it changes:

```tsx
const [range, setRange] = useState("24h");

<SystemMonitor
  ranges={["1h", "24h", "7d"]}
  range={range}
  onRangeChange={setRange}
  metrics={windows[range].metrics}
  chart={windows[range].chart}
/>;
```

Without `range`, the window is uncontrolled: it starts at `defaultRange`, or the first of `ranges`, and `onRangeChange` still reports each pick.

### Metrics and incidents

- A metric's `change` shows as an arrow and its size without the sign, such as 8.1%. The arrow points up and to the right for a rise (or no change), and down and to the right for a fall. It is the same grey either way, because a rise is good for some metrics and bad for others, such as error rate. Use `comparison` to say what it compares with.
- Incident severities show as words in a theme's color: Critical in `danger`, Major in `warning`, and Minor in `subtle` text.
- An incident's `date` shows as a 24-hour time, such as `09:12`, with the date in front (`Dec 6, 09:12`) when it isn't today. The times update each minute.
- Without `chart`, the incident activity takes the full width. Without `chart` and `incidents`, that row hides. Without `metrics`, the metrics row hides.

## Anatomy

| Part | Renders | Purpose |
| --- | --- | --- |
| Header | A `<header>` with an `<h2>` title, the Live mark, the description, a [Toggle Group](./toggle-group.md) named "Window", and a Refresh [Button](./button.md) | Live is a pulsing green [Badge](./badge.md) dot and the word "Live". The toggle group shows when there is more than one range, and the button with `onRefresh`. Stacks on small screens. |
| Metrics | A list named "Metrics" of tiles, divided by hairlines | Each tile has the label, the value, the change, and the comparison. All tiles share one row on wide screens, two per row on medium screens, and one on small screens. |
| Chart | A `<section>` with an `<h3>` title, the `total`, the `caption`, and an [Area Chart](./area-chart.md) | 300 px tall, or 200 px on small screens. |
| Incident activity | A `<section>` with an `<h3>` and a list of incidents | 360 px wide beside the chart, or under it on medium and small screens. Each entry is a link with the title, severity, service, time, and description. |
| Status | A [System Status](./system-status.md) | Shows when `services` is set. |

## Accessibility

- The title is an `<h2>`. The chart's title and Incident activity are `<section>`s with `<h3>` headings.
- The Live dot is hidden from screen readers, and the word "Live" is read.
- The window buttons are toggle buttons (`aria-pressed`) in a group named "Window", each named with its window, such as "7d".
- The Refresh button is named "Refresh" and has a tooltip.
- Each metric's change has an image named "Up" or "Down" before the percentage.
- The chart's `aria-label` is its `title`.
- Each incident is a single link, named by its title and severity (`aria-labelledby`) and described by its service, time, and description (`aria-describedby`). The time is a `<time>` element with a machine-readable `dateTime`.
- The metrics and the incidents are lists named "Metrics" and "Incident activity".

## Examples

The examples are the stories in [`SystemMonitor.stories.tsx`](../../../components/system-monitor/src/SystemMonitor.stories.tsx).

| Stories | What they show |
| --- | --- |
| `Base` | A live dashboard with 1h, 24h, and 7d windows that each load their own metrics and chart, three incidents, and four services. The play function checks the metrics and each incident's link, picks 7d and checks its metrics, presses Refresh, and checks the System Status below. |
| `Overview` | No services, Live mark, or Refresh button: the metrics, the chart, and the incident activity only. |
| `FullScreen` | `fullScreen`: the dashboard as one edge-to-edge surface. |

## Props

`SystemMonitor` accepts the `View` props except `children`. They go to the wrapper around the dashboard and the status, so `maxWidth` limits both. It adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | `"Platform health"` | The heading. |
| `description` | `ReactNode` | None | A line under the title. |
| `live` | `boolean` | `false` | Shows a pulsing Live mark beside the title. |
| `ranges` | `string[]` | `[]` | The windows to pick from, such as `["1h", "24h", "7d"]`. The buttons show when there is more than one. |
| `range` | `string` | None | The picked window. Setting it makes the window controlled. Pass `onRangeChange` too. |
| `defaultRange` | `string` | The first of `ranges` | The initial window when uncontrolled. |
| `onRangeChange` | `(range: string) => void` | None | Called with the picked window, to load its metrics and chart. |
| `onRefresh` | `() => void` | None | Adds a Refresh button. |
| `metrics` | `SystemMonitorMetric[]` | `[]` | Headline metrics, such as requests, error rate, and latency. Labels must be unique. |
| `chart` | `SystemMonitorChart` | None | A chart of one series over the window, such as throughput. |
| `incidents` | `SystemMonitorIncident[]` | `[]` | Recent incidents, newest first. Each links to its page. |
| `services` | `SystemStatusService[]` | None | The services, shown in a [System Status](./system-status.md) below. |
| `fullScreen` | `boolean` | `false` | Fills the page edge to edge as one surface: no outer borders or rounded corners, and a hairline instead of the gap above the System Status. |

### SystemMonitorMetric

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `label` | `string` | Yes | What it measures, such as "Error rate". |
| `value` | `string` | Yes | The current value, formatted, such as "0.43%". |
| `change` | `number` | No | The change from the previous period, in percent, such as `8.1` or `-1.3`. |
| `comparison` | `string` | No | A line under the value, such as "vs previous day: 0.42%". |

### SystemMonitorChart

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `title` | `string` | Yes | The chart's heading and accessible name, such as "Request throughput". |
| `total` | `string` | No | A headline figure, such as the window's total. |
| `caption` | `string` | No | What the figure is, such as "per hour, last 24h". |
| `data` | `{ label: string; value: number }[]` | Yes | The points, oldest first. `label` is the x-axis label. |

### SystemMonitorIncident

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | A unique id. |
| `title` | `string` | Yes | What happened, such as "Checkout API timeouts". |
| `severity` | `"critical" \| "major" \| "minor"` | Yes | How bad it is. |
| `service` | `string` | No | The service it hit, such as "payments-edge". |
| `date` | `Date \| string \| number` | Yes | When it started. |
| `description` | `string` | No | A line or two about it. |
| `href` | `string` | Yes | The incident's page. The whole entry links to it. |

The package also exports the `SystemMonitorProps` and `SystemMonitorIncidentSeverity` types.

## Related

- [System Status](./system-status.md) for the status page below the dashboard.
- [Incident](./incident.md) for the page an incident entry can link to.
- [System Alerts](./system-alerts.md) for the alerts behind the incidents.
- [Area Chart](./area-chart.md) for the chart.

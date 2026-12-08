---
title: System Status
description: A status page with a headline for the system's health, the average uptime over 30, 60, or 90 days, and a row per service with its uptime, a heartbeat chart of its days, and links to its incidents.
documentType: reference
tags: [component, status, uptime, monitoring, block]
component:
  name: system-status
  package: "@cyclone-ui/system-status"
  stories:
    - title: Blocks/SystemStatus
      file: components/system-status/src/SystemStatus.stories.tsx
---

# System Status

`SystemStatus` is a status page for a system's services. The headline sums up their health from each service's latest day: All systems operational, Degraded performance, Partial outage, Major outage, or No status data, beside a square in the matching color. Under it is the services' average uptime over the window, such as "99.948% average uptime over 90 days".

Each service has a row with its name, a description such as its host, its uptime over the window, and a [Heartbeat Chart](./heartbeat-chart.md) of its days. Hovering or focusing a day opens its card. A day with an incident has an "Open incident INC-0214 →" link in its card. Pressing a service lists its degraded and down days, newest first, each with a link to its incident.

The 30d, 60d, and 90d buttons pick how many days the charts show. A legend under the list shows the colors for Operational, Degraded, and Outage.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add system-status
pnpm install
```

- **Files:** `SystemStatus.tsx` and `utils.ts`. The CLI writes them to `<path>/system-status/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Heartbeat Chart](./heartbeat-chart.md), [Icons](../icons/index.md), [Link](./link.md), [Toggle](./toggle.md), and [Toggle Group](./toggle-group.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core`.

## Import

```tsx
import { SystemStatus } from "@cyclone-ui/system-status";
import type { SystemStatusService } from "@cyclone-ui/system-status";
```

## Usage

```tsx
const services: SystemStatusService[] = [
  {
    id: "api",
    name: "API",
    description: "api.example.com",
    data: [
      // …one tick per day, oldest first, ending today
      {
        status: "down",
        label: "Dec 5",
        title: "Gateway returned 503s",
        description: "For 18 min",
        uptime: 98.75,
        incident: { id: "INC-0187", href: "/incidents/INC-0187" }
      },
      { status: "degraded", label: "Dec 6", title: "Responses slower than 1s" },
      { status: "up", label: "Dec 7", title: "No incidents" }
    ]
  }
];

<SystemStatus services={services} />;
```

Each service's `data` has one tick per day, oldest first, ending today. A tick with an `incident` links to it in two places: its card in the chart has an "Open incident INC-0187 →" link, and when the service is expanded, the tick's line in its incident list ends with an "INC-0187" link.

A service with fewer days than the window starts with No data days, so every row's bars line up. Its uptime counts only the days it has data for.

### Uptime

Each day counts its `uptime`. A day without one counts as 100%, or 0% when it is `down`. To count only the outage, pass `uptime` on down days, such as `98.75` for 18 minutes. A degraded day without `uptime` counts as fully up.

A service's uptime is the average of its days in the window. The header's average is the mean of the services' uptimes. Uptimes are cut, not rounded, to two decimals (three for the average), so a service that was ever down never reads 100%.

### Headline

The headline comes from each service's last tick, whatever the window:

| Latest days | Headline | Square |
| --- | --- | --- |
| No service has data for its latest day | No status data | Gray |
| Every service is down | Major outage | Red |
| Some services are down | Partial outage | Red |
| None are down, and any is degraded | Degraded performance | Yellow |
| Otherwise | All systems operational | Green |

Pass `title` to write your own. The squares and the legend use `HEARTBEAT_STATUS_COLORS` from [Heartbeat Chart](./heartbeat-chart.md), so they match the bars.

`utils.ts` exports the functions behind these numbers: `getUptime(ticks)`, `formatUptime(value, digits?)`, and `getSystemStatusLevel(latest)`, which returns a `SystemStatusLevel`: `operational`, `degraded`, `partial-outage`, `major-outage`, or `unknown`.

## Anatomy

| Part | Renders | Purpose |
| --- | --- | --- |
| Header | A `<header>` with a status square, an `<h2>` headline, the average uptime, and a [Toggle Group](./toggle-group.md) named "History" | The toggle group shows when there is more than one range. |
| Service | A list item with a button (a chevron, the name, the description, and the uptime) and a [Heartbeat Chart](./heartbeat-chart.md) | One service. The chart's bars use the words Operational, Degraded, Outage, and No data. The description hides on small screens. |
| Day card | The heartbeat chart's card | The day's status, date, title, and description, and an "Open incident INC-0214 →" [Link](./link.md) when the day has an `incident`. |
| Incidents | A list of the service's degraded and down days in the window, newest first | Shows when the service is expanded: each day's date, title, description, and incident [Link](./link.md). Shows "No incidents in the last 90 days." when there are none. |
| Footer | A `<footer>` with "90 days ago", the legend, and "Today" | Labels the ends of the charts. The end labels hide on small screens. |

## Accessibility

- The headline is an `<h2>`.
- The range buttons are toggle buttons (`aria-pressed`) in a group named "History". Each is named with its days, such as "30 days".
- The services are a list named "Services". Each service's button sets `aria-expanded`, and `aria-controls` while its incidents show. Its accessible name is the service's name, description, and uptime.
- Each chart is named with the service and the window, such as "Payments, last 90 days", and each bar with its date and status, such as "Nov 14: Outage". The chart's keyboard support is described in [Heartbeat Chart](./heartbeat-chart.md#accessibility).
- An expanded service's incidents are a list named with the service, such as "Payments incidents". Each incident link is named with its reference, such as "Incident INC-0214".
- The legend is a list named "Legend". The headline, the cards, and the bars' names spell the status out, so color is never the only cue.

## Examples

The examples are the stories in [`SystemStatus.stories.tsx`](../../../components/system-status/src/SystemStatus.stories.tsx).

| Stories | What they show |
| --- | --- |
| `Base` | Six services over 90 days, with slow days and outages linked to incidents. One service was added 30 days in, so its first bars show no data. The play function hovers an outage and checks its card's incident link, expands Payments and checks that its incidents and links list newest first, then picks 30 days and checks that the chart and the list shorten. |
| `Outage` | The same services with Webhooks down today, so the headline reads Partial outage. |
| `FullScreen` | `fullScreen`: edge to edge, without the outer border and rounded corners. |

## Props

`SystemStatus` accepts the `View` props except `children`, such as `maxWidth`, and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `services` | `SystemStatusService[]` | Required | The services, one row each, in this order. |
| `ranges` | `number[]` | `[30, 60, 90]` | The windows to pick from, in days. The largest shows first. With only one, there are no buttons. With none, the longest history shows. |
| `title` | `string` | None | Replaces the headline worked out from each service's latest day. |
| `fullScreen` | `boolean` | `false` | Fills the page edge to edge, without the outer border and rounded corners. |

### SystemStatusService

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | A unique id. |
| `name` | `string` | Yes | The service's name. |
| `description` | `string` | No | A line beside the name, such as its host. |
| `data` | `SystemStatusTick[]` | Yes | One tick per day, oldest first, ending today. |

### SystemStatusTick

A [`HeartbeatChartTick`](./heartbeat-chart.md#props) without `action`, plus `uptime` and `incident`:

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `status` | `"up" \| "degraded" \| "down" \| "none"` | Yes | The day's health. `none` means no checks ran. |
| `label` | `string` | No | The day, such as "Nov 14". It names the bar for screen readers and starts the day's line in the incident list. |
| `title` | `ReactNode` | No | The card's headline, and the day's line in the incident list. Without one, the list shows the status. |
| `description` | `ReactNode` | No | Details under the title, such as how long it lasted. |
| `uptime` | `number` | No | How much of the day the service was up, as a percentage. Defaults to 100, or 0 for a `down` day. |
| `incident` | `SystemStatusIncident` | No | The incident the day is part of: its reference `id`, such as "INC-2841", which is the link's text, and its `href`. |

The package also exports the `SystemStatusProps`, `SystemStatusIncident`, and `SystemStatusLevel` types.

## Related

- [Heartbeat Chart](./heartbeat-chart.md) for a single service's chart.
- [System Monitor](./system-monitor.md) for a health dashboard with a `SystemStatus` below it.
- [Incident](./incident.md) for an incident's page, and [System Alerts](./system-alerts.md) for the alerts behind it.

---
title: System Alerts
description: An inbox of system alerts with firing and pending counts, state filters, and a search, where each alert shows its rule, incident link, recent samples, and value, and opens to Mark resolved and Silence buttons.
documentType: reference
tags: [component, alerts, monitoring, inbox, block]
component:
  name: system-alerts
  package: "@cyclone-ui/system-alerts"
  stories:
    - title: Blocks/SystemAlerts
      file: components/system-alerts/src/SystemAlerts.stories.tsx
---

# System Alerts

`SystemAlerts` lists a system's alerts in the order you pass them. Each row shows the rule's name and severity, the service it watches, its condition (such as `p99 latency > 8s for 5m`), and a link to its incident when it has one. To the right are its latest samples as small bars, its latest value, and how long it has been pending or firing. Bars that cross the threshold take the severity's color. A crossed-out bell marks a silenced alert.

The header counts the firing and pending alerts and shows how often the rules run. The All, Firing, Pending, and Resolved filters show how many alerts each one holds, and a search box finds alerts by rule name, service, or condition. Pressing an alert shows its description, with Mark resolved and Silence buttons when you pass `onResolve` and `onSilence`.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add system-alerts
pnpm install
```

- **Files:** `SystemAlerts.tsx` and `utils.ts`. The CLI writes them to `<path>/system-alerts/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Button](./button.md), [Empty](./empty.md), [Icons](../icons/index.md), [Link](./link.md), [Search Input](./search-input.md), [Toggle](./toggle.md), and [Toggle Group](./toggle-group.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core`.

## Import

```tsx
import { SystemAlerts } from "@cyclone-ui/system-alerts";
import type { SystemAlert } from "@cyclone-ui/system-alerts";
```

## Usage

```tsx
const alerts: SystemAlert[] = [
  {
    id: "checkout-p99",
    title: "Checkout p99 above budget",
    severity: "critical",
    state: "firing",
    service: "payments-edge",
    condition: "p99 latency > 8s for 5m",
    value: "11.4s",
    since: "2026-12-07T09:04:00Z",
    history: [3.1, 2.8, 3.4, 6.2, 8.4, 9.1, 10.2, 11.4],
    threshold: 8,
    description: "Drain the failing region, then raise the charge worker pool to 240.",
    incident: { id: "INC-2841", href: "/incidents/INC-2841" }
  },
  {
    id: "cache-hit",
    title: "Cache hit ratio dropped",
    severity: "warning",
    state: "resolved",
    service: "catalog-api",
    condition: "hit ratio < 90% for 10m",
    value: "94%",
    since: "2026-12-07T07:30:00Z",
    resolvedAt: "2026-12-07T08:07:00Z",
    history: [91, 88, 87, 89, 93, 94],
    threshold: 90,
    thresholdDirection: "below"
  }
];

<SystemAlerts alerts={alerts} evaluationInterval="30s" />;
```

An alert with an `incident` shows its reference as a link in its row, after the service and condition.

### Resolving and silencing

The component doesn't change the alerts. Update `alerts` from the callbacks, for example by setting `state` and `resolvedAt`, or `silencedUntil`:

```tsx
<SystemAlerts
  alerts={alerts}
  evaluationInterval="30s"
  onResolve={alert => resolveAlert(alert.id)}
  onSilence={alert => silenceAlert(alert.id, "2h")}
  silenceDuration="2h"
  onSilenceAll={() => silenceFiringAlerts("2h")}
/>
```

- Mark resolved shows on expanded pending and firing alerts.
- Silence shows on expanded pending and firing alerts that aren't silenced. `silenceDuration` is only its label, such as "Silence 2h". Your `onSilence` decides how long, by setting `silencedUntil`.
- An alert is silenced while `silencedUntil` is in the future.
- Silence firing in the header is disabled when every firing alert is already silenced.

### States, values, and samples

- `firing` alerts break their rule now. `pending` alerts break it, but not yet for the rule's full duration. `resolved` alerts no longer break it.
- Severities show as words in a theme's color: Critical in `danger`, Warning in `warning`, and Info in `info`. A firing alert's value is in the severity's color too.
- Under the value, pending and firing alerts show how long since `since`, such as `38m` or `1h 04m`, and the time refreshes every minute. Resolved alerts show "resolved" and the time from `resolvedAt`, such as `resolved 08:07`.
- The bars scale between the lowest and highest of the samples and the `threshold`. A sample crosses the threshold by going above it, or below it with `thresholdDirection: "below"`. A resolved alert's bars are all grey. The bars hide on small screens.

`utils.ts` exports the helpers the component uses: `formatAlertDuration(ms)`, `formatAlertTime(date, now?)`, `isAlertBreach(value, threshold, direction?)`, and `matchesAlertQuery(alert, text)`.

## Anatomy

| Part | Renders | Purpose |
| --- | --- | --- |
| Header | A `<header>` with an `<h2>` title, the firing and pending counts, the evaluation interval, and a Silence firing [Button](./button.md) | The button shows with `onSilenceAll`. |
| Filters | A [Toggle Group](./toggle-group.md) named "Filter alerts", with All, Firing, Pending, and Resolved and their counts | Changing the filter closes the expanded alert. |
| Search | A [Search Input](./search-input.md) named "Search alerts" | Matches the rule's name, service, or condition, ignoring case. Full width on small screens. |
| Alert | A list item with a chevron, the title, severity, and silenced icon, the service, condition, and incident [Link](./link.md), the bars, the value, and the duration | One alert. Pressing the row, anywhere but the link, expands it when it has details. One alert is expanded at a time. |
| Details | The `description`, then Mark resolved and Silence buttons | Shows under the expanded alert. |
| Empty state | An [Empty](./empty.md) with a crossed-out bell | "No alerts" when there are none, or "No matching alerts" when the filter or search hides them all. |
| Footer | "Showing 3 of 7 alerts" | Counts the alerts the filter and search leave. |

## Accessibility

- The list is named with `title`, "Alerts" by default.
- An alert with details has a button over its whole row, named with its title and severity, such as "Error rate spike Critical". It sets `aria-expanded`, and `aria-controls` while the details show. An alert with nothing to show (no description and no buttons) has no button, and its chevron is hidden.
- The incident link sits above the row's button, so pressing it follows the link instead of expanding the alert. It is named with the reference, such as "Incident INC-2841".
- A silenced alert has an image named with when silencing ends, such as "Silenced until 14:02".
- The bars are hidden from screen readers. The value and the condition give the same information in words.
- The filter items are toggle buttons (`aria-pressed`) in a group named "Filter alerts".
- The footer count is a `status` live region, so screen readers announce it when a filter or search changes the list.

## Examples

The examples are the stories in [`SystemAlerts.stories.tsx`](../../../components/system-alerts/src/SystemAlerts.stories.tsx).

| Stories | What they show |
| --- | --- |
| `Base` | Seven alerts: three firing, two pending, and two resolved, with links to three incidents and two rules that watch for values below their threshold. The play function checks the counts and an incident link, filters to Firing, searches for "invoice", expands an alert and presses Mark resolved, then presses Silence firing, which silences the two firing alerts left and disables the button. |
| `ReadOnly` | The same alerts without callbacks: alerts expand to their description only, alerts without one don't expand, and the header has no Silence firing button. |
| `Empty` | No alerts: the empty state. |
| `FullScreen` | `fullScreen`: edge to edge, without the outer border and rounded corners. |

## Props

`SystemAlerts` accepts the `View` props except `children`, such as `maxWidth` and `maxHeight`, and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `alerts` | `SystemAlert[]` | Required | The alerts, in the order to list them. |
| `title` | `string` | `"Alerts"` | The heading, and the list's name. |
| `evaluationInterval` | `string` | None | How often the rules run, such as "30s". Shows as "evaluated every 30s". |
| `onResolve` | `(alert: SystemAlert) => void` | None | Adds a Mark resolved button to expanded pending and firing alerts. |
| `onSilence` | `(alert: SystemAlert) => void` | None | Adds a Silence button to expanded pending and firing alerts that aren't silenced. |
| `silenceDuration` | `string` | `"2h"` | How long `onSilence` silences an alert for, shown on its button. |
| `onSilenceAll` | `() => void` | None | Adds a Silence firing button to the header. |
| `fullScreen` | `boolean` | `false` | Fills the page edge to edge, without the outer border and rounded corners. |

### SystemAlert

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | A unique id. |
| `title` | `string` | Yes | The rule's name, such as "Checkout p99 above budget". |
| `severity` | `"critical" \| "warning" \| "info"` | Yes | How bad it is. |
| `state` | `"firing" \| "pending" \| "resolved"` | Yes | Whether it breaks its rule now. |
| `service` | `string` | Yes | The service it watches, such as "payments-edge". |
| `condition` | `string` | No | The rule, such as `p99 latency > 8s for 5m`. |
| `value` | `string` | No | The latest value, formatted, such as "11.4s". |
| `since` | `Date \| string \| number` | Yes | When it started pending or firing. |
| `resolvedAt` | `Date \| string \| number` | No | When it resolved, shown in place of the duration. |
| `silencedUntil` | `Date \| string \| number` | No | Until when its notifications are silenced. |
| `description` | `ReactNode` | No | Shown when the alert is expanded, such as the runbook's first step. |
| `history` | `number[]` | No | The latest samples, oldest first, drawn as bars. |
| `threshold` | `number` | No | Samples that cross it take the severity's color. |
| `thresholdDirection` | `"above" \| "below"` | No | Whether a sample crosses `threshold` by going above it (the default) or below it. |
| `incident` | `SystemAlertIncident` | No | The incident the alert is attached to: its reference `id`, such as "INC-2841", which is the link's text, and its `href`. |

The package also exports the `SystemAlertsProps`, `SystemAlertIncident`, `SystemAlertSeverity`, and `SystemAlertState` types.

## Related

- [Incident](./incident.md) for an incident's page, where an alert's link can lead.
- [System Status](./system-status.md) and [System Monitor](./system-monitor.md) for the health of every service over time.
- [Notifications](./notifications.md) for an inbox of a user's notifications.

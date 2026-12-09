---
title: Run Log
description: A block that follows an agent or pipeline run, with its status, elapsed time and a Stop button, and tabs for the run's steps and a terminal-style log you can filter by level.
documentType: reference
tags: [component, run-log, agent, activity, log, block]
component:
  name: run-log
  package: "@cyclone-ui/run-log"
  stories:
    - title: Blocks/RunLog
      file: components/run-log/src/RunLog.stories.tsx
---

# Run Log

`RunLog` follows a run, such as an agent's task or a data pipeline. Its header shows the run's title, its status (Running, Done, Failed, or Stopped), how long it has taken, and a Stop button while it runs. Two tabs show the run in two ways:

- **Steps** lists the run's steps in order. Each one has an icon for its status (a check when done, a spinner while running, a cross when failed, and nothing while pending) and its duration.
- **Log** shows the run's log lines in the code font, as a terminal does. Each line shows its time, level, an optional source (such as a service), and its message. The All, Error, Warn, Info, and Debug filters show the lines of one level, and a count shows how many lines there are. Error lines are highlighted.

The log follows new lines while it is scrolled to the end. When the reader scrolls back up, it stays where they are.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add run-log
pnpm install
```

- **Files:** `RunLog.tsx` and `utils.ts`. The CLI writes them to `<path>/run-log/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Button](./button.md), [Icons](../icons/index.md), [Scroll View](./scroll-view.md), [Tabs](./tabs.md), [Toggle](./toggle.md), and [Toggle Group](./toggle-group.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core`.

## Import

```tsx
import { RunLog } from "@cyclone-ui/run-log"
import type { RunLogLine, RunLogStep } from "@cyclone-ui/run-log"
```

## Usage

Pass the run's steps and log lines. `RunLog` does not keep its own clock or list, so update `elapsed`, `steps`, and `lines` as the run progresses:

```tsx
const steps: RunLogStep[] = [
  {
    id: "ledger",
    title: "Loaded October general ledger",
    status: "done",
    duration: 400
  },
  {
    id: "match",
    title: "Reconciling flagged entries",
    status: "running",
    duration: 9_800
  },
  { id: "post", title: "Post adjustments to the ledger" }
]

const lines: RunLogLine[] = [
  { id: "1", time: 0, message: "Starting run for workspace acme-analytics" },
  {
    id: "2",
    time: 5_200,
    level: "warn",
    message: "Rate limit hit on halcyon, backing off 2s"
  },
  {
    id: "3",
    time: 12_000,
    level: "error",
    message: "Write to reporting.accounts timed out after 30s"
  }
]

;<RunLog
  title="Reconcile October invoices"
  status="running"
  elapsed={20_200}
  steps={steps}
  lines={lines}
  onStop={() => cancelRun()}
/>
```

Pass `defaultTab="log"` to open the log first.

### Times

A line's `time` can be a number of milliseconds since the run started, shown as a stopwatch (`0:05.2`), or a string to show as it is, such as a clock time (`09:04:00`). `elapsed` and step durations are shown in seconds (`9.8s`), and in minutes and seconds from one minute (`2m 05s`). `utils.ts` exports the functions that format them, `formatRunTime` and `formatRunDuration`.

### Sources

Give lines a `source`, such as a service or a connector, to show it in a column between the level and the message. On small screens the source is shown before the message instead.

## Anatomy

| Part    | Renders                                                                                                                       | Purpose                                                                                                                                                      |
| ------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Header  | A `<header>` with an `<h2>` title, the status in a `role="status"` region, the elapsed time, and a Stop [Button](./button.md) | Shows how the run stands. The Stop button shows only while the run is running and `onStop` is set.                                                           |
| Tabs    | [Tabs](./tabs.md) named Steps and Log                                                                                         | Switch between the steps and the log.                                                                                                                        |
| Steps   | An ordered list in a scrolling panel                                                                                          | One item per step, with its status icon (an image named Done, Running, Failed, or Pending), title, and duration. The running step has `aria-current="step"`. |
| Filters | A [Toggle Group](./toggle-group.md) named "Filter the log by level", and a line count                                         | Show the lines of one level, or all of them.                                                                                                                 |
| Log     | An ordered list with `role="log"` in a scrolling panel                                                                        | One item per line, in the code font.                                                                                                                         |

## Accessibility

- The status is in a `role="status"` region, so screen readers announce it when it changes. The elapsed time is outside it, so the ticking clock is not announced.
- The log list has `role="log"`, which screen readers treat as a polite live region for new lines.
- The filter items are toggle buttons (`aria-pressed`) in a group named "Filter the log by level".
- The level of a line is written out (Error, Warn, Info, Debug), so it does not depend on color.

## Examples

The examples are the stories in [`RunLog.stories.tsx`](../../../components/run-log/src/RunLog.stories.tsx).

| Stories       | What they show                                                                                                                                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Base`        | A running run with 12 steps and 20 log lines. The play function checks the status and the running step, presses Stop, opens the Log tab, and checks the Warn, Error, and All filters and the line count.           |
| `Streaming`   | A run played back on a timer. The play function checks that the log follows new lines at the end, that it stays put after the reader scrolls up, and that Stop changes the status to Stopped and hides the button. |
| `Failed`      | A failed run, with a failed step and no Stop button.                                                                                                                                                               |
| `WithSources` | Lines with clock times and a source column, like a service's live tail.                                                                                                                                            |
| `FullScreen`  | `fullScreen`: edge to edge, without the rounded corners.                                                                                                                                                           |

## Props

`RunLog` accepts the `View` props, such as `width`, `padding`, and the border props, and adds these props:

| Prop         | Type                                          | Default     | Description                                   |
| ------------ | --------------------------------------------- | ----------- | --------------------------------------------- |
| `title`      | `string`                                      | None        | What the run does. Required.                  |
| `status`     | `"running" \| "done" \| "error" \| "stopped"` | `"running"` | How the run stands.                           |
| `elapsed`    | `number`                                      | None        | How long the run has taken, in milliseconds.  |
| `steps`      | `RunLogStep[]`                                | `[]`        | The run's steps, in order.                    |
| `lines`      | `RunLogLine[]`                                | `[]`        | The run's log, oldest first.                  |
| `onStop`     | `() => void`                                  | None        | Shows a Stop button while the run is running. |
| `defaultTab` | `"steps" \| "log"`                            | `"steps"`   | The tab shown first.                          |
| `fullScreen` | `boolean`                                     | `false`     | Fills the page edge to edge, without the rounded corners. |

### RunLogStep

| Field      | Type                                          | Required | Description                                                   |
| ---------- | --------------------------------------------- | -------- | ------------------------------------------------------------- |
| `id`       | `string`                                      | Yes      | A unique id.                                                  |
| `title`    | `string`                                      | Yes      | What the step does.                                           |
| `status`   | `"pending" \| "running" \| "done" \| "error"` | No       | How the step stands. Defaults to `pending`.                   |
| `duration` | `number`                                      | No       | How long the step took, or has taken so far, in milliseconds. |

### RunLogLine

| Field     | Type                                     | Required | Description                                                     |
| --------- | ---------------------------------------- | -------- | --------------------------------------------------------------- |
| `id`      | `string`                                 | Yes      | A unique id.                                                    |
| `time`    | `number \| string`                       | Yes      | Milliseconds since the run started, or a time to show as it is. |
| `level`   | `"error" \| "warn" \| "info" \| "debug"` | No       | The line's severity. Defaults to `info`.                        |
| `source`  | `string`                                 | No       | Where the line came from, such as a service.                    |
| `message` | `string`                                 | Yes      | The line's text.                                                |

## Related

- [Terminal](./terminal.md) for one command's raw output.
- [Task](./task.md) and [Plan](./plan.md) for an agent's steps inside a conversation.
- [AI Usage List](./ai-usage-list.md) for a log of AI API requests.

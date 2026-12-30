---
title: AI Usage List
description: A log of AI API requests with their status, endpoint, model, tokens, latency, and cost.
documentType: reference
tags: [component, ai, usage, billing, table, log]
component:
  name: ai-usage-list
  package: "@cyclone-ui/ai-usage-list"
  stories:
    - title: AI/AIUsageList
      file: components/ai-usage-list/src/AIUsageList.stories.tsx
---

# AI Usage List

`AIUsageList` shows recent requests to an AI API, newest first. Each row shows the request's time, a status icon, the endpoint, the model, the total tokens, the latency, and the cost. Clicking a row, or its chevron button, opens its details: the request ID, model, status, input and output tokens, and the exact latency. One request is open at a time.

The header counts the requests shown and totals their cost. The All, Capped, and Errors filters narrow the list to requests that stopped at the output token limit or failed, and the count and total follow the filter.

Pressing a column's name sorts by it: highest (or last) first, then lowest first, then back to the order of `requests`. Sorting by a second column breaks the ties of the first. The Request and Model columns also have a filter button, shown while the pointer is over the header, that lists their values to check or uncheck. The count and total follow these filters too.

It is built on [Data Table](./data-table.md) and its [expandable rows](./data-table.md#expandable-rows).

For plan limits and usage across providers and models, use [AI Usage Limits](./ai-usage-limits.md).

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add ai-usage-list
pnpm install
```

- **Files:** `AIUsageList.tsx`. The CLI writes it to `<path>/ai-usage-list/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Data Table](./data-table.md), [Icons](../icons/index.md), [Table](./table.md), [Toggle](./toggle.md), and [Toggle Group](./toggle-group.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core` and `@tanstack/react-table`.

## Import

```tsx
import { AIUsageList } from "@cyclone-ui/ai-usage-list";
import type { AIUsageRequest } from "@cyclone-ui/ai-usage-list";
import { Claude, Deepseek } from "@cyclone-ui/icons";
```

## Usage

```tsx
const requests: AIUsageRequest[] = [
  {
    id: "req_8f2183",
    date: "2026-11-30T14:31:22Z",
    endpoint: "/v1/messages",
    model: "Claude Sonnet",
    modelIcon: Claude,
    status: "capped",
    inputTokens: 185_000,
    outputTokens: 2_300,
    latency: 12_940,
    cost: 0.5884
  },
  {
    id: "req_8f2179",
    date: "2026-11-30T14:30:31Z",
    endpoint: "/v1/chat/completions",
    model: "DeepSeek Chat",
    modelIcon: Deepseek,
    status: "error",
    statusText: "Upstream timeout",
    inputTokens: 23_000,
    outputTokens: 0,
    latency: 400,
    cost: 0.0011
  }
];

<AIUsageList requests={requests} />;
```

The list shows the current `requests`, so pass a new array as requests arrive. A request's `id` keeps it open when the list changes.

### Formatting

- **Time:** `date` takes a `Date`, an ISO string, or a timestamp, shown as a 24-hour time in the user's time zone, such as `14:31:22`.
- **Tokens:** the row shows input plus output tokens in compact form, such as `3.9K` or `187K`. The details show each.
- **Latency:** milliseconds, shown in seconds: one decimal in the row (`12.9s`) and two in the details (`12.94s`).
- **Cost:** US dollars with four decimals, such as `$0.0011`, because one request often costs a fraction of a cent.

### Small screens

Below the `sm` breakpoint the time, model, tokens, and latency columns hide. The time and model move to a second line under the endpoint, and the details use two columns.

## Anatomy

| Part | Renders | Purpose |
| --- | --- | --- |
| Header | An `<h2>` title, the "Last N calls" count, and the "$X billed" total | Sums the requests the filter shows. |
| Filters | A [Toggle Group](./toggle-group.md) named "Filter requests" with All, Capped, and Errors | Narrows the list by status. |
| Table | A [Data Table](./data-table.md) without pagination, with its sorting on every column and its filters on Request and Model | One row per request. |
| Status icon | A check (completed), a warning triangle (capped, `warning` theme), or a cross (error, `danger` theme), as an image named after the status | Shows how the request ended. |
| Expand column | The Data Table expand button, in the last column | Opens and closes a request's details. |
| Details | A grid of label and value pairs under the open row | The request ID, model, status, input tokens, output tokens, and latency. |

## Accessibility

- The status icon is an image whose name is the request's `statusText`, or its status label (`Completed`, `Truncated at max tokens`, or `Failed`).
- Each chevron button is named "Expand row N" or "Collapse row N" and sets `aria-expanded`.
- The filter items are toggle buttons (`aria-pressed`) in a group named "Filter requests".

## Examples

The examples are the stories in [`AIUsageList.stories.tsx`](../../../components/ai-usage-list/src/AIUsageList.stories.tsx).

| Stories | What they show |
| --- | --- |
| `Base` | Eight requests, one capped and one failed. The play function checks the count and total, opens a request by clicking its row, opens another with its chevron (which closes the first), and closes it. |
| `Filters` | The play function picks Errors and Capped and checks the rows, count, and total for each. |
| `Sorting` | The play function sorts by cost, highest first, then lowest first, then back to newest first. |
| `ColumnFilter` | The play function unchecks a model in the Model column's filter and checks the rows, count, and total. |
| `Empty` | No requests: "Last 0 calls" and the Data Table's empty row. |

## Props

`AIUsageList` accepts the `View` props, such as `maxWidth` and `padding`, and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `requests` | `AIUsageRequest[]` | - | The requests, newest first. Required. |
| `title` | `string` | `"Request log"` | The heading. |

### AIUsageRequest

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | The request's ID, shown in its details. |
| `date` | `Date \| string \| number` | Yes | When the request was made. |
| `endpoint` | `string` | Yes | The endpoint called, such as `/v1/messages`. |
| `model` | `string` | Yes | The model that served it. |
| `modelIcon` | `ComponentType<IconProps>` | No | Shown before the model's name in its column, the mobile second line and the details, such as the model's logo. A logo is painted in its brand color, other icons in the color of the text beside it. Sized like that text, and hidden from screen readers. |
| `status` | `"completed" \| "capped" \| "error"` | No | How the request ended. `capped` stopped at the output token limit. Defaults to `"completed"`. |
| `statusText` | `string` | No | Says what happened, such as `Upstream timeout`. Defaults to the status's label. |
| `inputTokens` | `number` | Yes | The prompt tokens. |
| `outputTokens` | `number` | Yes | The generated tokens. |
| `latency` | `number` | Yes | How long the request took, in milliseconds. |
| `cost` | `number` | Yes | What the request cost, in US dollars. |

## Related

- [AI Usage Limits](./ai-usage-limits.md) for a card of plan limits and usage.
- [Context](./context.md) for one conversation's token use and cost.
- [Data Table](./data-table.md) for the grid it is built on.

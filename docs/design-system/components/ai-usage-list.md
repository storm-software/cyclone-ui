---
title: AI Usage List
description: A log of AI API requests with their status, endpoint, model, tokens, latency, and cost, and a card of plan limits and usage across AI providers and models.
documentType: reference
tags: [component, ai, usage, billing, table, log]
component:
  name: ai-usage-list
  package: "@cyclone-ui/ai-usage-list"
  stories:
    - title: AI/AIUsageList
      file: components/ai-usage-list/src/AIUsageList.stories.tsx
    - title: AI/AIUsageLimits
      file: components/ai-usage-list/src/AIUsageLimits.stories.tsx
---

# AI Usage List

`AIUsageList` shows recent requests to an AI API, newest first. Each row shows the request's time, a status icon, the endpoint, the model, the total tokens, the latency, and the cost. Clicking a row, or its chevron button, opens its details: the request ID, model, status, input and output tokens, and the exact latency. One request is open at a time.

The header counts the requests shown and totals their cost. The All, Capped, and Errors filters narrow the list to requests that stopped at the output token limit or failed, and the count and total follow the filter.

It is built on [Data Table](./data-table.md) and its [expandable rows](./data-table.md#expandable-rows).

The package also has [`AIUsageLimits`](#aiusagelimits), a compact card of plan limits and usage for one or more providers and their models.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add ai-usage-list
pnpm install
```

- **Files:** `AIUsageLimits.tsx` and `AIUsageList.tsx`. The CLI writes them to `<path>/ai-usage-list/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Data Table](./data-table.md), [Icons](../icons/index.md), [Progress](./progress.md), [Table](./table.md), [Toggle](./toggle.md), and [Toggle Group](./toggle-group.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core` and `@tanstack/react-table`.

## Import

```tsx
import { AIUsageLimits, AIUsageList } from "@cyclone-ui/ai-usage-list";
import type { AIUsageProvider, AIUsageRequest } from "@cyclone-ui/ai-usage-list";
import { Anthropic, Claude, Deepseek, OpenAI, Wallet } from "@cyclone-ui/icons";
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
| Table | A [Data Table](./data-table.md) without pagination, in a rounded frame with a hairline border | One row per request. |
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

## AIUsageLimits

`AIUsageLimits` shows how much of each limit a plan has used, for one or more AI providers. Each provider has a list of limits, such as tokens per model and a monthly spend cap. With more than one provider, tabs pick which one shows, and the provider's name and plan show under the title. A provider's `icon` (its logo) shows in its tab and before its name, and a limit's `icon` (such as its model's logo) shows before its label.

The provider's first limit is featured: its usage in large type, its earlier periods as bars, a meter, the percentage used, and the reset date. The other limits are rows with the used and limit amounts and a thinner meter. Meters turn amber from 90% of a limit and red past it. A limit without a cap shows "Unlimited" and no meter.

```tsx
const providers: AIUsageProvider[] = [
  {
    name: "Anthropic",
    icon: Anthropic,
    plan: "Team plan",
    limits: [
      {
        label: "Claude Opus tokens",
        icon: Claude,
        used: 1_842_000,
        limit: 2_000_000,
        resetsAt: "2026-12-01",
        history: [450_000, 825_000, 1_025_000, 1_300_000, 1_842_000]
      },
      { label: "Claude Sonnet tokens", icon: Claude, used: 9_640_000, limit: 25_000_000 },
      {
        label: "Monthly spend",
        icon: Wallet,
        used: 412.5,
        limit: 500,
        format: { style: "currency", currency: "USD" }
      }
    ]
  },
  {
    name: "OpenAI",
    icon: OpenAI,
    plan: "Pay as you go",
    limits: [{ label: "Embedding tokens", icon: OpenAI, used: 31_000_000 }]
  }
];

<AIUsageLimits
  providers={providers}
  action={
    <Button variant="ghost" size="sm" flexGrow={0}>
      <Button.Text>Details</Button.Text>
    </Button>
  }
  footer={<UpgradePrompt />}
/>;
```

The icons are components that take `IconProps`, such as the brand logos in [Icons](../icons/index.md) (`Anthropic`, `Claude`, `OpenAI`, `Gemini`, `Deepseek`, `GrokAi`, `Meta`). The card sizes them to the text beside them, colors them with it (in a tab, they follow the tab's active and hover colors), and hides them from screen readers, because the text names the same thing. To show an image instead, pass a component that renders one at the `size` it receives.

Amounts use grouped digits (`12,480`), or compact form (`9.6M`) when the amount or its limit reaches 100,000. Pass `format` (`Intl.NumberFormat` options) for other units, such as currency. Reset dates show as `Resets Dec 1`.

Set `pace` to compare each limit's usage with its period. A limit with a `limit`, a `startsAt` and a `resetsAt` then shows the time left (`Resets in 1d 2h 24m`) and whether its usage is over, under or on pace, with the share expected by now: 50% halfway through a seven-day limit. Usage within 5 points of that share is on pace, and usage over pace shows in amber. A tick on the limit's meter marks the expected share. The card updates the time every minute. Other limits keep their reset date.

| Story | What it shows |
| --- | --- |
| `Base` | Anthropic, OpenAI and DeepSeek, with their logos, a Details action and an upgrade footer. The play function checks the featured limit, its meter and the spend row, then switches to the second provider and checks an over-limit row and an unlimited one. |
| `SingleProvider` | One provider: no tabs, and four meters. |
| `Pace` | A subscription's 5-hour and 7-day limits with `pace`: one under, one on and one over the pace of its period. |
| `OverLimit` | A featured limit at 125% (red) and a row at 92% (amber). |

### AIUsageLimits props

`AIUsageLimits` accepts the `View` props and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `providers` | `AIUsageProvider[]` | - | The providers, each with its limits. Required. |
| `title` | `string` | `"Plan usage"` | The heading. |
| `action` | `ReactNode` | - | Beside the title, such as a Details link. |
| `footer` | `ReactNode` | - | Under the limits, inside the card, such as an upgrade prompt. |
| `pace` | `boolean` | `false` | Shows the time left in each limit's period and whether its usage is over, under or on pace for it. |

An `AIUsageProvider` has a unique `name` (its tab), an optional `icon` (its logo), an optional `plan`, and `limits`. An `AIUsageLimit` has:

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `label` | `string` | Yes | What is metered, such as a model's tokens or the monthly spend. |
| `icon` | `ComponentType<IconProps>` | No | Shown before the label, such as the model's logo or `Wallet` for a spend cap. |
| `used` | `number` | Yes | How much the period has used. |
| `limit` | `number` | No | The period's cap. Leave it out for usage without a cap. |
| `resetsAt` | `Date \| string \| number` | No | When the period's usage resets. |
| `startsAt` | `Date \| string \| number` | No | When the period began. `pace` needs it, with `resetsAt`, for the period's length. |
| `history` | `number[]` | No | Earlier periods' usage, oldest first, drawn as bars beside a featured limit. |
| `format` | `Intl.NumberFormatOptions` | No | How `used` and `limit` are formatted. |

Each meter is a [Progress](./progress.md) bar named after its limit, such as "Claude Opus tokens used". The provider tabs are toggle buttons in a group named "Provider".

## Related

- [Context](./context.md) for one conversation's token use and cost.
- [Data Table](./data-table.md) for the grid it is built on.

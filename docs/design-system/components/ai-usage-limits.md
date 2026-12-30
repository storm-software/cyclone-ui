---
title: AI Usage Limits
description: A card of plan limits and usage across AI providers and models, with meters in each provider's brand color.
documentType: reference
tags: [component, ai, usage, billing, limits, meter]
component:
  name: ai-usage-limits
  package: "@cyclone-ui/ai-usage-limits"
  stories:
    - title: AI/AIUsageLimits
      file: components/ai-usage-limits/src/AIUsageLimits.stories.tsx
---

# AI Usage Limits

`AIUsageLimits` shows how much of each limit a plan has used, for one or more AI providers. Each provider has a list of limits, such as tokens per model and a monthly spend cap. With more than one provider, tabs pick which one shows, and the provider's name and plan show under the title.

The provider's first limit is featured: its usage in large type, its earlier periods as bars, a meter, the percentage used, and the reset date. The other limits are rows with the used and limit amounts and a thinner meter. A limit without a cap shows "Unlimited" and no meter.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add ai-usage-limits
pnpm install
```

- **Files:** `AIUsageLimits.tsx`. The CLI writes it to `<path>/ai-usage-limits/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Eyebrow Text](./eyebrow-text.md), [Icons](../icons/index.md), [Progress](./progress.md), [Toggle](./toggle.md), [Toggle Group](./toggle-group.md), and [Tooltip](./tooltip.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core`.

## Import

```tsx
import { AIUsageLimits } from "@cyclone-ui/ai-usage-limits"
import type { AIUsageProvider } from "@cyclone-ui/ai-usage-limits"
import { Anthropic, Claude, OpenAI, Wallet } from "@cyclone-ui/icons"
```

## Usage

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
      {
        label: "Claude Sonnet tokens",
        icon: Claude,
        used: 9_640_000,
        limit: 25_000_000
      },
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
]

;<AIUsageLimits
  providers={providers}
  action={
    <Button variant="ghost" size="sm" flexGrow={0}>
      <Button.Text>Details</Button.Text>
    </Button>
  }
  footer={<UpgradePrompt />}
/>
```

Amounts use grouped digits (`12,480`), or compact form (`9.6M`) when the amount or its limit reaches 100,000. Pass `format` (`Intl.NumberFormat` options) for other units, such as currency. Reset dates show as `Resets Dec 1`.

### Icons

The icons are components that take `IconProps`, such as the brand logos in [Icons](../icons/index.md) (`Anthropic`, `Claude`, `OpenAI`, `Gemini`, `Deepseek`, `GrokAi`, `Meta`). A provider's `icon` shows in its tab and before its name, and a limit's `icon` shows before its label. Logos use their brand color, except in the tabs, where they follow the tab's text color. To show an image instead, pass a component that renders one at the `size` it receives.

### Meter colors

A meter uses the brand color of its limit's logo. A limit whose icon is not a logo, such as `Wallet`, uses the provider's logo, and the theme's `primary` color applies when neither is a logo from `@cyclone-ui/icons`. From 90% of a limit the meter is amber (`warning` theme), and at the limit and past it red (`danger` theme).

### Pace

Set `pace` to compare each limit's usage with its period. A limit with a `limit`, a `startsAt` and a `resetsAt` then shows the time left (`Resets in 1d 2h 24m`) and whether its usage is over, under or on pace, with the share expected by now: 50% halfway through a seven-day limit. Usage within 5 points of that share is on pace, and the label for usage over pace is amber.

The meter shows the expected share as a paler bar in the logo's brand color:

- **Usage is below it:** the bar is behind the used part and shows past its end.
- **Usage has reached it:** the bar is on top of the used part, so the full-strength color past its end is the usage over pace.

The card updates the time every minute. Limits without a period keep their reset date.

### Meter tooltips

Hover over a section of a meter (the used part, the pace bar or what is left), or focus it, to see more about it. The tooltip points at that section. The hover area reaches 4px above and below the meter. The used part and the pace bar take a stronger shade while their tooltip shows. On a meter with a pace bar, the other bar is dimmed at the same time.

- **Used part and the rest of the track:** the exact amounts, such as `1,842,000 of 2,000,000 used, 158,000 left`.
- **Pace bar:** the amount expected by now, such as `60% expected by now, 19% under pace` for a limit in percent.

Amounts use the limit's `format`, or all their digits without one.

## Accessibility

- Each meter is a [Progress](./progress.md) bar named after its limit, such as "Claude Opus tokens used".
- The provider tabs are toggle buttons (`aria-pressed`) in a group named "Provider".
- The used part of each meter is a tab stop, and so is each pace bar. They are images named after their limit, such as "5-hour limit usage" and "5-hour limit pace". Focus opens their tooltips.
- The icons and the history bars are hidden from screen readers. The text beside the icons gives the names.

## Examples

The examples are the stories in [`AIUsageLimits.stories.tsx`](../../../components/ai-usage-limits/src/AIUsageLimits.stories.tsx).

| Story            | What it shows                                                                                                                                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Base`           | Anthropic, OpenAI and DeepSeek, with their logos, a Details action and an upgrade footer. The play function checks the featured limit, the meter colors and the spend row, then switches to the second provider and checks an over-limit row and an unlimited one. |
| `SingleProvider` | One provider: no tabs, and four meters.                                                                                                                                                                                                                            |
| `Pace`           | A subscription's 5-hour and 7-day limits with `pace`: one under, one on and one over the pace of its period. The play function checks the pace bar under and over the used part, and both tooltips.                                                                |
| `LastSeen`       | Providers with a `lastSeenAt`: the time since each was last used, under its title.                                                                                                                                                                                 |
| `OverLimit`      | A featured limit at 125% (red) and a row at 92% (amber).                                                                                                                                                                                                           |

## Props

`AIUsageLimits` accepts the `View` props and adds these props:

| Prop        | Type                | Default        | Description                                                                                                                                   |
| ----------- | ------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `providers` | `AIUsageProvider[]` | -              | The providers, each with its limits. Required.                                                                                                |
| `title`     | `string`            | `"Plan usage"` | The heading.                                                                                                                                  |
| `action`    | `ReactNode`         | -              | Beside the title, such as a Details link.                                                                                                     |
| `footer`    | `ReactNode`         | -              | Under the limits, inside the card, such as an upgrade prompt.                                                                                 |
| `pace`      | `boolean`           | `false`        | Shows the time left in each limit's period and whether its usage is over, under or on pace for it, and marks the expected share on its meter. |

An `AIUsageProvider` has a unique `name` (its tab), an optional `icon` (its logo, whose brand color also paints the meters of limits without a logo), an optional `plan`, an optional `lastSeenAt` (when it was last used, shown under the title as `Seen 3 hours 50 minutes ago`), and `limits`. An `AIUsageLimit` has:

| Field      | Type                       | Required | Description                                                                       |
| ---------- | -------------------------- | -------- | --------------------------------------------------------------------------------- |
| `label`    | `string`                   | Yes      | What is metered, such as a model's tokens or the monthly spend.                   |
| `icon`     | `ComponentType<IconProps>` | No       | Shown before the label, such as the model's logo or `Wallet` for a spend cap.     |
| `used`     | `number`                   | Yes      | How much the period has used.                                                     |
| `limit`    | `number`                   | No       | The period's cap. Leave it out for usage without a cap.                           |
| `resetsAt` | `Date \| string \| number` | No       | When the period's usage resets.                                                   |
| `startsAt` | `Date \| string \| number` | No       | When the period began. `pace` needs it, with `resetsAt`, for the period's length. |
| `history`  | `number[]`                 | No       | Earlier periods' usage, oldest first, drawn as bars beside a featured limit.      |
| `format`   | `Intl.NumberFormatOptions` | No       | How `used` and `limit` are formatted.                                             |

## Related

- [AI Usage List](./ai-usage-list.md) for a log of the requests behind the usage.
- [Context](./context.md) for one conversation's token use and cost.
- [Progress](./progress.md) for the meter.

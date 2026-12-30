---
title: Agent Approval
description: A change an AI agent asks to make, as a row with its risk, status, and time that expands to all of its details with Approve and Reject buttons, or the decision once it is made.
documentType: reference
tags: [component, ai, agent, approval]
component:
  name: agent-approval
  package: "@cyclone-ui/agent-approval"
  stories:
    - title: AI/AgentApproval
      file: components/agent-approval/src/AgentApproval.stories.tsx
---

# Agent Approval

`AgentApproval` shows one change an AI agent asks to make, as a row: when it was asked for or decided, its title, a risk badge, and its status. Pressing the row expands it into a card with all of the request's details. A pending request shows Reject and Approve buttons. A decided request shows the decision, who made it, when, and why.

For a queue of requests, use [Agent Approval List](./agent-approval-list.md), which is made of these rows.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add agent-approval
pnpm install
```

- **Files:** `AgentApproval.tsx` and `utils.ts`. The CLI writes them to `<path>/agent-approval/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Button](./button.md), [Code Block](./code-block.md), [Container](./container.md), [Copy Button](./copy-button.md), [Heading Text](./heading-text.md), [Icons](../icons/index.md), [Tag](./tag.md), [Terminal](./terminal.md), and [Trace](./trace.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core`.

## Import

```tsx
import { AgentApproval } from "@cyclone-ui/agent-approval";
import type { AgentApprovalRequest } from "@cyclone-ui/agent-approval";
```

## Usage

```tsx
const request: AgentApprovalRequest = {
  id: "refund",
  title: "Refund 3 duplicate charges to Acme Logistics",
  status: "pending",
  risk: "high",
  agent: "Billing agent",
  requestedAt: "2026-12-18T09:41:00Z",
  details: [{ label: "Total", value: "$1,240.00" }],
  request: `refund_charges({ account: "acme-logistics", reason: "duplicate" })`
};

<AgentApproval
  defaultExpanded={true}
  request={request}
  onApprove={request => decide(request.id, "approved")}
  onReject={request => decide(request.id, "rejected")}
/>;
```

The component doesn't change the request. Update `request` from the callbacks, for example by setting `status`, `decidedAt`, and `decidedBy`.

- Approve and Reject show while the request is pending, each only when you pass its callback. Without either, it says "Waiting for a decision."
- A request that isn't pending shows its decision, such as "Rejected by Sam Ortega on Dec 17, 2026, 5:12 PM", and its `reason` under it.
- To control the expansion, pass `expanded` and update it from `onExpandedChange`.

### Statuses, risk, and times

- Statuses show as words: Needs approval in `warning`, Approved in `success`, Rejected in `danger`, Auto-approved in the emphasis color, and Skipped and Expired in the subtle color.
- Risk shows as a badge after the title: Low risk in the subtle color, Medium risk in `warning`, and High risk in `danger`.
- A row starts with `decidedAt` when the request has one, otherwise `requestedAt`, and the label refreshes every minute. The time hides on small screens, and the risk badge moves under the title.

The details wrap and show whole, so the panel grows with them. To limit a long part of the `description`, put it in a [Scroll View](./scroll-view.md) with a `maxHeight`.

`utils.ts` exports the helpers the component uses: `formatApprovalTime(date, now?)` and `formatApprovalDateTime(date)`.

## Anatomy

| Part | Renders | Purpose |
| --- | --- | --- |
| Row | A button: a chevron, a `<time>`, the title, the risk [Tag](./tag.md), and the status | Pressing it expands or collapses the details. |
| Details | The `description`, the `details` as a `<dl>`, who asked and when, and a Show request toggle over a [Code Block](./code-block.md) or the [Terminal](./terminal.md) of a command that ran, in a `sunken` [Container](./container.md) | Shows inside the expanded card. |
| Actions | Reject and Approve [Buttons](./button.md) | Show on an expanded pending request. |
| Decision | The decision, who made it and when, and the `reason` | Shows on an expanded request that isn't pending. |

## Accessibility

- The row's button is named by what it shows: the time, title, risk, and status. It sets `aria-expanded` and `aria-controls`. Enter and Space toggle it.
- The Show request toggle is a button with `aria-expanded`. The copy button beside it is named "Copy request".
- Collapsed details are `inert`, which keeps them out of the tab order and away from screen readers.
- The time is a `<time>` element with a machine-readable `dateTime`.

## Examples

The examples are the stories in [`AgentApproval.stories.tsx`](../../../components/agent-approval/src/AgentApproval.stories.tsx).

| Stories | What they show |
| --- | --- |
| `Base` | A pending request. The play function collapses and expands it, then approves it. |
| `Decided` | A rejected request with who rejected it, when, and why. |
| `TerminalResult` | An approved command with its output in a [Terminal](./terminal.md). |
| `LongDetails` | Long details that wrap and show whole. |

## Props

`AgentApproval` accepts the `View` props except `children`, such as `maxWidth`, and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `request` | `AgentApprovalRequest` | Required | The request to show. |
| `expanded` | `boolean` | None | Whether the details show. Leave unset to let the component keep it. |
| `defaultExpanded` | `boolean` | `false` | Whether the details show at first, when `expanded` is unset. |
| `onExpandedChange` | `(expanded: boolean) => void` | None | Called when a press expands or collapses the details. |
| `onApprove` | `(request: AgentApprovalRequest) => void` | None | Adds an Approve button while the request is pending. |
| `onReject` | `(request: AgentApprovalRequest) => void` | None | Adds a Reject button while the request is pending. |

### AgentApprovalCard

The row and card of an `AgentApproval` without the request, for other things an agent waits for, such as a question or a plan. It accepts the `View` props except `children`, `expanded`, `defaultExpanded` and `onExpandedChange` as above, and these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `ReactNode` | Required | What waits. |
| `status` | `string` | Required | What it waits for, at the end of the row, such as "Needs answer". |
| `statusTheme` | `string` | None | The theme of `status`, such as `warning`. |
| `statusColor` | `"primary" \| "emphasis" \| "subtle" \| "on-secondary"` | `"primary"` | The color of `status`. |
| `leading` | `ReactNode` | None | Shown before the title, such as a time. |
| `tag` | `ReactNode` | None | A badge or a short text beside the status. |
| `children` | `ReactNode` | None | The details, in the inner panel. |
| `footer` | `ReactNode` | None | Under the panel, such as the buttons that decide. |

### AgentApprovalRequest

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | A unique id. |
| `title` | `string` | Yes | What the agent wants to do. |
| `status` | `"pending" \| "approved" \| "auto-approved" \| "rejected" \| "skipped" \| "expired"` | Yes | Whether it waits for a decision, or how it ended. |
| `requestedAt` | `Date \| string \| number` | Yes | When the agent asked. |
| `risk` | `"low" \| "medium" \| "high"` | No | Shown as a badge on the row. |
| `agent` | `string` | No | The agent that asked, such as "Billing agent". |
| `description` | `ReactNode` | No | Why the agent wants to make the change. |
| `details` | `AgentApprovalDetail[]` | No | Facts about the change, each a `label` and a `value`, shown as "$1,240.00 Total". |
| `request` | `string` | No | The tool call the change runs, shown behind the Show request toggle. |
| `requestLanguage` | `string` | No | The Shiki language that highlights `request`. Defaults to `"ts"`. |
| `terminal` | `{ output: string; command?: string; exitCode?: number; isStreaming?: boolean }` | No | The result of the command the change runs, shown as a [Terminal](./terminal.md) instead of `request`. |
| `decidedAt` | `Date \| string \| number` | No | When it was decided, skipped, or expired. Shown on the row instead of `requestedAt`. |
| `decidedBy` | `string` | No | Who decided: a person, or the policy that auto-approved it. |
| `reason` | `ReactNode` | No | Why it was decided that way, such as a rejection's reason. |

The package also exports the `AgentApprovalProps`, `AgentApprovalCardProps`, `AgentApprovalDetail`, `AgentApprovalRisk`, and `AgentApprovalStatus` types.

## Related

- [Agent Approval List](./agent-approval-list.md) for a queue of requests.
- [Confirmation](./confirmation.md) to approve or deny one tool call inline in a chat.
- [Tool](./tool.md) for a tool call's input and output once it runs.
- [Queue](./queue.md) for an agent's to-do list.

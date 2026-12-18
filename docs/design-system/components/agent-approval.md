---
title: Agent Approval
description: A queue of the changes an AI agent asks to make, where each row shows a request's risk, status, and time, and expands to all of its details with Approve and Reject buttons, or the decision once it is made.
documentType: reference
tags: [component, ai, agent, approval, queue, block]
component:
  name: agent-approval
  package: "@cyclone-ui/agent-approval"
  stories:
    - title: Blocks/AgentApproval
      file: components/agent-approval/src/AgentApproval.stories.tsx
---

# Agent Approval

`AgentApproval` lists the changes an AI agent asks to make, in the order you pass them. Each row shows, in columns that line up from row to row, when the request was asked for or decided (such as `Now`, `9:41`, `Yesterday`, or `Mon`), its title, a risk badge, and its status (Needs approval, Approved, Auto-approved, Rejected, Skipped, or Expired), right-aligned at the end. The header counts the requests that wait for a decision.

Pressing a row expands it into a card with all of the request's details: why the agent wants the change, facts such as an amount or an account, which agent asked and when, and the tool call it would run behind a Show request toggle. A pending request shows Reject and Approve buttons. A decided request shows the decision, who made it, when, and why. Any number of rows can be expanded at once.

The first pending request starts expanded. Deciding a request collapses it and expands the next pending one, so you can work down the queue.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add agent-approval
pnpm install
```

- **Files:** `AgentApproval.tsx` and `utils.ts`. The CLI writes them to `<path>/agent-approval/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Button](./button.md), [Code Block](./code-block.md), [Empty](./empty.md), [Icons](../icons/index.md), and [Tag](./tag.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core`.

## Import

```tsx
import { AgentApproval } from "@cyclone-ui/agent-approval";
import type { AgentApprovalRequest } from "@cyclone-ui/agent-approval";
```

## Usage

```tsx
const requests: AgentApprovalRequest[] = [
  {
    id: "refund",
    title: "Refund 3 duplicate charges to Acme Logistics",
    status: "pending",
    risk: "high",
    agent: "Billing agent",
    requestedAt: "2026-12-18T09:41:00Z",
    description: "Acme was charged three times after a retried checkout.",
    details: [
      { label: "Total", value: "$1,240.00" },
      { label: "Account", value: "West billing" }
    ],
    request: `refund_charges({ account: "acme-logistics", reason: "duplicate" })`
  },
  {
    id: "rotate-token",
    title: "Rotate the production API token",
    status: "rejected",
    risk: "high",
    requestedAt: "2026-12-17T16:12:00Z",
    decidedAt: "2026-12-17T17:12:00Z",
    decidedBy: "Sam Ortega",
    reason: "Rotate it during the Saturday maintenance window instead."
  }
];

<AgentApproval requests={requests} />;
```

### Approving and rejecting

The component doesn't change the requests. Update `requests` from the callbacks, for example by setting `status`, `decidedAt`, and `decidedBy`:

```tsx
<AgentApproval
  requests={requests}
  onApprove={request => decide(request.id, "approved")}
  onReject={request => decide(request.id, "rejected")}
/>
```

- Approve and Reject show on expanded pending requests, each only when you pass its callback. Without either, a pending request says "Waiting for a decision."
- A request that isn't pending shows its decision, such as "Rejected by Sam Ortega on Dec 17, 2026, 5:12 PM", and its `reason` under it.

### Statuses, risk, and times

- Statuses show as words: Needs approval in `warning`, Approved in `success`, Rejected in `danger`, Auto-approved in the emphasis color, and Skipped and Expired in the subtle color.
- Risk shows as a badge after the title: Low risk in the subtle color, Medium risk in `warning`, and High risk in `danger`.
- A row starts with `decidedAt` when the request has one, otherwise `requestedAt`, and the label refreshes every minute. The time hides on small screens, and the risk badge moves under the title.

`utils.ts` exports the helpers the component uses: `formatApprovalTime(date, now?)` and `formatApprovalDateTime(date)`.

## Anatomy

| Part | Renders | Purpose |
| --- | --- | --- |
| Header | A `<header>` with an `<h2>` title and a "3 waiting" [Tag](./tag.md) | Counts the pending requests. |
| Request | A list item with a button: a chevron, a `<time>`, the title, the risk [Tag](./tag.md), and the status | One request. Pressing the button expands or collapses it. |
| Details | The `description`, the `details` as a `<dl>`, who asked and when, and a Show request toggle over a [Code Block](./code-block.md) | Shows inside the expanded card. |
| Actions | Reject and Approve [Buttons](./button.md) | Show on an expanded pending request. |
| Decision | The decision, who made it and when, and the `reason` | Shows on an expanded request that isn't pending. |
| Empty state | An [Empty](./empty.md) with an inbox | "No requests" when there are none. |

## Accessibility

- The list is named with `title`, "Approvals" by default.
- Each row's button is named by what it shows: the time, title, risk, and status. It sets `aria-expanded`, and `aria-controls` while the details show. Enter and Space toggle it.
- The Show request toggle is a button with `aria-expanded`, and `aria-controls` while the call shows.
- The waiting count is a `status` live region, so screen readers announce it when a decision changes it.
- Each row's time is a `<time>` element with a machine-readable `dateTime`.

## Examples

The examples are the stories in [`AgentApproval.stories.tsx`](../../../components/agent-approval/src/AgentApproval.stories.tsx).

| Stories | What they show |
| --- | --- |
| `Base` | Eight requests: three pending, and one each approved, auto-approved, rejected, skipped, and expired. The play function checks the count and the expanded first request, shows its request, approves it (which opens the next pending request), rejects the next, and expands a decided request to check its decision and reason. |
| `ReadOnly` | The same requests without callbacks: pending requests show their details and "Waiting for a decision." |
| `Empty` | No requests: the empty state. |
| `FullScreen` | `fullScreen`: edge to edge, without the outer border and rounded corners. |

## Props

`AgentApproval` accepts the `View` props except `children`, such as `maxWidth` and `maxHeight`, and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `requests` | `AgentApprovalRequest[]` | Required | The requests, in the order to list them. |
| `title` | `string` | `"Approvals"` | The heading, and the list's name. |
| `onApprove` | `(request: AgentApprovalRequest) => void` | None | Adds an Approve button to expanded pending requests. |
| `onReject` | `(request: AgentApprovalRequest) => void` | None | Adds a Reject button to expanded pending requests. |
| `fullScreen` | `boolean` | `false` | Fills the page edge to edge, without the outer border and rounded corners. |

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
| `decidedAt` | `Date \| string \| number` | No | When it was decided, skipped, or expired. Shown on the row instead of `requestedAt`. |
| `decidedBy` | `string` | No | Who decided: a person, or the policy that auto-approved it. |
| `reason` | `ReactNode` | No | Why it was decided that way, such as a rejection's reason. |

The package also exports the `AgentApprovalProps`, `AgentApprovalDetail`, `AgentApprovalRisk`, and `AgentApprovalStatus` types.

## Related

- [Confirmation](./confirmation.md) to approve or deny one tool call inline in a chat.
- [Tool](./tool.md) for a tool call's input and output once it runs.
- [Queue](./queue.md) for an agent's to-do list.

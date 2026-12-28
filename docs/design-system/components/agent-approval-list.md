---
title: Agent Approval List
description: A queue of the changes an AI agent asks to make, where each row shows a request's risk, status, and time, and expands to all of its details with Approve and Reject buttons, or the decision once it is made.
documentType: reference
tags: [component, ai, agent, approval, queue, block]
component:
  name: agent-approval-list
  package: "@cyclone-ui/agent-approval-list"
  stories:
    - title: AI/AgentApprovalList
      file: components/agent-approval-list/src/AgentApprovalList.stories.tsx
---

# Agent Approval List

`AgentApprovalList` lists the changes an AI agent asks to make. Each row is an [Agent Approval](./agent-approval.md) that shows, in columns that line up from row to row, when the request was asked for or decided (such as `Now`, `9:41`, `Yesterday`, or `Mon`), its title, a risk badge, and its status (Needs approval, Approved, Auto-approved, Rejected, Skipped, or Expired), right-aligned at the end. The header counts the requests that wait for a decision.

Pressing a row expands it into a card with all of the request's details: why the agent wants the change, facts such as an amount or an account, which agent asked and when, and the tool call it would run behind a Show request toggle. A pending request shows Reject and Approve buttons. A decided request shows the decision, who made it, when, and why. Any number of rows can be expanded at once.

The requests that wait come first, then the others, each from the newest to the oldest by the time on their row, whatever order you pass them in. Every pending request shows. Of the others the latest five do, and a See more button under them shows ten older ones at a time.

The first pending request starts expanded. Once a request you pressed Approve or Reject on is decided, it collapses and the next pending one expands, so you can work down the queue. Until its `status` in `requests` changes it stays open: while a passkey prompt is up, or after the decision failed, the request on screen is the one being decided.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add agent-approval-list
pnpm install
```

- **Files:** `AgentApprovalList.tsx`. The CLI writes it to `<path>/agent-approval-list/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Agent Approval](./agent-approval.md), [Body Text](./body-text.md), [Button](./button.md), [Empty](./empty.md), [Icons](../icons/index.md), [Mobile Page](./mobile-page.md), [Scroll View](./scroll-view.md), and [Tag](./tag.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core`.

## Import

```tsx
import { AgentApprovalList } from "@cyclone-ui/agent-approval-list";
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

<AgentApprovalList requests={requests} />;
```

### Approving and rejecting

The component doesn't change the requests. Update `requests` from the callbacks, for example by setting `status`, `decidedAt`, and `decidedBy`:

```tsx
<AgentApprovalList
  requests={requests}
  onApprove={request => decide(request.id, "approved")}
  onReject={request => decide(request.id, "rejected")}
/>
```

- Approve and Reject show on expanded pending requests, each only when you pass its callback. Without either, a pending request says "Waiting for a decision."
- A request that isn't pending shows its decision, such as "Rejected by Sam Ortega on Dec 17, 2026, 5:12 PM", and its `reason` under it.

See [Agent Approval](./agent-approval.md#statuses-risk-and-times) for how a row shows its status, risk, and times.

### A decision that didn't go through

`errors` maps a request's `id` to why its decision failed. The message shows under that request, as an alert, until you clear it.

```tsx
<AgentApprovalList
  requests={requests}
  errors={{ refund: "Couldn't reach the agent's machine. Try again." }}
  onApprove={approve}
/>
```

### Height, and on a phone

The requests scroll once the list has a height: give it `maxHeight`, or `flex={1}` in a column that has one.

Directly inside a [Mobile Page](./mobile-page.md), the list is the page: its header is the page's header, with the Back button, an icon, the title, and the waiting count. Give the list `flex={1}`. The `InMobilePage` story shows it.

## Anatomy

| Part | Renders | Purpose |
| --- | --- | --- |
| Header | A `<header>` with an `<h2>` title and a "3 waiting" [Tag](./tag.md) | Counts the pending requests. |
| Request | A list item with an [Agent Approval](./agent-approval.md) | One request. Pressing its row expands or collapses it. |
| See more | A [Button](./button.md) | Shows older requests. Only there while some are hidden. |
| Empty state | An [Empty](./empty.md) with an inbox | "No requests" when there are none. |

## Accessibility

- The list is named with `title`, "Approvals" by default.
- Each row is an [Agent Approval](./agent-approval.md#accessibility), a button that expands its details.
- The waiting count is a `status` live region, so screen readers announce it when a decision changes it.
- An `errors` message is an `alert`, so screen readers announce it when it appears.

## Examples

The examples are the stories in [`AgentApprovalList.stories.tsx`](../../../components/agent-approval-list/src/AgentApprovalList.stories.tsx).

| Stories | What they show |
| --- | --- |
| `Base` | Eight requests: three pending, and one each approved, auto-approved, rejected, skipped, and expired. The play function checks the count and the expanded first request, shows its request, approves it (which opens the next pending request), rejects the next, and expands a decided request to check its decision and reason. |
| `SeeMore` | Two pending requests and 18 approved ones, passed oldest first. The play function checks the order, and that See more shows the older ones until none are left. |
| `SlowDecision` | Approving waits for a stand-in passkey. The play function checks that the request stays open while it waits and after it fails, and that the next one opens once it is approved. |
| `ReadOnly` | The same requests without callbacks: pending requests show their details and "Waiting for a decision." |
| `Empty` | No requests: the empty state. |
| `InMobilePage` | Inside a [Mobile Page](./mobile-page.md) on a phone, with an `errors` message under the first request. The play function checks the page header and the message, that the requests scroll, and presses Back. |

## Props

`AgentApprovalList` accepts the `View` props except `children`, such as `maxWidth` and `maxHeight`, and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `requests` | `AgentApprovalRequest[]` | Required | The requests, in any order. The list sorts them. |
| `title` | `string` | `"Approvals"` | The heading, and the list's name. |
| `onApprove` | `(request: AgentApprovalRequest) => void` | None | Adds an Approve button to expanded pending requests. |
| `onReject` | `(request: AgentApprovalRequest) => void` | None | Adds a Reject button to expanded pending requests. |
| `errors` | `Record<string, string \| undefined>` | None | Why a decision didn't go through, by request `id`. The message shows under its request. |

The `AgentApprovalRequest` type comes from [Agent Approval](./agent-approval.md#agentapprovalrequest). The package also exports the `AgentApprovalListProps` type.

## Related

- [Agent Approval](./agent-approval.md) for one request on its own.
- [Confirmation](./confirmation.md) to approve or deny one tool call inline in a chat.
- [Tool](./tool.md) for a tool call's input and output once it runs.
- [Queue](./queue.md) for an agent's to-do list.

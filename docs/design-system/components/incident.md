---
title: Incident
description: An incident's details and response, with its severity, status, and milestones, a timeline of updates from responders and AI agents with a box to post a new one, and a side panel of affected components, attachments, links to tickets and other incidents, responders, and the error budget spent.
documentType: reference
tags: [component, incident, monitoring, timeline, block]
component:
  name: incident
  package: "@cyclone-ui/incident"
  stories:
    - title: Blocks/Incident
      file: components/incident/src/Incident.stories.tsx
---

# Incident

`Incident` shows one incident and the response to it. The header has the title, the reference (such as `INC-2841`), the severity, when the incident was opened, the team that owns it, and its status. A description can follow. Under it, four milestones show when it was detected, acknowledged, and mitigated, and how long it has lasted.

The updates run down a [Timeline](./timeline.md), newest first. Each one has its author's avatar and name, the incident's status when it was posted, the time, and the message. Updates from AI agents have an AI icon after the name and a dot on the avatar. A side panel lists the affected components and their health, the attachments, the links to tickets and other incidents, the responders and their roles, and the share of the monthly error budget that the incident spent.

Pass `onStatusChange` to turn the status into a menu with a Resolve button beside it. Pass `onPostUpdate` to add a box under the updates for posting a new one.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add incident
pnpm install
```

- **Files:** `Incident.tsx` and `utils.ts`. The CLI writes them to `<path>/incident/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Avatar](./avatar.md), [Body Text](./body-text.md), [Button](./button.md), [Change Ticket](./change-ticket.md), [Context Menu](./context-menu.md), [Icons](../icons/index.md), [Progress](./progress.md), [Prompt Input](./prompt-input.md), and [Timeline](./timeline.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core`.

## Import

```tsx
import { Incident } from "@cyclone-ui/incident";
import type { IncidentUpdate } from "@cyclone-ui/incident";
```

## Usage

Without callbacks, `Incident` is a read-only record:

```tsx
const updates: IncidentUpdate[] = [
  {
    id: "2",
    author: { name: "Stormie", agent: true },
    status: "identified",
    date: "2026-12-07T09:23:00Z",
    message: "An index rebuild has held a lock on the orders table since 08:58."
  },
  {
    id: "1",
    author: { name: "On-call rotation" },
    status: "investigating",
    date: "2026-12-07T09:04:00Z",
    message: "Automated alert fired on p99 checkout latency crossing 8s."
  }
];

<Incident
  incidentId="INC-2841"
  title="Elevated checkout latency"
  status="identified"
  severity="critical"
  team="payments team"
  detectedAt="2026-12-07T09:04:00Z"
  acknowledgedAt="2026-12-07T09:06:00Z"
  updates={updates}
  affectedComponents={[
    { name: "Checkout API", status: "outage" },
    { name: "Webhooks", status: "operational" }
  ]}
  responders={[
    { name: "Priya Patel", role: "Incident lead" },
    { name: "Stormie", role: "AI triage agent", agent: true }
  ]}
  errorBudget={38}
/>;
```

The duration counts from `detectedAt` to `resolvedAt`. Until `resolvedAt` is set, it keeps counting and refreshes every minute. A milestone without a time shows `—`.

### Changing the status and posting updates

The component doesn't keep its own copy of the status or the updates. Update `status`, `resolvedAt`, and `updates` from the callbacks:

```tsx
const [status, setStatus] = useState<IncidentStatus>("identified");
const [resolvedAt, setResolvedAt] = useState<Date>();
const [updates, setUpdates] = useState(initialUpdates);

<Incident
  title="Elevated checkout latency"
  detectedAt={detectedAt}
  status={status}
  resolvedAt={resolvedAt}
  updates={updates}
  onStatusChange={next => {
    setStatus(next);
    setResolvedAt(next === "resolved" ? new Date() : undefined);
  }}
  onPostUpdate={async message => {
    const update = await postUpdate(message);
    setUpdates(current => [update, ...current]);
  }}
  postUpdateHint="Sends to 1,204 status page subscribers"
/>;
```

The status menu lists Investigating, Identified, Monitoring, and Resolved. Picking the current status does nothing. Resolve calls `onStatusChange` with `resolved`, and it hides once the status is `resolved`.

In the post box, Enter posts the update and Shift+Enter adds a line. The box clears once `onPostUpdate` returns, or once its promise resolves. If the promise rejects, the text stays so the responder can try again.

### Adding attachments and links

Attachments and links work as they do in a [Change Ticket](./change-ticket.md). Pass `onAttach`, `onRemoveAttachment`, `onLink`, and `onUnlink` to make them editable, and update `attachments` and `links` from the callbacks:

```tsx
<Incident
  incidentId="INC-2841"
  title="Elevated checkout latency"
  description="Checkout requests are taking up to 8 seconds in every region."
  status="identified"
  detectedAt={detectedAt}
  attachments={attachments}
  onAttach={uploadFiles}
  onRemoveAttachment={removeFile}
  links={links}
  linkOptions={linkOptions}
  onLink={link => setLinks(current => [...current, link])}
  onUnlink={link =>
    setLinks(current =>
      current.filter(item => item.reference !== link.reference)
    )
  }
/>;
```

The Link menu leaves out what is already linked and the incident itself. It shows when there is something left to link.

### Statuses and colors

Status, severity, and component health show as words in a theme's color:

| Value | Label | Theme |
| --- | --- | --- |
| `status: "investigating"` | Investigating | `danger` |
| `status: "identified"` | Identified | `warning` |
| `status: "monitoring"` | Monitoring | `info` |
| `status: "resolved"` | Resolved | `success` |
| `severity: "critical"` | Critical | `danger` |
| `severity: "major"` | Major | `warning` |
| `severity: "minor"` | Minor | None (`subtle` text) |
| Component `"operational"` | Operational | None (`subtle` text) |
| Component `"degraded"` | Degraded | `warning` |
| Component `"recovering"` | Recovering | `info` |
| Component `"outage"` | Outage | `danger` |

The alert icon beside the title takes the severity's color, or the status's color when there is no `severity`. The error budget bar is in the `warning` theme, and in `danger` from 50%.

### Times

`date` and the milestone props take a `Date`, an ISO string, or a timestamp. Times show as 24-hour times, such as `09:04`, with the date in front when they aren't today, such as `Dec 6, 09:04`. `utils.ts` exports the functions that format them: `formatIncidentTime(date, now?)` and `formatIncidentDuration(ms)`, which returns `<1m`, `37m`, `1h 04m`, or `2d 3h`.

## Anatomy

| Part | Renders | Purpose |
| --- | --- | --- |
| Header | A `<header>` with an alert icon, an `<h2>` title, the reference, severity, opened time, and team, and the status | Without `onStatusChange`, the status is a dot and a label. With it, the status is a menu button and a Resolve [Button](./button.md). Stacks on small screens. |
| Description | The text under the header, as wide as the updates | Shows with `description`. |
| Milestones | A `<dl>` with Detected, Acknowledged, Mitigated, and Duration | Four in a row, or two per row on small screens. |
| Updates | A `<section>` with an `<h3>` and a [Timeline](./timeline.md) with an [Avatar](./avatar.md) marker per update | Shows "No updates yet." when there are none. |
| Post box | A [Prompt Input](./prompt-input.md) with a Post update button | Shows with `onPostUpdate`. `postUpdateHint` shows in its footer. |
| Side panel | An `<aside>`, 300 px wide | The Affected components, Attachments, Links, Responders, and Error budget ([Progress](./progress.md)) sections. Each shows when it has something to list (Attachments and Links also show with `onAttach` and `onLink`), and the panel hides when none do. On medium and small screens it moves under the updates. |

## Accessibility

- The title is an `<h2>`, and Updates, Affected components, Attachments, Links, Responders, and Error budget are `<section>`s with `<h3>` headings. The milestones are a description list.
- The status menu's button is named with the status, such as "Incident status: Monitoring". It has `type="button"`, so it never submits a surrounding form.
- An AI agent's update has an image named "AI agent" after the author's name.
- Update times are `<time>` elements with a machine-readable `dateTime`.
- The post box's text box is named "Update", and its submit button "Post update".
- The error budget bar is named "Error budget spent", and the line under it gives the percentage in words.
- Statuses, severities, and component health are always written out, so color is never the only cue.

## Examples

The examples are the stories in [`Incident.stories.tsx`](../../../components/incident/src/Incident.stories.tsx).

| Stories | What they show |
| --- | --- |
| `Base` | A critical incident in Monitoring with four updates (one from an AI agent), four affected components, four responders, and 38% of the error budget spent. The play function posts an update and checks that it tops the timeline and the box clears, changes the status from the menu, then presses Resolve, which ends the duration and hides the button. |
| `Resolved` | A minor incident resolved 11 minutes after it was detected, with no callbacks, description, attachments, or links: the status is plain text, and there is no post box. |
| `FullScreen` | `fullScreen`: edge to edge, without the outer border and rounded corners. |

## Props

`Incident` accepts the `View` props except `children`, such as `maxWidth`, and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | Required | The headline, such as "Elevated checkout latency". |
| `status` | `IncidentStatus` | Required | Where the response stands: `investigating`, `identified`, `monitoring`, or `resolved`. |
| `detectedAt` | `Date \| string \| number` | Required | When the incident was detected. The header's "opened" time shows it, and the duration counts from it. |
| `incidentId` | `string` | None | The reference, such as "INC-2841". |
| `description` | `ReactNode` | None | What is happening and who it affects, shown under the title. |
| `severity` | `IncidentSeverity` | None | `critical`, `major`, or `minor`. Shows after the reference and colors the icon beside the title. |
| `team` | `string` | None | The team that owns the incident, such as "payments team". |
| `acknowledgedAt` | `Date \| string \| number` | None | When a responder acknowledged it. |
| `mitigatedAt` | `Date \| string \| number` | None | When the impact was mitigated. |
| `resolvedAt` | `Date \| string \| number` | None | Ends the duration. Without it, the duration keeps counting. |
| `updates` | `IncidentUpdate[]` | `[]` | The updates, newest first. |
| `affectedComponents` | `IncidentAffectedComponent[]` | `[]` | The components the incident touches. Names must be unique. |
| `attachments` | `IncidentAttachment[]` | `[]` | The attached files, with the same fields as a [ChangeTicketAttachment](./change-ticket.md#changeticketattachment). |
| `onAttach` | `(files: File[]) => void` | None | Adds an Attach button that calls this with the files picked. |
| `onRemoveAttachment` | `(attachment: IncidentAttachment) => void` | None | Adds a remove button to each attachment. |
| `links` | `IncidentLink[]` | `[]` | The linked tickets and incidents, with the same fields as a [ChangeTicketLink](./change-ticket.md#changeticketlink). |
| `linkOptions` | `IncidentLink[]` | `[]` | What the Link menu offers. |
| `onLink` | `(link: IncidentLink) => void` | None | Adds a Link menu of `linkOptions`, which calls this with the one picked. |
| `onUnlink` | `(link: IncidentLink) => void` | None | Adds an unlink button to each link. |
| `responders` | `IncidentResponder[]` | `[]` | The people and agents working on it. Names must be unique. |
| `errorBudget` | `number` | None | The share of the monthly error budget the incident spent, 0 to 100. |
| `onStatusChange` | `(status: IncidentStatus) => void` | None | Turns the status into a menu and adds a Resolve button, which calls this with `resolved`. |
| `onPostUpdate` | `(message: string) => void \| Promise<void>` | None | Adds a box under the updates to post one. The box clears once this returns or its promise resolves. A rejected promise keeps the text. |
| `postUpdateHint` | `ReactNode` | None | A note in the post box's footer, such as who the update is sent to. |
| `fullScreen` | `boolean` | `false` | Fills the page edge to edge, without the outer border and rounded corners. |

### IncidentUpdate

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | A unique id. |
| `author` | `IncidentPerson` | Yes | Who posted it: a responder, or an AI agent with `agent` set. |
| `status` | `IncidentStatus` | Yes | The incident's status when it was posted. |
| `date` | `Date \| string \| number` | Yes | When it was posted. |
| `message` | `ReactNode` | Yes | The update. |

### IncidentPerson and IncidentResponder

`IncidentResponder` is an `IncidentPerson` with a `role`.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | `string` | Yes | Their name. |
| `avatar` | `string` | No | An image URL. Without one, the avatar shows the initials of `name`. |
| `agent` | `boolean` | No | Marks an AI agent, with a dot on the avatar and an AI icon on its updates. |
| `role` | `string` | No | `IncidentResponder` only. Their part in the response, such as "Incident lead". |

### IncidentAffectedComponent

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | `string` | Yes | The component, such as "Checkout API". |
| `status` | `IncidentComponentStatus` | Yes | `operational`, `degraded`, `recovering`, or `outage`. |

The package also exports the `IncidentProps`, `IncidentStatus`, `IncidentSeverity`, and `IncidentComponentStatus` types.

## Related

- [System Alerts](./system-alerts.md) for the alerts that link to an incident.
- [System Status](./system-status.md) and [System Monitor](./system-monitor.md) for the health of every service over time.
- [Timeline](./timeline.md) and [Prompt Input](./prompt-input.md) for the updates and the post box.

---
title: Change Ticket
description: A change ticket's details, with its reference, status, assignee, priority, and estimate, Move to buttons, file attachments, links to other tickets and incidents, and the activity with a box to comment, on its own card or in a drawer.
documentType: reference
tags: [component, change-ticket, ticket, kanban, drawer, block]
component:
  name: change-ticket
  package: "@cyclone-ui/change-ticket"
  stories:
    - title: Blocks/ChangeTicket
      file: components/change-ticket/src/ChangeTicket.stories.tsx
---

# Change Ticket

`ChangeTicket` collects the details of one change to a system. The header has the reference (such as `BUG-118`), a tag with the status, and the title. Under it, the Assignee, Priority, and Estimate rows describe who owns the change, how soon it needs doing, and its size in points.

The rest of the ticket is the description, the files attached to it, the tickets and incidents it is linked to, and the activity: the comments on it, oldest first, each with its author's avatar and name and a relative time such as "2 days ago".

Each callback makes part of the ticket editable. `onStatusChange` adds Move to buttons for the status. `onAttach` and `onRemoveAttachment` add and remove files. `onLink` and `onUnlink` add and remove links. `onComment` adds a box to comment. Without callbacks, the ticket is a read-only record.

`ChangeTicket` draws the ticket on its own card. `ChangeTicketDrawer` shows the same ticket in a [Drawer](./drawer.md), which is how [Kanban Board](./kanban-board.md) opens a card.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add change-ticket
pnpm install
```

- **Files:** `ChangeTicket.tsx`. The CLI writes it to `<path>/change-ticket/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Attachment](./attachment.md), [Avatar](./avatar.md), [Body Text](./body-text.md), [Button](./button.md), [Context Menu](./context-menu.md), [Drawer](./drawer.md), [Icons](../icons/index.md), [Link](./link.md), [Prompt Input](./prompt-input.md), and [Tag](./tag.md), and the components they use. Imports between copied components become relative paths. Relative times come from `@cyclone-ui/helpers`.
- **Adds to `package.json`:** `@tamagui/core`.

## Import

```tsx
import { ChangeTicket, ChangeTicketDrawer } from "@cyclone-ui/change-ticket";
import type {
  ChangeTicketComment,
  ChangeTicketLink
} from "@cyclone-ui/change-ticket";
```

## Usage

Without callbacks, `ChangeTicket` is a read-only record:

```tsx
const comments: ChangeTicketComment[] = [
  {
    id: "1",
    author: { name: "Marco Silva" },
    date: "2026-12-07T09:04:00Z",
    message: "Staging renewed every certificate, but the proxies need a reload."
  }
];

<ChangeTicket
  ticketId="BUG-118"
  title="Rotate TLS certificates on the edge proxies"
  status="in-progress"
  statuses={[
    { value: "todo", label: "To do" },
    { value: "in-progress", label: "In progress" },
    { value: "done", label: "Done" }
  ]}
  priority="urgent"
  assignee={{ name: "Ana Reyes" }}
  estimate={8}
  description="Renew the edge certificates and reload the proxies in batches."
  attachments={[
    {
      id: "1",
      name: "rollout-plan.pdf",
      uri: "/files/rollout-plan.pdf",
      size: 182400
    }
  ]}
  links={[
    {
      reference: "INC-2841",
      kind: "incident",
      title: "Expired certificate on the EU edge",
      href: "/incidents/INC-2841"
    }
  ]}
  comments={comments}
  maxWidth={560}
/>;
```

The status tag shows the `label` of the status in `statuses` whose `value` is `status`, or `status` itself when no status matches.

### Editing the ticket

The component doesn't keep its own copy of the ticket. Update the props from the callbacks:

```tsx
const [status, setStatus] = useState("in-progress");
const [comments, setComments] = useState(initialComments);
const [attachments, setAttachments] = useState(initialAttachments);
const [links, setLinks] = useState(initialLinks);

<ChangeTicket
  ticketId="BUG-118"
  title="Rotate TLS certificates on the edge proxies"
  status={status}
  statuses={statuses}
  onStatusChange={setStatus}
  comments={comments}
  onComment={async message => {
    const comment = await postComment("BUG-118", message);
    setComments(current => [...current, comment]);
  }}
  attachments={attachments}
  onAttach={async files => {
    const uploaded = await upload("BUG-118", files);
    setAttachments(current => [...current, ...uploaded]);
  }}
  onRemoveAttachment={attachment =>
    setAttachments(current => current.filter(item => item.id !== attachment.id))
  }
  links={links}
  linkOptions={openTicketsAndIncidents}
  onLink={link => setLinks(current => [...current, link])}
  onUnlink={link =>
    setLinks(current =>
      current.filter(item => item.reference !== link.reference)
    )
  }
/>;
```

- **Move to** has a button per status, two to a row, with the current one filled and pressed. Pressing another calls `onStatusChange` with its `value`. It shows with `onStatusChange` and at least two statuses.
- **Attach** opens the browser's file dialog and calls `onAttach` with the files picked. It shows on the web only. Each attachment is an [Attachment](./attachment.md) chip: pressing it opens a preview, and with `onRemoveAttachment` it has a remove button. An attachment with a `progress` under 100 shows the uploaded percentage, and one with `status: "failed"` is outlined in red with its message.
- **Link** opens a [Context Menu](./context-menu.md) of `linkOptions`, leaving out what is already linked and the ticket itself (by `reference` and `ticketId`). Picking one calls `onLink` with it. The button hides when there is nothing left to link. With `onUnlink`, each link has an unlink button.
- **The comment box** is a [Prompt Input](./prompt-input.md). Enter posts the comment and Shift+Enter adds a line. The box clears once `onComment` returns, or once its promise resolves. If the promise rejects, the text stays so the commenter can try again.

The Attachments and Links sections are also exported on their own, as `ChangeTicketAttachmentsSection` and `ChangeTicketLinksSection`. [Incident](./incident.md) uses them in its side panel. Pass an element as `title` to replace the heading's style, and `fullWidth` to the attachments section to stack them at the full width of a narrow column.

### In a drawer

`ChangeTicketDrawer` takes the same props as `ChangeTicket`, without the `View` props, plus `open` and `onOpenChange`:

```tsx
const [open, setOpen] = useState(false);

<Button onPress={() => setOpen(true)}>
  <Button.Text>Open BUG-118</Button.Text>
</Button>
<ChangeTicketDrawer {...ticket} open={open} onOpenChange={setOpen} />;
```

The drawer comes from the right edge at the [Drawer](./drawer.md) `sm` size, or nearly the full width on small screens. The reference, status tag, title, and a close button stay pinned at the top, and the rest scrolls. The title names the drawer's dialog. When it closes, focus goes back to the element that had it when the drawer opened. If that element has been rendered again elsewhere since, such as a board card moved to another lane, focus goes to the element that now has its `id`.

### Priorities

| Value | Label | Color |
| --- | --- | --- |
| `urgent` | Urgent | The `danger` theme's `primary-hovered`, which keeps a 4.5:1 contrast on dark surfaces |
| `high` | High | The `warning` theme's `primary` |
| `normal` | Normal | `ink` |
| `low` | Low | `ink` |

The package exports `ChangeTicketPriorityLabel`, the priority's label in its color, which [Kanban Board](./kanban-board.md) cards use.

### Times

A comment's `date` takes a `Date`, an ISO string, or a timestamp. It shows relative to now, such as "5 minutes ago", "yesterday", or "3 months ago", and updates every minute. A comment dated a moment ahead of the last update shows "now".

## Anatomy

| Part | Renders | Purpose |
| --- | --- | --- |
| Frame | An `<article>` named by the title | `ChangeTicket` only: the card, with its border, rounded corners, and `elevated` background. |
| Header | A `<header>` with the reference, a [Tag](./tag.md) with the status, and an `<h2>` title | In the drawer, the reference and tag sit in the pinned `Drawer.Header` above the `Drawer.Title`. |
| Details | A `<dl>` with Assignee, Priority, and Estimate rows | Assignee always shows, as "Unassigned" without one. Priority and Estimate show when given. |
| Move to | A group of [Button](./button.md)s | Shows with `onStatusChange` and two or more `statuses`. |
| Description | Text | Shows when given. |
| Attachments | A `<section>` with an `<h3>`, an Attach button, and a list of [Attachment](./attachment.md) chips | Shows with attachments or `onAttach`. "No attachments." when empty. |
| Links | A `<section>` with an `<h3>`, a Link menu, and a list of links | Each link has an icon for its kind, the reference, the title (a [Link](./link.md) with `href`), and an unlink button. Shows with links or `onLink`. |
| Activity | A `<section>` with an `<h3>`, a list of comments, and a [Prompt Input](./prompt-input.md) | "No comments yet." when empty. The box shows with `onComment`. |

## Accessibility

- `ChangeTicket` is an `<article>` named by its `<h2>` title, and `ChangeTicketDrawer` is a dialog named by its title. Attachments, Links, Move to, and Activity have `<h3>` headings, and Attachments, Links, and Activity are `<section>`s.
- The status tag is named "Status: In progress", and the details are a description list.
- The Move to buttons are a group named "Move to", and the current status's button has `aria-pressed="true"`.
- Each link's kind icon is an image named "Ticket" or "Incident". The Link menu's items are named with the kind, reference, and title, such as "Incident INC-2852: Handshake failures from older Android clients". The unlink buttons are named "Unlink INC-2852".
- Attachment remove buttons are named "Remove rollout-plan.pdf".
- Comment times are `<time>` elements with a machine-readable `dateTime`. The comment box is named "Comment", and its submit button "Post comment".
- Priorities and statuses are always written out, so color is never the only cue.

## Examples

The examples are the stories in [`ChangeTicket.stories.tsx`](../../../components/change-ticket/src/ChangeTicket.stories.tsx).

| Stories | What they show |
| --- | --- |
| `Base` | An urgent ticket in progress, with two attachments, two links, and two comments, in state. The play function moves it to In review, posts a comment and checks that it ends the activity and the box clears, links an incident from the Link menu (which leaves out what is linked and the ticket itself), unlinks a ticket, and removes an attachment. |
| `ReadOnly` | No callbacks: no Move to buttons, Attach or Link button, or comment box. |
| `Empty` | A new ticket with no assignee, attachments, links, or comments. |
| `InDrawer` | `ChangeTicketDrawer` opened from a button. The play function moves the ticket to Done, closes the drawer, and checks that focus goes back to the button. |

## Props

`ChangeTicket` accepts the `View` props except `children`, such as `maxWidth`, and adds these props. `ChangeTicketDrawer` takes the same props, without the `View` props, plus `open` and `onOpenChange`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | Required | The headline, such as "Rotate TLS certificates on the edge proxies". |
| `ticketId` | `string` | None | The reference, such as "BUG-118". |
| `status` | `string` | None | The `value` of the current status in `statuses`. |
| `statuses` | `ChangeTicketStatusOption[]` | `[]` | The statuses the ticket can be in, in order: `{ value, label }`. |
| `onStatusChange` | `(status: string) => void` | None | Adds Move to buttons, one per status, which call this with its value. |
| `priority` | `ChangeTicketPriority` | None | `urgent`, `high`, `normal`, or `low`. |
| `assignee` | `ChangeTicketPerson` | None | Who owns the change: `{ name, avatar? }`. Shows "Unassigned" without one. |
| `estimate` | `number` | None | The size of the change, in points. |
| `description` | `ReactNode` | None | What the change is and why. |
| `attachments` | `ChangeTicketAttachment[]` | `[]` | The files attached to the ticket. |
| `onAttach` | `(files: File[]) => void` | None | Adds an Attach button (on the web) that calls this with the files picked. |
| `onRemoveAttachment` | `(attachment: ChangeTicketAttachment) => void` | None | Adds a remove button to each attachment. |
| `links` | `ChangeTicketLink[]` | `[]` | The tickets and incidents the change is linked to. References must be unique. |
| `linkOptions` | `ChangeTicketLink[]` | `[]` | What the Link menu offers. Those already linked, and the ticket itself, are left out. |
| `onLink` | `(link: ChangeTicketLink) => void` | None | Adds a Link menu of `linkOptions`, which calls this with the one picked. |
| `onUnlink` | `(link: ChangeTicketLink) => void` | None | Adds an unlink button to each link. |
| `comments` | `ChangeTicketComment[]` | `[]` | The activity, oldest first. |
| `onComment` | `(message: string) => void \| Promise<void>` | None | Adds a box under the activity to comment. The box clears once this returns or its promise resolves. A rejected promise keeps the text. |
| `open` | `boolean` | Required | `ChangeTicketDrawer` only. Whether the drawer is open. |
| `onOpenChange` | `(open: boolean) => void` | Required | `ChangeTicketDrawer` only. Called when the drawer opens or closes, such as from its close button, the overlay, or Escape. |

### ChangeTicketAttachment

An `id` with the [Attachment](./attachment.md) props that describe a file:

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | A unique id. |
| `name` | `string` | No | The file name, such as "rollout-plan.pdf". |
| `uri` | `string` | No | Where the file is. Attachments with one can be previewed and downloaded. |
| `file` | `File` | No | A file just picked, previewed from an object URL until it has a `uri`. |
| `size` | `number` | No | The size in bytes. |
| `mimeType` | `string` | No | The file's type, such as "application/pdf". |
| `progress` | `number` | No | The uploaded percentage. Under 100, the chip shows it. |
| `status` | `"initialized" \| "validated" \| "uploaded" \| "failed"` | No | `failed` outlines the chip in red, with the first `danger` issue's message. |
| `issues` | `ValidationDetail[]` | No | The upload's problems. |

### ChangeTicketLink

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `reference` | `string` | Yes | The linked item's reference, such as "BUG-104" or "INC-2841". Unique among the links. |
| `kind` | `"ticket" \| "incident"` | Yes | What is linked. Sets the icon. |
| `title` | `string` | Yes | The linked item's title. |
| `href` | `string` | No | Opens the linked item. Without it, the title is plain text. |

### ChangeTicketComment and ChangeTicketPerson

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | A unique id. |
| `author` | `ChangeTicketPerson` | Yes | Who wrote it: `{ name, avatar? }`. Without an `avatar` image URL, the avatar shows the initials of `name`. |
| `date` | `Date \| string \| number` | Yes | When it was written. |
| `message` | `ReactNode` | Yes | The comment. |

The package also exports the `ChangeTicketProps`, `ChangeTicketDrawerProps`, `ChangeTicketBaseProps` (the props the two share), `ChangeTicketPriorityLabelProps`, `ChangeTicketStatusOption`, `ChangeTicketPriority`, and `ChangeTicketLinkKind` types.

## Related

- [Kanban Board](./kanban-board.md) for a board of change tickets that opens them in `ChangeTicketDrawer`.
- [Incident](./incident.md) for the incidents a change can link to.
- [Attachment](./attachment.md), [Prompt Input](./prompt-input.md), and [Drawer](./drawer.md) for the attachments, the comment box, and the drawer.

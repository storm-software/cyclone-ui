---
title: Kanban Board
description: A board of lanes of small change ticket cards that can be dragged to another lane or place, unless the board or the card turns dragging off, and that open the ticket in a drawer with Move to buttons for the lanes.
documentType: reference
tags: [component, kanban-board, kanban, change-ticket, drag-and-drop, block]
component:
  name: kanban-board
  package: "@cyclone-ui/kanban-board"
  stories:
    - title: Blocks/KanbanBoard
      file: components/kanban-board/src/KanbanBoard.stories.tsx
---

# Kanban Board

`KanbanBoard` lays out lanes, such as To do, In progress, and Done, side by side. Each `KanbanBoard.Lane` has a heading with a count of its cards, and each `KanbanBoard.Card` is a small card for a [change ticket](./change-ticket.md): the priority, the reference, the title, the estimate in points, the number of comments, and the assignee's avatar.

On the web, cards can be dragged to another lane, or to another place in their lane. A line shows where the card will land, and the card fades while it is dragged. `draggable={false}` on the board turns dragging off for every card, and on a `KanbanBoard.Card` for that card.

Pressing a card, or pressing Enter or Space on it, opens its `ChangeTicket` in a drawer (`ChangeTicketDrawer`). The drawer's Move to buttons are the lanes, so a card can also move without dragging, with a keyboard, or on a touch screen.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add kanban-board
pnpm install
```

- **Files:** `KanbanBoard.tsx`. The CLI writes it to `<path>/kanban-board/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Avatar](./avatar.md), [Body Text](./body-text.md), [Change Ticket](./change-ticket.md), and [Icons](../icons/index.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core` and `@tamagui/helpers`.

## Import

```tsx
import { KanbanBoard } from "@cyclone-ui/kanban-board";
import type {
  KanbanBoardMove,
  KanbanBoardTicket
} from "@cyclone-ui/kanban-board";
```

## Usage

Put the lanes in the board, in order, and each lane's cards in it, in order. A card's `ticket` is what it shows and what its drawer shows: the [Change Ticket](./change-ticket.md) props, with a required `ticketId`, without the status ones, which come from the lanes.

```tsx
const lanes = [
  { value: "todo", title: "To do" },
  { value: "in-progress", title: "In progress" },
  { value: "done", title: "Done" }
];

<KanbanBoard onCardMove={moveTicket} height={560}>
  {lanes.map(lane => (
    <KanbanBoard.Lane key={lane.value} value={lane.value} title={lane.title}>
      {tickets
        .filter(ticket => ticket.status === lane.value)
        .map(({ status, ...ticket }) => (
          <KanbanBoard.Card key={ticket.ticketId} ticket={ticket} />
        ))}
    </KanbanBoard.Lane>
  ))}
</KanbanBoard>;
```

Lanes are 280 px wide, and the board scrolls sideways when they don't fit. Give the board a height for lanes that fill it and scroll their own cards. Without one, the lanes grow with their cards.

`KanbanBoard.Lane` must be a direct child of the board (an array from `map` is fine): the board reads the lanes for the drawer's Move to buttons.

### Moving cards

The board doesn't move cards itself. When a card is dropped somewhere new, or moved from its drawer, the board calls `onCardMove` with a `KanbanBoardMove`, and you render the card in its new lane and place:

```tsx
const moveTicket = ({ ticketId, to, index }: KanbanBoardMove) =>
  setTickets(current => {
    const ticket = current.find(item => item.ticketId === ticketId)!;
    const others = current.filter(item => item !== ticket);
    const lane = others.filter(item => item.status === to);
    lane.splice(index, 0, { ...ticket, status: to });

    return [...others.filter(item => item.status !== to), ...lane];
  });
```

| Field | Description |
| --- | --- |
| `ticketId` | The card's `ticket.ticketId`. |
| `from` | The `value` of the lane it left. |
| `to` | The `value` of the lane it moved to, which is `from` when it moved within its lane. |
| `index` | Its position among the other cards of `to`, from 0. A drop below the last card, or a Move to button, puts it at the end. |

A card dropped where it already was doesn't call `onCardMove`. Without `onCardMove`, cards can't be dragged and the drawer has no Move to buttons.

### Turning dragging off

```tsx
// No card can be dragged.
<KanbanBoard draggable={false} onCardMove={moveTicket}>…</KanbanBoard>

// This card can't be dragged.
<KanbanBoard.Card ticket={ticket} draggable={false} />
```

A card that can't be dragged has no grip and a pointer cursor. It still opens, and moves from its drawer's Move to buttons. To keep a card from moving at all, ignore its moves in `onCardMove`.

Dragging uses the browser's drag and drop, so it works with a mouse on the web. On React Native, and on touch screens without drag and drop, cards move from their drawer.

### The drawer

The drawer is a `ChangeTicketDrawer` with the card's `ticket`, the card's lane as its status, and the lanes as its statuses. Callbacks on the ticket, such as `onComment` or `onLink`, make its parts editable, as in [Change Ticket](./change-ticket.md):

```tsx
<KanbanBoard.Card
  key={ticket.ticketId}
  ticket={{
    ...ticket,
    onComment: message => postComment(ticket.ticketId, message),
    linkOptions,
    onLink: link => linkTicket(ticket.ticketId, link)
  }}
/>
```

The drawer stays on the card's latest `ticket` and lane while it is open, so a comment, link, or move shows as soon as you render it. When it closes, focus goes back to the card, in its new lane if it moved.

## Anatomy

| Part | Renders | Purpose |
| --- | --- | --- |
| `KanbanBoard` | A row of lanes, and the drawer | Scrolls sideways when the lanes don't fit. |
| `KanbanBoard.Lane` | A group named by its `<h3>` heading, with the count of its cards, and a list of cards | Takes drops anywhere over it, header included. Its card list's border is highlighted while a card is dragged over it. |
| `KanbanBoard.Card` | A list item with a button that opens the drawer | The priority ([`ChangeTicketPriorityLabel`](./change-ticket.md#priorities)), reference, and a grip when it can be dragged; the title; the estimate, comment count, and assignee [Avatar](./avatar.md). |
| Drop line | A line in the `brand` color | Shows where a dragged card will land: above the card it would land before, or under the last card. |
| Drawer | A [Change Ticket](./change-ticket.md) `ChangeTicketDrawer` | Opens from a card. |

## Accessibility

- Each lane is a group named by its heading, with a list of its cards named the same.
- Each card is a list item holding a button (focusable, opened with Enter or Space) with `aria-haspopup="dialog"`, and `aria-expanded` while its drawer is open. The button is named by its text: the priority, reference, title, estimate ("8 points"), comment count ("2 comments"), and the assignee.
- Dragging needs a pointer. Keyboard and screen reader users move a card from its drawer's Move to buttons, a group named "Move to" whose current lane's button is pressed.
- The drawer is a dialog named by the ticket's title. When it closes, focus goes back to the card.

## Examples

The examples are the stories in [`KanbanBoard.stories.tsx`](../../../components/kanban-board/src/KanbanBoard.stories.tsx).

| Stories | What they show |
| --- | --- |
| `Base` | Four lanes of change tickets in state. The play function drags a card to the end of Done and another above the first card of In review, opens a card, moves it to Done from the drawer, comments on it and checks the card's comment count, then closes the drawer and checks that focus is back on the card in its new lane. |
| `DraggingDisabled` | `draggable={false}` on the board: no card can be dragged, and the drawer still has Move to buttons. |
| `LockedCards` | `draggable={false}` on the two Done cards: only they can't be dragged. |

## Props

### KanbanBoard

`KanbanBoard` accepts the `View` props, such as `height`, and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | None | The `KanbanBoard.Lane`s, in order. |
| `draggable` | `boolean` | `true` | Lets cards be dragged to another lane or place (on the web). `false` turns dragging off for every card. |
| `onCardMove` | `(move: KanbanBoardMove) => void` | None | Called when a card is dropped somewhere new or moved from its drawer. Without it, cards can't be dragged and the drawer has no Move to buttons. |

### KanbanBoard.Lane

Accepts the `View` props and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | Required | Identifies the lane in `KanbanBoardMove`, and is its tickets' status. Unique on the board. |
| `title` | `string` | Required | The heading, and the label of its Move to button. |
| `children` | `ReactNode` | None | The lane's `KanbanBoard.Card`s, in order. |

### KanbanBoard.Card

Accepts the `View` props and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `ticket` | `KanbanBoardTicket` | Required | The ticket the card shows and its drawer opens: the [Change Ticket](./change-ticket.md#props) props except `status`, `statuses`, and `onStatusChange`, with a required `ticketId` that is unique on the board. |
| `draggable` | `boolean` | `true` | `false` keeps this card from being dragged. It still opens, and moves from its drawer. |

The package also exports the `KanbanBoardProps`, `KanbanBoardLaneProps`, and `KanbanBoardCardProps` types, and `KanbanBoardLane` and `KanbanBoardCard` as flat exports for React Server Components.

## Related

- [Change Ticket](./change-ticket.md) for the ticket in the drawer, on its own card or in your own drawer.
- [Data Table](./data-table.md) for a table of tickets, with drag-to-reorder columns.
- [Schedule](./schedule.md) for another block that opens its items in a drawer.

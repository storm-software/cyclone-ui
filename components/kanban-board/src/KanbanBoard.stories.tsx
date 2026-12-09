/* -------------------------------------------------------------------

                   🗲 Storm Software - Cyclone UI

 This code was released as part of the Cyclone UI project. Cyclone UI
 is maintained by Storm Software under the Apache-2.0 license, and is
 free for commercial and private use. For more information, please visit
 our licensing page at https://stormsoftware.com/licenses/projects/cyclone-ui.

 Website:                  https://stormsoftware.com
 Repository:               https://github.com/storm-software/cyclone-ui
 Documentation:            https://docs.stormsoftware.com/projects/cyclone-ui
 Contact:                  https://stormsoftware.com/contact

 SPDX-License-Identifier:  Apache-2.0

 ------------------------------------------------------------------- */

import type { ChangeTicketLink } from "@cyclone-ui/change-ticket";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";
import type {
  KanbanBoardMove,
  KanbanBoardProps,
  KanbanBoardTicket
} from "./KanbanBoard";
import { KanbanBoard } from "./KanbanBoard";

// A stable empty default, so the props' identity doesn't change each render.
const NONE: string[] = [];

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

const LANES = [
  { value: "todo", title: "To do" },
  { value: "in-progress", title: "In progress" },
  { value: "in-review", title: "In review" },
  { value: "done", title: "Done" }
];

interface Ticket extends KanbanBoardTicket {
  lane: string;
}

const TICKETS: Ticket[] = [
  {
    lane: "todo",
    ticketId: "CDR-109",
    title: "Expire shared dashboard links after 30 days",
    priority: "normal",
    estimate: 3,
    assignee: { name: "Wren Okafor" },
    description:
      "Shared links never expire today. Default new links to 30 days and let owners extend them."
  },
  {
    lane: "todo",
    ticketId: "CDR-98",
    title: "Log every change to an API key's scopes",
    priority: "high",
    estimate: 8,
    assignee: { name: "Ana Reyes" }
  },
  {
    lane: "in-progress",
    ticketId: "CDR-118",
    title: "Rotate TLS certificates on the edge proxies",
    priority: "urgent",
    estimate: 8,
    assignee: { name: "Ana Reyes" },
    description:
      "The edge certificates expire on Jan 4. Renew them through the ACME job, reload the proxies in batches, and confirm every region serves the new chain.",
    attachments: [
      {
        id: "attachment-1",
        name: "rollout-plan.pdf",
        mimeType: "application/pdf",
        size: 182_400
      }
    ],
    links: [
      {
        reference: "INC-2841",
        kind: "incident",
        title: "Expired certificate on the EU edge",
        href: "#INC-2841"
      }
    ],
    comments: [
      {
        id: "comment-1",
        author: { name: "Marco Silva" },
        date: daysAgo(2),
        message:
          "The staging run renewed every certificate, but the proxies kept serving the old chain until they were reloaded."
      },
      {
        id: "comment-2",
        author: { name: "Ana Reyes" },
        date: daysAgo(1),
        message:
          "Added a rolling reload after the renewal, two proxies at a time."
      }
    ]
  },
  {
    lane: "in-progress",
    ticketId: "CDR-114",
    title: "Raise the orders database connection pool to 240",
    priority: "high",
    estimate: 5,
    assignee: { name: "Priya Patel" },
    comments: [
      {
        id: "comment-1",
        author: { name: "Theo Park" },
        date: daysAgo(3),
        message: "The replicas have the headroom; the primary needs a restart."
      }
    ]
  },
  {
    lane: "in-review",
    ticketId: "CDR-104",
    title: "Alert 14 days before a certificate expires",
    priority: "normal",
    estimate: 5,
    assignee: { name: "Marco Silva" },
    comments: [
      {
        id: "comment-1",
        author: { name: "Nora Vale" },
        date: daysAgo(1),
        message: "Can it page the owning team instead of the on-call rotation?"
      }
    ]
  },
  {
    lane: "done",
    ticketId: "CDR-96",
    title: "Drain the EU region before patching the kernel",
    priority: "normal",
    estimate: 2,
    assignee: { name: "Theo Park" }
  },
  {
    lane: "done",
    ticketId: "CDR-92",
    title: "Move webhook retries to the queue",
    priority: "low",
    estimate: 2,
    assignee: { name: "Nora Vale" }
  }
];

/**
 * Keeps the tickets in state, as an app would: moves cards from
 * `onCardMove`, and posts comments and links from the drawer.
 */
const Board = ({
  locked = NONE,
  ...props
}: KanbanBoardProps & {
  /** Tickets whose cards can't be dragged. */
  locked?: string[];
}) => {
  const [tickets, setTickets] = useState(TICKETS);
  const update = (ticketId: string, change: (ticket: Ticket) => Ticket) =>
    setTickets(current =>
      current.map(ticket =>
        ticket.ticketId === ticketId ? change(ticket) : ticket
      )
    );
  const move = ({ ticketId, to, index }: KanbanBoardMove) =>
    setTickets(current => {
      const ticket = current.find(item => item.ticketId === ticketId);
      if (!ticket) return current;
      const others = current.filter(item => item !== ticket);
      const lane = others.filter(item => item.lane === to);
      lane.splice(index, 0, { ...ticket, lane: to });

      return [...others.filter(item => item.lane !== to), ...lane];
    });
  const linkOptions: ChangeTicketLink[] = tickets.map(ticket => ({
    reference: ticket.ticketId,
    kind: "ticket",
    title: ticket.title
  }));

  return (
    <KanbanBoard {...props} onCardMove={move}>
      {LANES.map(lane => (
        <KanbanBoard.Lane
          key={lane.value}
          value={lane.value}
          title={lane.title}>
          {tickets
            .filter(ticket => ticket.lane === lane.value)
            .map(({ lane: _lane, ...ticket }) => (
              <KanbanBoard.Card
                key={ticket.ticketId}
                draggable={!locked.includes(ticket.ticketId)}
                ticket={{
                  ...ticket,
                  linkOptions,
                  onLink: link =>
                    update(ticket.ticketId, current => ({
                      ...current,
                      links: [...(current.links ?? []), link]
                    })),
                  onUnlink: link =>
                    update(ticket.ticketId, current => ({
                      ...current,
                      links: current.links?.filter(
                        item => item.reference !== link.reference
                      )
                    })),
                  onComment: message =>
                    update(ticket.ticketId, current => ({
                      ...current,
                      comments: [
                        ...(current.comments ?? []),
                        {
                          id: `comment-${(current.comments?.length ?? 0) + 1}`,
                          author: { name: "Nora Vale" },
                          date: new Date(),
                          message
                        }
                      ]
                    }))
                }}
              />
            ))}
        </KanbanBoard.Lane>
      ))}
    </KanbanBoard>
  );
};

const meta = {
  title: "Blocks/KanbanBoard",
  component: KanbanBoard,
  tags: ["autodocs"],
  args: {
    draggable: true,
    height: 560
  },
  render: args => <Board {...args} />
} satisfies Meta<typeof KanbanBoard>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The cards of one lane, in order. */
const laneCards = (canvasElement: HTMLElement, lane: string) =>
  within(
    within(within(canvasElement).getByRole("group", { name: lane })).getByRole(
      "list"
    )
  ).queryAllByRole("listitem");

/** Drags a card's list item and drops it at `clientY` over a lane. */
const dragCard = async (
  item: HTMLElement,
  lane: HTMLElement,
  clientY: number
) => {
  // Story tsconfigs have no DOM lib.
  const dataTransfer = new (globalThis as any).DataTransfer();
  await fireEvent.dragStart(item, { dataTransfer });
  // The board takes up the drag on the next frame.
  await waitFor(async () => expect(item).toHaveStyle({ opacity: "0.5" }));
  await fireEvent.dragOver(lane, { dataTransfer, clientY });
  await fireEvent.drop(lane, { dataTransfer, clientY });
  await fireEvent.dragEnd(item, { dataTransfer });
};

export const Base: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await expect(
      laneCards(canvasElement, "In progress").map(item =>
        item.getAttribute("data-kanban-card")
      )
    ).toEqual(["CDR-118", "CDR-114"]);

    // Dropped below the last card, a card goes to the end of the lane.
    const done = canvas.getByRole("group", { name: "Done" });
    await dragCard(
      laneCards(canvasElement, "To do")[0]!,
      done,
      done.getBoundingClientRect().bottom - 8
    );
    await waitFor(async () =>
      expect(
        laneCards(canvasElement, "Done").map(item =>
          item.getAttribute("data-kanban-card")
        )
      ).toEqual(["CDR-96", "CDR-92", "CDR-109"])
    );

    // Dropped over the top half of a card, it goes before that card.
    const firstInReview = laneCards(canvasElement, "In review")[0]!;
    await dragCard(
      laneCards(canvasElement, "In progress")[1]!,
      canvas.getByRole("group", { name: "In review" }),
      firstInReview.getBoundingClientRect().top + 4
    );
    await waitFor(async () =>
      expect(
        laneCards(canvasElement, "In review").map(item =>
          item.getAttribute("data-kanban-card")
        )
      ).toEqual(["CDR-114", "CDR-104"])
    );

    // Pressing a card opens its ticket in a drawer.
    await userEvent.click(canvas.getByRole("button", { name: /CDR-118/ }));
    const drawer = within(
      await page.findByRole("dialog", {
        name: "Rotate TLS certificates on the edge proxies"
      })
    );
    await expect(drawer.getByLabelText("Status: In progress")).toBeVisible();

    // Its Move to buttons are the lanes, and move the card to the end.
    await userEvent.click(
      within(drawer.getByRole("group", { name: "Move to" })).getByRole(
        "button",
        { name: "Done" }
      )
    );
    await waitFor(async () =>
      expect(drawer.getByLabelText("Status: Done")).toBeVisible()
    );
    await expect(laneCards(canvasElement, "Done").at(-1)).toHaveAttribute(
      "data-kanban-card",
      "CDR-118"
    );

    // A comment shows in the drawer and counts on the card.
    await userEvent.type(
      drawer.getByRole("textbox", { name: "Comment" }),
      "Every region serves the new chain.{Enter}"
    );
    await waitFor(async () =>
      expect(
        drawer.getByText("Every region serves the new chain.")
      ).toBeVisible()
    );
    await expect(
      within(laneCards(canvasElement, "Done").at(-1)!).getByLabelText(
        "3 comments"
      )
    ).toBeInTheDocument();

    // Closing gives focus back to the card, in its new lane.
    await userEvent.click(drawer.getByRole("button", { name: "Close" }));
    await waitFor(async () =>
      expect(page.queryByRole("dialog")).not.toBeInTheDocument()
    );
    await waitFor(async () =>
      expect(canvas.getByRole("button", { name: /CDR-118/ })).toHaveFocus()
    );
  }
};

/**
 * `draggable={false}` on the board: no card can be dragged, but each still
 * opens and moves from its drawer.
 */
export const DraggingDisabled: Story = {
  args: { draggable: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    for (const lane of LANES) {
      for (const item of laneCards(canvasElement, lane.title)) {
        await expect(item).not.toHaveAttribute("draggable");
      }
    }

    await userEvent.click(canvas.getByRole("button", { name: /CDR-104/ }));
    const drawer = within(await page.findByRole("dialog"));
    await expect(drawer.getByRole("group", { name: "Move to" })).toBeVisible();
  }
};

/** `draggable={false}` on one card: the done tickets stay put. */
export const LockedCards: Story = {
  render: args => <Board {...args} locked={["CDR-96", "CDR-92"]} />,
  play: async ({ canvasElement }) => {
    const [first, second] = laneCards(canvasElement, "Done");
    await expect(first).not.toHaveAttribute("draggable");
    await expect(second).not.toHaveAttribute("draggable");
    await expect(laneCards(canvasElement, "To do")[0]).toHaveAttribute(
      "draggable",
      "true"
    );
  }
};

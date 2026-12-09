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

import { Button } from "@cyclone-ui/button";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type {
  ChangeTicketAttachment,
  ChangeTicketComment,
  ChangeTicketLink,
  ChangeTicketProps,
  ChangeTicketStatusOption
} from "./ChangeTicket";
import { ChangeTicket, ChangeTicketDrawer } from "./ChangeTicket";

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

const statuses: ChangeTicketStatusOption[] = [
  { value: "todo", label: "To do" },
  { value: "in-progress", label: "In progress" },
  { value: "in-review", label: "In review" },
  { value: "done", label: "Done" }
];

const comments: ChangeTicketComment[] = [
  {
    id: "comment-1",
    author: { name: "Marco Silva" },
    date: daysAgo(2),
    message:
      "The staging run renewed every certificate, but the edge proxies kept serving the old chain until they were reloaded."
  },
  {
    id: "comment-2",
    author: { name: "Ana Reyes" },
    date: daysAgo(1),
    message:
      "Added a rolling reload after the renewal. Two proxies at a time, so the pool never drops below 80%."
  }
];

const attachments: ChangeTicketAttachment[] = [
  {
    id: "attachment-1",
    name: "rollout-plan.pdf",
    mimeType: "application/pdf",
    size: 182_400
  },
  {
    id: "attachment-2",
    name: "staging-renewal.log",
    mimeType: "text/plain",
    size: 48_120
  }
];

const links: ChangeTicketLink[] = [
  {
    reference: "INC-2841",
    kind: "incident",
    title: "Expired certificate on the EU edge",
    href: "#INC-2841"
  },
  {
    reference: "CDR-104",
    kind: "ticket",
    title: "Alert 14 days before a certificate expires"
  }
];

const linkOptions: ChangeTicketLink[] = [
  ...links,
  {
    reference: "CDR-121",
    kind: "ticket",
    title: "Pin the intermediate CA in the mobile apps"
  },
  {
    reference: "INC-2852",
    kind: "incident",
    title: "Handshake failures from older Android clients"
  },
  {
    reference: "CDR-118",
    kind: "ticket",
    title: "Rotate TLS certificates on the edge proxies"
  }
];

const meta = {
  title: "Blocks/ChangeTicket",
  component: ChangeTicket,
  tags: ["autodocs"],
  args: {
    ticketId: "CDR-118",
    title: "Rotate TLS certificates on the edge proxies",
    status: "in-progress",
    statuses,
    priority: "urgent",
    assignee: { name: "Ana Reyes" },
    estimate: 8,
    description:
      "The edge certificates expire on Jan 4. Renew them through the ACME job, reload the proxies in batches, and confirm every region serves the new chain.",
    attachments,
    links,
    linkOptions,
    comments,
    maxWidth: 560
  }
} satisfies Meta<typeof ChangeTicket>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Keeps the status, comments, attachments and links in state, as an app would. */
const useTicketState = (props: ChangeTicketProps) => {
  const [status, setStatus] = useState(props.status);
  const [list, setList] = useState(props.comments ?? []);
  const [files, setFiles] = useState(props.attachments ?? []);
  const [linked, setLinked] = useState(props.links ?? []);

  return {
    ...props,
    status,
    onStatusChange: setStatus,
    comments: list,
    onComment: (message: string) =>
      setList(current => [
        ...current,
        {
          id: `comment-${current.length + 1}`,
          author: { name: "Nora Vale" },
          date: new Date(),
          message
        }
      ]),
    attachments: files,
    onAttach: (picked: File[]) =>
      setFiles(current => [
        ...current,
        ...picked.map((file, index) => ({
          id: `attachment-${current.length + index + 1}`,
          file
        }))
      ]),
    onRemoveAttachment: (attachment: ChangeTicketAttachment) =>
      setFiles(current => current.filter(file => file.id !== attachment.id)),
    links: linked,
    onLink: (link: ChangeTicketLink) =>
      setLinked(current => [...current, link]),
    onUnlink: (link: ChangeTicketLink) =>
      setLinked(current =>
        current.filter(item => item.reference !== link.reference)
      )
  } satisfies ChangeTicketProps;
};

const Stateful = (props: ChangeTicketProps) => (
  <ChangeTicket {...useTicketState(props)} />
);

export const Base: Story = {
  render: args => <Stateful {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await expect(
      canvas.getByRole("article", {
        name: "Rotate TLS certificates on the edge proxies"
      })
    ).toBeVisible();
    await expect(canvas.getByLabelText("Status: In progress")).toBeVisible();
    await expect(canvas.getByText("8 points")).toBeVisible();
    await expect(canvas.getByText("2 days ago")).toBeVisible();

    // Move to marks the current status, and changes it.
    const moveTo = within(canvas.getByRole("group", { name: "Move to" }));
    await expect(
      moveTo.getByRole("button", { name: "In progress" })
    ).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(moveTo.getByRole("button", { name: "In review" }));
    await waitFor(async () =>
      expect(canvas.getByLabelText("Status: In review")).toBeVisible()
    );

    // Posting adds the comment to the end of the activity and clears the box.
    const box = canvas.getByRole("textbox", { name: "Comment" });
    await userEvent.type(box, "Rolled out to the EU proxies.{Enter}");
    await waitFor(async () => expect(box).toHaveValue(""));
    const activity = canvas.getAllByRole("listitem");
    await expect(activity.at(-1)).toHaveTextContent(
      "Rolled out to the EU proxies."
    );

    // The Link menu leaves out what is linked, and the ticket itself.
    await userEvent.click(canvas.getByRole("button", { name: "Link" }));
    // The menu fades in.
    await waitFor(async () =>
      expect(
        page.getByRole("button", { name: /^Ticket CDR-121/ })
      ).toBeVisible()
    );
    await expect(
      page.queryByRole("button", { name: /^Incident INC-2841/ })
    ).not.toBeInTheDocument();
    await expect(
      page.queryByRole("button", { name: /^Ticket CDR-118/ })
    ).not.toBeInTheDocument();
    await userEvent.click(
      page.getByRole("button", { name: /^Incident INC-2852/ })
    );
    await waitFor(async () =>
      expect(
        canvas.getByRole("button", { name: "Unlink INC-2852" })
      ).toBeVisible()
    );

    // Unlinking and removing take the item off.
    await userEvent.click(
      canvas.getByRole("button", { name: "Unlink CDR-104" })
    );
    await waitFor(async () =>
      expect(canvas.queryByText("CDR-104")).not.toBeInTheDocument()
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove staging-renewal.log" })
    );
    await waitFor(async () =>
      expect(canvas.queryByText("staging-renewal.log")).not.toBeInTheDocument()
    );
  }
};

/** Without callbacks, a read-only record: no Move to, Attach, Link or comment box. */
export const ReadOnly: Story = {
  args: {
    status: "done",
    priority: "normal",
    linkOptions: undefined
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByLabelText("Status: Done")).toBeVisible();
    await expect(
      canvas.queryByRole("group", { name: "Move to" })
    ).not.toBeInTheDocument();
    await expect(canvas.queryByRole("textbox")).not.toBeInTheDocument();
    await expect(
      canvas.queryByRole("button", { name: /^(Attach|Link)$/ })
    ).not.toBeInTheDocument();
  }
};

/** A new ticket with nothing attached, linked or said yet. */
export const Empty: Story = {
  args: {
    ticketId: "CDR-130",
    title: "Move the status page to the new CDN",
    status: "todo",
    priority: "low",
    assignee: undefined,
    estimate: undefined,
    description: undefined,
    attachments: [],
    links: [],
    comments: []
  },
  render: args => <Stateful {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Unassigned")).toBeVisible();
    await expect(canvas.getByText("No attachments.")).toBeVisible();
    await expect(
      canvas.getByText("No linked tickets or incidents.")
    ).toBeVisible();
    await expect(canvas.getByText("No comments yet.")).toBeVisible();
  }
};

/**
 * `ChangeTicketDrawer`: the same ticket in a drawer, as `KanbanBoard` opens it.
 * The reference, status and title stay pinned while the rest scrolls.
 */
export const InDrawer: Story = {
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    const ticket = useTicketState(args);

    return (
      <>
        <Button onPress={() => setOpen(true)}>
          <Button.Text>Open CDR-118</Button.Text>
        </Button>
        <ChangeTicketDrawer {...ticket} open={open} onOpenChange={setOpen} />
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole("button", { name: "Open CDR-118" });

    await userEvent.click(trigger);
    const drawer = within(
      await page.findByRole("dialog", {
        name: "Rotate TLS certificates on the edge proxies"
      })
    );
    await expect(drawer.getByLabelText("Status: In progress")).toBeVisible();
    await userEvent.click(drawer.getByRole("button", { name: "Done" }));
    await waitFor(async () =>
      expect(drawer.getByLabelText("Status: Done")).toBeVisible()
    );

    // Closing gives focus back to what opened it.
    await userEvent.click(drawer.getByRole("button", { name: "Close" }));
    await waitFor(async () =>
      expect(page.queryByRole("dialog")).not.toBeInTheDocument()
    );
    await waitFor(async () => expect(trigger).toHaveFocus());
  }
};

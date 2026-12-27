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

import type { AgentApprovalRequest } from "@cyclone-ui/agent-approval";
import { MobilePage } from "@cyclone-ui/mobile-page";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type { AgentApprovalListProps } from "./AgentApprovalList";
import { AgentApprovalList } from "./AgentApprovalList";

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);
const daysAgo = (days: number, hour: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 12, 0, 0);

  return date;
};

const requests: AgentApprovalRequest[] = [
  {
    id: "refund",
    title: "Refund 3 duplicate charges to Acme Logistics",
    status: "pending",
    risk: "high",
    agent: "Billing agent",
    requestedAt: minutesAgo(0),
    description:
      "Acme was charged three times for invoice INV-20931 after a retried checkout.",
    details: [
      { label: "Total", value: "$1,240.00" },
      { label: "Account", value: "West billing" },
      { label: "Charges", value: "3" }
    ],
    request: `refund_charges({
  account: "acme-logistics",
  chargeIds: ["ch_71a", "ch_802", "ch_9c4"],
  reason: "duplicate"
})`
  },
  {
    id: "renewal-email",
    title: "Email the Q3 renewal summary to 4 recipients",
    status: "pending",
    risk: "medium",
    agent: "Account agent",
    requestedAt: minutesAgo(0),
    details: [
      { label: "Attachment", value: "renewal-risk.pdf" },
      { label: "Recipients", value: "4" }
    ],
    request: `send_email({
  to: ["cfo@acme.com", "ops@acme.com", "it@acme.com", "legal@acme.com"],
  template: "q3-renewal-summary",
  attachments: ["renewal-risk.pdf"]
})`
  },
  {
    id: "archive-campaigns",
    title: "Archive 312 paused campaigns older than 18 months",
    status: "pending",
    risk: "low",
    agent: "Marketing agent",
    requestedAt: minutesAgo(0),
    details: [{ label: "Campaigns", value: "312" }],
    request: `archive_campaigns({ status: "paused", olderThan: "18mo" })`
  },
  {
    id: "ticket-note",
    title: "Add a private note to ticket #4821",
    status: "auto-approved",
    risk: "low",
    agent: "Support agent",
    requestedAt: minutesAgo(96),
    decidedAt: minutesAgo(95),
    decidedBy: "the Internal notes policy",
    request: `add_ticket_note({ ticket: 4821, visibility: "private" })`
  },
  {
    id: "analytics-access",
    title: "Grant read access to analytics for 30 minutes",
    status: "approved",
    risk: "medium",
    agent: "Data agent",
    requestedAt: minutesAgo(130),
    decidedAt: minutesAgo(124),
    decidedBy: "Dana Whitfield",
    details: [
      { label: "Scope", value: "analytics:read" },
      { label: "Expires", value: "30m" }
    ],
    reason: "Needed for the weekly revenue report."
  },
  {
    id: "rotate-token",
    title: "Rotate the production API token",
    status: "rejected",
    risk: "high",
    agent: "Platform agent",
    requestedAt: daysAgo(1, 16),
    decidedAt: daysAgo(1, 17),
    decidedBy: "Sam Ortega",
    reason: "Rotate it during the Saturday maintenance window instead.",
    request: `rotate_secret({ name: "prod-api-token", revokePrevious: true })`
  },
  {
    id: "merge-config",
    title: "Merge the staging config branch",
    status: "expired",
    risk: "medium",
    agent: "Platform agent",
    requestedAt: daysAgo(2, 10),
    decidedAt: daysAgo(1, 10)
  },
  {
    id: "retention",
    title: "Change the invoice retention window to 45 days",
    status: "skipped",
    risk: "medium",
    agent: "Billing agent",
    requestedAt: daysAgo(1, 9),
    decidedAt: daysAgo(1, 9),
    decidedBy: "the agent",
    reason: "A newer request replaced it."
  }
];

const meta = {
  title: "AI/AgentApprovalList",
  component: AgentApprovalList,
  tags: ["autodocs"],
  args: {
    requests,
    maxWidth: 1000
  }
} satisfies Meta<typeof AgentApprovalList>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Keeps the requests in state, as an app would. */
const Stateful = (props: AgentApprovalListProps) => {
  const [list, setList] = useState(props.requests);
  const decide =
    (status: "approved" | "rejected") => (request: AgentApprovalRequest) =>
      setList(current =>
        current.map(item =>
          item.id === request.id
            ? { ...item, status, decidedAt: new Date(), decidedBy: "you" }
            : item
        )
      );

  return (
    <AgentApprovalList
      {...props}
      requests={list}
      onApprove={decide("approved")}
      onReject={decide("rejected")}
    />
  );
};

export const Base: Story = {
  render: args => <Stateful {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const row = (name: RegExp) => canvas.getByRole("button", { name });

    await expect(canvas.getByText("3 waiting")).toBeVisible();
    await expect(canvas.getAllByRole("listitem")).toHaveLength(8);

    // The first pending request starts expanded, with its details.
    await expect(row(/Refund 3 duplicate/)).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    await expect(canvas.getByText("$1,240.00")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Show request" }));
    await expect(canvas.getByText(/refund_charges/)).toBeVisible();

    // Approving it collapses it and opens the next pending request.
    await userEvent.click(canvas.getByRole("button", { name: "Approve" }));
    await waitFor(async () =>
      expect(canvas.getByText("2 waiting")).toBeVisible()
    );
    await expect(row(/Refund 3 duplicate/)).toHaveAttribute(
      "aria-expanded",
      "false"
    );
    await expect(row(/Email the Q3/)).toHaveAttribute("aria-expanded", "true");

    // Rejecting works the same way.
    await userEvent.click(canvas.getByRole("button", { name: "Reject" }));
    await waitFor(async () =>
      expect(canvas.getByText("1 waiting")).toBeVisible()
    );

    // A decided request shows its decision once expanded again.
    await userEvent.click(row(/Refund 3 duplicate/));
    await expect(canvas.getByText(/Approved by you/)).toBeVisible();

    // Decided requests show who decided and why, and no buttons.
    await userEvent.click(row(/Rotate the production/));
    await expect(canvas.getByText(/Rejected by Sam Ortega/)).toBeVisible();
    await expect(
      canvas.getByText(
        "Rotate it during the Saturday maintenance window instead."
      )
    ).toBeVisible();

    // Rows collapse again.
    await userEvent.click(row(/Rotate the production/));
    await expect(row(/Rotate the production/)).toHaveAttribute(
      "aria-expanded",
      "false"
    );
  }
};

/** Without `onApprove` and `onReject`, pending requests only show their details. */
export const ReadOnly: Story = {};

export const Empty: Story = {
  args: { requests: [] }
};

const back = fn();

/**
 * Directly inside a `MobilePage` the list is the page: its header is the
 * page's, with Back, and the requests scroll under it. A decision that
 * didn't go through says why under its request.
 */
export const InMobilePage: Story = {
  args: {
    maxWidth: undefined,
    onApprove: fn(),
    onReject: fn(),
    errors: { refund: "Couldn't reach the agent's machine. Try again." }
  },
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "mobile2" } },
  render: args => (
    <View height="100dvh">
      <MobilePage onBack={back} insets={{ top: 32, bottom: 24 }}>
        <AgentApprovalList {...args} flex={1} />
      </MobilePage>
    </View>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("heading", { name: "Approvals", level: 1 })
    ).toBeVisible();
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "Couldn't reach the agent's machine. Try again."
    );

    // The requests scroll inside the page, under its header.
    interface Box {
      scrollHeight: number;
      clientHeight: number;
      parentElement: Box | null;
    }
    let scroller = canvas.getByRole("list") as unknown as Box;
    while (
      scroller.parentElement &&
      scroller.scrollHeight <= scroller.clientHeight
    ) {
      scroller = scroller.parentElement;
    }
    await expect(canvasElement.contains(scroller as never)).toBe(true);

    await userEvent.click(canvas.getByRole("button", { name: "Back" }));
    await expect(back).toHaveBeenCalledOnce();
  }
};

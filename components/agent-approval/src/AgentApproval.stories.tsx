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

import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type { AgentApprovalProps, AgentApprovalRequest } from "./AgentApproval";
import { AgentApproval } from "./AgentApproval";

const refund: AgentApprovalRequest = {
  id: "refund",
  title: "Refund 3 duplicate charges to Acme Logistics",
  status: "pending",
  risk: "high",
  agent: "Billing agent",
  requestedAt: new Date(),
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
};

const meta = {
  title: "AI/AgentApproval",
  component: AgentApproval,
  tags: ["autodocs"],
  args: {
    request: refund,
    defaultExpanded: true,
    width: "100%",
    maxWidth: 1000
  }
} satisfies Meta<typeof AgentApproval>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Keeps the request in state, as an app would. */
const Stateful = (props: AgentApprovalProps) => {
  const [request, setRequest] = useState(props.request);
  const decide = (status: "approved" | "rejected") => () =>
    setRequest({
      ...request,
      status,
      decidedAt: new Date(),
      decidedBy: "you"
    });

  return (
    <AgentApproval
      {...props}
      request={request}
      onApprove={decide("approved")}
      onReject={decide("rejected")}
    />
  );
};

export const Base: Story = {
  render: args => <Stateful {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const row = canvas.getByRole("button", { name: /Refund 3 duplicate/ });

    // Without `expanded`, the row keeps its own state.
    await expect(row).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(row);
    await expect(row).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(row);
    await expect(row).toHaveAttribute("aria-expanded", "true");

    await userEvent.click(canvas.getByRole("button", { name: "Approve" }));
    await waitFor(async () =>
      expect(canvas.getByText(/Approved by you/)).toBeVisible()
    );
  }
};

/** A decided request shows the decision, who made it, when and why. */
export const Decided: Story = {
  args: {
    request: {
      ...refund,
      status: "rejected",
      decidedAt: new Date(),
      decidedBy: "Sam Ortega",
      reason: "Finance already refunded these by hand."
    }
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "Show request" }));
    await expect(
      canvas.getByRole("button", { name: "Hide request" })
    ).toHaveAttribute("aria-expanded", "true");
    await waitFor(async () =>
      expect(canvas.getByText(/acme-logistics/)).toBeVisible()
    );
  }
};

/** A command that ran shows its output in a `Terminal`. */
export const TerminalResult: Story = {
  args: {
    request: {
      id: "migrate",
      title: "Run the pending database migrations",
      status: "approved",
      risk: "medium",
      agent: "Platform agent",
      requestedAt: new Date(),
      decidedAt: new Date(),
      decidedBy: "Dana Whitfield",
      request: "pnpm db:migrate",
      requestLanguage: "bash",
      terminal: {
        command: "pnpm db:migrate",
        output:
          "> acme-api@2.4.0 db:migrate\n\n ✓ 0042_add_refund_reason (38ms)\n ✓ 0043_index_invoices (112ms)\n\n2 migrations applied",
        exitCode: 0
      }
    }
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.queryByRole("button", { name: "Show request" })
    ).toBeNull();
    await userEvent.click(
      canvas.getByRole("button", { name: "Ran pnpm db:migrate" })
    );
    await waitFor(async () =>
      expect(canvas.getByText(/2 migrations applied/)).toBeVisible()
    );
  }
};

/** Details that are too tall or too wide scroll inside their panel. */
export const LongDetails: Story = {
  args: {
    request: {
      ...refund,
      description: Array.from(
        { length: 24 },
        (_, index) =>
          `Charge ${index + 1} was retried after the checkout timed out, so the customer paid for the same invoice again.`
      ).join(" "),
      details: [
        { label: "Total", value: "$1,240.00" },
        { label: "Idempotency key", value: "ik_live_".padEnd(200, "7f3a9c") }
      ]
    }
  },
  play: async ({ canvasElement }) => {
    const horizontal = within(canvasElement)
      .getByText(/^ik_live_/)
      .closest(".cyclone-scroll-view");
    const vertical = horizontal?.parentElement?.closest(".cyclone-scroll-view");

    await expect(horizontal!.scrollWidth).toBeGreaterThan(
      horizontal!.clientWidth
    );
    await expect(vertical!.scrollHeight).toBeGreaterThan(
      vertical!.clientHeight
    );
    await expect(vertical!.clientHeight).toBeLessThanOrEqual(360);
  }
};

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
import type {
  IncidentAttachment,
  IncidentLink,
  IncidentProps,
  IncidentStatus,
  IncidentUpdate
} from "./Incident";
import { Incident } from "./Incident";

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);

const updates: IncidentUpdate[] = [
  {
    id: "update-4",
    author: { name: "Priya Patel" },
    status: "monitoring",
    date: minutesAgo(1),
    message:
      "Connection pool raised to 240 and the failing region drained. The error rate is back under 0.2% and holding. Watching for one more cycle before we call it."
  },
  {
    id: "update-3",
    author: { name: "Stormie", agent: true },
    status: "identified",
    date: minutesAgo(19),
    message:
      "Correlated the latency with migration 2026_12_07_orders_index: an index rebuild has held a lock on the orders table since 08:58. Suggested raising the charge worker pool while it finishes."
  },
  {
    id: "update-2",
    author: { name: "Theo Park" },
    status: "identified",
    date: minutesAgo(23),
    message:
      "The charge worker exhausted its database pool after a migration left an index rebuild running against the orders table."
  },
  {
    id: "update-1",
    author: { name: "On-call rotation" },
    status: "investigating",
    date: minutesAgo(37),
    message:
      "Automated alert fired on p99 checkout latency crossing 8s. Paging the payments team."
  }
];

const attachments: IncidentAttachment[] = [
  {
    id: "attachment-1",
    name: "checkout-p99.csv",
    mimeType: "text/csv",
    size: 48_120
  },
  {
    id: "attachment-2",
    name: "charge-worker.log",
    mimeType: "text/plain",
    size: 182_400
  }
];

const links: IncidentLink[] = [
  {
    reference: "BUG-118",
    kind: "ticket",
    title: "Raise the charge worker's pool limit",
    href: "#BUG-118"
  },
  {
    reference: "INC-2798",
    kind: "incident",
    title: "Orders table locked by a migration"
  }
];

const linkOptions: IncidentLink[] = [
  ...links,
  {
    reference: "BUG-121",
    kind: "ticket",
    title: "Build indexes concurrently in migrations"
  },
  {
    reference: "INC-2841",
    kind: "incident",
    title: "Elevated checkout latency"
  }
];

const meta = {
  title: "Blocks/Incident",
  component: Incident,
  tags: ["autodocs"],
  args: {
    incidentId: "INC-2841",
    title: "Elevated checkout latency",
    description:
      "Checkout requests are taking up to 8 seconds, and about 4% time out before the payment is confirmed. Customers in every region are affected; no payments have been lost or charged twice.",
    status: "monitoring",
    severity: "critical",
    team: "payments team",
    detectedAt: minutesAgo(37),
    acknowledgedAt: minutesAgo(35),
    mitigatedAt: minutesAgo(3),
    updates,
    affectedComponents: [
      { name: "Checkout API", status: "outage" },
      { name: "Payments worker", status: "recovering" },
      { name: "Order history", status: "degraded" },
      { name: "Webhooks", status: "operational" }
    ],
    attachments,
    links,
    linkOptions,
    responders: [
      { name: "Priya Patel", role: "Incident lead" },
      { name: "Theo Park", role: "Payments" },
      { name: "Stormie", role: "AI triage agent", agent: true },
      { name: "Nora Vale", role: "Comms" }
    ],
    errorBudget: 38,
    postUpdateHint: "Sends to 1,204 status page subscribers",
    maxWidth: 1000
  }
} satisfies Meta<typeof Incident>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Keeps the status, updates, attachments and links in state, as an app would. */
const Stateful = (props: IncidentProps) => {
  const [status, setStatus] = useState<IncidentStatus>(props.status);
  const [list, setList] = useState(props.updates ?? []);
  const [resolvedAt, setResolvedAt] = useState<Date>();
  const [files, setFiles] = useState(props.attachments ?? []);
  const [linked, setLinked] = useState(props.links ?? []);

  return (
    <Incident
      {...props}
      status={status}
      updates={list}
      resolvedAt={resolvedAt}
      attachments={files}
      onAttach={picked =>
        setFiles(current => [
          ...current,
          ...picked.map((file, index) => ({
            id: `${file.name}-${Date.now()}-${index}`,
            file
          }))
        ])
      }
      onRemoveAttachment={attachment =>
        setFiles(current => current.filter(file => file.id !== attachment.id))
      }
      links={linked}
      onLink={link => setLinked(current => [...current, link])}
      onUnlink={link =>
        setLinked(current =>
          current.filter(item => item.reference !== link.reference)
        )
      }
      onStatusChange={next => {
        setStatus(next);
        setResolvedAt(next === "resolved" ? new Date() : undefined);
      }}
      onPostUpdate={message =>
        setList(current => [
          {
            id: `update-${current.length + 1}`,
            author: { name: "Nora Vale" },
            status,
            date: new Date(),
            message
          },
          ...current
        ])
      }
    />
  );
};

export const Base: Story = {
  render: args => <Stateful {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await expect(
      canvas.getByRole("heading", { name: "Elevated checkout latency" })
    ).toBeVisible();
    await expect(canvas.getByText("37m")).toBeVisible();
    // One on the agent's update, and one in the responders.
    await expect(canvas.getAllByRole("img", { name: "AI agent" })).toHaveLength(
      2
    );

    // Posting adds the update to the top of the timeline and clears the box.
    const box = canvas.getByRole("textbox", { name: "Update" });
    await userEvent.type(box, "Customer comms sent.{Enter}");
    await waitFor(async () => expect(box).toHaveValue(""));
    const items = canvas.getAllByRole("listitem");
    await expect(items[0]).toHaveTextContent("Customer comms sent.");

    await expect(
      canvas.getByText(/^Checkout requests are taking/)
    ).toBeVisible();

    // The Link menu leaves out what is linked, and the incident itself.
    await userEvent.click(canvas.getByRole("button", { name: "Link" }));
    await waitFor(async () =>
      expect(
        page.getByRole("button", { name: /^Ticket BUG-121/ })
      ).toBeVisible()
    );
    await expect(
      page.queryByRole("button", { name: /^(Ticket BUG-118|Incident INC-)/ })
    ).not.toBeInTheDocument();
    await userEvent.click(
      page.getByRole("button", { name: /^Ticket BUG-121/ })
    );
    await userEvent.click(
      await canvas.findByRole("button", { name: "Unlink BUG-121" })
    );
    await waitFor(async () =>
      expect(canvas.queryByText("BUG-121")).not.toBeInTheDocument()
    );

    // Attaching adds a file, and removing takes it off. The post box has a
    // file input too, so this looks in the side panel.
    await userEvent.upload(
      canvasElement.querySelector<HTMLInputElement>("aside input[type=file]")!,
      new File(["ok"], "trace.txt", { type: "text/plain" })
    );
    await userEvent.click(
      await canvas.findByRole("button", { name: "Remove trace.txt" })
    );
    await waitFor(async () =>
      expect(canvas.queryByText("trace.txt")).not.toBeInTheDocument()
    );

    // The status menu changes the status.
    await userEvent.click(
      canvas.getByRole("button", { name: "Incident status: Monitoring" })
    );
    await userEvent.click(
      await page.findByRole("button", { name: "Identified" })
    );
    await waitFor(async () =>
      expect(
        canvas.getByRole("button", { name: "Incident status: Identified" })
      ).toBeVisible()
    );

    // Resolve ends the duration and hides itself.
    await userEvent.click(canvas.getByRole("button", { name: "Resolve" }));
    await waitFor(async () =>
      expect(
        canvas.getByRole("button", { name: "Incident status: Resolved" })
      ).toBeVisible()
    );
    await expect(
      canvas.queryByRole("button", { name: "Resolve" })
    ).not.toBeInTheDocument();
  }
};

/** Without callbacks, a read-only record; what isn't set is left out. */
export const Resolved: Story = {
  args: {
    title: "Search index degraded",
    description: undefined,
    attachments: undefined,
    links: undefined,
    incidentId: "INC-2838",
    status: "resolved",
    severity: "minor",
    team: "search team",
    detectedAt: minutesAgo(26 * 60),
    acknowledgedAt: minutesAgo(26 * 60 - 4),
    mitigatedAt: minutesAgo(26 * 60 - 9),
    resolvedAt: minutesAgo(26 * 60 - 11),
    updates: [
      {
        id: "update-2",
        author: { name: "Stormie", agent: true },
        status: "resolved",
        date: minutesAgo(26 * 60 - 11),
        message:
          "Read latency on the embeddings index is back under 200ms for 30 minutes. Closing the incident."
      },
      {
        id: "update-1",
        author: { name: "Marcus Lee" },
        status: "investigating",
        date: minutesAgo(26 * 60 - 4),
        message:
          "Read latency on the embeddings index rose to 1.9s. Looking at the reindex job."
      }
    ],
    affectedComponents: [{ name: "Search API", status: "operational" }],
    responders: [{ name: "Marcus Lee", role: "Search" }],
    errorBudget: 4,
    postUpdateHint: undefined
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("11m")).toBeVisible();
    await expect(canvas.queryByRole("textbox")).not.toBeInTheDocument();
    await expect(
      canvas.queryByRole("button", { name: /Incident status/ })
    ).not.toBeInTheDocument();
    await expect(
      canvas.queryByRole("heading", { name: /^(Attachments|Links)$/ })
    ).not.toBeInTheDocument();
  }
};

/**
 * `fullScreen`: edge to edge, without the outer border and rounded corners,
 * for an incident's own page.
 */
export const FullScreen: Story = {
  args: { fullScreen: true, maxWidth: "100%" },
  parameters: { layout: "fullscreen" }
};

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

import { Avatar } from "@cyclone-ui/avatar";
import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { Server } from "@cyclone-ui/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Page } from "./Page";

const meta = {
  title: "Containers/Page",
  component: Page,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen"
  }
} satisfies Meta<typeof Page>;

export default meta;

type Story = StoryObj<typeof meta>;

const ActionButton = ({
  label,
  primary = false
}: {
  label: string;
  primary?: boolean;
}) => (
  <Button variant={primary ? "primary" : "tertiary"} flexGrow={0}>
    <Button.Text>{label}</Button.Text>
  </Button>
);

const Paragraph = ({ children }: { children: string }) => (
  <BodyText>{children}</BodyText>
);

export const Base: Story = {
  render: args => (
    <Page {...args}>
      <Page.Header>
        <Page.Breadcrumb currentName="Billing">
          <Page.Breadcrumb.Item href="#">Home</Page.Breadcrumb.Item>
          <Page.Breadcrumb.Item href="#">Settings</Page.Breadcrumb.Item>
        </Page.Breadcrumb>
        <Page.Title>Billing</Page.Title>
        <Page.Meta>
          <Page.Meta.Item>Pro plan</Page.Meta.Item>
          <Page.Meta.Item theme="success">Active</Page.Meta.Item>
        </Page.Meta>
        <Page.Description>
          Manage your subscription, payment methods and invoices.
        </Page.Description>
        <Page.Actions>
          <ActionButton label="Download invoices" />
          <ActionButton label="Upgrade" primary={true} />
        </Page.Actions>
      </Page.Header>

      <Page.Content>
        <Page.Tabs>
          <Page.Tabs.Item value="overview">Overview</Page.Tabs.Item>
          <Page.Tabs.Item value="invoices">Invoices</Page.Tabs.Item>
          <Page.Tabs.Item value="payment">Payment methods</Page.Tabs.Item>
        </Page.Tabs>
        <Page.Body value="overview">
          <Paragraph>
            Your Pro plan renews on the first of every month. Usage resets at
            the start of each billing period.
          </Paragraph>
        </Page.Body>
        <Page.Body value="invoices">
          <Paragraph>No invoices have been issued yet.</Paragraph>
        </Page.Body>
        <Page.Body value="payment">
          <Paragraph>Add a card to pay for your subscription.</Paragraph>
        </Page.Body>
      </Page.Content>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("heading", { level: 1, name: "Billing" })
    ).toBeVisible();
    await waitFor(async () =>
      expect(canvas.getByText(/Your Pro plan renews/)).toBeVisible()
    );

    await userEvent.click(canvas.getByRole("tab", { name: "Invoices" }));

    await waitFor(async () =>
      expect(canvas.getByText("No invoices have been issued yet.")).toBeVisible()
    );
    await expect(canvas.queryByText(/Your Pro plan renews/)).toBeNull();
  }
};

export const FullScreen: Story = {
  args: { fullScreen: true },
  render: Base.render
};

export const DefaultTab: Story = {
  render: args => (
    <Page {...args}>
      <Page.Header>
        <Page.Title>Billing</Page.Title>
      </Page.Header>
      <Page.Content defaultValue="invoices">
        <Page.Tabs>
          <Page.Tabs.Item value="overview">Overview</Page.Tabs.Item>
          <Page.Tabs.Item value="invoices">Invoices</Page.Tabs.Item>
        </Page.Tabs>
        <Page.Body value="overview">
          <Paragraph>Overview content.</Paragraph>
        </Page.Body>
        <Page.Body value="invoices">
          <Paragraph>Invoices content.</Paragraph>
        </Page.Body>
      </Page.Content>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Invoices content.")).toBeVisible();
    await expect(canvas.queryByText("Overview content.")).toBeNull();
  }
};

interface StoryElement {
  getBoundingClientRect: () => { height: number; width: number; bottom: number };
  getAttribute: (name: string) => string | null;
  parentElement: StoryElement | null;
  querySelector: (selector: string) => StoryElement | null;
}

const getStyle = (element: StoryElement) =>
  (
    globalThis as unknown as {
      getComputedStyle: (element: StoryElement) => {
        borderTopWidth: string;
        lineHeight: string;
        marginTop: string;
        rowGap: string;
      };
    }
  ).getComputedStyle(element);

// An avatar is a square as tall as a line of the title, the gap and a line of
// the description, and the text never overflows the heading.
const expectMediaFillsHeading = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  const root = canvasElement as unknown as StoryElement;
  const mediaElement = root.querySelector("[data-page-media]")!;
  const media = mediaElement.getBoundingClientRect();
  const child = root
    .querySelector("[data-page-media] > *")!
    .getBoundingClientRect();
  const title = canvas.getByRole("heading", {
    level: 1
  }) as unknown as StoryElement;
  const description = canvas.getByText(/^Manage /) as unknown as StoryElement;
  const text = title.parentElement!.parentElement!;

  await expect(media.width).toBeCloseTo(media.height, 0);
  await expect(child.width).toBeCloseTo(media.width, 0);
  await expect(child.height).toBeCloseTo(media.height, 0);
  await expect(media.height).toBeCloseTo(
    Number.parseFloat(getStyle(title).lineHeight) +
      Number.parseFloat(getStyle(text).rowGap) +
      Number.parseFloat(getStyle(description).lineHeight),
    0
  );
  await expect(description.getBoundingClientRect().bottom).toBeLessThanOrEqual(
    text.getBoundingClientRect().bottom + 0.5
  );
};

export const WithIcon: Story = {
  render: args => (
    <Page {...args}>
      <Page.Header>
        <Page.Breadcrumb currentName="Servers">
          <Page.Breadcrumb.Item href="#">Infrastructure</Page.Breadcrumb.Item>
        </Page.Breadcrumb>
        <Page.Media data-page-media="">
          <Server />
        </Page.Media>
        <Page.Title>Servers</Page.Title>
        <Page.Meta>
          <Page.Meta.Item theme="success">12 healthy</Page.Meta.Item>
        </Page.Meta>
        <Page.Description>
          Manage the servers in every region.
        </Page.Description>
        <Page.Actions>
          <ActionButton label="Add server" primary={true} />
        </Page.Actions>
      </Page.Header>
      <Page.Body>
        <Paragraph>All servers are running.</Paragraph>
      </Page.Body>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const root = canvasElement as unknown as StoryElement;
    const mediaElement = root.querySelector("[data-page-media]")!;
    const media = mediaElement.getBoundingClientRect();
    const icon = root
      .querySelector("[data-page-media] svg")!
      .getBoundingClientRect();

    // The same 56px tile and 32px glyph as `Empty.Media` with `variant="icon"`.
    await expect(media.width).toBeCloseTo(56, 0);
    await expect(media.height).toBeCloseTo(56, 0);
    await expect(icon.width).toBeCloseTo(32, 0);
    await expect(icon.height).toBeCloseTo(32, 0);
    await expect(getStyle(mediaElement).borderTopWidth).toBe("1px");
    await expect(getStyle(mediaElement).marginTop).toBe("7px");
    await expect(mediaElement.getAttribute("aria-hidden")).toBe("true");
  }
};

export const WithAvatar: Story = {
  render: args => (
    <Page {...args}>
      <Page.Header>
        <Page.Breadcrumb currentName="Ada Lovelace">
          <Page.Breadcrumb.Item href="#">Team</Page.Breadcrumb.Item>
        </Page.Breadcrumb>
        <Page.Media data-page-media="">
          <Avatar name="Ada Lovelace" size="xl" />
        </Page.Media>
        <Page.Title>Ada Lovelace</Page.Title>
        <Page.Meta>
          <Page.Meta.Item>Admin</Page.Meta.Item>
        </Page.Meta>
        <Page.Description>
          Manage Ada's roles, teams and access.
        </Page.Description>
        <Page.Actions>
          <ActionButton label="Message" />
          <ActionButton label="Edit profile" primary={true} />
        </Page.Actions>
      </Page.Header>
      <Page.Body>
        <Paragraph>Ada joined the team in 2024.</Paragraph>
      </Page.Body>
    </Page>
  ),
  play: async ({ canvasElement }) => expectMediaFillsHeading(canvasElement)
};

export const WithoutTabs: Story = {
  render: args => (
    <Page {...args}>
      <Page.Header>
        <Page.Breadcrumb currentName="Members">
          <Page.Breadcrumb.Item href="#">Team</Page.Breadcrumb.Item>
        </Page.Breadcrumb>
        <Page.Title>Members</Page.Title>
        <Page.Description>
          Invite people to your team and manage their roles.
        </Page.Description>
        <Page.Actions>
          <ActionButton label="Invite" primary={true} />
        </Page.Actions>
      </Page.Header>
      <Page.Body>
        <Paragraph>Three members have access to this team.</Paragraph>
      </Page.Body>
    </Page>
  )
};

export const TitleOnly: Story = {
  render: args => (
    <Page {...args}>
      <Page.Header>
        <Page.Title>Dashboard</Page.Title>
      </Page.Header>
      <Page.Body>
        <Paragraph>Welcome back.</Paragraph>
      </Page.Body>
    </Page>
  )
};

export const ActionsOnly: Story = {
  render: args => (
    <Page {...args}>
      <Page.Header>
        <Page.Actions>
          <ActionButton label="Export" />
          <ActionButton label="Create" primary={true} />
        </Page.Actions>
      </Page.Header>
    </Page>
  )
};

const LONG_TITLE =
  "Quarterly infrastructure capacity planning review for the platform-reliability-and-observability-engineering-group";

/**
 * Long text, many tags, actions and tabs: everything wraps, and only the tabs
 * scroll sideways, so the page never grows wider than the screen.
 */
export const Overflowing: Story = {
  render: args => (
    <Page {...args}>
      <Page.Header>
        <Page.Breadcrumb currentName={LONG_TITLE}>
          <Page.Breadcrumb.Item href="#">Organization</Page.Breadcrumb.Item>
          <Page.Breadcrumb.Item href="#">Engineering</Page.Breadcrumb.Item>
          <Page.Breadcrumb.Item href="#">Infrastructure</Page.Breadcrumb.Item>
          <Page.Breadcrumb.Item href="#">Planning</Page.Breadcrumb.Item>
        </Page.Breadcrumb>
        <Page.Media>
          <Server />
        </Page.Media>
        <Page.Title>{LONG_TITLE}</Page.Title>
        <Page.Meta>
          <Page.Meta.Item>Draft</Page.Meta.Item>
          <Page.Meta.Item theme="warning">Needs review</Page.Meta.Item>
          <Page.Meta.Item>Q3 2026</Page.Meta.Item>
          <Page.Meta.Item>Infrastructure</Page.Meta.Item>
          <Page.Meta.Item>Capacity</Page.Meta.Item>
          <Page.Meta.Item theme="info">Shared with 12 people</Page.Meta.Item>
        </Page.Meta>
        <Page.Description>
          A review of compute, storage and network capacity across every
          region, with forecasts for the next four quarters and the purchases
          needed to stay ahead of demand. Comments from each team lead are
          collected at the end of the document, along with the decisions made
          in the planning meeting.
        </Page.Description>
        <Page.Actions>
          <ActionButton label="Share" />
          <ActionButton label="Export as PDF" />
          <ActionButton label="Duplicate" />
          <ActionButton label="Request review" primary={true} />
        </Page.Actions>
      </Page.Header>

      <Page.Content>
        <Page.Tabs>
          <Page.Tabs.Item value="summary">Summary</Page.Tabs.Item>
          <Page.Tabs.Item value="compute">Compute</Page.Tabs.Item>
          <Page.Tabs.Item value="storage">Storage</Page.Tabs.Item>
          <Page.Tabs.Item value="network">Network</Page.Tabs.Item>
          <Page.Tabs.Item value="forecasts">Forecasts</Page.Tabs.Item>
          <Page.Tabs.Item value="purchases">Purchases</Page.Tabs.Item>
          <Page.Tabs.Item value="comments">Comments</Page.Tabs.Item>
          <Page.Tabs.Item value="history">History</Page.Tabs.Item>
        </Page.Tabs>
        <Page.Body value="summary">
          <Paragraph>
            Demand grew faster than forecast in every region this quarter.
          </Paragraph>
        </Page.Body>
        <Page.Body value="history">
          <Paragraph>Edited 14 times by 5 people.</Paragraph>
        </Page.Body>
      </Page.Content>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const root = canvasElement as unknown as {
      scrollWidth: number;
      clientWidth: number;
    };

    await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);

    // The last tab is reachable by scrolling the tabs.
    await userEvent.click(canvas.getByRole("tab", { name: "History" }));
    await waitFor(async () =>
      expect(canvas.getByText("Edited 14 times by 5 people.")).toBeVisible()
    );
  }
};

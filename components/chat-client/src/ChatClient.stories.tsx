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

import { TopographicBackground } from "@cyclone-ui/topographic-background";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import {
  expect,
  fireEvent,
  fn,
  userEvent,
  waitFor,
  within
} from "storybook/test";
import type { ChatClientChannel, ChatClientProps } from "./ChatClient";
import { ChatClient } from "./ChatClient";
import type { ChatClientMessage } from "./utils";

const CHANNELS: ChatClientChannel[] = [
  {
    id: "general",
    name: "general",
    topic: "Company-wide news",
    memberCount: 42
  },
  {
    id: "launch-room",
    name: "launch-room",
    topic: "Release coordination for the June billing update",
    unreadCount: 4,
    memberCount: 18
  },
  { id: "design-review", name: "design-review", memberCount: 9 },
  {
    id: "support-escalations",
    name: "support-escalations",
    topic: "Tickets that need an engineer",
    unreadCount: 2,
    memberCount: 12
  },
  { id: "random", name: "random", memberCount: 40 }
];

const AMELIA = { id: "amelia", name: "Amelia Whitfield" };
const MARCUS = { id: "marcus", name: "Marcus Bell" };
const SOFIA = { id: "sofia", name: "Sofia Alvarez" };

// Today (or `daysAgo` days back) at a time, so the day labels read
// "Yesterday" and "Today".
const at = (time: string, daysAgo = 0) => {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hours!, minutes, 0, 0);

  return date;
};

let id = 0;
const message = (
  channelId: string,
  author: typeof AMELIA,
  sentAt: Date,
  text: string
): ChatClientMessage => ({
  id: String(++id),
  channelId,
  author,
  sentAt,
  text
});

const MESSAGES: ChatClientMessage[] = [
  message(
    "general",
    MARCUS,
    at("16:40", 1),
    "Reminder: the office is closed on Friday."
  ),
  message(
    "launch-room",
    SOFIA,
    at("17:05", 1),
    "Billing copy is frozen for tomorrow. Anything else goes in the next release."
  ),
  {
    ...message(
      "launch-room",
      AMELIA,
      at("09:12"),
      "Pushed the checkout revision to staging. The prorated line item now renders before tax."
    ),
    files: [
      {
        type: "file",
        mediaType: "image/svg+xml",
        filename: "checkout-revision.svg",
        url: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Crect width='80' height='80' fill='%23424264'/%3E%3Crect x='14' y='22' width='52' height='8' rx='2' fill='%23e8a33d'/%3E%3Crect x='14' y='38' width='36' height='6' rx='2' fill='%23ffffff'/%3E%3C/svg%3E"
      }
    ]
  },
  message(
    "launch-room",
    MARCUS,
    at("09:18"),
    "Confirmed on my side. One thing: the empty state still says “no invoices yet” after a filter clears everything."
  ),
  message(
    "launch-room",
    MARCUS,
    at("09:19"),
    "It should read as a filter result, not an onboarding state."
  ),
  message(
    "launch-room",
    SOFIA,
    at("09:24"),
    "Taking that one. I will split the copy so the filtered case has its own message and a reset action."
  ),
  message(
    "launch-room",
    AMELIA,
    at("09:31"),
    "Perfect. I will hold the release note until that lands so we ship one changelog entry instead of two."
  ),
  message(
    "support-escalations",
    SOFIA,
    at("08:02"),
    "Two customers report double charges after a plan downgrade."
  )
];

const meta: Meta<ChatClientProps> = {
  title: "Blocks/ChatClient",
  component: ChatClient,
  tags: ["autodocs"],
  args: {
    defaultChannels: CHANNELS,
    defaultChannel: "launch-room",
    defaultMessages: MESSAGES,
    user: { id: "me", name: "Jordan Lee" },
    typing: ["Sofia Alvarez"],
    onChannelsChange: fn(),
    onChannelChange: fn(),
    onMessagesChange: fn(),
    onSend: fn(),
    onAddChannel: fn(),
    onPinnedPress: fn(),
    onMembersPress: fn()
  },
  decorators: [
    Story => (
      <View
        padding="xl"
        maxWidth={1200}
        width="100%"
        height={720}
        alignSelf="center">
        <Story />
      </View>
    )
  ]
} satisfies Meta<ChatClientProps>;

export default meta;
type Story = StoryObj<ChatClientProps>;

export const Base: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await expect(
      canvas.getByRole("heading", { name: "launch-room" })
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "launch-room, 4 unread" })
    ).toHaveAttribute("aria-current", "page");
    await expect(canvas.getByText("Today")).toBeVisible();
    await expect(canvas.getByText("Yesterday")).toBeVisible();
    await expect(canvas.getByText("Sofia Alvarez is typing")).toBeVisible();
    // A message's file opens in the viewer.
    await expect(
      canvas.getByRole("button", { name: "Open checkout-revision.svg" })
    ).toBeVisible();
    // Marcus's two messages share one name.
    await expect(canvas.getAllByText("Marcus Bell")).toHaveLength(1);

    // Enter sends.
    const composer = canvas.getByRole("textbox", {
      name: "Message #launch-room"
    });
    await userEvent.click(composer);
    await userEvent.keyboard("Shipping it after lunch{Enter}");
    await expect(
      await canvas.findByText("Shipping it after lunch")
    ).toBeVisible();
    await expect(args.onSend).toHaveBeenCalledWith(
      expect.objectContaining({
        channelId: "launch-room",
        text: "Shipping it after lunch",
        author: { id: "me", name: "Jordan Lee" }
      })
    );
    await expect(composer).toHaveValue("");

    // Search filters the channels.
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Search channels" }),
      "sup"
    );
    await waitFor(async () =>
      expect(canvas.queryByRole("button", { name: "general" })).toBeNull()
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "support-escalations, 2 unread" })
    );
    // Opening it clears its unread count.
    await expect(
      await canvas.findByRole("button", { name: "support-escalations" })
    ).toHaveAttribute("aria-current", "page");
    await expect(
      canvas.getByRole("heading", { name: "support-escalations" })
    ).toBeVisible();
    await userEvent.clear(
      canvas.getByRole("textbox", { name: "Search channels" })
    );

    // A draft stays with its channel.
    await userEvent.click(
      canvas.getByRole("textbox", { name: "Message #support-escalations" })
    );
    await userEvent.keyboard("Looking into it");
    await userEvent.click(
      canvas.getByRole("button", { name: "design-review" })
    );
    await expect(
      await canvas.findByText("Welcome to #design-review")
    ).toBeVisible();
    await expect(
      canvas.getByRole("textbox", { name: "Message #design-review" })
    ).toHaveValue("");
    await userEvent.click(
      canvas.getByRole("button", { name: "support-escalations" })
    );
    await expect(
      await canvas.findByRole("textbox", {
        name: "Message #support-escalations"
      })
    ).toHaveValue("Looking into it");

    // Add channel names it and opens it.
    await userEvent.click(canvas.getByRole("button", { name: "Add channel" }));
    const name = await body.findByRole("textbox", { name: /Channel name/ });
    await waitFor(async () => expect(name).toHaveFocus());
    await userEvent.keyboard("Q3 Planning");
    await userEvent.click(body.getByRole("button", { name: "Add" }));
    await expect(
      await canvas.findByRole("heading", { name: "q3-planning" })
    ).toBeVisible();
    await expect(args.onAddChannel).toHaveBeenCalledWith({
      id: "q3-planning",
      name: "q3-planning"
    });
    await expect(
      canvas.getByRole("button", { name: "q3-planning" })
    ).toHaveAttribute("aria-current", "page");

    await userEvent.click(canvas.getByRole("button", { name: "Members" }));
    await expect(args.onMembersPress).toHaveBeenCalledWith(
      expect.objectContaining({ id: "q3-planning" })
    );
  }
};

export const Emoji: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const composer = canvas.getByRole("textbox", {
      name: "Message #launch-room"
    });

    await userEvent.click(composer);
    await userEvent.keyboard("Ready ");
    await userEvent.click(canvas.getByRole("button", { name: "Add emoji" }));
    await userEvent.click(await body.findByRole("button", { name: "Rocket" }));
    await waitFor(async () => expect(composer).toHaveValue("Ready 🚀"));
    // Back in the composer, after the emoji.
    await waitFor(async () => expect(composer).toHaveFocus());
    await userEvent.keyboard("!");
    await expect(composer).toHaveValue("Ready 🚀!");
  }
};

export const Empty: Story = {
  args: {
    defaultChannels: [],
    defaultMessages: [],
    typing: []
  }
};

// The sidebar, header and composer over a topographic map, around the
// messages.
export const ChromeBackground: Story = {
  args: {
    chromeBackground: <TopographicBackground variant="dark" />
  },
  play: async ({ canvasElement }) => {
    // The header is transparent over the client's background.
    await expect(
      getComputedStyle(canvasElement.querySelector("header")!).backgroundColor
    ).toBe("rgba(0, 0, 0, 0)");
  }
};

export const ChromeColor: Story = {
  args: {
    chromeColor: "sunken"
  }
};

/**
 * Drag the sidebar's edge, or the line above the composer, to resize them,
 * or focus the edge and use the arrow keys, Home and End. The main column and
 * the messages keep a minimum size.
 */
export const ResizePanels: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const panelOf = (separator: HTMLElement) =>
      separator.parentElement!.getBoundingClientRect();

    // The sidebar: 16px a key press, from 200px (Home) to 400px (End).
    const sidebar = canvas.getByRole("separator", { name: "Resize sidebar" });
    sidebar.focus();
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(async () => expect(panelOf(sidebar).width).toBe(288));
    await userEvent.keyboard("{Home}");
    await waitFor(async () => expect(panelOf(sidebar).width).toBe(200));
    await userEvent.keyboard("{End}");
    await waitFor(async () => expect(panelOf(sidebar).width).toBe(400));
    await expect(sidebar).toHaveAttribute("aria-valuenow", "400");

    // The composer, dragged 100px taller from its top edge; its text box
    // fills it.
    const composer = canvas.getByRole("separator", {
      name: "Resize composer"
    });
    const textbox = canvas.getByRole("textbox", {
      name: "Message #launch-room"
    });
    const { left, top } = composer.getBoundingClientRect();
    const point = { pointerId: 1, clientX: left + 200 };
    await fireEvent.pointerDown(composer, {
      ...point,
      button: 0,
      clientY: top
    });
    await fireEvent.pointerMove(composer, { ...point, clientY: top - 100 });
    await fireEvent.pointerUp(composer, { ...point, clientY: top - 100 });
    await waitFor(async () => expect(panelOf(composer).height).toBe(155));
    await expect(textbox.getBoundingClientRect().height).toBeGreaterThan(130);

    // Arrow keys step it; Home takes it back to its own height.
    composer.focus();
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(async () => expect(panelOf(composer).height).toBe(139));
    await userEvent.keyboard("{Home}");
    await waitFor(async () => expect(panelOf(composer).height).toBe(55));
  }
};

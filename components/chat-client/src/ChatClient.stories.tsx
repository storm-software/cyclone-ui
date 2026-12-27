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

import { Clock, Fullscreen, MapMarker, Share, Video } from "@cyclone-ui/icons";
import { MobilePage } from "@cyclone-ui/mobile-page";
import { TopographicBackground } from "@cyclone-ui/topographic-background";
import type { UserPickerUser } from "@cyclone-ui/user-picker";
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

// Hover (or focus) their avatars beside messages for these cards.
const AMELIA = {
  id: "amelia",
  name: "Amelia Whitfield",
  presence: "online" as const,
  details: {
    statusEmoji: "🚀",
    statusMessage: "Shipping the June billing update",
    username: "amelia",
    description: "Product lead for billing and checkout.",
    items: [
      { icon: MapMarker, label: "Lisbon, Portugal" },
      { icon: Clock, label: "3:12 PM local time" }
    ]
  }
};
const MARCUS = {
  id: "marcus",
  name: "Marcus Bell",
  presence: "unavailable" as const,
  details: {
    statusEmoji: "🌴",
    statusMessage: "Out until Monday",
    username: "marcus",
    description: "Backend engineer on payments.",
    items: [{ icon: MapMarker, label: "Toronto, Canada" }]
  }
};
const SOFIA = { id: "sofia", name: "Sofia Alvarez" };
const DANIEL = { id: "daniel", name: "Daniel Park" };
// Hover (or focus) an "@Jordan Lee" in a message for this card.
const ME = {
  id: "me",
  name: "Jordan Lee",
  presence: "online" as const,
  details: {
    username: "jordan",
    description: "Release manager for billing.",
    items: [{ icon: MapMarker, label: "Austin, Texas" }]
  }
};
const BOT = { id: "release-bot", name: "Release bot" };

// Suggested by the channel dialog's Members field and New message.
const USERS: UserPickerUser[] = [
  { name: AMELIA.name, email: "amelia@example.com", details: AMELIA.details },
  { name: MARCUS.name, email: "marcus@example.com", details: MARCUS.details },
  { name: SOFIA.name, email: "sofia@example.com" },
  { name: DANIEL.name, email: "daniel@example.com" }
];

const CHANNELS: ChatClientChannel[] = [
  {
    id: "q4-offsite",
    name: "q4-offsite",
    topic: "Planning the October offsite",
    description: "Agenda, travel and rooms for the three days in Lisbon.",
    invite: { from: MARCUS }
  },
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
    memberCount: 18,
    encrypted: true,
    moderator: true,
    hasMore: true,
    lastReadId: "marcus-2"
  },
  {
    id: "design-review",
    name: "design-review",
    description:
      "Critiques of work in progress. Post a link and say what you want feedback on.",
    memberCount: 9,
    private: true
  },
  {
    id: "support-escalations",
    name: "support-escalations",
    topic: "Tickets that need an engineer",
    // A channel's picture, in place of its `#`.
    avatar:
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Crect width='64' height='64' fill='%23e8a33d'/%3E%3Cpath d='M32 14 52 50H12Z' fill='%23424264'/%3E%3Crect x='30' y='26' width='4' height='13' fill='%23e8a33d'/%3E%3Crect x='30' y='42' width='4' height='4' fill='%23e8a33d'/%3E%3C/svg%3E",
    unreadCount: 2,
    memberCount: 12
  },
  {
    id: "announcements",
    name: "announcements",
    topic: "Releases and company news",
    readOnly: true
  },
  {
    id: "random",
    name: "random",
    memberCount: 40,
    unreadCount: 3,
    muted: true
  },
  {
    id: "dm-amelia",
    name: "Amelia Whitfield",
    direct: true,
    presence: "online",
    unreadCount: 1,
    mentionCount: 1
  },
  {
    id: "dm-marcus",
    name: "Marcus Bell",
    direct: true,
    presence: "unavailable",
    callActive: true
  }
];

// Today (or `daysAgo` days back) at a time, so the day labels read
// "Yesterday" and "Today".
const at = (time: string, daysAgo = 0) => {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hours!, minutes, 0, 0);

  return date;
};

const message = (
  id: string,
  channelId: string,
  author: ChatClientMessage["author"],
  sentAt: Date,
  text: string,
  extra: Partial<ChatClientMessage> = {}
): ChatClientMessage => ({
  id,
  channelId,
  author,
  sentAt,
  text,
  ...extra
});

const MESSAGES: ChatClientMessage[] = [
  message(
    "marcus-0",
    "general",
    MARCUS,
    at("16:40", 1),
    "Reminder: the office is closed on Friday."
  ),
  message(
    "sofia-0",
    "launch-room",
    SOFIA,
    at("17:05", 1),
    "Billing copy is frozen for tomorrow. Anything else goes in the next release.",
    { pinned: true }
  ),
  message(
    "daniel-joined",
    "launch-room",
    DANIEL,
    at("08:55"),
    "Daniel Park joined the channel",
    { kind: "event" }
  ),
  message(
    "amelia-1",
    "launch-room",
    AMELIA,
    at("09:12"),
    "Pushed the checkout revision to staging. The prorated line item now renders before tax.",
    {
      files: [
        {
          type: "file",
          mediaType: "image/svg+xml",
          filename: "checkout-revision.svg",
          url: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Crect width='80' height='80' fill='%23424264'/%3E%3Crect x='14' y='22' width='52' height='8' rx='2' fill='%23e8a33d'/%3E%3Crect x='14' y='38' width='36' height='6' rx='2' fill='%23ffffff'/%3E%3C/svg%3E"
        }
      ],
      previews: [
        {
          url: "https://staging.example.com/checkout",
          title: "Checkout · Staging",
          description: "Prorated line items, tax and the new empty states."
        }
      ],
      reactions: [{ key: "👍", authors: [MARCUS, SOFIA] }]
    }
  ),
  message(
    "marcus-1",
    "launch-room",
    MARCUS,
    at("09:18"),
    "Confirmed on my side. One thing: the empty state still says “no invoices yet” after a filter clears everything."
  ),
  message(
    "marcus-2",
    "launch-room",
    MARCUS,
    at("09:19"),
    "It should read as a filter result, not an onboarding state.",
    { editedAt: at("09:20") }
  ),
  message(
    "sofia-1",
    "launch-room",
    SOFIA,
    at("09:24"),
    "Taking that one, thanks @Marcus Bell. I will split the copy so the filtered case has its own message and a reset action."
  ),
  message(
    "amelia-thread",
    "launch-room",
    AMELIA,
    at("09:26"),
    "Ping me when it's ready for a copy review.",
    { threadId: "sofia-1" }
  ),
  message(
    "me-thread",
    "launch-room",
    ME,
    at("09:27"),
    "I can pair on the reset action.",
    { threadId: "sofia-1" }
  ),
  message(
    "amelia-2",
    "launch-room",
    AMELIA,
    at("09:31"),
    "Perfect. @Jordan Lee I will hold the release note until that lands so we ship one changelog entry instead of two.",
    { replyTo: "sofia-1", mentioned: true }
  ),
  message(
    "me-1",
    "launch-room",
    ME,
    at("09:40"),
    "I'll update the status page once it ships.",
    { readBy: [AMELIA, SOFIA] }
  ),
  message(
    "sofia-2",
    "support-escalations",
    SOFIA,
    at("08:02"),
    "Two customers report double charges after a plan downgrade."
  ),
  message(
    "bot-1",
    "announcements",
    BOT,
    at("07:30"),
    "v4.12.0 is live in production.",
    { kind: "notice" }
  ),
  message(
    "amelia-dm",
    "dm-amelia",
    AMELIA,
    at("10:02"),
    "@Jordan Lee do you have a minute for the pricing table?",
    { mentioned: true }
  )
];

/**
 * The row of a message, found by its text: the element that holds its
 * actions toolbar.
 */
const rowOf = (canvas: ReturnType<typeof within>, text: string) => {
  let element: HTMLElement | null = canvas.getByText(text);
  while (element && !element.querySelector(':scope > [role="toolbar"]')) {
    element = element.parentElement;
  }

  return within(element!);
};

/**
 * Presses one of a message's actions. They show on hover or focus, so focus
 * the button first, like a keyboard user.
 */
const pressAction = async (
  canvas: ReturnType<typeof within>,
  text: string,
  action: string
) => {
  const button = rowOf(canvas, text).getByRole("button", { name: action });
  button.focus();
  await userEvent.click(button);
};

const meta: Meta<ChatClientProps> = {
  title: "Blocks/ChatClient",
  component: ChatClient,
  tags: ["autodocs"],
  args: {
    defaultChannels: CHANNELS,
    defaultChannel: "launch-room",
    defaultMessages: MESSAGES,
    user: ME,
    users: USERS,
    typing: ["Sofia Alvarez"],
    onChannelsChange: fn(),
    onChannelChange: fn(),
    onMessagesChange: fn(),
    onSend: fn(),
    onReact: fn(),
    onEdit: fn(),
    onDelete: fn(),
    onPinChange: fn(),
    onReport: fn(),
    onLoadMore: fn(),
    onInviteResponse: fn(),
    onTyping: fn(),
    onAddChannel: fn(),
    onEditChannel: fn(),
    onBrowseChannelsPress: fn(),
    onNewDirectMessagePress: fn(),
    onCallPress: fn(),
    onSearchPress: fn(),
    onPinnedPress: fn(),
    onMembersPress: fn(),
    onMutedChange: fn(),
    onSettingsPress: fn(),
    onLeaveChannel: fn()
  },
  decorators: [
    (Story, { args }) =>
      args.fullScreen === true ? (
        <View height="100vh">
          <Story />
        </View>
      ) : (
        <View
          // A responsive `fullScreen` also fills the page under its query.
          padding={args.fullScreen ? `xl ${args.fullScreen}:0px` : "xl"}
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
    await expect(
      within(canvas.getByRole("log")).getAllByText("Marcus Bell")
    ).toHaveLength(1);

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
        author: ME
      })
    );
    await expect(args.onTyping).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "launch-room" }),
      false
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
      name: "q3-planning",
      moderator: true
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

/**
 * Reactions, replies and threads. A reaction's button adds the user to it
 * (or takes them off); a message's actions (on hover or focus) add a
 * reaction, quote it in a reply, or open its thread beside the messages.
 */
export const Messages: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    // The "New" line goes under the last read message, and an event is a
    // line of its own.
    await expect(
      canvas.getByRole("separator", { name: "New messages" })
    ).toBeVisible();
    await expect(
      canvas.getByText("Daniel Park joined the channel")
    ).toBeVisible();
    await expect(
      canvas.getByRole("img", { name: "End-to-end encrypted" })
    ).toBeVisible();
    await expect(
      canvas.getByRole("img", {
        name: "Read by Amelia Whitfield and Sofia Alvarez"
      })
    ).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: /Checkout · Staging/ })
    ).toHaveAttribute("href", "https://staging.example.com/checkout");

    // Joining a reaction.
    await userEvent.click(
      canvas.getByRole("button", {
        name: "Marcus Bell and Sofia Alvarez reacted with 👍"
      })
    );
    await expect(
      await canvas.findByRole("button", {
        name: "Marcus Bell, Sofia Alvarez and You reacted with 👍"
      })
    ).toHaveAttribute("aria-pressed", "true");
    await expect(args.onReact).toHaveBeenCalledWith(
      expect.objectContaining({ id: "amelia-1" }),
      "👍"
    );

    // A new reaction, from the message's actions.
    await pressAction(
      canvas,
      "It should read as a filter result, not an onboarding state.",
      "Add reaction"
    );
    await userEvent.click(await body.findByRole("button", { name: "Rocket" }));
    await expect(
      await canvas.findByRole("button", { name: "You reacted with 🚀" })
    ).toBeVisible();

    // A reply quotes the message it answers.
    await pressAction(
      canvas,
      "Confirmed on my side. One thing: the empty state still says “no invoices yet” after a filter clears everything.",
      "Reply"
    );
    await expect(
      await canvas.findByText("Replying to Marcus Bell")
    ).toBeVisible();
    const composer = canvas.getByRole("textbox", {
      name: "Message #launch-room"
    });
    await waitFor(async () => expect(composer).toHaveFocus());
    await userEvent.keyboard("Fixed in the next build{Enter}");
    await expect(args.onSend).toHaveBeenCalledWith(
      expect.objectContaining({
        text: "Fixed in the next build",
        replyTo: "marcus-1"
      })
    );
    await expect(
      await canvas.findByRole("button", {
        name: /^Reply to Marcus Bell: Confirmed on my side/
      })
    ).toBeVisible();
    await expect(canvas.queryByText("Replying to Marcus Bell")).toBeNull();

    // A thread opens beside the messages, and its replies stay out of them.
    await expect(
      canvas.queryByText("I can pair on the reset action.")
    ).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "2 replies" }));
    const thread = within(
      await canvas.findByRole("complementary", { name: "Thread" })
    );
    await expect(
      thread.getByText("I can pair on the reset action.")
    ).toBeVisible();
    await waitFor(async () =>
      expect(
        thread.getByRole("textbox", { name: "Reply in thread" })
      ).toHaveFocus()
    );
    await userEvent.keyboard("Starting on it now{Enter}");
    await expect(args.onSend).toHaveBeenCalledWith(
      expect.objectContaining({
        text: "Starting on it now",
        threadId: "sofia-1"
      })
    );
    await expect(await thread.findByText("Starting on it now")).toBeVisible();
    await expect(
      await canvas.findByRole("button", { name: "3 replies" })
    ).toBeVisible();
    await userEvent.click(thread.getByRole("button", { name: "Close thread" }));
    await waitFor(async () =>
      expect(canvas.queryByRole("complementary", { name: "Thread" })).toBeNull()
    );

    // Earlier messages.
    await userEvent.click(
      canvas.getByRole("button", { name: "Load earlier messages" })
    );
    await expect(args.onLoadMore).toHaveBeenCalledWith(
      expect.objectContaining({ id: "launch-room" })
    );

    // An @-mention opens the card about the person, like their avatar.
    const mention = canvas.getByRole("button", { name: "@Marcus Bell" });
    mention.scrollIntoView({ block: "center" });
    await userEvent.hover(mention);
    const card = within(await body.findByRole("dialog", { name: "marcus" }));
    await waitFor(
      async () => expect(card.getByText("Out until Monday")).toBeVisible(),
      { timeout: 3000 }
    );
  }
};

/**
 * Edit and Delete on the user's messages, and Pin (in channels where they
 * are a `moderator`) and Report on anyone's.
 */
export const MessageActions: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const own = "I'll update the status page once it ships.";

    // Not on other people's messages.
    await expect(
      rowOf(
        canvas,
        "Pushed the checkout revision to staging. The prorated line item now renders before tax."
      ).queryByRole("button", { name: "Edit" })
    ).toBeNull();

    // Edit puts the text in the composer; Enter saves it.
    await pressAction(canvas, own, "Edit");
    await expect(await canvas.findByText("Editing message")).toBeVisible();
    const composer = await canvas.findByRole("textbox", {
      name: "Message #launch-room"
    });
    await waitFor(async () => expect(composer).toHaveValue(own));
    await waitFor(async () => expect(composer).toHaveFocus());
    await userEvent.clear(composer);
    await userEvent.keyboard("The status page is updated.{Enter}");
    await expect(args.onEdit).toHaveBeenCalledWith(
      expect.objectContaining({ id: "me-1" }),
      "The status page is updated."
    );
    await expect(
      await canvas.findByText("The status page is updated.")
    ).toBeVisible();
    await expect(canvas.getAllByText("(edited)")).toHaveLength(2);
    // Back to an empty composer.
    await waitFor(async () =>
      expect(
        canvas.getByRole("textbox", { name: "Message #launch-room" })
      ).toHaveValue("")
    );

    // Escape cancels an edit.
    await pressAction(canvas, "The status page is updated.", "Edit");
    await expect(await canvas.findByText("Editing message")).toBeVisible();
    await waitFor(async () =>
      expect(
        canvas.getByRole("textbox", { name: "Message #launch-room" })
      ).toHaveFocus()
    );
    await userEvent.keyboard("{Escape}");
    await waitFor(async () =>
      expect(canvas.queryByText("Editing message")).toBeNull()
    );

    // Delete asks first.
    await pressAction(canvas, "The status page is updated.", "Delete");
    const dialog = within(
      await body.findByRole("dialog", { name: "Delete message?" })
    );
    await userEvent.click(dialog.getByRole("button", { name: "Delete" }));
    await expect(await canvas.findByText("Message deleted")).toBeVisible();
    await expect(args.onDelete).toHaveBeenCalledWith(
      expect.objectContaining({ id: "me-1" })
    );

    // Pin and Report.
    const marcus =
      "Confirmed on my side. One thing: the empty state still says “no invoices yet” after a filter clears everything.";
    await pressAction(canvas, marcus, "Pin");
    await expect(args.onPinChange).toHaveBeenCalledWith(
      expect.objectContaining({ id: "marcus-1" }),
      true
    );
    await waitFor(async () =>
      expect(canvas.getAllByText("Pinned")).toHaveLength(2)
    );
    await pressAction(canvas, marcus, "Report");
    await expect(args.onReport).toHaveBeenCalledWith(
      expect.objectContaining({ id: "marcus-1" })
    );
  }
};

/**
 * Sections in the sidebar (invitations, channels, direct conversations),
 * mention counts, muted and private channels, a read-only channel, and the
 * header's call button and menu.
 */
/**
 * Edit channel, in the header's menu where the user is a `moderator`,
 * changes its picture, name, topic, description and privacy.
 */
export const EditChannel: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      canvas.getByRole("button", { name: "Channel options" })
    );
    await userEvent.click(
      await body.findByRole("button", { name: "Edit channel" })
    );
    const dialog = within(
      await body.findByRole("dialog", { name: "Edit channel" })
    );
    const name = dialog.getByRole("textbox", { name: /Channel name/ });
    await waitFor(async () => expect(name).toHaveFocus());
    await expect(name).toHaveValue("launch-room");
    // Still there once the menu has closed.
    await new Promise(resolve => {
      setTimeout(resolve, 500);
    });
    await expect(name).toHaveFocus();

    // Another channel's name is taken.
    await userEvent.clear(name);
    await userEvent.type(name, "General");
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    // Validation waits for typing to pause.
    await expect(
      await dialog.findByText("#general already exists", {}, { timeout: 3000 })
    ).toBeInTheDocument();
    await expect(args.onEditChannel).not.toHaveBeenCalled();

    await userEvent.clear(name);
    await userEvent.type(name, "Launch Room 2");
    const topic = dialog.getByRole("textbox", { name: "Topic" });
    await userEvent.clear(topic);
    await userEvent.type(topic, "Shipping the July update");
    await userEvent.type(
      dialog.getByRole("textbox", { name: "Description" }),
      "Go and no-go calls."
    );
    // Members suggests people by name.
    await userEvent.type(dialog.getByRole("combobox"), "sof");
    await userEvent.click(
      await body.findByRole("option", { name: /Sofia Alvarez/ })
    );
    // A picture: a 1×1 PNG, cropped.
    const png = Uint8Array.from(
      atob(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
      ),
      char => char.charCodeAt(0)
    );
    await fireEvent.change(
      canvasElement.ownerDocument.querySelector(
        '[role="dialog"] input[type="file"]'
      )!,
      {
        target: { files: [new File([png], "team.png", { type: "image/png" })] }
      }
    );
    const crop = within(
      await body.findByRole("dialog", { name: "Crop image" })
    );
    await userEvent.click(crop.getByRole("button", { name: "Save" }));
    await expect(
      await dialog.findByRole(
        "button",
        { name: "Remove picture" },
        { timeout: 3000 }
      )
    ).toBeInTheDocument();
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));

    await expect(
      await canvas.findByRole("heading", { name: "launch-room-2" })
    ).toBeVisible();
    await expect(canvas.getByText("Shipping the July update")).toBeVisible();
    await expect(args.onEditChannel).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "launch-room",
        name: "launch-room-2",
        topic: "Shipping the July update",
        description: "Go and no-go calls.",
        avatar: expect.stringMatching(/^data:image\/png;base64,/),
        members: ["sofia@example.com"]
      })
    );

    // Not in a channel the user doesn't moderate.
    await userEvent.click(canvas.getByRole("button", { name: "general" }));
    await userEvent.click(
      canvas.getByRole("button", { name: "Channel options" })
    );
    await expect(
      await body.findByRole("button", { name: "Mute" })
    ).toBeInTheDocument();
    await expect(
      body.queryByRole("button", { name: "Edit channel" })
    ).toBeNull();
    await userEvent.keyboard("{Escape}");
  }
};

// New message picks one person, or several for a group, and opens the
// conversation with them.
export const NewMessage: Story = {
  args: { onAddDirectMessage: fn() },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const start = async (...names: string[]) => {
      await userEvent.click(
        canvas.getByRole("button", { name: "New message" })
      );
      const dialog = within(
        await body.findByRole("dialog", { name: "New message" })
      );
      const to = dialog.getByRole("combobox");
      await waitFor(async () => expect(to).toHaveFocus());
      for (const name of names) {
        await userEvent.type(to, name.slice(0, 4));
        await userEvent.click(
          await body.findByRole("option", { name: new RegExp(name) })
        );
      }
      await userEvent.click(dialog.getByRole("button", { name: "Start" }));
    };

    await start("Sofia Alvarez", "Daniel Park");
    await expect(
      await canvas.findByRole("heading", {
        name: "Sofia Alvarez and Daniel Park"
      })
    ).toBeVisible();
    await expect(args.onAddDirectMessage).toHaveBeenCalledWith({
      id: "direct:daniel@example.com,sofia@example.com",
      name: "Sofia Alvarez and Daniel Park",
      direct: true,
      members: ["sofia@example.com", "daniel@example.com"]
    });

    // The same people open the same conversation.
    await userEvent.click(canvas.getByRole("button", { name: "general" }));
    await start("Daniel Park", "Sofia Alvarez");
    await expect(
      await canvas.findByRole("heading", {
        name: "Sofia Alvarez and Daniel Park"
      })
    ).toBeVisible();
    await expect(args.onAddDirectMessage).toHaveBeenCalledTimes(1);
  }
};

export const Channels: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await expect(canvas.getByRole("group", { name: "Invites" })).toBeVisible();
    await expect(
      canvas.getByRole("group", { name: "Direct messages" })
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", {
        name: "Amelia Whitfield, online, 1 unread, 1 mention"
      })
    ).toBeVisible();
    // A muted channel hides its unread count.
    await expect(
      canvas.getByRole("button", { name: "random, muted" })
    ).toBeVisible();

    // An invitation: join it.
    await userEvent.click(canvas.getByRole("button", { name: "q4-offsite" }));
    await expect(
      await canvas.findByText("Marcus Bell invited you to #q4-offsite")
    ).toBeVisible();
    await expect(
      canvas.queryByRole("textbox", { name: "Message #q4-offsite" })
    ).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Join" }));
    await expect(args.onInviteResponse).toHaveBeenCalledWith(
      expect.objectContaining({ id: "q4-offsite" }),
      true
    );
    await expect(
      await canvas.findByRole("textbox", { name: "Message #q4-offsite" })
    ).toBeVisible();
    await expect(canvas.queryByRole("group", { name: "Invites" })).toBeNull();

    // Mute from the header's menu.
    await userEvent.click(
      canvas.getByRole("button", { name: "Channel options" })
    );
    await userEvent.click(await body.findByRole("button", { name: "Mute" }));
    await expect(args.onMutedChange).toHaveBeenCalledWith(
      expect.objectContaining({ id: "q4-offsite" }),
      true
    );
    await expect(
      await canvas.findByRole("button", { name: "q4-offsite, muted" })
    ).toBeVisible();

    // Leave asks first, then opens the next channel.
    await userEvent.click(
      canvas.getByRole("button", { name: "Channel options" })
    );
    await userEvent.click(await body.findByRole("button", { name: "Leave" }));
    const dialog = within(
      await body.findByRole("dialog", { name: "Leave #q4-offsite?" })
    );
    await userEvent.click(dialog.getByRole("button", { name: "Leave" }));
    await expect(args.onLeaveChannel).toHaveBeenCalledWith(
      expect.objectContaining({ id: "q4-offsite" })
    );
    await waitFor(async () =>
      expect(canvas.queryByRole("button", { name: /^q4-offsite/ })).toBeNull()
    );
    await expect(
      await canvas.findByRole("heading", { name: "general" })
    ).toBeVisible();

    // A read-only channel has a note in place of the composer.
    await userEvent.click(
      canvas.getByRole("button", { name: "announcements" })
    );
    await expect(
      await canvas.findByText("You can't send messages in this channel.")
    ).toBeVisible();
    await expect(
      canvas.queryByRole("textbox", { name: "Message #announcements" })
    ).toBeNull();

    // A direct conversation with a call going on.
    await userEvent.click(
      canvas.getByRole("button", { name: "Marcus Bell, away" })
    );
    await expect(
      await canvas.findByRole("textbox", { name: "Message Marcus Bell" })
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Join call" }));
    await expect(args.onCallPress).toHaveBeenCalledWith(
      expect.objectContaining({ id: "dm-marcus" })
    );
  }
};

const onVideoCall = fn();

/**
 * Custom header actions, passed as children, before the channel's menu. Each
 * `ChatClient.HeaderAction`'s `onPress` receives the open channel.
 */
export const HeaderActions: Story = {
  render: args => (
    <ChatClient {...args}>
      <ChatClient.HeaderAction label="Start video call" onPress={onVideoCall}>
        <Video />
      </ChatClient.HeaderAction>
      <ChatClient.HeaderAction label="Share channel">
        <Share />
      </ChatClient.HeaderAction>
    </ChatClient>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const header = within(
      canvas.getByRole("heading", { name: "launch-room" }).closest("header")!
    );

    onVideoCall.mockClear();
    await userEvent.click(
      header.getByRole("button", { name: "Start video call" })
    );
    await expect(onVideoCall).toHaveBeenCalledWith(
      expect.objectContaining({ id: "launch-room" })
    );
    await expect(
      header.getByRole("button", { name: "Share channel" })
    ).toBeVisible();
  }
};

/**
 * `fullScreen`: edge to edge, without the outer border and rounded corners,
 * for a page that is all chat.
 */
export const FullScreen: Story = {
  args: { fullScreen: true },
  parameters: { layout: "fullscreen" }
};

// Story tsconfigs have no DOM lib.
const borderWidth = (element: unknown) =>
  (
    globalThis as unknown as {
      getComputedStyle: (element: unknown) => { borderTopWidth: string };
    }
  ).getComputedStyle(element).borderTopWidth;

/**
 * `fullScreen="max-sm"`: framed on wider screens and edge to edge on phones,
 * in CSS, so server-rendered HTML already matches.
 */
export const ResponsiveFullScreen: Story = {
  args: { fullScreen: "max-sm", testID: "chat-client" },
  play: async ({ canvasElement }) => {
    await expect(
      borderWidth(within(canvasElement).getByTestId("chat-client"))
    ).toBe("1px");
  }
};

/** `fullScreen="max-sm"` on a phone: no border or rounded corners. */
export const ResponsiveFullScreenMobile: Story = {
  ...ResponsiveFullScreen,
  globals: { viewport: { value: "mobile2" } },
  play: async ({ canvasElement }) => {
    await expect(
      borderWidth(within(canvasElement).getByTestId("chat-client"))
    ).toBe("0px");
  }
};

const onBack = fn();

/**
 * In a `MobilePage` the channel's header is the page's: Back comes first,
 * and the bars take the page's `floating` color.
 */
export const InMobilePage: Story = {
  args: { fullScreen: true },
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "mobile2" } },
  render: args => (
    <View height="100dvh">
      <MobilePage onBack={onBack} insets={{ top: 32, bottom: 24 }}>
        <ChatClient {...args} flex={1} />
      </MobilePage>
    </View>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Back" }));
    await expect(onBack).toHaveBeenCalled();
    await expect(
      canvas.getByRole("button", { name: "Open channels" })
    ).toBeVisible();
  }
};

const onFullScreen = fn();

/**
 * `actions`: buttons for the whole client, such as a full-screen toggle,
 * after the channel's menu.
 */
export const Actions: Story = {
  args: {
    actions: (
      <ChatClient.Action label="Full screen" onPress={onFullScreen}>
        <Fullscreen />
      </ChatClient.Action>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const header = within(
      canvas.getByRole("heading", { name: "launch-room" }).closest("header")!
    );

    onFullScreen.mockClear();
    await userEvent.click(header.getByRole("button", { name: "Full screen" }));
    await expect(onFullScreen).toHaveBeenCalledTimes(1);
  }
};

/** `actions` show with no channel open too, unlike the channel's buttons. */
export const ActionsWithoutChannels: Story = {
  args: {
    ...Actions.args,
    defaultChannels: [],
    defaultChannel: undefined,
    defaultMessages: []
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText("No channels yet")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Full screen" })
    ).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "Channel options" })
    ).toBeNull();
  }
};

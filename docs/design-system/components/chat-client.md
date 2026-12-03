---
title: Chat Client
description: A team chat block with a sidebar of channels, the open channel's messages grouped by day and author, who is typing, and a composer that sends text, emoji, and files.
documentType: reference
tags: [component, chat, channels, messaging, block]
component:
  name: chat-client
  package: "@cyclone-ui/chat-client"
  stories:
    - title: Blocks/ChatClient
      file: components/chat-client/src/ChatClient.stories.tsx
---

# Chat Client

`ChatClient` is a team chat, modeled on React Bits Pro's Chat 1. A sidebar lists the channels, with a search box that filters them, unread counts, and an Add channel button. Beside it, a header shows the open channel's name and topic, with optional pinned messages and members buttons. The messages fill the middle. A composer at the bottom sends text, emoji, and files.

Messages are grouped under a label for their day (`Today`, `Yesterday`, or the date). Consecutive messages from the same author, sent within five minutes of each other, share one name, avatar, and time. A line under the messages says who is typing.

The chrome (the sidebar, the header, and the composer's row) uses `chromeColor`, and `chromeBackground` can draw a pattern behind it, as in [Email Client](./email-client.md). The messages sit on a `canvas` panel. On small screens the sidebar is hidden, and a menu button in the header opens it over the page.

`ChatClient` fills its container, which must have a height.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add chat-client
pnpm install
```

- **Files:** `ChatClient.tsx` and `utils.ts`. The CLI writes them to `<path>/chat-client/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Avatar](./avatar.md), [Body Text](./body-text.md), [Button](./button.md), [Chat](./chat.md), [Field](./field.md), [Form](./form.md), [Icons](../icons/index.md), [Input](./input.md), [Modal](./modal.md), [Navigation Sidebar](./navigation-sidebar.md), [Popover](./popover.md), [Prompt Input](./prompt-input.md), [Prompt Message](./prompt-message.md), and [Attachment](./attachment.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core` and `@tamagui/use-controllable-state`.

## Import

```tsx
import { ChatClient } from "@cyclone-ui/chat-client";
import type {
  ChatClientChannel,
  ChatClientMessage
} from "@cyclone-ui/chat-client";
```

## Usage

Pass the channels and messages with `defaultChannels` and `defaultMessages`. Each message names its channel with `channelId`, and the messages are listed oldest first. The component tracks the open channel, adds the messages the user sends, and adds new channels.

```tsx
const channels: ChatClientChannel[] = [
  { id: "general", name: "general", memberCount: 42 },
  {
    id: "launch-room",
    name: "launch-room",
    topic: "Release coordination for the June billing update",
    unreadCount: 4,
    memberCount: 18
  }
];

const messages: ChatClientMessage[] = [
  {
    id: "1",
    channelId: "launch-room",
    author: { id: "amelia", name: "Amelia Whitfield" },
    sentAt: "2026-12-03T09:12:00Z",
    text: "Pushed the checkout revision to staging."
  }
];

<View height={720}>
  <ChatClient
    defaultChannels={channels}
    defaultChannel="launch-room"
    defaultMessages={messages}
    user={{ id: "jordan", name: "Jordan Lee" }}
  />
</View>;
```

### Connecting a server

`onSend` receives each message the user sends, with its `channelId`, `author` (the `user` prop), `sentAt`, `text`, and any `files` as data URLs. The message is added after `onSend` returns, or after its promise resolves. If the promise rejects, the text and files stay in the composer so the user can try again.

To show messages from other people, control the list with `messages` and `onMessagesChange`, and append new messages as they arrive. Pass the names of the people typing in the open channel with `typing`.

```tsx
const [messages, setMessages] = useState<ChatClientMessage[]>([]);

<ChatClient
  channels={channels}
  onChannelsChange={setChannels}
  messages={messages}
  onMessagesChange={setMessages}
  onSend={message => api.send(message)}
  typing={typingNames}
  user={currentUser}
/>;
```

`channels` and `channel` can be controlled the same way, with `onChannelsChange` and `onChannelChange`. Opening a channel clears its unread count, through `onChannelsChange` when the channels are controlled.

### Adding channels

Pass `onAddChannel` to show an Add channel button. It opens a dialog that asks for a name. The name is made lowercase, with hyphens for spaces and punctuation (`Q3 Planning` becomes `q3-planning`). `onAddChannel` receives the new channel, `{ id, name }`, before the channel is added and opened. If a channel with that name already exists, it opens instead.

### Header buttons

`onPinnedPress` shows a pinned messages button, and `onMembersPress` shows a members button with the channel's `memberCount`. Each receives the open channel.

### Chrome

`chromeColor` sets the color of the sidebar, the header, and the composer's row, and defaults to `elevated`. `chromeBackground` draws any element behind them, such as a [Topographic Background](./topographic-background.md):

```tsx
<ChatClient
  defaultChannels={channels}
  chromeBackground={<TopographicBackground variant="dark" />}
/>
```

## Anatomy

| Part | Renders | Purpose |
| --- | --- | --- |
| Sidebar | A [Navigation Sidebar](./navigation-sidebar.md) named "Channels" | The search box, the "Channels" group, and Add channel. |
| Search | A search [Form](./form.md) with a clearable [Input](./input.md) named "Search channels" | Filters the channels by name as the user types. |
| Channel | A sidebar item with a `#` icon and an unread count | Opens the channel. The open channel has `aria-current="page"`. |
| Header | A `<header>` with an `<h2>` channel name, the topic, and icon [Buttons](./button.md) | Names the open channel. On small screens it starts with a menu button that opens the sidebar. |
| Messages | A [Chat](./chat.md) transcript on a `canvas` panel | The day labels and the message groups. It opens at the latest messages, and a short channel sits at the bottom. |
| Message group | A [Prompt Message](./prompt-message.md) with an [Avatar](./avatar.md), the author's name, and a `<time>` | One author's consecutive messages. Attached files are [Attachments](./attachment.md) that open the file in a viewer and have a download button. |
| Typing line | A live region with a spinner and, for example, "Sofia Alvarez is typing" | Says who is typing. Three or more people read "Several people are typing". |
| Composer | A [Prompt Input](./prompt-input.md) named "Message #channel" with Attach file, Add emoji, and send buttons | Enter sends and Shift+Enter adds a line. Files can be attached, pasted, or dropped. Each channel keeps its own draft. |
| Add channel dialog | A [Modal](./modal.md) with a required "Channel name" field | Names a new channel. |

## Accessibility

- The sidebar is a `nav` named "Channels". A channel with unread messages is named with its count, for example "launch-room, 4 unread".
- The transcript is a `log`, so screen readers announce new messages. The typing line is a polite live region.
- The header's icon buttons, the composer's buttons, and each emoji have accessible names, such as "Pinned messages", "Members, 18", "Attach file", "Add emoji", and "Rocket".
- After an emoji is picked, focus returns to the composer, after the emoji. The Add channel dialog focuses its field when it opens.

## Examples

The examples are the stories in [`ChatClient.stories.tsx`](../../../components/chat-client/src/ChatClient.stories.tsx).

| Stories | What they show |
| --- | --- |
| `Base` | Five channels, with two days of messages in `launch-room`. The play function sends a message with Enter, filters the channels, opens one (which clears its unread count), checks that a draft stays with its channel, adds a channel, and presses the members button. |
| `Emoji` | The play function picks an emoji, checks that it is typed at the cursor, and keeps typing in the composer. |
| `Empty` | No channels: the empty state and the Add channel button. |
| `ChromeBackground` | The chrome over a [Topographic Background](./topographic-background.md). |
| `ChromeColor` | The chrome in `sunken`. |

## Props

`ChatClient` accepts the `View` props, such as `height` and the border props, and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `channels` | `ChatClientChannel[]` | None | The channels. Setting it makes the list controlled. |
| `defaultChannels` | `ChatClientChannel[]` | `[]` | The channels when uncontrolled. |
| `onChannelsChange` | `(channels: ChatClientChannel[]) => void` | None | Called when a channel is added, or when opening one clears its unread count. |
| `channel` | `string` | None | The open channel's id. Setting it makes it controlled. |
| `defaultChannel` | `string` | The first channel | The channel that is open at first when uncontrolled. |
| `onChannelChange` | `(channel: string) => void` | None | Called with the id of the channel the user opens. |
| `messages` | `ChatClientMessage[]` | None | Every channel's messages, oldest first. Setting it makes them controlled. |
| `defaultMessages` | `ChatClientMessage[]` | `[]` | The messages when uncontrolled. |
| `onMessagesChange` | `(messages: ChatClientMessage[]) => void` | None | Called with the messages after the user sends one. |
| `user` | `ChatClientAuthor` | `{ id: "me", name: "You" }` | The signed-in user, who sends the composer's messages. |
| `onSend` | `(message: ChatClientMessage) => void \| Promise<void>` | None | Called with a message before it is added. A rejected promise keeps it in the composer. |
| `onAddChannel` | `(channel: ChatClientChannel) => void \| Promise<void>` | None | Shows the Add channel button, and is called with the new channel before it is added. |
| `typing` | `string[]` | `[]` | The names of the people typing in the open channel. |
| `onPinnedPress` | `(channel: ChatClientChannel) => void` | None | Shows a pinned messages button in the header. |
| `onMembersPress` | `(channel: ChatClientChannel) => void` | None | Shows a members button in the header. |
| `locale` | `string` | The browser's | The locale for day labels and times. |
| `chromeColor` | `string` | `"elevated"` | The color of the sidebar, the header, and the composer's row. A color token or a CSS color. |
| `chromeBackground` | `ReactNode` | None | An element drawn behind the chrome, such as a `TopographicBackground`. |

### ChatClientChannel

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | A unique id. |
| `name` | `string` | Yes | The name, shown after a `#`. |
| `topic` | `string` | No | What the channel is for, under its name in the header. |
| `unreadCount` | `number` | No | How many messages the user hasn't read. |
| `memberCount` | `number` | No | How many people are in the channel. |

### ChatClientMessage

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | A unique id. |
| `channelId` | `string` | Yes | The channel it was sent in. |
| `author` | `ChatClientAuthor` | Yes | Who sent it: `{ id, name, avatar? }`. Without `avatar`, the avatar shows the name's initials. |
| `sentAt` | `Date \| string \| number` | Yes | When it was sent. |
| `text` | `string` | Yes | The message. Line breaks are kept. |
| `files` | `PromptInputFile[]` | No | Attached files, each `{ type: "file", mediaType, filename?, url }`. |

`utils.ts` also exports `groupChatClientMessages`, `formatChatClientDay`, `formatChatClientTyping`, and `toChatClientChannelName`, the functions behind the day groups, the typing line, and channel names.

## Related

- [Chat](./chat.md) and [Prompt Input](./prompt-input.md) for a conversation with an AI agent.
- [Email Client](./email-client.md) for an inbox with the same chrome props.
- [Notifications](./notifications.md) for a notification center.

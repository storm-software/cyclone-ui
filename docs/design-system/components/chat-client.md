---
title: Chat Client
description: A team chat block with channels and direct conversations, messages grouped by day and author with reactions, replies, threads, and edits, who is typing, and a composer that sends text, emoji, and files. It covers the client features of a Matrix homeserver.
documentType: reference
tags: [component, chat, channels, messaging, matrix, block]
component:
  name: chat-client
  package: "@cyclone-ui/chat-client"
  stories:
    - title: Blocks/ChatClient
      file: components/chat-client/src/ChatClient.stories.tsx
---

# Chat Client

`ChatClient` is a team chat, modeled on React Bits Pro's Chat 1, with the features a Matrix client needs. A sidebar lists the channels and direct conversations in sections, with a search box that filters them, unread and mention counts, invitations, and Add channel, Browse channels, and New message buttons. Beside it, a header shows the open channel's name, topic, and whether it is encrypted, with optional call, search, pinned messages, and members buttons and a menu (mute, edit channel, settings, leave). The messages fill the middle. A composer at the bottom sends text, emoji, and files, and replies to or edits messages.

Messages are grouped under a label for their day (`Today`, `Yesterday`, or the date). Consecutive messages from the same author, sent within five minutes of each other, share one name, avatar, and time. A "New" line goes under the last message the user read, and a line under the messages says who is typing. Each message can show the message it replies to, its files, link previews, reactions, its thread's replies, and read receipts. Its actions, shown on hover or focus, react to it, reply to it, open its thread beside the messages, edit it, pin it, delete it, or report it.

The chrome (the sidebar, the header, and the composer's row) uses `chromeColor`, and `chromeBackground` can draw a pattern behind it, as in [Email Client](./email-client.md). The messages sit on a `canvas` panel. On small screens the sidebar is hidden, and a menu button in the header opens it over the page. An open thread covers the messages there.

`ChatClient` fills its container, which must have a height.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add chat-client
pnpm install
```

- **Files:** `ChatClient.tsx` and `utils.ts`. The CLI writes them to `<path>/chat-client/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Alert Dialog](./alert-dialog.md), [Attachment](./attachment.md), [Avatar](./avatar.md), [Body Text](./body-text.md), [Button](./button.md), [Chat](./chat.md), [Context Menu](./context-menu.md), [Empty](./empty.md), [Field](./field.md), [Form](./form.md), [Icons](../icons/index.md), [Input](./input.md), [Modal](./modal.md), [Navigation Sidebar](./navigation-sidebar.md), [Popover](./popover.md), [Prompt Input](./prompt-input.md), [Prompt Message](./prompt-message.md), [Switch](./switch.md), and [Text Area](./text-area.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core`, `@tamagui/image`, and `@tamagui/use-controllable-state`.

## Import

```tsx
import { ChatClient } from "@cyclone-ui/chat-client";
import type {
  ChatClientAuthor,
  ChatClientChannel,
  ChatClientMessage,
  ChatClientReaction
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

`onSend` receives each message the user sends, with its `channelId`, `author` (the `user` prop), `sentAt`, `text`, and any `files` as data URLs, plus `replyTo` for a reply and `threadId` for a message sent in a thread. The message is added after `onSend` returns, or after its promise resolves. If the promise rejects, the text and files stay in the composer so the user can try again.

The other changes the user makes work the same way: `onReact`, `onEdit`, `onDelete`, `onPinChange`, `onMutedChange`, `onInviteResponse`, and `onLeaveChannel` are called first, and the messages or channels change once they return (through `onMessagesChange` and `onChannelsChange` when controlled). `onTyping` is called as the user types, with `false` once the composer is sent or cleared.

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

### Adding and editing channels

Pass `onAddChannel` to show an Add channel button. It opens a dialog that asks for a picture, a name, and an optional topic and description, and whether the channel is private. The name is made lowercase, with hyphens for spaces and punctuation (`Q3 Planning` becomes `q3-planning`). The picture is uploaded and cropped by an editable [Avatar](./avatar.md) and passed as a `data:` URL; upload it to your server and replace `avatar` with its URL. `onAddChannel` receives the new channel, `{ id, name, topic?, description?, avatar?, private?, moderator: true }`, before the channel is added and opened. If a channel with that name already exists, it opens instead.

Pass `onEditChannel` to show Edit channel in the header's menu, in channels where the user is a `moderator` (not in direct conversations). It opens the same dialog with the channel's values, and calls `onEditChannel` with the changed channel (the same `id`) before the channel changes. Emptied fields are removed, and another channel's name is refused with "#name already exists".

A channel's `avatar` replaces its `#` (or lock) in the sidebar and the header. Its `description` shows while it has no messages and on its invitation.

`onBrowseChannelsPress` shows a Browse channels item (for a channel directory), and `onNewDirectMessagePress` shows a New message item under Direct messages (to pick someone to message). Your app shows what comes next.

### Sections, direct conversations, and invitations

Channels are listed in sections, in the order their first channel appears. A channel with `direct` is listed under Direct messages, with the other person's `avatar` and `presence` instead of a `#`; the others are under Channels. Set `section` to list a channel somewhere else, such as "Favorites" or a space's name. A channel with an `invite` is listed under Invites, first. Opening it shows who sent the invitation with Join and Decline buttons (`onInviteResponse`), in place of its messages. Joining keeps the channel and declining removes it.

`mentionCount` shows a `primary` count that overrides the unread count. `muted` dims the channel and hides its unread count, but not its mentions. `private` shows a lock instead of a `#`. Opening a channel clears both counts.

### Messages

| Field | Shows |
| --- | --- |
| `kind: "event"` | A centered line about the channel, such as "Sofia Alvarez joined", in its own group. |
| `kind: "notice"` / `"emote"` | Muted text from a bot or the server / "\* Jordan waves" in italics. |
| `content` | Rich content instead of `text`, such as formatted text that you sanitized. Keep `text` as the plain version. |
| `replyTo` | A quote of the message it answers. Pressing the quote scrolls to that message. |
| `threadId` | The message is in that message's thread, not in the channel. The thread's first message shows "N replies", which opens the thread. |
| `reactions` | A button for each emoji with its count. The user's own reactions are outlined, and pressing one toggles the user's reaction. |
| `editedAt`, `deleted`, `pinned`, `mentioned` | "(edited)", "Message deleted", a "Pinned" label, and a highlight. |
| `previews` | A card for each link, with its title, description, and image. |
| `readBy` | Up to three avatars of the people whose latest read message it is. |

Each message's actions show while the pointer is over it or focus is in it. Reply in thread is always there, and so are Add reaction and Reply, except in a `readOnly` channel. Edit (with `onEdit`) and Delete (with `onDelete`) show on the user's own messages. In a channel where the user is a `moderator`, Delete shows on every message and Pin shows with `onPinChange`. Report (with `onReport`) shows on other people's messages. Edit puts the message's text in the composer, where Enter saves it and Escape cancels. Delete asks first.

An `@` followed by the name of someone in the channel (the user, or the author of one of its messages), such as `@Jordan Lee`, is highlighted. When that person has `details`, it is a button that opens the same card as their avatar on hover, focus, or press.

When a channel has `hasMore`, its messages start with a Load earlier messages button, which calls `onLoadMore` with the channel. Add the older messages to `messages`. `lastReadId` puts a "New" line after that message, with "New" in its middle.

### Header buttons

`onCallPress` shows a call button (Join call when the channel has `callActive`), `onSearchPress` a search button, `onPinnedPress` a pinned messages button, and `onMembersPress` a members button with the channel's `memberCount`. Each receives the open channel. `onMutedChange`, `onEditChannel` (where the user is a `moderator`), `onSettingsPress`, and `onLeaveChannel` add Mute (or Unmute), Edit channel, Settings, and Leave to a menu. Leave asks first. A channel with `encrypted` shows a shield after its name.

Add your own buttons as children. `ChatClient.HeaderAction` is a small ghost icon button with a tooltip, named by its `label`, and its `onPress` receives the open channel. In React Server Components, import `ChatClientHeaderAction` instead, because `ChatClient.HeaderAction` is undefined on the server. Children show before the menu, and not for invitations. Any element works, such as a [Context Menu](./context-menu.md). When the buttons don't fit beside the channel's name, they wrap under it.

```tsx
<ChatClient defaultChannels={channels} defaultMessages={messages}>
  <ChatClient.HeaderAction label="Start video call" onPress={channel => startVideo(channel.id)}>
    <Video />
  </ChatClient.HeaderAction>
</ChatClient>
```

Buttons for the whole client, such as a full-screen toggle, go in `actions` instead. They show after the menu whatever is open: a channel, an invitation, or nothing. `ChatClient.Action` (`ChatClientAction` in React Server Components) is the same small ghost icon button, and its `onPress` is the Button's own.

```tsx
<ChatClient
  defaultChannels={channels}
  fullScreen={fullScreen}
  actions={
    <ChatClient.Action label="Full screen" aria-pressed={fullScreen} onPress={toggleFullScreen}>
      <Fullscreen />
    </ChatClient.Action>
  }
/>
```

`fullScreen` also takes a media query key, such as `"max-sm"`, to fill the page edge to edge only under that query. It is applied in CSS, so server-rendered HTML already matches on phones.

A `readOnly` channel shows a note in place of the composer: "You can't send messages in this channel." for `true`, or your own text or element, such as a link to the channel that replaced it.

### Connecting a Matrix server

The fields and callbacks match the Matrix Client-Server API, so an app that talks to a Matrix homeserver can map its sync data and calls onto them:

| Matrix | `ChatClient` |
| --- | --- |
| Joined, invited (`rooms.invite`), and DM (`m.direct`) rooms | Channels, `invite: { from }`, and `direct` |
| `m.room.name`, `m.room.topic`, `m.room.avatar`, `m.room.join_rules`, `m.room.encryption` | `name`, `topic`, `avatar`, `private`, and `encrypted` |
| `unread_notifications` (`notification_count`, `highlight_count`) and room push rules | `unreadCount`, `mentionCount`, and `muted` / `onMutedChange` |
| `m.tag` (`m.favourite`, `m.lowpriority`) and space children | `section` |
| `m.fully_read` and `m.read` receipts | `lastReadId` and `readBy` |
| `m.room.power_levels` | `readOnly` and `moderator` |
| `m.room.tombstone` | `readOnly` with a link to the new room |
| `m.room.message` (`m.text`, `m.notice`, `m.emote`, `m.image`, `m.file`) | `text`, `kind`, `files`, and `content` for `formatted_body` |
| State and membership events | `kind: "event"` |
| `m.in_reply_to`, `m.thread`, `m.replace`, `m.annotation` | `replyTo`, `threadId`, `editedAt` / `onEdit`, and `reactions` / `onReact` |
| Redactions, `m.room.pinned_events`, and reports | `deleted` / `onDelete`, `pinned` / `onPinChange`, and `onReport` |
| `/messages` pagination (`prev_batch`) | `hasMore` and `onLoadMore` |
| `m.typing` (receive / send) and presence | `typing` / `onTyping`, and `presence` |
| `/preview_url` | `previews` |
| `m.call.member` (MatrixRTC) | `callActive` and `onCallPress` |
| `/join`, `/leave`, `/createRoom`, `/publicRooms`, `/search` | `onInviteResponse`, `onLeaveChannel`, `onAddChannel`, `onBrowseChannelsPress`, and `onSearchPress` |
| Sending `m.room.name`, `m.room.topic`, `m.room.avatar` (after `/upload`), and `m.room.join_rules` state events | `onEditChannel` |
| User mentions (`m.mentions`, `matrix.to` pills) | `@Name` in `text`, and the people's `details` |

Account settings (devices, keys and backups, passwords, third-party IDs, push rules) and member management (kick, ban, invite) belong in your app's own screens, such as the ones `onSettingsPress` and `onMembersPress` open.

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
| Sidebar | A [Navigation Sidebar](./navigation-sidebar.md) named "Channels" | The search box, a group for each section (such as "Invites", "Channels", and "Direct messages"), Add channel, Browse channels, and New message. |
| Search | A search [Form](./form.md) with a clearable [Input](./input.md) named "Search channels" | Filters the channels by name as the user types. |
| Channel | A sidebar item with a `#`, a lock, the channel's picture, or the person's avatar, and an unread or mention count | Opens the channel. The open channel has `aria-current="page"`. |
| Header | A `<header>` with an `<h2>` channel name, the topic, icon [Buttons](./button.md) (with any `ChatClient.HeaderAction` children), and a [Context Menu](./context-menu.md) named "Channel options" | Names the open channel. On small screens it starts with a menu button that opens the sidebar. The buttons wrap under the name when they don't fit. |
| Messages | A [Chat](./chat.md) transcript on a `canvas` panel | The day labels and the message groups. It opens at the latest messages, and a short channel sits at the bottom. |
| Message group | A [Prompt Message](./prompt-message.md) with an [Avatar](./avatar.md), the author's name, and a `<time>` | One author's consecutive messages. Attached files are [Attachments](./attachment.md) that open the file in a viewer and have a download button. |
| Message actions | A `toolbar` named "Message actions" | Add reaction, Reply, Reply in thread, Edit, Pin, Report, and Delete, on hover or focus. |
| Thread | An `<aside>` named "Thread" with its messages and a composer named "Reply in thread" | The thread's first message and its replies, beside the messages (over them on small screens). |
| Invitation | Who sent it, with Join and Decline [Buttons](./button.md) | In place of an invited channel's messages. |
| Confirmation | An [Alert Dialog](./alert-dialog.md) | Before a message is deleted or a channel left. |
| Typing line | A live region with a spinner and, for example, "Sofia Alvarez is typing" | Says who is typing. Three or more people read "Several people are typing". |
| Composer | A [Prompt Input](./prompt-input.md) named "Message #channel" with Attach file, Add emoji, and send buttons | Enter sends and Shift+Enter adds a line. Files can be attached, pasted, or dropped. Each channel keeps its own draft. |
| Channel dialog | A [Modal](./modal.md) named "Add channel" or "Edit channel", with an editable [Avatar](./avatar.md) for the picture, a required "Channel name" field, "Topic" and "Description" ([Text Area](./text-area.md)) fields, and a "Private" [Switch](./switch.md) | Adds a channel, or edits one. |
| Mention | A highlighted `@Name`; a `<button>` that opens the person's [Avatar](./avatar.md) details card when they have `details` | Says who a message mentions, and who they are. |

## Accessibility

- The sidebar is a `nav` named "Channels". A channel with unread messages is named with its counts, for example "launch-room, 4 unread" or "Amelia Whitfield, online, 1 unread, 1 mention"; a muted one ends with "muted".
- The transcript is a `log`, so screen readers announce new messages. The typing line is a polite live region.
- The header's icon buttons, the composer's buttons, and each emoji have accessible names, such as "Pinned messages", "Members, 18", "Attach file", "Add emoji", and "Rocket".
- After an emoji is picked, focus returns to the composer, after the emoji. The channel dialog focuses its name field when it opens, and keeps focus after the header's menu closes.
- A message's actions show when focus moves into them, so keyboard users can Tab to them. Reply, Edit, and Reply in thread move focus to the composer they use, and Escape cancels a reply or an edit.
- A reaction's button is named for who reacted ("Marcus Bell and You reacted with 👍") and has `aria-pressed` when the user did. Read receipts are an image named "Read by …", and the encryption mark is named "End-to-end encrypted".

## Examples

The examples are the stories in [`ChatClient.stories.tsx`](../../../components/chat-client/src/ChatClient.stories.tsx).

| Stories | What they show |
| --- | --- |
| `Base` | Channels, direct conversations, and an invitation, with two days of messages in `launch-room`. The play function sends a message with Enter, filters the channels, opens one (which clears its unread count), checks that a draft stays with its channel, adds a channel, and presses the members button. |
| `Messages` | The play function checks the "New" line, an event line, read receipts, and a link preview, joins and adds reactions, replies to a message, replies in a thread, loads earlier messages, and hovers an `@Marcus Bell` mention for his details card. |
| `EditChannel` | The play function edits `launch-room` from the header's menu: a taken name is refused, then it uploads a picture and changes the name, topic, and description. Edit channel isn't offered in a channel the user doesn't moderate. |
| `MessageActions` | The play function edits the user's message (and cancels an edit with Escape), deletes it after the confirmation, and pins and reports another person's message. |
| `Channels` | The play function checks the sections and counts, joins an invitation, mutes and leaves the channel from the header's menu, opens a read-only channel, and joins a call in a direct conversation. |
| `Emoji` | The play function picks an emoji, checks that it is typed at the cursor, and keeps typing in the composer. |
| `Empty` | No channels: the empty state and the Add channel button. |
| `ChromeBackground` | The chrome over a [Topographic Background](./topographic-background.md). |
| `ChromeColor` | The chrome in `sunken`. |
| `ResizePanels` | The play function resizes the sidebar and the composer with the keyboard and by dragging. |
| `HeaderActions` | Two `ChatClient.HeaderAction` children. The play function presses Start video call and checks that it receives the open channel. |
| `FullScreen` | `fullScreen`: edge to edge, without the outer border and rounded corners. |
| `ResponsiveFullScreen` | `fullScreen="max-sm"` on a wide screen. The play function checks the border is still drawn. |
| `ResponsiveFullScreenMobile` | `fullScreen="max-sm"` on a phone. The play function checks the border is gone. |
| `InMobilePage` | Inside a [Mobile Page](./mobile-page.md) on a phone: the page's Back button comes before Open channels, and the chrome takes the page's `floating` color. The play function presses Back. |
| `Actions` | A Full screen `ChatClient.Action` in `actions`. The play function presses it. |
| `ActionsWithoutChannels` | `actions` with no channel open. The play function checks the action shows without the channel's menu. |

## Props

`ChatClient` accepts the `View` props, such as `height` and the border props, and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `channels` | `ChatClientChannel[]` | None | The channels. Setting it makes the list controlled. |
| `defaultChannels` | `ChatClientChannel[]` | `[]` | The channels when uncontrolled. |
| `onChannelsChange` | `(channels: ChatClientChannel[]) => void` | None | Called when a channel is added, muted, joined, or left, or when opening one clears its counts. |
| `channel` | `string` | None | The open channel's id. Setting it makes it controlled. |
| `defaultChannel` | `string` | The first channel | The channel that is open at first when uncontrolled. |
| `onChannelChange` | `(channel: string) => void` | None | Called with the id of the channel the user opens. |
| `messages` | `ChatClientMessage[]` | None | Every channel's messages, oldest first. Setting it makes them controlled. |
| `defaultMessages` | `ChatClientMessage[]` | `[]` | The messages when uncontrolled. |
| `onMessagesChange` | `(messages: ChatClientMessage[]) => void` | None | Called with the messages after the user sends, edits, deletes, pins, or reacts to one. |
| `user` | `ChatClientAuthor` | `{ id: "me", name: "You" }` | The signed-in user, who sends the composer's messages. |
| `onSend` | `(message: ChatClientMessage) => void \| Promise<void>` | None | Called with a message (with `replyTo` or `threadId`) before it is added. A rejected promise keeps it in the composer. |
| `onReact` | `(message: ChatClientMessage, key: string) => void \| Promise<void>` | None | Called with an emoji the user reacts with, or takes back, before the message's `reactions` change. |
| `onEdit` | `(message: ChatClientMessage, text: string) => void \| Promise<void>` | None | Shows Edit on the user's messages, and is called with the new text before the message changes. |
| `onDelete` | `(message: ChatClientMessage) => void \| Promise<void>` | None | Shows Delete on the user's messages (anyone's for a `moderator`), and is called once the user confirms. |
| `onPinChange` | `(message: ChatClientMessage, pinned: boolean) => void \| Promise<void>` | None | Shows Pin and Unpin on messages in channels where the user is a `moderator`. |
| `onReport` | `(message: ChatClientMessage) => void` | None | Shows Report on other people's messages. |
| `onLoadMore` | `(channel: ChatClientChannel) => void \| Promise<void>` | None | Called when the user asks for a `hasMore` channel's earlier messages. |
| `onInviteResponse` | `(channel: ChatClientChannel, accepted: boolean) => void \| Promise<void>` | None | Shows Join and Decline for an invitation, and is called before it is joined or removed. |
| `onTyping` | `(channel: ChatClientChannel, typing: boolean) => void` | None | Called as the user types, with whether the composer has text. |
| `onAddChannel` | `(channel: ChatClientChannel) => void \| Promise<void>` | None | Shows the Add channel button, and is called with the new channel before it is added. |
| `onEditChannel` | `(channel: ChatClientChannel) => void \| Promise<void>` | None | Shows Edit channel in the header's menu where the user is a `moderator`, and is called with the changed channel before it changes. |
| `onBrowseChannelsPress` | `() => void` | None | Shows a Browse channels item in the sidebar. |
| `onNewDirectMessagePress` | `() => void` | None | Shows a New message item under Direct messages. |
| `typing` | `string[]` | `[]` | The names of the people typing in the open channel. |
| `onCallPress` | `(channel: ChatClientChannel) => void` | None | Shows a call button in the header. |
| `onSearchPress` | `(channel: ChatClientChannel) => void` | None | Shows a search button in the header. |
| `onPinnedPress` | `(channel: ChatClientChannel) => void` | None | Shows a pinned messages button in the header. |
| `onMembersPress` | `(channel: ChatClientChannel) => void` | None | Shows a members button in the header. |
| `onMutedChange` | `(channel: ChatClientChannel, muted: boolean) => void \| Promise<void>` | None | Shows Mute and Unmute in the header's menu. |
| `onSettingsPress` | `(channel: ChatClientChannel) => void` | None | Shows Settings in the header's menu. |
| `onLeaveChannel` | `(channel: ChatClientChannel) => void \| Promise<void>` | None | Shows Leave in the header's menu, and is called once the user confirms. |
| `locale` | `string` | The browser's | The locale for day labels and times. |
| `chromeColor` | `string` | `"elevated"` | The color of the sidebar, the header, and the composer's row. A color token or a CSS color. Inside a [Mobile Page](./mobile-page.md) it defaults to `floating`, the page's header color, and the page's bottom strip (the safe area under the composer) takes that color too. |
| `chromeBackground` | `ReactNode` | None | An element drawn behind the chrome, such as a `TopographicBackground`. |
| `children` | `ReactNode` | None | Custom header actions, such as `ChatClient.HeaderAction`s, before the header's menu. |
| `actions` | `ReactNode` | None | Header actions for the whole client, such as `ChatClient.Action`s, after the header's menu, whatever is open. |
| `fullScreen` | `boolean \| MediaQueryKey` | `false` | Fills the page edge to edge, without the outer border and rounded corners. A media query key, such as `"max-sm"`, does so only under that query, in CSS. |

### ChatClient.Action

`ChatClient.Action` (`ChatClientAction`) accepts the [Button](./button.md) props and a required `label`, the tooltip and accessible name. Its child is the icon. Pass it in `actions`.

### ChatClient.HeaderAction

`ChatClient.HeaderAction` (`ChatClientHeaderAction`) accepts the [Button](./button.md) props, except that `onPress` receives the open channel. Its child is the icon.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | None | Required. The tooltip and accessible name. |
| `onPress` | `(channel: ChatClientChannel) => void` | None | Called with the open channel. |

### ChatClientChannel

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | A unique id. |
| `name` | `string` | Yes | The name, shown after a `#` (or, when `direct`, the other person's name). |
| `topic` | `string` | No | What the channel is for, under its name in the header. |
| `description` | `string` | No | More about the channel, shown while it has no messages and on its invitation. |
| `unreadCount` | `number` | No | How many messages the user hasn't read. |
| `mentionCount` | `number` | No | How many unread messages mention the user. Shown even when `muted`. |
| `memberCount` | `number` | No | How many people are in the channel. |
| `direct` | `boolean` | No | A direct conversation: listed under Direct messages, with the person's `avatar` and `presence`. |
| `avatar` | `string` | No | The channel's picture, in place of its `#` (or, when `direct`, the other person's avatar). |
| `presence` | `ChatClientPresence` | No | When `direct`, the other person's presence. |
| `section` | `string` | No | The sidebar section, such as "Favorites". |
| `private` | `boolean` | No | Only invited people can join: a lock instead of a `#`. |
| `encrypted` | `boolean` | No | Shows a shield after the name in the header. |
| `muted` | `boolean` | No | Dims the channel and hides its unread count. |
| `invite` | `{ from?: ChatClientAuthor }` | No | An invitation the user hasn't answered. |
| `hasMore` | `boolean` | No | Shows a Load earlier messages button. |
| `lastReadId` | `string` | No | The last message the user read: a "New" line goes after it. |
| `readOnly` | `ReactNode` | No | A note in place of the composer; `true` uses the default. |
| `moderator` | `boolean` | No | The user can delete anyone's messages, pin messages, and edit the channel. Channels the user adds have it. |
| `callActive` | `boolean` | No | A call is going on: the call button reads Join call. |

### ChatClientMessage

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | A unique id. |
| `channelId` | `string` | Yes | The channel it was sent in. |
| `author` | `ChatClientAuthor` | Yes | Who sent it: `{ id, name, avatar?, presence?, details? }`. Without `avatar`, the avatar shows the name's initials; `presence` (`online`, `unavailable`, or `offline`) adds a dot; `details` (an [Avatar](./avatar.md) `details` card) opens from the avatar beside their messages on hover, focus, or press. |
| `sentAt` | `Date \| string \| number` | Yes | When it was sent. |
| `text` | `string` | Yes | The message. Line breaks are kept. |
| `files` | `PromptInputFile[]` | No | Attached files, each `{ type: "file", mediaType, filename?, url }`. |
| `kind` | `"text" \| "emote" \| "notice" \| "event"` | No | How it reads. Defaults to `text`. |
| `content` | `ReactNode` | No | Shown instead of `text`. |
| `replyTo` | `string` | No | The id of the message it replies to. |
| `threadId` | `string` | No | The id of the message whose thread it is in. |
| `editedAt` | `Date \| string \| number` | No | When it was last edited. |
| `deleted` | `boolean` | No | It was deleted. |
| `reactions` | `ChatClientReaction[]` | No | Each `{ key, authors }`: an emoji and who reacted with it. |
| `readBy` | `ChatClientAuthor[]` | No | The people whose latest read message it is. |
| `pinned` | `boolean` | No | It is pinned to the channel. |
| `mentioned` | `boolean` | No | It mentions the user. |
| `previews` | `ChatClientLinkPreview[]` | No | Each `{ url, title?, description?, image? }`: a card for a link. |

`utils.ts` also exports `groupChatClientMessages`, `formatChatClientDay`, `formatChatClientTyping`, `formatChatClientNames`, `toggleChatClientReaction`, `toChatClientChannelName`, and `splitChatClientMentions`, the functions behind the day groups, the typing line, the reactions, and channel names.

## Related

- [Chat](./chat.md) and [Prompt Input](./prompt-input.md) for a conversation with an AI agent.
- [Email Client](./email-client.md) for an inbox with the same chrome props.
- [Notifications](./notifications.md) for a notification center.

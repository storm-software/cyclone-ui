---
title: Chat Widget
description: Chats in the bottom-right corner of the page, minimized to a taskbar of avatars with unread counts (up to four, or the three most recent and the rest in a menu), that expand into a chat panel with messages, files, quick replies, and a composer.
documentType: reference
tags: [component, chat, messaging, widget, taskbar, block]
component:
  name: chat-widget
  package: "@cyclone-ui/chat-widget"
  stories:
    - title: Blocks/ChatWidget
      file: components/chat-widget/src/ChatWidget.stories.tsx
---

# Chat Widget

`ChatWidget` keeps a person's open chats in the bottom-right corner of the page. Minimized, the chats are a taskbar of avatars, each with a badge counting its unread messages. The taskbar shows up to four chats. With five or more, it shows the three most recent and a `+N` count of the rest, which opens a menu of all of them and has a badge counting the unread messages of the chats that are not shown. A `+1` would hide no more than the avatar it replaces, so four chats always show as four avatars.

When a message from the other side of a chat arrives, the widget counts it as unread and moves the chat to the front of the taskbar. Messages in the open chat are not counted, and a chat's count clears when it opens. Opening a chat from the menu also moves it to the front.

Pressing an avatar expands its chat in a panel above the taskbar, styled like [Chat](./chat.md): a header with the avatar, name, and a line such as "Online", minimize and close buttons, the transcript, quick replies, and a composer. Pressing the avatar again, or the minimize button, minimizes the chat. The panel fades and rises out of the taskbar as it opens, and sinks back into it as it minimizes or closes.

A chat can be with an AI agent (`agent`) as well as a person. Its avatar has a `discovery` dot, and an AI icon follows its name in the panel's header. Each of the user's messages scrolls near the top of the transcript while the agent's reply streams in under it, as in [Chat](./chat.md). Set the chat's `status` as the AI SDK's `useChat` reports it: while `submitted`, a "Thinking..." line shows; while `submitted` or `streaming`, sending is off and the composer's button stops the reply with `onStop`.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add chat-widget
pnpm install
```

- **Files:** `ChatWidget.tsx` and `utils.ts`. The CLI writes them to `<path>/chat-widget/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Chat](./chat.md), [Attachment](./attachment.md), [Avatar](./avatar.md), [Badge](./badge.md), [Body Text](./body-text.md), [Button](./button.md), [Container](./container.md), [Context Menu](./context-menu.md), [Icons](../icons/index.md), [Prompt Input](./prompt-input.md), [Prompt Message](./prompt-message.md), [Suggestion](./suggestion.md), and [Trace](./trace.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/animate-presence`, `@tamagui/core`, and `@tamagui/use-controllable-state`.

## Import

```tsx
import { ChatWidget } from "@cyclone-ui/chat-widget";
```

## Usage

```tsx
const [chats, setChats] = useState<ChatWidgetChat[]>([
  {
    id: "emma",
    name: "Emma Hughes",
    src: "/avatars/emma.jpg",
    description: "Online",
    messages: [
      { id: "1", from: "contact", text: "The mockup is ready.", sentAt: new Date(), suggestions: ["Ship it", "Let's talk"] }
    ]
  }
]);

<ChatWidget
  chats={chats}
  onSend={async (chatId, message) => {
    const sent = await api.send(chatId, message);
    setChats(current =>
      current.map(chat => (chat.id === chatId ? { ...chat, messages: [...chat.messages, sent] } : chat))
    );
  }}
  onClose={chatId => setChats(current => current.filter(chat => chat.id !== chatId))}
/>;
```

The widget doesn't keep messages: add each sent message, and each one that arrives, to its chat's `messages`. It finds new messages by comparing each chat's messages with the last render, so add them to the end of a new array. A list that no longer has the last message the widget saw counts as replaced, and adds nothing to the unread count.

The widget is fixed to the page's corner, 16px from each edge. Render it once, near the root of the app, outside any transformed element. Pass other position props, such as `bottom`, to move it.

## Anatomy

| Part | Renders | Purpose |
| --- | --- | --- |
| Taskbar | A pill-shaped [Avatar](./avatar.md) group named "Chats", its avatars overlapping tightly (`spacing="sm"`) and spreading out (`spacingOnHover="md"`) while it is hovered or has keyboard focus | Up to four chats. With five or more, the three most recent and a count of the rest, so the menu never holds just one. |
| Chat button | A round button with an [Avatar](./avatar.md) and an unread [Badge](./badge.md) | Expands or minimizes its chat. Its tooltip is the chat's name, and it has a 3px ring while its chat is open. |
| Close button | A small round close button on the taskbar's top-right corner | Shown while the taskbar is hovered or has focus, with `onClose`. It grows in and shrinks out, and closes every chat, which hides the taskbar. |
| More button | A `+N` count of the chats left out, with a [Badge](./badge.md) and a [Context Menu](./context-menu.md) | Lists every chat with its avatar and its unread count in a red `ContextMenu.Item.Badge`, like the avatars' badges. Picking one opens it. |
| Panel | A region named by the chat's name | The open chat, 420px wide and 640px tall at most. |
| Header | An elevated bar with the avatar, name, `description`, and floating icon buttons | Minimize, and close with `onClose`. An agent's name is followed by a `discovery` AI icon named "AI agent". |
| Transcript | [Chat](./chat.md) content with a [Prompt Message](./prompt-message.md) per run of messages from one sender | The user's messages are bubbles at the end of the row, and the others are plain text at the start. Files show as [Attachment](./attachment.md) chips, and the sender's name and time show under each run. |
| Thinking line | A running [Trace](./trace.md) line, "Thinking...", at the end of the transcript | Shown while an agent chat's `status` is `submitted`. |
| Quick replies | [Suggestions](./suggestion.md) above the composer | The last message's `suggestions`. Pressing one sends it. |
| Composer | A [Prompt Input](./prompt-input.md) with an attach button | Sends text and files with Enter or the send button. |

## Accessibility

- Each chat button is named by the chat, with its unread count, such as "Marcus Bell, 2 unread messages", and sets `aria-expanded` while its chat is open. The badges are hidden from screen readers.
- The taskbar's close button is named "Close all chats". It shows while keyboard focus is in the taskbar too (not focus the widget moves there after a mouse click, such as on minimize), after the last chat button in the tab order, so keyboard users can reach it.
- The more button is named "All chats", with the unread count of the chats it hides, and each menu item is named the same way as a chat button.
- Opening a chat moves focus to its composer, but a chat open on the first render doesn't take focus. Minimizing a chat moves focus back to its chat button, or to the more button, and closing one moves focus to another chat button.
- The transcript is a `role="log"` list in a focusable region named "Messages", so screen readers announce new messages in the open chat. It sets `aria-busy` while an agent's reply is on its way.

## Examples

The examples are the stories in [`ChatWidget.stories.tsx`](../../../components/chat-widget/src/ChatWidget.stories.tsx). Buttons above the widget add a message to each chat, as if it had arrived.

| Stories | What they show |
| --- | --- |
| `Base` | Five chats, minimized. The play function adds a message to a chat in the menu and checks that it moves to the front with its count, opens a chat from the menu, sends a message, and minimizes it, then closes every chat with the taskbar's close button. |
| `Open` | A chat open with a file and quick replies. The play function sends a quick reply and closes the chat. |
| `Agent` | A chat with an AI agent. The play function sends a quick reply, checks the "Thinking..." line and the streamed reply, then stops the next reply. |

## Props

`ChatWidget` accepts the `View` props, such as `bottom` and `zIndex`, and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `chats` | `ChatWidgetChat[]` | Required | The open chats, in the order the taskbar first lists them. |
| `openChatId` | `string \| null` | None | The expanded chat's id, or `null` while minimized. Makes it controlled. |
| `defaultOpenChatId` | `string \| null` | `null` | The expanded chat's id when uncontrolled. |
| `onOpenChatChange` | `(chatId: string \| null) => void` | None | Called when a chat is expanded, or with `null` when it is minimized. |
| `onSend` | `(chatId: string, message: PromptInputMessage) => void \| Promise<void>` | Required | Called with the text and files (as data URLs) sent from a chat's composer or quick replies. The composer clears once it returns, or once its promise resolves. |
| `onStop` | `(chatId: string) => void` | None | Called by the composer's stop button while an agent chat's `status` is `submitted` or `streaming`. |
| `onClose` | `(chatId: string) => void` | None | Called by the close button in a chat's header, and for every chat by the dock's close button. Without it there are no close buttons. |

### Types

| Type | Fields |
| --- | --- |
| `ChatWidgetChat` | `id`, `name`, and `messages` (required), `src`, the avatar's image URL, `description`, a line under the name, `agent`, which marks the other side as an AI agent, `status` (`ChatStatus`), its reply's status, and `defaultUnreadCount`, the unread messages when the chat is added. |
| `ChatWidgetMessage` | `id`, `from` (`"user"` or `"contact"`), and `text` (required), `author`, which defaults to "You" or the chat's name, `sentAt`, `files` (`PromptInputFile[]`, as `onSend` receives them), and `suggestions`, quick replies while it is the last message. |

The package also exports `syncChatWidgetState`, the function that orders the chats and counts their unread messages from one render to the next.

## Related

- [Chat](./chat.md) and [Prompt Input](./prompt-input.md), which the panel is built from.
- [Chat Client](./chat-client.md) for a full team chat with channels, threads, and reactions.

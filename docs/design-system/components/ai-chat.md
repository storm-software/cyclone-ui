---
title: AI Chat
description: The thread of a conversation with an AI agent. A scrolling transcript that moves a new turn near the top, lets its reply stream in below, follows the reply only while the reader stays at the end, and never moves the reader against their intent.
documentType: reference
tags: [component, chat, conversation, ai, agent, thread, scroll]
component:
  name: ai-chat
  package: "@cyclone-ui/ai-chat"
  stories:
    - title: AI/AIChat
      file: components/ai-chat/src/AIChat.stories.tsx
---

# AI Chat

`AIChat` is the thread of a conversation with an AI agent. Each turn is a [Prompt Message](./prompt-message.md) in an `AIChat.Item`, inside the scrolling `AIChat.Content`. Put a [Prompt Input](./prompt-input.md) under it, and [Suggestions](./suggestion.md) above that.

Streaming replies arrive while the reader may still be reading, so `AIChat` keeps their place. The person's message is the scroll anchor: a new one settles near the top, under a peek of the turn before it, and the reply streams into the space below without moving the view. Once the reply fills the view, the view follows it, but only while the reader stays at the end.

It is the Cyclone UI version of the shadcn AI Elements Chat, which replaces the AI SDK Elements `Conversation`.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add ai-chat
pnpm install
```

- **File:** `AIChat.tsx`. The CLI writes it to `<path>/ai-chat/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Button](./button.md), [Container](./container.md), [Empty](./empty.md), [Icons](../icons/index.md), [Ripple Animation](./ripple-animation.md), [Scroll View](./scroll-view.md), and [Tooltip](./tooltip.md). Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/constants` and `@tamagui/core`.

## Import

```tsx
import { AIChat } from "@cyclone-ui/ai-chat"
```

## Usage

`AIChat` fills its parent, so give the parent a height. Mark the person's messages with `scrollAnchor`, and pass `aria-busy` to `AIChat.Content` while a reply streams:

```tsx
<View height="100vh">
  <AIChat>
    <AIChat.Content aria-busy={status === "streaming"}>
      {messages.map(message => (
        <AIChat.Item key={message.id} scrollAnchor={message.role === "user"}>
          <PromptMessage from={message.role}>
            <PromptMessage.Content>{getText(message)}</PromptMessage.Content>
          </PromptMessage>
        </AIChat.Item>
      ))}
    </AIChat.Content>
    <AIChat.ScrollButton />
  </AIChat>
  <PromptInput status={status} onSubmit={({ text }) => send(text)} />
</View>
```

Render an `AIChat.EmptyState` in place of `AIChat.Content` before the first message:

```tsx
<AIChat>
  {messages.length === 0 ? (
    <AIChat.EmptyState
      icon={<ChatRound />}
      title="What should we build?"
      description="The agent can read your code, run commands and make changes."
    />
  ) : (
    <AIChat.Content>…</AIChat.Content>
  )}
</AIChat>
```

Every new token renders the thread again, so memoize the rows (with `memo`, keyed by message) and keep finished messages the same objects. Then only the streaming turn renders.

## Anatomy

```tsx
<AIChat>
  <AIChat.Content>
    <AIChat.Item scrollAnchor />
    <AIChat.Item />
  </AIChat.Content>
  <AIChat.ScrollButton />
  <AIChat.EmptyState />
</AIChat>
<AIChat.Download messages={messages} />
```

| Part                  | Renders                                                              | Purpose                                                                       |
| --------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `AIChat`              | A `View` that fills its parent                                       | Holds the scroll state its parts share.                                       |
| `AIChat.Content`      | A [`ScrollView`](./scroll-view.md) region around a `role="log"` list | The transcript. Its props go to the list.                                     |
| `AIChat.Item`         | A `View`                                                             | One row: a message, a marker or a checkpoint. `scrollAnchor` starts a turn.   |
| `AIChat.ScrollButton` | A circular [`Button`](./button.md) over the bottom of the transcript | Scrolls to the end and follows the reply again. Shows only away from the end. |
| `AIChat.EmptyState`   | An [`Empty`](./empty.md) with an icon, a title and a description     | What an empty thread shows.                                                   |
| `AIChat.Download`     | A circular `Button` with a "Download conversation" tooltip           | Saves the thread as a Markdown file. Put it in a header.                      |

## Examples

The examples are the stories in [`AIChat.stories.tsx`](../../../components/ai-chat/src/AIChat.stories.tsx). Each is a scripted conversation: the agent thinks, runs a command and replies, shown with [Trace](./trace.md) lines and Prompt Messages.

| Stories        | What they show                                                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Base`         | A saved thread opens at the start of its last turn. The play function checks the position, scrolls to the end with the scroll button and downloads the thread.     |
| `Conversation` | Sending a message moves it near the top, and the reply streams in below it. The play function checks that the turn stays put while the reply streams.              |
| `Following`    | A reply taller than the view. The play function checks that the view follows it, stays put when scrolled up, and follows again after the scroll button is pressed. |
| `Empty`        | An empty thread with suggestions. The play function sends one and waits for the reply.                                                                             |

## Props

### AIChat

`AIChat` accepts the `View` props.

### AIChat.Content

`AIChat.Content` accepts the `View` props, which go to its `role="log"` list. Its gap is `7xl` and its padding `4xl`; pass `aria-busy` while a reply streams.

### AIChat.Item

`AIChat.Item` accepts the `View` props and adds these props:

| Prop           | Type      | Default | Description                                                                                         |
| -------------- | --------- | ------- | --------------------------------------------------------------------------------------------------- |
| `scrollAnchor` | `boolean` | `false` | Starts a turn: when it is added, the view scrolls it near the top. Set it on the person's messages. |

### AIChat.ScrollButton

`AIChat.ScrollButton` accepts the [`Button`](./button.md) props. It is labeled "Scroll to end".

### AIChat.EmptyState

`AIChat.EmptyState` accepts the [`Empty`](./empty.md) props and adds these props:

| Prop          | Type        | Default                                       | Description                                                                 |
| ------------- | ----------- | --------------------------------------------- | --------------------------------------------------------------------------- |
| `title`       | `string`    | `"No messages yet"`                           | The title.                                                                  |
| `description` | `string`    | `"Start a conversation to see messages here"` | The line under the title.                                                   |
| `icon`        | `ReactNode` | None                                          | An icon above the title, drawn on a tile.                                   |

`children` replace the icon, title and description, so compose them from `Empty`'s parts (`Empty.Header`, `Empty.Media`, `Empty.Title`, `Empty.Description` and `Empty.Content`).

### AIChat.Download

`AIChat.Download` accepts the [`Button`](./button.md) props and adds these props:

| Prop            | Type                                                | Default             | Description                                       |
| --------------- | --------------------------------------------------- | ------------------- | ------------------------------------------------- |
| `messages`      | `AIChatMessage[]`                                   | Required            | The messages to save.                             |
| `filename`      | `string`                                            | `"conversation.md"` | The file's name.                                  |
| `formatMessage` | `(message: AIChatMessage, index: number) => string` | `**Role:** text`    | Formats each message, as in `messagesToMarkdown`. |

### messagesToMarkdown

`messagesToMarkdown(messages, formatMessage?)` returns the messages as Markdown, one paragraph each. By default each reads `**User:** text` or `**Assistant:** text`, from the message's text parts.

`AIChatMessage` is the shape it reads: `{ role: "system" | "user" | "assistant"; parts: { type: string; text?: string }[] }`. An AI SDK `UIMessage` fits it.

The exported types are `AIChatProps`, `AIChatContentProps`, `AIChatItemProps`, `AIChatScrollButtonProps`, `AIChatEmptyStateProps`, `AIChatDownloadProps`, and `AIChatMessage`. For React Server Components, the parts are also exported as `AIChatContent`, `AIChatItem`, `AIChatScrollButton`, `AIChatEmptyState`, and `AIChatDownload`.

## Behavior

- **Opening:** the transcript opens at the start of the last turn, under a 48px peek of the turn before it, or at the end if the last turn fits.
- **A new turn:** when an `AIChat.Item` with `scrollAnchor` is added, the transcript scrolls it near the top. Space is reserved under it, so the reply streams in without moving the view, and the space shrinks as the reply grows.
- **Following:** once the reply fills the view, the view follows it while the reader stays at the end. Scrolling up, by wheel, touch, keyboard or scrollbar, leaves the reader where they are while the reply keeps streaming. Scrolling back to the end, or pressing `AIChat.ScrollButton`, follows it again.
- **Scroll button:** it fades in when the reader is away from the end and out when they are back.
- Scrolling is smooth unless the reader prefers reduced motion.
- **Native:** the scroll behavior is web only. On native, `AIChat.Content` is a plain scroll view and `AIChat.Download` renders nothing.

## Variants and states

- **Empty:** `AIChat.EmptyState` in place of `AIChat.Content`.
- **Streaming:** `aria-busy` on `AIChat.Content`.
- **Scroll position:** at the end (following, no scroll button) or away from it (the scroll button shows).

## Accessibility

- `AIChat.Content` is a keyboard-focusable region labeled "Messages", so keyboard users can focus the transcript and scroll it with the arrow and page keys. It shows the Cyclone `ring-offset` focus ring.
- Its list is a `role="log"` live region with `aria-relevant="additions"`: new rows are announced, but streamed text is not read out token by token. Pass `aria-busy` while a reply streams so the finished row is announced.
- `AIChat.ScrollButton` is labeled "Scroll to end". When hidden, it is `inert`, so it is out of the tab order.
- `AIChat.Download` is named by its "Download conversation" tooltip.

## Related

- [Prompt Message](./prompt-message.md)
- [Prompt Input](./prompt-input.md)
- [Suggestion](./suggestion.md)
- [Trace](./trace.md)
- [Scroll View](./scroll-view.md)

## Source

- [`components/ai-chat/src/AIChat.tsx`](../../../components/ai-chat/src/AIChat.tsx)
- [`components/ai-chat/src/AIChat.stories.tsx`](../../../components/ai-chat/src/AIChat.stories.tsx)

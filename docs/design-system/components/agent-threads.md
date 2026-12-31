---
title: Agent Threads
description: A block for running coding agents side by side, with a sidebar of threads that lists those waiting for you first, approvals, questions, and plans to answer, a composer that queues or steers messages, diffs with commit and pull request buttons, a terminal, automations that start on a schedule or an event, and several remote devices.
documentType: reference
tags: [component, ai, agent, threads, coding, block]
component:
  name: agent-threads
  package: "@cyclone-ui/agent-threads"
  stories:
    - title: Blocks/AgentThreads
      file: components/agent-threads/src/AgentThreads.stories.tsx
---

# Agent Threads

`AgentThreads` is a workspace for coding agents such as Claude Code, Codex, Cursor, and OpenCode. A sidebar lists the threads in sections, and the open thread shows its turns above a composer. The diff and an interactive terminal open in panels beside and under it.

It is the user interface only. It doesn't start agents, run commands, or change your data: you pass the threads, and its callbacks reach your server.

`AgentThreads` fills its container, which must have a height. On small screens a menu button opens the sidebar over the thread, and the diff covers it.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add agent-threads
pnpm install
```

- **Files:** `AgentThreads.tsx`, `Automations.tsx`, `Changes.tsx`, `CompletionTextarea.tsx`, `Composer.tsx`, `Devices.tsx`, `NewThread.tsx`, `Requests.tsx`, `Sidebar.tsx`, `TerminalPanel.tsx`, `ThreadMenu.tsx`, `Transcript.tsx`, `parts.tsx`, `types.ts`, and `utils.ts`. The CLI writes them to `<path>/agent-threads/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Agent Approval](./agent-approval.md), [Alert](./alert.md), [Alert Dialog](./alert-dialog.md), [Attachment](./attachment.md), [Body Text](./body-text.md), [Button](./button.md), [Chat](./chat.md), [Code Block](./code-block.md), [Container](./container.md), [Context](./context.md), [Context Menu](./context-menu.md), Copy Button, [Empty](./empty.md), [Field](./field.md), [Form](./form.md), [Icons](../icons/index.md), [Input](./input.md), [Modal](./modal.md), [Model Selector](./model-selector.md), [Navigation Sidebar](./navigation-sidebar.md), [Prompt Input](./prompt-input.md), [Prompt Message](./prompt-message.md), [Reorder](./reorder.md), [Scroll View](./scroll-view.md), [Search Input](./search-input.md), [Select](./select.md), [Switch](./switch.md), [Tag](./tag.md), [Terminal](./terminal.md), [Text Area](./text-area.md), [Time Picker](./time-picker.md), and [Trace](./trace.md), with the components that they use.
- **Adds to `package.json`:** `@tamagui/core`, `@tamagui/helpers-tamagui`, and `@tamagui/use-controllable-state`.

## Import

```tsx
import { AgentThreads } from "@cyclone-ui/agent-threads"
import type {
  AgentThread,
  AgentThreadsAgent,
  AgentThreadsProject
} from "@cyclone-ui/agent-threads"
```

## Usage

Pass the threads, and the agents and projects a new one can use. Update `threads` from the callbacks: the component keeps only what is on screen, such as the open thread, the panels, and text that isn't sent yet.

```tsx
const agents: AgentThreadsAgent[] = [
  {
    id: "claude-code",
    models: [{ id: "claude-opus-5-6", name: "Opus 5.6" }],
    efforts: [
      { id: "medium", name: "Medium" },
      { id: "high", name: "High" }
    ]
  },
  { id: "codex", models: [{ id: "gpt-5", name: "GPT-5" }] }
]

;<View height={860}>
  <AgentThreads
    threads={threads}
    agents={agents}
    projects={[{ id: "app", name: "app", path: "~/code/app", git: true }]}
    onCreateThread={draft => api.createThread(draft)}
    onSend={(thread, message, delivery) =>
      api.send(thread.id, message, delivery)
    }
    onStop={thread => api.stop(thread.id)}
    onApprovalDecision={(thread, request, approved) =>
      api.decide(thread.id, request.id, approved)
    }
  />
</View>
```

A control shows only when its callback is set, so leave out what your server can't do. When a callback's promise rejects, the error's message shows above the composer.

### Sections

Each thread is in one section, the first that fits:

| Section   | Threads                                                                  |
| --------- | ------------------------------------------------------------------------ |
| Archived  | `archived`                                                               |
| Needs you | A pending approval, a question, or a plan. Also when snoozed or settled. |
| Snoozed   | `snoozedUntil` is in the future                                          |
| Settled   | `settled`                                                                |
| Pinned    | `pinned`                                                                 |
| Working   | `status` is `working`                                                    |
| Active    | The rest                                                                 |

Needs you is listed first, then Pinned, Active, Working, Snoozed, Settled, and Archived. The last three are folded, but search finds their threads.

### Who answered

The agent's part of a turn starts with its icon, the assistant's name, and the time the reply was done, such as "Claude · 3:42 PM", with the date in front when it isn't today. The name comes from the model: "Claude" for all of Anthropic's models, "ChatGPT" for OpenAI's, "DeepSeek", "Gemini", "Grok", "Cursor", and so on, whichever agent runs them. A model that doesn't tell, such as `auto`, goes by its agent. `getAssistantName` returns the same name.

A turn uses the thread's `settings`. If a thread can move to another agent or model, keep the ones each turn ran with in its `settings`, so that older replies keep their name.

### Replies that aren't text

Pass `responseText` with a `response` that isn't a string. Its Copy button then sits in one row with Fork, so don't add your own to the reply. Text you render yourself brings its own color: for Markdown, use `<MarkdownPreview color="emphasis" />` from [Markdown Editor](./markdown-editor.md) to match the replies that are strings.

### Questions and plans

Questions and plans are cards that fold, like an approval's. The first one that waits starts open, and the rest start folded: approvals come first, then questions, then the plan.

A question lists its `options` as rows, each with its `description` under it, above a box for any other answer. One row can be picked, or several with `multiple`, and a typed answer is sent along with them.

### Sending while the agent works

`onSend` says how to deliver a message. `start` begins a turn. While `status` is `working`, Enter or the send button sends `queue`, which waits for the turn to end, and Ctrl+Enter sends `steer`, which joins it.

While the agent works, "Thinking..." with a loader shows under the turn. With `onStop`, the send button stops the turn while the composer is empty, and sends again once something is typed or attached. Queued messages show under the thinking line, and with `onQueuedSteer`, pressing the text centered under one steers it into the current turn. Only agents that support steering offer it: Claude Code, Codex, and agents with `canSteer`.

With `onQueuedEdit`, a queued message is edited in its place: Enter or Save saves it, and Escape or Cancel doesn't. If it is sent in the meantime, the changed text goes to the composer. Without `onQueuedEdit`, editing removes the message with `onQueuedRemove`, and puts its text and files back in the composer.

### Commands and files

With `onComplete`, the composers complete words on the web. A message that starts with `/` or `$` completes a command or a skill, and a word that starts with `@` completes a file. The arrow keys move through the menu, Enter or Tab picks, and Escape closes it.

```tsx
<AgentThreads
  onComplete={({ trigger, query, agent, projectId }) =>
    trigger === "@"
      ? api.findFiles(projectId, query)
      : api.findCommands(agent, trigger, query)
  }
/>
```

Return the options without their trigger, the best match first. The first 50 show. A list that arrives after more was typed is dropped, and a failed one shows no menu.

### Drafts and settings

Text that isn't sent stays with its thread. With a `storageKey`, it is also saved in `localStorage`, so it survives a reload. Attached files aren't saved.

A new thread starts with the agent, model, effort and permissions of the last one, which `storageKey` saves too. Plan mode always starts off. This also keeps Full access, so leave `storageKey` out if each visit should start supervised.

### Changes and Git

The Changes panel shows `git.changes`, the whole branch, or the `changes` of one turn. Each file takes a unified diff in `patch`. Commit needs `git.uncommitted` and a message, Push needs `git.unpushed`, and Create PR turns into a link once `git.pullRequest` is set. The commit message can have several lines. The buttons follow [Action Buttons](./button.md): Commit at the end of the row, or first when they don't fit and stack.

The files that the thread's turns changed are listed on top of the composer. Pick one to open the Changes panel at its diff, or press Review to open all of them. The counts come from `git.changes`, without the files that no turn changed. Without `git.changes` they add up the turns' `changes`, and a file opens at the latest turn that changed it. The list starts folded on phones.

To send the diffs of older turns only when they are needed, leave out their `changes` and set `hasChanges`. The panel calls `onLoadChanges` when it shows such a turn, and waits for the turn to get its `changes`. If that fails, it offers to try again.

### Rewind and fork

Rewind asks whether to go back in the chat only, or to restore the files too, then calls `onRewind` with `{ files }`. The message returns to the composer with its files. Files that aren't data URLs are fetched again, so their server must allow it. Fork copies a thread up to a turn: return the new thread's id from `onFork` to open it.

Three more actions are optional. `onRetry` shows Retry under each message and reply, and `onEdit` shows Edit under each message, which opens the message for editing in its place and calls `onEdit` with the new text on Save. Both are hidden while the agent works. `onFeedback` shows Good response and Bad response under each reply; store what it's called with in the turn's `feedback`.

### Terminal

`onTerminalInput` receives each line with its newline, or `\x03` for Ctrl+C. Add commands and their output to the thread's `terminal`; one without an `exitCode` is running, and gets the next line. The up and down arrows go through earlier commands.

It works line by line, so full-screen programs such as `vim` need a terminal emulator.

### The agent's own interface

Pass `renderTerminal` to show the interface that the agent has in a terminal, such as Claude Code's. The header then switches between Chat and Terminal, and the node you return takes the place of the transcript, above the composer. It is mounted only while it shows. Bring the terminal emulator yourself, such as [xterm.js](https://xtermjs.org) on the web. Return `null` for a thread that has none.

### Devices

One block can cover several devices. Pass `devices` and give each project a `deviceId`, or a thread its own `deviceId` when it has no project or runs elsewhere. With more than one device:

- Each thread shows its device in the sidebar, the header, and the terminal. The search finds threads by it, too.
- A new thread and an automation pick a device first, and then a project on it. `onCreateThread` and `onAutomationSave` get the `deviceId`. A project without one is offered on every device.

A thread on a device that isn't `online` can be read, but not answered, until the device connects.

**Devices** in the sidebar's footer lists them. Its **Add a device** button shows with either of these callbacks:

- `onAddDevice` sets up a device over SSH. It gets the `target` the user typed, such as `build@10.0.0.7`, and an optional `name`. Resolve once the device is in `devices`; until then the form shows that it is working. A rejected promise shows its message and keeps the form. Nothing can answer a password prompt, so SSH has to sign in with a key. Check `target` on your server, and pass it to `ssh` as an argument after `--`, never through a shell.
- `onPairDevice` lets a device that you can't reach join by itself. Return a one-time code, or an object with the `command` to run on the device and when it expires. The dialog says so when a new device appears in `devices`.

```tsx
<AgentThreads
  devices={devices}
  onAddDevice={({ target, name }) => api.addServer(target, name)}
  onPairDevice={async () => {
    const { code, expiresAt } = await api.pair()

    return { code, expiresAt, command: `mindctl relay join ${origin} ${code}` }
  }}
/>
```

Each device can have an options menu:

- `onDeviceRename` adds **Rename**, which edits the name in place.
- `onDeviceRemove` adds **Remove** to devices with `relay` or `ssh`, and asks first. The other devices aren't remote, so they stay.

### Automations

`automations` adds a page of prompts that start a thread by themselves. The `trigger` of each says when:

- `{ type: "schedule", repeat, time, weekday }` runs every hour, every day, on weekdays, or every week.
- `{ type: "event", event, value, withinHours, sources }` runs when something happens, such as when enough usage is left.

`automationEvents` lists the events to pick from, and what each needs. An event with a `value` starts once that passes a limit the user sets. With `withinHours`, it can wait for the last hours before the value resets, to use what would be lost. `sources` are what it can be watched on, such as accounts; one with a `deviceId` is only offered on that device. An event with none of these just happens:

```tsx
<AgentThreads
  automations={automations}
  onAutomationSave={automation => api.saveAutomation(automation)}
  automationEvents={[
    {
      id: "usage-remaining",
      name: "Subscription usage left",
      value: {
        comparison: "above",
        unit: "%",
        defaultValue: 75,
        min: 0,
        max: 99
      },
      withinHours: 12,
      sources: [{ id: "work", name: "Work", deviceId: "laptop" }]
    },
    {
      id: "spend",
      name: "API spend this month",
      value: { comparison: "below", unit: "$", defaultValue: 100 }
    },
    { id: "check-failed", name: "A check fails on a pull request" }
  ]}
/>
```

Your server watches for the events and starts the threads, so the page can be closed. Set an automation's `note` to say what the latest check found, such as "62% is left". Without `automationEvents`, automations only run on schedules.

With `onAutomationsReorder`, the user can drag the automations into another order, or move them with the arrow keys. It gets the `id`s in the new order: save it, and pass `automations` back in it. When several could start at once, start the first one first.

With `onAutomationCheck`, the form of an automation that starts on an event has a **Check now** button. It gets the automation as the form has it, saved or not, and returns what that would do now. Don't save or start anything:

```tsx
<AgentThreads
  automations={automations}
  onAutomationsReorder={ids => api.orderAutomations(ids)}
  onAutomationCheck={async automation => {
    const accounts = await api.checkUsage(automation)

    return {
      checks: accounts.map(({ name, left, ready }) => ({
        name,
        passed: ready,
        reason: `${left}% is left`
      })),
      starts: accounts
        .filter(({ ready }) => ready)
        .map(({ name }) => `${automation.name} (${name})`)
    }
  }}
/>
```

The result goes away once the form changes. A rejected promise shows its message in its place.

### Your own buttons and menu options

`headerToggles` adds icon buttons to the open thread's header, and `menuOptions` adds options to a thread's menu, in the sidebar and the header. Both are called with the thread, so they can differ per thread. Any icon works, such as one from `@cyclone-ui/icons`:

```tsx
<AgentThreads
  threads={threads}
  agents={agents}
  headerToggles={thread => [
    {
      id: "preview",
      label: "Preview",
      icon: <Eye />,
      pressed: previewOpen,
      onPress: () => setPreviewOpen(!previewOpen)
    }
  ]}
  menuOptions={thread => [
    {
      id: "favorite",
      label: "Add to favorites",
      icon: <Star />,
      onSelect: () => addFavorite(thread.id)
    }
  ]}
/>
```

Keep `pressed` in your state, or leave it out for a button that isn't a toggle. As with the other callbacks, a rejected promise shows its message above the composer.

`sidebarButtons` adds buttons to the sidebar's footer, after Automations and Devices. The footer also shows when these are the only buttons in it:

```tsx
<AgentThreads
  sidebarButtons={[
    {
      id: "settings",
      label: "Settings",
      icon: <Settings />,
      onPress: openSettings
    }
  ]}
/>
```

A thread's menu button shows over the end of its row while the row is hovered, the button has focus, or its menu is open. Touch screens always show it, beside the text.

### Resizing

Drag the edge of the sidebar, the Changes panel, or the terminal to resize it, or focus the edge and use the arrow keys, Home, and End. A panel that closes comes back at its size until the block unmounts. The open thread keeps at least 460 px beside the panels. Native has no handles, and phones show only the terminal's.

### Full screen

By default the block draws a border and rounded corners. Set `fullScreen` when it is the whole page, in a container as tall as the screen:

```tsx
<View height="100dvh">
  <AgentThreads fullScreen threads={threads} agents={agents} />
</View>
```

`fullScreen` also takes a media query key, such as `"max-sm"`, to drop them only under that query. It is applied in CSS, so server-rendered HTML already matches on phones. The `FullScreen`, `ResponsiveFullScreen` and `ResponsiveFullScreenMobile` stories show it.

### On a phone

Inside a [Mobile Page](./mobile-page.md), the headers of the open thread and of the automations are the page's header: they take its `floating` color and start with its Back button, then the agent's icon. Give the block `flex={1}`, as it shares the page's height with the safe areas. The `InMobilePage` story shows it.

## Accessibility

- The sidebar is a navigation landmark, and the open thread has `aria-current="page"`. Each row's name includes its agent, project, branch, device, and state.
- State is always written out, not only shown as a color.
- The terminal's output is a log, so screen readers announce new lines.
- Errors are announced as alerts.
- The completions are a listbox: focus stays in the text box, and `aria-activedescendant` names the active option.
- Delete, rewind, and removing a device ask first.
- Automations move with the arrow keys on their handle, or with up and down buttons on touch screens. The result of Check now is announced.
- Each panel's edge is a focusable `separator` ("Resize sidebar", "Resize changes", "Resize terminal") with its size in `aria-valuenow`.
- A message's actions show while it is hovered or has keyboard focus. The latest finished reply's actions always show, and so do all of them on touch screens.
- The composer's mode button reads "Agent", or "Plan" in plan mode. When its footer doesn't fit on one row, it drops the extra spacing, then the agent's icon, then the mode's text. Next, it puts the model and effort in one menu, hides the context's percentage (the ring stays), and cuts the model and effort short with an ellipsis. On native it goes by the screen's width, and wraps rather than cutting text short.
- Approvals, questions, and plans open and close with an animation. One that closes can't be focused or pressed. With reduced motion, they only fade.

## Examples

The examples are the stories in [`AgentThreads.stories.tsx`](../../../components/agent-threads/src/AgentThreads.stories.tsx).

## Props

`AgentThreads` accepts the `View` props except `children`, and these props:

| Prop                      | Type                                                                                                           | Default  | Description                                                                                                                                                                            |
| ------------------------- | -------------------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `threads`                 | `AgentThread[]`                                                                                                | Required | The threads, in any order.                                                                                                                                                             |
| `agents`                  | `AgentThreadsAgent[]`                                                                                          | Required | The agents a thread can run.                                                                                                                                                           |
| `projects`                | `AgentThreadsProject[]`                                                                                        | None     | The folders threads can work in.                                                                                                                                                       |
| `thread`                  | `string \| null`                                                                                               | None     | The open thread's id, or `null` for the new thread page.                                                                                                                               |
| `defaultThread`           | `string \| null`                                                                                               | None     | The thread open at first when uncontrolled. Defaults to the first in the list.                                                                                                         |
| `onThreadChange`          | `(thread: string \| null) => void`                                                                             | None     | Called with the id of the thread that opens.                                                                                                                                           |
| `onCreateThread`          | `(draft: AgentThreadDraft) => string \| void \| Promise<string \| void>`                                       | None     | Shows New thread. Return the thread's id to open it. A rejected promise keeps the message in the composer.                                                                             |
| `onAddProject`            | `(device?: AgentThreadsDevice) => void`                                                                        | None     | Shows Add project in the new thread's project menu.                                                                                                                                    |
| `onListBranches`          | `(project: AgentThreadsProject) => string[] \| Promise<string[]>`                                              | None     | Shows a menu for the branch a new worktree starts from, and lists the project's branches for it.                                                                                       |
| `onComplete`              | `(request: AgentThreadsCompletionRequest) => AgentThreadsCompletion[] \| Promise<AgentThreadsCompletion[]>`    | None     | Completes commands and files in the composers, on the web.                                                                                                                             |
| `onSend`                  | `(thread: AgentThread, message: AgentThreadMessage, delivery: AgentThreadDelivery) => void \| Promise<void>`   | None     | Shows the composer. A rejected promise keeps the message in it.                                                                                                                        |
| `onStop`                  | `(thread: AgentThread) => void \| Promise<void>`                                                               | None     | Stops the turn in progress.                                                                                                                                                            |
| `onKeepWarm`              | `(thread: AgentThread) => void \| Promise<void>`                                                               | None     | Shows Keep warm in the menu of a thread's `cache`. Send a small message, so the cache doesn't go cold.                                                                                 |
| `onCompact`               | `(thread: AgentThread) => void \| Promise<void>`                                                               | None     | Shows Compact in the menu of a thread's `cache`. Summarize the conversation, to free up its context.                                                                                   |
| `onHandoff`               | `(thread: AgentThread) => void \| Promise<void>`                                                               | None     | Shows Handoff in the menu of a thread's `cache`. Write a summary to continue from in a new thread.                                                                                     |
| `onQueuedSteer`           | `(thread: AgentThread, message: AgentThreadQueuedMessage) => void \| Promise<void>`                            | None     | Sends a queued message into the turn in progress.                                                                                                                                      |
| `onQueuedEdit`            | `(thread: AgentThread, message: AgentThreadQueuedMessage, text: string) => void \| Promise<void>`              | None     | Saves a queued message's new text.                                                                                                                                                     |
| `onQueuedRemove`          | `(thread: AgentThread, message: AgentThreadQueuedMessage) => void \| Promise<void>`                            | None     | Removes a queued message. Without `onQueuedEdit`, also called to edit it in the composer.                                                                                              |
| `onSettingsChange`        | `(thread: AgentThread, settings: AgentThreadSettings) => void \| Promise<void>`                                | None     | Changes a thread's model, effort, permissions or plan mode.                                                                                                                            |
| `onApprovalDecision`      | `(thread: AgentThread, request: AgentApprovalRequest, approved: boolean) => void \| Promise<void>`             | None     | Allows or denies a command or an edit.                                                                                                                                                 |
| `onQuestionAnswer`        | `(thread: AgentThread, question: AgentThreadQuestion, answers: string[]) => void \| Promise<void>`             | None     | Answers a question with the picked options, and any typed answer.                                                                                                                      |
| `onQuestionSkip`          | `(thread: AgentThread, question: AgentThreadQuestion) => void \| Promise<void>`                                | None     | Shows Skip on a question, which goes on without an answer.                                                                                                                             |
| `onPlanDecision`          | `(thread: AgentThread, plan: AgentThreadPlan, approved: boolean) => void \| Promise<void>`                     | None     | Approves or rejects a plan.                                                                                                                                                            |
| `onLoadChanges`           | `(thread: AgentThread, turn: AgentThreadTurn) => void \| Promise<void>`                                        | None     | Loads the `changes` of a turn that has `hasChanges`. Called when the Changes panel shows it.                                                                                           |
| `onCommit`                | `(thread: AgentThread, message: string) => void \| Promise<void>`                                              | None     | Commits the changes.                                                                                                                                                                   |
| `onPush`                  | `(thread: AgentThread) => void \| Promise<void>`                                                               | None     | Pushes the commits.                                                                                                                                                                    |
| `onCreatePullRequest`     | `(thread: AgentThread) => void \| Promise<void>`                                                               | None     | Opens a pull request.                                                                                                                                                                  |
| `onRewind`                | `(thread: AgentThread, turn: AgentThreadTurn, options: { files: boolean }) => void \| Promise<void>`           | None     | Goes back to before `turn`: removes it and those after it from the chat and, with `files`, restores the files too. Its message returns to the composer, with the files attached to it. |
| `onRetry`                 | `(thread: AgentThread, turn: AgentThreadTurn) => void \| Promise<void>`                                        | None     | Shows Retry under each message and reply: asks the agent to answer `turn` again.                                                                                                       |
| `onEdit`                  | `(thread: AgentThread, turn: AgentThreadTurn, prompt: string) => void \| Promise<void>`                        | None     | Shows Edit under each message, which edits it in place. Called with the new text on Save.                                                                                              |
| `onFeedback`              | `(thread: AgentThread, turn: AgentThreadTurn, feedback: "like" \| "dislike" \| null) => void \| Promise<void>` | None     | Shows Good response and Bad response under each reply. Called with `null` when the selected one is pressed again.                                                                      |
| `onFork`                  | `(thread: AgentThread, turn?: AgentThreadTurn) => string \| void \| Promise<string \| void>`                   | None     | Copies a thread up to and including `turn`, or all of it.                                                                                                                              |
| `onPinnedChange`          | `(thread: AgentThread, pinned: boolean) => void \| Promise<void>`                                              | None     | Pins or unpins a thread.                                                                                                                                                               |
| `onSettledChange`         | `(thread: AgentThread, settled: boolean) => void \| Promise<void>`                                             | None     | Settles a thread, or brings it back.                                                                                                                                                   |
| `onSnooze`                | `(thread: AgentThread, until: Date \| null) => void \| Promise<void>`                                          | None     | Snoozes a thread until a time, or wakes it with `null`.                                                                                                                                |
| `onArchivedChange`        | `(thread: AgentThread, archived: boolean) => void \| Promise<void>`                                            | None     | Archives or unarchives a thread.                                                                                                                                                       |
| `onDelete`                | `(thread: AgentThread) => void \| Promise<void>`                                                               | None     | Called once the user confirms.                                                                                                                                                         |
| `onTerminalInput`         | `(thread: AgentThread, data: string) => void \| Promise<void>`                                                 | None     | Shows the terminal. Called with what the user types: a line ending in a newline, for the shell or the running command, or `\x03` for Ctrl+C.                                           |
| `renderTerminal`          | `(thread: AgentThread) => ReactNode`                                                                           | None     | Renders the agent's own interface, which the header's Chat and Terminal switch shows in place of the transcript. Return `null` for a thread without one.                               |
| `headerToggles`           | `(thread: AgentThread) => AgentThreadsHeaderToggle[]`                                                          | None     | Your own icon buttons in the open thread's header, after Terminal and Changes.                                                                                                         |
| `menuOptions`             | `(thread: AgentThread) => AgentThreadsMenuOption[]`                                                            | None     | Your own options in a thread's menu, before Delete.                                                                                                                                    |
| `sidebarButtons`          | `AgentThreadsSidebarButton[]`                                                                                  | None     | Your own buttons in the sidebar's footer, after Automations and Devices.                                                                                                               |
| `onTranscribe`            | `(audio: Blob) => string \| Promise<string>`                                                                   | None     | Shows a microphone button in the composers, and turns the recorded speech into text.                                                                                                   |
| `automations`             | `AgentThreadAutomation[]`                                                                                      | None     | The prompts that start threads by themselves. Shows Automations in the sidebar.                                                                                                        |
| `automationEvents`        | `AgentThreadsAutomationEvent[]`                                                                                | None     | What can start an automation besides a schedule.                                                                                                                                       |
| `automationTemplates`     | `AgentThreadAutomationTemplate[]`                                                                              | None     | Automations to start a new one from: each has a `name`, `prompt` and `trigger`.                                                                                                        |
| `onAutomationSave`        | `(automation: Omit<AgentThreadAutomation, "id"> & { id?: string }) => void \| Promise<void>`                   | None     | Adds an automation (without an `id`), or saves a changed one.                                                                                                                          |
| `onAutomationsReorder`    | `(ids: string[]) => void \| Promise<void>`                                                                     | None     | Lets the user reorder the automations. Called with their `id`s in the new order.                                                                                                       |
| `onAutomationCheck`       | `(automation: AgentThreadAutomationDraft) => AgentThreadAutomationPreview \| Promise<AgentThreadAutomationPreview>`| None     | Shows Check now for an automation that starts on an event.                                                                                                                             |
| `onAutomationRun`         | `(automation: AgentThreadAutomation) => void \| Promise<void>`                                                 | None     | Runs an automation now, whatever starts it.                                                                                                                                            |
| `onAutomationDelete`      | `(automation: AgentThreadAutomation) => void \| Promise<void>`                                                 | None     | Deletes an automation, once the user confirms.                                                                                                                                         |
| `devices`                 | `AgentThreadsDevice[]`                                                                                         | None     | The machines threads run on. Shows Devices in the sidebar.                                                                                                                             |
| `onDeviceConnectedChange` | `(device: AgentThreadsDevice, connected: boolean) => void \| Promise<void>`                                    | None     | Connects or disconnects a device that uses the relay.                                                                                                                                  |
| `onDeviceRename`          | `(device: AgentThreadsDevice, name: string) => void \| Promise<void>`                                          | None     | Shows Rename in each device's menu.                                                                                                                                                    |
| `onDeviceRemove`          | `(device: AgentThreadsDevice) => void \| Promise<void>`                                                        | None     | Shows Remove in the menu of each device with `relay` or `ssh`, and asks first.                                                                                                         |
| `onAddDevice`             | `(device: { target: string; name?: string }) => void \| Promise<void>`                                         | None     | Shows Add a device, which sets one up over SSH.                                                                                                                                        |
| `onPairDevice`            | `() => string \| AgentThreadsPairing \| Promise<string \| AgentThreadsPairing>`                                | None     | Shows Add a device, which lets one join with a one-time code or command.                                                                                                               |
| `storageKey`              | `string`                                                                                                       | None     | The `localStorage` key that unsent text and the last settings are saved under. Without it, they are lost on a reload.                                                                  |
| `fullScreen`              | `boolean \| MediaQueryKey`                                                                                     | `false`  | Fills the page edge to edge: drops the border and rounded corners. A media query key, such as `"max-md"`, does so only under that query.                                               |

### AgentThreadsAgent

| Prop          | Type                                                                  | Default  | Description                                                                                                                         |
| ------------- | --------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `id`          | `"claude-code" \| "codex" \| "cursor" \| "opencode" \| (string & {})` | Required | `claude-code`, `codex`, `cursor` and `opencode` come with a name and an icon, and the first two can be steered. Other ids work too. |
| `name`        | `string`                                                              | None     | Defaults to the known agent's name, then the `id`.                                                                                  |
| `icon`        | `ReactNode`                                                           | None     | Defaults to the known agent's logo, in its brand color.                                                                             |
| `models`      | `AgentThreadsOption[]`                                                | Required | Its models.                                                                                                                         |
| `efforts`     | `AgentThreadsOption[]`                                                | None     | The effort levels it offers. Without any, the effort menu is hidden.                                                                |
| `permissions` | `AgentThreadsPermission[]`                                            | None     | The permission modes it supports. Defaults to all of them.                                                                          |
| `canSteer`    | `boolean`                                                             | None     | Whether a message can join the turn in progress.                                                                                    |

### AgentThreadSettings

| Prop         | Type                     | Default  | Description                                                            |
| ------------ | ------------------------ | -------- | ---------------------------------------------------------------------- |
| `agent`      | `string`                 | Required | The agent's `id`.                                                      |
| `model`      | `string`                 | Required | The model's `id`.                                                      |
| `effort`     | `string`                 | None     | The effort's `id`. Without one, the agent uses its default.            |
| `permission` | `AgentThreadsPermission` | Required | What it may do without asking.                                         |
| `plan`       | `boolean`                | Required | Plan mode: the agent proposes a plan, and waits before changing files. |

### AgentThreadsHeaderToggle

| Prop      | Type                          | Default  | Description                                                     |
| --------- | ----------------------------- | -------- | --------------------------------------------------------------- |
| `id`      | `string`                      | Required | A unique id.                                                    |
| `label`   | `string`                      | Required | Its accessible name and tooltip.                                |
| `icon`    | `ReactNode`                   | Required | The icon, sized and colored like the others.                    |
| `pressed` | `boolean`                     | None     | Whether it is on. Leave unset for a button that isn't a toggle. |
| `onPress` | `() => void \| Promise<void>` | Required | Called when it is pressed.                                      |

### AgentThreadsMenuOption

| Prop       | Type                          | Default  | Description                                  |
| ---------- | ----------------------------- | -------- | -------------------------------------------- |
| `id`       | `string`                      | Required | A unique id.                                 |
| `label`    | `string`                      | Required | The option's text.                           |
| `icon`     | `ReactNode`                   | None     | The icon, sized and colored like the others. |
| `danger`   | `boolean`                     | None     | Shows it in the danger color, like Delete.   |
| `onSelect` | `() => void \| Promise<void>` | Required | Called when it is picked.                    |

### AgentThreadsSidebarButton

| Prop      | Type                          | Default  | Description                                  |
| --------- | ----------------------------- | -------- | -------------------------------------------- |
| `id`      | `string`                      | Required | A unique id.                                 |
| `label`   | `string`                      | Required | The button's text.                           |
| `icon`    | `ReactNode`                   | None     | The icon, sized and colored like the others. |
| `onPress` | `() => void \| Promise<void>` | Required | Called when it is pressed.                   |

### AgentThreadsProject

| Prop       | Type      | Default  | Description                                                          |
| ---------- | --------- | -------- | -------------------------------------------------------------------- |
| `id`       | `string`  | Required | A unique id.                                                         |
| `name`     | `string`  | Required | The name shown.                                                      |
| `path`     | `string`  | None     | The folder's path, shown under its name.                             |
| `deviceId` | `string`  | None     | The `id` of the device it is on.                                     |
| `git`      | `boolean` | None     | Whether threads can have their own worktree: it is a Git repository. |

### AgentThreadsDevice

| Prop     | Type                                    | Default  | Description                                                         |
| -------- | --------------------------------------- | -------- | ------------------------------------------------------------------- |
| `id`     | `string`                                | Required | A unique id.                                                        |
| `name`   | `string`                                | Required | The name shown.                                                     |
| `status` | `"online" \| "connecting" \| "offline"` | Required | Its state.                                                          |
| `relay`  | `boolean`                               | None     | Whether it is reached through the remote relay instead of directly. |
| `ssh`    | `string`                                | None     | Where SSH connects to, shown under its name.                        |

### AgentThreadsPairing

| Prop        | Type               | Default  | Description                                                        |
| ----------- | ------------------ | -------- | ------------------------------------------------------------------ |
| `code`      | `string`           | Required | A one-time code to enter on the other device.                      |
| `command`   | `string`           | None     | The command to run on the other device, shown instead of the code. |
| `expiresAt` | `AgentThreadsDate` | None     | Until when it works.                                               |

### AgentThread

| Prop           | Type                                                                             | Default  | Description                                                                                                                                      |
| -------------- | -------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`           | `string`                                                                         | Required | A unique id.                                                                                                                                     |
| `title`        | `string`                                                                         | Required | The title.                                                                                                                                       |
| `projectId`    | `string`                                                                         | None     | The project's `id`. Without one, the thread has no folder.                                                                                       |
| `deviceId`     | `string`                                                                         | None     | The `id` of the device it runs on. Defaults to its project's.                                                                                    |
| `settings`     | `AgentThreadSettings`                                                            | Required | How its agent runs.                                                                                                                              |
| `status`       | `"idle" \| "working" \| "done" \| "failed"`                                      | Required | `working` from a message until the end of its turn, also while the agent waits for an answer. `done` and `failed` stay until the thread is read. |
| `updatedAt`    | `AgentThreadsDate`                                                               | Required | When it last changed.                                                                                                                            |
| `worktree`     | `boolean`                                                                        | None     | Whether it has its own Git worktree.                                                                                                             |
| `git`          | `AgentThreadGit`                                                                 | None     | The state of its branch.                                                                                                                         |
| `turns`        | `AgentThreadTurn[]`                                                              | Required | The turns, oldest first.                                                                                                                         |
| `approvals`    | `AgentApprovalRequest[]`                                                         | None     | Commands and edits the agent asks to make. Pending ones wait for you.                                                                            |
| `questions`    | `AgentThreadQuestion[]`                                                          | None     | Questions that wait for an answer.                                                                                                               |
| `plan`         | `AgentThreadPlan`                                                                | None     | A plan that waits for a review.                                                                                                                  |
| `context`      | `{ usedTokens: number; maxTokens: number; usage?: ContextUsage; cost?: number }` | None     | How much of the model's context window the thread uses, shown in the composer.                                                                   |
| `cache`        | `{ expiresAt?: AgentThreadsDate; rewarmCost?: number }`                          | None     | When the prompt cache goes cold, and what a message costs after that, shown beside `context`. See [Prompt cache](./context.md#prompt-cache).     |
| `queue`        | `AgentThreadQueuedMessage[]`                                                     | None     | Messages that wait for the turn in progress to end.                                                                                              |
| `terminal`     | `AgentThreadCommand[]`                                                           | None     | The commands run in its terminal.                                                                                                                |
| `pinned`       | `boolean`                                                                        | None     | Whether it is pinned.                                                                                                                            |
| `settled`      | `boolean`                                                                        | None     | Finished: out of the way, but still searchable.                                                                                                  |
| `snoozedUntil` | `AgentThreadsDate`                                                               | None     | Hidden until this time, or until the agent needs an answer.                                                                                      |
| `archived`     | `boolean`                                                                        | None     | Whether it is archived.                                                                                                                          |

### AgentThreadTurn

| Prop           | Type                          | Default  | Description                                                                                                                                         |
| -------------- | ----------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`           | `string`                      | Required | A unique id.                                                                                                                                        |
| `prompt`       | `string`                      | Required | The person's message.                                                                                                                               |
| `files`        | `PromptInputFile[]`           | None     | The attached files.                                                                                                                                 |
| `sentAt`       | `AgentThreadsDate`            | Required | When it was sent.                                                                                                                                   |
| `activity`     | `ReactNode`                   | None     | What the agent did, such as `Tool`, `Terminal`, `Reasoning` or `Subagent` lines. It shows while the agent works, then folds under "Worked for 20s". |
| `duration`     | `number`                      | None     | How long the turn took, in milliseconds, once it is done.                                                                                           |
| `settings`     | `{ agent, model }`            | None     | The agent and model that answered it, for the name and icon above the reply. Defaults to the thread's `settings`.                                   |
| `response`     | `ReactNode`                   | None     | The agent's reply. A string is shown as text that keeps its line breaks.                                                                            |
| `responseText` | `string`                      | None     | The reply as plain text or Markdown, for its Copy button. Pass it when `response` isn't a string.                                                   |
| `feedback`     | `"like" \| "dislike" \| null` | None     | The selected feedback toggle under the reply, with `onFeedback`. Leave it out to let the toggles keep their own state.                              |
| `changes`      | `AgentThreadFileChange[]`     | None     | The files the turn changed.                                                                                                                         |
| `hasChanges`   | `boolean`                     | None     | Whether it changed files that aren't in `changes` yet.                                                                                              |

### AgentThreadFileChange

| Prop           | Type                                              | Default  | Description                                                  |
| -------------- | ------------------------------------------------- | -------- | ------------------------------------------------------------ |
| `path`         | `string`                                          | Required | The path.                                                    |
| `previousPath` | `string`                                          | None     | The path before a rename.                                    |
| `status`       | `"added" \| "modified" \| "deleted" \| "renamed"` | None     | Defaults to `modified`.                                      |
| `additions`    | `number`                                          | Required | How many lines were added.                                   |
| `deletions`    | `number`                                          | Required | How many lines were removed.                                 |
| `patch`        | `string`                                          | None     | The file's unified diff. Without one, the file doesn't open. |

### AgentThreadQuestion

| Prop       | Type                                        | Default  | Description                            |
| ---------- | ------------------------------------------- | -------- | -------------------------------------- |
| `id`       | `string`                                    | Required | A unique id.                           |
| `question` | `string`                                    | Required | The question.                          |
| `options`  | `{ label: string; description?: string }[]` | None     | The options to pick.                   |
| `multiple` | `boolean`                                   | None     | Whether several options can be picked. |

### AgentThreadPlan

| Prop      | Type        | Default  | Description                                    |
| --------- | ----------- | -------- | ---------------------------------------------- |
| `id`      | `string`    | Required | A unique id.                                   |
| `title`   | `string`    | Required | The title.                                     |
| `steps`   | `string[]`  | Required | The steps, in order.                           |
| `details` | `ReactNode` | None     | More about it, such as risks, under the steps. |

### AgentThreadQueuedMessage

| Prop    | Type                | Default  | Description         |
| ------- | ------------------- | -------- | ------------------- |
| `id`    | `string`            | Required | A unique id.        |
| `text`  | `string`            | Required | The text.           |
| `files` | `PromptInputFile[]` | None     | The attached files. |

### AgentThreadGit

| Prop          | Type                              | Default  | Description                                                        |
| ------------- | --------------------------------- | -------- | ------------------------------------------------------------------ |
| `branch`      | `string`                          | Required | The current branch.                                                |
| `base`        | `string`                          | None     | The branch it is compared to, and a pull request would merge into. |
| `changes`     | `AgentThreadFileChange[]`         | None     | Every change against `base`, which the Changes panel opens with.   |
| `uncommitted` | `boolean`                         | None     | Whether there is something to commit.                              |
| `unpushed`    | `number`                          | None     | How many commits there are to push.                                |
| `pullRequest` | `{ number: number; url: string }` | None     | The branch's open pull request.                                    |

### AgentThreadCommand

| Prop       | Type     | Default  | Description                                                 |
| ---------- | -------- | -------- | ----------------------------------------------------------- |
| `id`       | `string` | Required | A unique id.                                                |
| `command`  | `string` | Required | The command.                                                |
| `output`   | `string` | Required | Its output so far.                                          |
| `exitCode` | `number` | None     | The exit code. While there is none, the command is running. |

### AgentThreadAutomation

| Prop        | Type                  | Default  | Description                                                                      |
| ----------- | --------------------- | -------- | -------------------------------------------------------------------------------- |
| `id`        | `string`              | Required | A unique id.                                                                     |
| `name`      | `string`              | Required | The name shown.                                                                  |
| `prompt`    | `string`              | Required | The prompt.                                                                      |
| `projectId` | `string`              | None     | The project's `id`.                                                              |
| `deviceId`  | `string`              | None     | The `id` of the device it runs on. Defaults to its project's.                    |
| `settings`  | `AgentThreadSettings` | Required | How its agent runs.                                                              |
| `trigger`   | `AgentThreadTrigger`  | Required | What starts it: an `AgentThreadScheduleTrigger` or an `AgentThreadEventTrigger`. |
| `enabled`   | `boolean`             | Required | Whether it runs by itself.                                                       |
| `nextRunAt` | `AgentThreadsDate`    | None     | When it runs next, or for an event, when it is checked next.                     |
| `note`      | `string`              | None     | A line about its latest check or run, such as why it didn't start.               |

`AgentThreadAutomationDraft` is the same, but its `id` is optional: a new automation has none.

### AgentThreadAutomationPreview

| Prop     | Type                                                     | Default  | Description                                                                                         |
| -------- | -------------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------- |
| `checks` | `{ name: string; passed?: boolean; reason?: string }[]` | None     | What was checked, each with a unique `name`. Leave `passed` unset if the result isn't known.        |
| `starts` | `string[]`                                               | Required | The threads it would start, the first one first. Empty if it wouldn't start.                        |

### AgentThreadScheduleTrigger

| Prop      | Type                                            | Default  | Description                                               |
| --------- | ----------------------------------------------- | -------- | --------------------------------------------------------- |
| `type`    | `"schedule"`                                    | Required | Runs again and again, at a time.                          |
| `repeat`  | `"hourly" \| "daily" \| "weekdays" \| "weekly"` | Required | `weekly` runs on `weekday`.                               |
| `time`    | `string`                                        | None     | When it runs, as `HH:mm`. Not used by `hourly`.           |
| `weekday` | `number`                                        | None     | The day a `weekly` automation runs, from 0 (Sunday) to 6. |

### AgentThreadEventTrigger

| Prop          | Type       | Default  | Description                                                            |
| ------------- | ---------- | -------- | ---------------------------------------------------------------------- |
| `type`        | `"event"`  | Required | Runs when something happens.                                           |
| `event`       | `string`   | Required | The `id` of one of the `automationEvents`.                             |
| `value`       | `number`   | None     | The value that starts it, for an event that has a `value`.             |
| `withinHours` | `number`   | None     | Starts it only in the last hours before the value resets.              |
| `sources`     | `string[]` | None     | The `id`s of the event's `sources` to watch. Without any, all of them. |

### AgentThreadsAutomationEvent

| Prop          | Type                                                                                                   | Default  | Description                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------ | -------- | ----------------------------------------------------------------------------------- |
| `id`          | `string`                                                                                               | Required | A unique id.                                                                        |
| `name`        | `string`                                                                                               | Required | The name shown, such as "Usage left".                                               |
| `description` | `string`                                                                                               | None     | A short line about it.                                                              |
| `value`       | `{ comparison: "above" \| "below"; unit?: string; defaultValue?: number; min?: number; max?: number }` | None     | The value it watches, and on which side of the limit it starts.                     |
| `withinHours` | `number`                                                                                               | None     | For a value that resets: the hours before that in which a new automation may start. |
| `sources`     | `(AgentThreadsOption & { deviceId?: string })[]`                                                       | None     | What it can be watched on, such as accounts.                                        |

### AgentThreadsCompletionRequest

| Prop        | Type                | Default  | Description                                               |
| ----------- | ------------------- | -------- | --------------------------------------------------------- |
| `trigger`   | `"/" \| "$" \| "@"` | Required | What the word starts with.                                |
| `query`     | `string`            | Required | What is typed after the trigger so far.                   |
| `agent`     | `string`            | Required | The `id` of the agent that gets the message.              |
| `projectId` | `string`            | None     | The project's `id`.                                       |
| `thread`    | `AgentThread`       | None     | The thread. Without one, the message starts a new thread. |

### AgentThreadsCompletion

| Prop          | Type     | Default  | Description                                                    |
| ------------- | -------- | -------- | -------------------------------------------------------------- |
| `value`       | `string` | Required | What goes after the trigger, such as `review` or `src/app.ts`. |
| `description` | `string` | None     | A short line under it, such as what the command does.          |

### AgentThreadDraft

| Prop        | Type                  | Default  | Description                                                                     |
| ----------- | --------------------- | -------- | ------------------------------------------------------------------------------- |
| `projectId` | `string`              | None     | The project's `id`.                                                             |
| `deviceId`  | `string`              | None     | The `id` of the device to run on, if there are any `devices`.                   |
| `worktree`  | `boolean`             | Required | Whether to create a Git worktree for it.                                        |
| `base`      | `string`              | None     | The branch the worktree starts from. Without one, the project's current branch. |
| `settings`  | `AgentThreadSettings` | Required | How its agent runs.                                                             |
| `message`   | `AgentThreadMessage`  | Required | The first message.                                                              |

`approvals` takes the requests of [Agent Approval](./agent-approval.md). `permission` is `supervised` (asks before commands and file changes), `auto-accept-edits` (asks before commands), `auto` (the agent's own review approves routine actions), or `full-access` (never asks).

## Related

- [Agent Approval](./agent-approval.md)
- [Agent Approval List](./agent-approval-list.md)
- [Chat](./chat.md)
- [Chat Client](./chat-client.md)
- [Mobile Page](./mobile-page.md)
- [Prompt Input](./prompt-input.md)
- [Terminal](./terminal.md)

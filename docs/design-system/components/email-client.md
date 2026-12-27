---
title: Email Client
description: Reference for the EmailClient block, a port of the UI of Cloudflare's Agentic Inbox, with folders, a conversation list, threads, a compose form with a rich text editor, mailboxes, settings, and an AI agent panel with an MCP tab.
documentType: reference
tags: [component, block, email, ai, agent]
component:
  name: email-client
  package: "@cyclone-ui/email-client"
  stories:
    - title: Blocks/EmailClient
      file: components/email-client/src/EmailClient.stories.tsx
---

# Email Client

`EmailClient` is an email client block, ported from the UI of Cloudflare's [Agentic Inbox](https://github.com/cloudflare/agentic-inbox) onto Cyclone UI components. It has a sidebar of folders, a header with search, a list of conversations beside the open thread or compose form, a mailbox's settings, a page of mailboxes, and an AI agent panel with an MCP tab.

The block is presentational. It holds only view state, such as which messages of a thread are open, and calls your handlers for everything else (opening a folder, sending, starring, moving). Wire the handlers to your mail API. `EmailClient` is web-first: the email body uses the browser's `iframe`, and the compose form's editor is the [Rich Text Editor](./rich-text-editor.md), built on Tiptap.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add email-client
pnpm install
```

- **Files:** `EmailClient.tsx`, `Agent.tsx`, `Compose.tsx`, `EmailBody.tsx`, `List.tsx`, `Mailboxes.tsx`, `parts.tsx`, `Settings.tsx`, `Thread.tsx`, `types.ts`, and `utils.ts`. The CLI writes them to `<path>/email-client/`.
- **Also copies:** the components it builds on, such as [Navigation Sidebar](./navigation-sidebar.md), [Chat](./chat.md), [Prompt Message](./prompt-message.md), [Prompt Input](./prompt-input.md), [Rich Text Editor](./rich-text-editor.md), [Trace](./trace.md), [Modal](./modal.md), [Alert Dialog](./alert-dialog.md), [Context Menu](./context-menu.md), [Attachment](./attachment.md) (with its [File Viewer Dialog](./file-viewer-dialog.md)), [Form](./form.md), [Field](./field.md), [Input](./input.md), [Select](./select.md), [Text Area](./text-area.md), [Toggle](./toggle.md), [Toggle Group](./toggle-group.md), [Tooltip](./tooltip.md), [Pagination](./pagination.md), [Avatar](./avatar.md) and [Skeleton](./skeleton.md).
- **Adds to `package.json`:** `@tamagui/core`, `dompurify`, and the packages of the copied components.

## Import

```tsx
import { EmailClient, getComposeValues } from "@cyclone-ui/email-client"
```

## Usage

```tsx
<EmailClient>
  <EmailClient.Sidebar
    mailbox={{ name: "Dana Mireles", email: "dana@northwind.example" }}
    folders={folders}
    folder={folder}
    onFolderChange={setFolder}
    onCompose={() => setCompose(getComposeValues("new"))}
    onCreateFolder={name => api.createFolder(name)}
    onBack={() => navigate("/")}
  />
  <EmailClient.Main>
    <EmailClient.Header
      onSearch={setQuery}
      agentOpen={agentOpen}
      onAgentOpenChange={setAgentOpen}
      onSettings={() => navigate("settings")}
    />
    <EmailClient.SplitView
      panel={
        compose ? (
          <EmailClient.Compose
            initialValues={compose}
            onSend={values => api.send(values)}
            onSaveDraft={values => api.saveDraft(values)}
            onDiscard={() => setCompose(null)}
          />
        ) : email ? (
          <EmailClient.Thread
            email={email}
            messages={thread}
            self="dana@northwind.example"
            folders={folders}
            onClose={() => setEmail(null)}
            onReply={original =>
              setCompose(getComposeValues("reply", original, self))
            }
            onToggleStar={original =>
              api.update(original.id, { starred: !original.starred })
            }
            onMove={(original, target) => api.move(original.id, target)}
            onDelete={original => api.remove(original.id)}
          />
        ) : null
      }>
      <EmailClient.List
        folder={folder}
        emails={conversations}
        totalCount={total}
        pageIndex={page}
        onPageChange={setPage}
        selectedId={email?.id}
        onSelect={setEmail}
        onToggleStar={toggleStar}
        onToggleRead={toggleRead}
        onDelete={remove}
        onRefresh={refetch}
      />
    </EmailClient.SplitView>
  </EmailClient.Main>
  {agentOpen ? (
    <EmailClient.Agent
      messages={messages}
      status={status}
      onSend={text => sendMessage({ text })}
      onStop={stop}
      onClear={() => setMessages([])}
      mcpUrl="https://inbox.example.com/mcp"
    />
  ) : null}
</EmailClient>
```

`EmailClient.Agent` takes AI SDK `UIMessage`s as they are: text parts show as messages, and `tool-<name>` (or `dynamic-tool`) parts show as lines that tick once their `state` is `output-available`.

## Anatomy

```tsx
<EmailClient>
  <EmailClient.Sidebar />
  <EmailClient.Main>
    <EmailClient.Header />
    <EmailClient.SplitView panel={<EmailClient.Thread /> /* or <EmailClient.Compose /> */}>
      <EmailClient.List /> {/* or <EmailClient.SearchResults /> */}
    </EmailClient.SplitView>
    {/* or <EmailClient.Settings /> */}
  </EmailClient.Main>
  <EmailClient.Agent />
</EmailClient>

<EmailClient.Mailboxes />
```

| Part                        | Renders                                                             | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EmailClient`               | A Tamagui `View` row that fills its container                       | The frame. It holds the sidebar's open state for small screens and the resized panels' widths.                                                                                                                                                                                                                                                                                                                                               |
| `EmailClient.Sidebar`       | A [`NavigationSidebar`](./navigation-sidebar.md) in a 256 px column | A full-width Mailboxes back item, the mailbox's name and address, Compose, the system folders (Inbox, Sent, Drafts, Outbox, Archive, Trash) with unread counts (Drafts and Outbox show their totals; Outbox holds sent emails pending delivery), and custom folders with a New folder dialog. On small screens it opens over the page from the header's menu button.                                                                         |
| `EmailClient.Main`          | A Tamagui `View` column                                             | The column beside the sidebar, at least 540 px wide.                                                                                                                                                                                                                                                                                                                                                                                         |
| `EmailClient.Header`        | A `<header>` row                                                    | A menu button on small screens, the search box (its magnifier and Enter submit; its clear button clears), its children (custom actions), and the agent and settings toggles.                                                                                                                                                                                                                                                                 |
| `EmailClient.HeaderAction`  | A ghost icon [`Button`](./button.md) with a tooltip                 | A custom header button: pass it to `Header` (or `Mailboxes`) as a child. Its `label` is the tooltip and accessible name, and its child is the icon. In React Server Components, import `EmailClientHeaderAction` instead, because `EmailClient.HeaderAction` is undefined on the server. |
| `EmailClient.SplitView`     | A Tamagui `View` row                                                | The list beside `panel`. With a panel, the list narrows to 380 px, the panel keeps at least 300 px, and on small screens only the panel shows.                                                                                                                                                                                                                                                                                               |
| `EmailClient.List`          | A header bar, a `ScrollView` list and a pager                       | A folder's conversations: participants, message count, draft, needs-reply, attachment, pin and star markers, date, subject and snippet, with read, pin, star and delete buttons on hover or focus. It shows placeholders while loading and an empty state per system folder.                                                                                                                                                                 |
| `EmailClient.SearchResults` | Like `List`                                                         | Search results, with the matched words highlighted and each email's folder.                                                                                                                                                                                                                                                                                                                                                                  |
| `EmailClient.Thread`        | A toolbar, a subject bar and a `ScrollView`                         | The open email or conversation: reply, reply all, forward, star, mark read, move to folder, view source, delete and close (send and edit in Drafts). Messages show newest first, the newest open. Drafts have Send, Edit and Discard buttons. Attachments are [`Attachment`](./attachment.md) chips: pressing one opens it in a `FileViewerDialog`, and one with a `url` has a download button.                                              |
| `EmailClient.Compose`       | A panel or a [`Modal`](./modal.md) with a `Form`                    | To (a [`MultiInput`](./multi-input.md) of recipient pills, with CC and BCC in a collapsible), Subject, a Template field with `templates`, a rich text editor (or the picked template's preview), Discard, and a Send [`DropdownButton`](./dropdown-button.md) whose menu has Save as Draft and Schedule Send. Schedule Send checks the form, then opens a dialog with Date and Time pickers; its Schedule calls `onSend` with `scheduledAt`. |
| `EmailClient.Body`          | A sandboxed `iframe`                                                | An email's HTML, sanitized. An email that sets no colors of its own takes the theme's `floating` background and `emphasis` text; one that does keeps a light sheet. See [Security](#security).                                                                                                                                                                                                                                               |
| `EmailClient.Editor`        | The [Rich Text Editor](./rich-text-editor.md)                       | A block menu (paragraph, headings, quote and lists), bold, italic, strikethrough, code and link toggles, undo and redo, over the message, with word and character counts below. In `Compose` it is named "Message".                                                                                                                                                                                                                          |
| `EmailClient.Agent`         | An `<aside>` 380 px column, hidden below the `lg` breakpoint        | The email agent's chat ([`Chat`](./chat.md), [`PromptMessage`](./prompt-message.md), [`Trace`](./trace.md) and [`PromptInput`](./prompt-input.md)) and, with `mcpUrl`, Agent and MCP tabs; the MCP tab shows the server URL and its tools.                                                                                                                                                                                                   |
| `EmailClient.Settings`      | A `ScrollView` with a `Form`                                        | The display name, the address (read only) and the agent's system prompt, with a Default / Custom `ToggleGroup` (Default clears it), then any custom fields passed as children.                                                                                                                                                                                                                                                               |
| `EmailClient.Mailboxes`     | A page                                                              | The mailboxes to open, with a New Mailbox dialog (address on one of `domains`, display name) and a delete confirmation.                                                                                                                                                                                                                                                                                                                      |

### Resizing

Drag the edge of the sidebar, the list (beside an open email) or the agent panel to resize it, or focus the edge and use the arrow keys. The client keeps the widths, so a panel that closes comes back at its width. Each has a range, and the main column and the open email keep a minimum width, so a panel stops growing where they would get narrower; in a narrow window the panels shrink toward their minimums first.

| Panel       | Starts at | Range        |
| ----------- | --------- | ------------ |
| Sidebar     | 256 px    | 200 – 400 px |
| List        | 380 px    | 240 – 640 px |
| Agent panel | 380 px    | 280 – 640 px |

The minimums fit all four side by side at 1024 px, where the agent panel appears. `EMAIL_CLIENT_PANEL_WIDTHS` holds these values.

### Recipients

The To field holds one pill per recipient. Commas and semicolons split a typed or pasted list, and an address left in the text box is added when focus leaves it, so Send never drops it. `onSend` still gets `to` as a comma-separated string.

Give `Compose` your `contacts` (`{ name, email, avatar?, details? }`) and To suggests them as the user types part of a name or address, with each one's avatar, name and address. A contact who is already a recipient isn't suggested again. A recipient that is a contact's address, picked or typed in full (or `Name <address>`, as a reply fills in), shows the contact's [`Avatar`](./avatar.md) in its pill. Hovering, focusing or pressing that avatar opens a card with the contact's address and their `details`.

```tsx
<EmailClient.Compose
  contacts={[
    {
      name: "Priya Raman",
      email: "priya@vendorco.example",
      details: { description: "Account manager at VendorCo." }
    }
  ]}
  onSend={send}
/>
```

### Templates

Give `Compose` pre-configured emails, such as [React Email](https://react.email) templates, and it shows a Template field under Subject. A picked template adds a field for each of its parameters and takes the editor's place: its HTML, rendered from the fields, shows as a preview in `EmailClient.Body`. Send renders it again from the submitted values and passes that HTML as `body`, with the template's id as `template` and its props as `templateProps`. "None" brings the editor back with the message as it was, and each template keeps its fields' values while another is picked. The client doesn't depend on React Email: each template's `render` returns its HTML, in the browser or from a server.

A template's `schema` describes its props as a [Standard JSON Schema](https://standardschema.dev/json-schema), such as a Zod 4.2+ or ArkType schema (or Valibot through `toStandardJsonSchema`). Compose reads its input JSON Schema and adds a field per property:

| Property                           | Field                                       | Prop              |
| ---------------------------------- | ------------------------------------------- | ----------------- |
| `string`                           | A text input (`email` or `url` by `format`) | The text          |
| `number`, `integer`                | A number input                              | A number          |
| `boolean`                          | A Yes / No select                           | `true` or `false` |
| `enum`                             | A select of the values                      | The value         |
| Objects, arrays and `anyOf` unions | None                                        | Left out          |

The label is the property's `title` (or its name, as "Workspace url" for `workspaceUrl`), `description` shows under the field, `required` properties are required, and `default`s fill the fields. Empty fields are left out of the props. The preview waits until the required fields are filled, so `render` always gets them.

```tsx
import { render } from "react-email"
import { z } from "zod"

const welcomeSchema = z.object({
  name: z.string().meta({ title: "Recipient name" }),
  workspaceUrl: z.url().default("https://example.com")
})

const templates: EmailClientTemplate[] = [
  {
    id: "welcome",
    label: "Welcome",
    schema: welcomeSchema,
    render: (props: z.input<typeof welcomeSchema>) =>
      render(<WelcomeEmail {...props} />)
  }
]

<EmailClient.Compose templates={templates} onSend={values => send(values)} />
```

`getTemplateFields` and `getTemplateProps` are exported for building the same fields elsewhere.

The parts are also exported by name (`EmailClientSidebar`, `List`, `Thread`, `Compose`, `Agent`, `AgentChat`, `McpPanel`, `Settings`, `Mailboxes`, `EmailBody`, …), with helpers: `getComposeValues` (recipients, `Re:`/`Fwd:` subject and an escaped quote for a reply, reply all or forward), `formatListDate`, `formatParticipants`, `getSnippetText`, `splitHighlights` and `getSourceHeaders`.

## Examples

The examples are the stories in [`EmailClient.stories.tsx`](../../../components/email-client/src/EmailClient.stories.tsx). Most render the whole client wired to in-memory sample data.

| Stories                      | What they show                                                                                                                                                                    |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Base`                       | The inbox beside the agent. The play opens a conversation, stars it and replies.                                                                                                  |
| `TopographicChrome`          | The chrome over one `TopographicBackground`.                                                                                                                                      |
| `MailboxesTopographicChrome` | The mailboxes page on the same `TopographicBackground`.                                                                                                                           |
| `CustomChromeColor`          | `chromeColor="elevated"`.                                                                                                                                                         |
| `ResizePanels`               | The play resizes the sidebar, list and agent panel with keys and a drag.                                                                                                          |
| `DraftReply`                 | A thread with a draft reply, which the play sends.                                                                                                                                |
| `DeleteConfirmation`         | The play deletes an email from the list: Cancel keeps it, Delete moves it to the trash.                                                                                           |
| `Search`                     | Results for "renewal", highlighted, with folder labels.                                                                                                                           |
| `EmptyFolder`                | The Trash empty state.                                                                                                                                                            |
| `Settings`                   | The settings view with a custom Signature field. The play chooses Custom, writes a prompt, chooses Default, then saves a signature and reopens Settings to check it.              |
| `Mailboxes`                  | The mailboxes page. The play creates and deletes a mailbox.                                                                                                                       |
| `Folders`                    | The play creates a folder and moves an email into it.                                                                                                                             |
| `Attachments`                | The play opens an image attachment in the preview dialog.                                                                                                                         |
| `Agent`                      | The play asks the agent a question, waits for the reply and opens the MCP tab.                                                                                                    |
| `Mobile`                     | The sidebar overlay and the full-screen thread on a phone.                                                                                                                        |
| `ComposeModal`               | The compose form as a modal. Send checks the required fields.                                                                                                                     |
| `ComposeContacts`            | A reply with `contacts`: To suggests Marcus Chen by name, his pill's avatar opens his card on hover, a typed list splits on commas, and the address left in the text box is sent. |
| `ComposeTemplate`            | The play fills in templates' fields, checks their previews and sends one with its props.                                                                                          |
| `Loading`                    | The list and thread placeholders.                                                                                                                                                 |
| `Editor`                     | The rich text editor on its own.                                                                                                                                                  |
| `SanitizedBody`              | An email with a script and an `onerror` handler, shown without them.                                                                                                              |
| `HeaderActions`              | A Notifications `EmailClient.HeaderAction` in the header. The play presses it.                                                                                                    |
| `Framed`                     | Without `fullScreen`, which the other stories pass as they fill the viewport: the client's border and rounded corners inside a page.                                              |
| `FramedMailboxes`            | The mailboxes page without `fullScreen`.                                                                                                                                          |
| `MailboxesHeaderActions`     | A Notifications `EmailClient.HeaderAction` beside New Mailbox. The play presses it. |
| `ResponsiveFullScreen`       | The mailboxes page with `fullScreen="max-sm"` on a wide screen. The play checks the border is still drawn. |
| `ResponsiveFullScreenMobile` | `fullScreen="max-sm"` on a phone. The play checks the border is gone. |
| `InMobilePage` | Inside a [Mobile Page](./mobile-page.md) on a phone. The play presses Search, searches, and closes the search box, which brings the Back button and the Inbox back. |

## Props

Every part also accepts the props of a Tamagui `View` (`Settings` and `Mailboxes` of their frame).

### `EmailClient`

| Prop               | Type        | Default    | Description                                                                                                                                                                                                                             |
| ------------------ | ----------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `chromeColor`      | `string`    | `"sunken"` | The color of the chrome around the panes: the sidebar, the header, the list's page bar, the compose footer, and the agent panel's tabs and prompt footer. A color token or a CSS color.                                                 |
| `chromeBackground` | `ReactNode` | -          | Drawn behind the chrome, over `chromeColor`, such as a [`<TopographicBackground />`](./topographic-background.md) or an SVG. It fills the client, so one pattern runs through every chrome region; the panes (`canvas`) cover the rest. |
| `fullScreen`       | `boolean \| MediaQueryKey` | `false`    | Fills the page edge to edge, without the border and rounded corners the client (and `EmailClient.Mailboxes`, which takes it too) draws by default. A media query key, such as `"max-sm"`, does so only under that query, in CSS, so server-rendered HTML already matches. |

### `EmailClient.Sidebar`

| Prop             | Type                                      | Default | Description                                                                 |
| ---------------- | ----------------------------------------- | ------- | --------------------------------------------------------------------------- |
| `mailbox`        | `{ name: string; email: string }`         | -       | Required. Shown at the top.                                                 |
| `folders`        | `EmailClientFolder[]`                     | `[]`    | Unread counts of the system folders, and the custom folders (any other id). |
| `folder`         | `string`                                  | -       | The open folder's id.                                                       |
| `onFolderChange` | `(folder: string) => void`                | -       | Called when a folder is chosen.                                             |
| `onCompose`      | `() => void`                              | -       | Shows the Compose button.                                                   |
| `onBack`         | `() => void`                              | -       | Shows the Mailboxes back button.                                            |
| `onCreateFolder` | `(name: string) => void \| Promise<void>` | -       | Shows the New folder button and dialog.                                     |

### `EmailClient.Header`

| Prop                | Type                      | Default | Description                                                                    |
| ------------------- | ------------------------- | ------- | ------------------------------------------------------------------------------ |
| `defaultQuery`      | `string`                  | `""`    | The search box's starting text.                                                |
| `onSearch`          | `(query: string) => void` | -       | Shows the search box. Called on submit, and with `""` when the box is cleared. |
| `agentOpen`         | `boolean`                 | `false` | Presses the agent button.                                                      |
| `onAgentOpenChange` | `(open: boolean) => void` | -       | Shows the agent button (on large screens).                                     |
| `settingsActive`    | `boolean`                 | `false` | Presses the settings button.                                                   |
| `onSettings`        | `() => void`              | -       | Shows the settings button.                                                     |
| `children`          | `ReactNode`               | -       | Custom actions, such as `EmailClient.HeaderAction`s, before the agent button.  |
| `onBack`            | `() => void`              | -       | Shows a Back button first. Inside a [Mobile Page](./mobile-page.md) it defaults to the page's `onBack`. |

On a phone (`max-md`) the search box is a Search button among the actions. Pressing it opens the box over the bar, with a Close search button that also ends the search.

Inside a [Mobile Page](./mobile-page.md) the header takes the page's `floating` color and shows its Back button first. `EmailClient.Mailboxes`, and an `EmailClient.Thread` or `EmailClient.Compose` used on its own (outside an `EmailClient`), do the same with their bars.

### `EmailClient.List` and `EmailClient.SearchResults`

| Prop                                                  | Type                                                | Default           | Description                                                                                                                 |
| ----------------------------------------------------- | --------------------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `emails` / `results`                                  | `EmailClientEmail[]`                                | -                 | Required. One row per email or conversation (`threadCount`, `threadUnreadCount`, `participants`, `needsReply`, `hasDraft`). |
| `folder`                                              | `string`                                            | `"inbox"`         | `List` only. Picks the title and the empty state.                                                                           |
| `title`                                               | `string`                                            | The folder's name | `List` only.                                                                                                                |
| `query`                                               | `string`                                            | -                 | `SearchResults` only. Required. Its free-text words are highlighted.                                                        |
| `selectedId`                                          | `string \| null`                                    | -                 | Highlights the open email.                                                                                                  |
| `onSelect`                                            | `(email) => void`                                   | -                 | Called when a row is opened.                                                                                                |
| `onToggleStar`, `onToggleRead`, `onDelete`            | `(email) => void`                                   | -                 | `List` only. Show the star, mark read and delete buttons. Delete asks to confirm.                                           |
| `onRefresh` / `refreshing`                            | `() => void` / `boolean`                            | -                 | `List` only. A refresh button, spinning while `refreshing`.                                                                 |
| `onCompose`                                           | `() => void`                                        | -                 | `List` only. Compose in the inbox, sent and drafts empty states.                                                            |
| `loading`                                             | `boolean`                                           | `false`           | Shows placeholders while there are no emails.                                                                               |
| `onBack`                                              | `() => void`                                        | -                 | `SearchResults` only. A back button.                                                                                        |
| `totalCount`, `pageIndex`, `pageSize`, `onPageChange` | `number`, `number`, `number`, `(pageIndex) => void` | `pageSize` 25     | Page buttons and "Showing 1–25 of N" when there is more than one page.                                                      |

### `EmailClient.Thread`

| Prop                                                                                                              | Type                               | Default   | Description                                                                                         |
| ----------------------------------------------------------------------------------------------------------------- | ---------------------------------- | --------- | --------------------------------------------------------------------------------------------------- |
| `email`                                                                                                           | `EmailClientEmail \| null`         | -         | The open email. Placeholders show until it is set.                                                  |
| `messages`                                                                                                        | `EmailClientEmail[]`               | `[email]` | The conversation, in any order. Emails in the `draft` folder are drafts.                            |
| `self`                                                                                                            | `string`                           | -         | The mailbox's address. Its messages read "You", and replies go to the last email from someone else. |
| `draftFolder`                                                                                                     | `boolean`                          | `false`   | The toolbar sends or edits the draft instead of replying.                                           |
| `folders`                                                                                                         | `EmailClientFolder[]`              | `[]`      | The Move to folder menu's folders.                                                                  |
| `onReply`, `onReplyAll`, `onForward`, `onToggleStar`, `onToggleRead`, `onDelete`, `onEditDraft`, `onDiscardDraft` | `(email) => void`                  | -         | Show their buttons. Delete and Discard ask to confirm.                                              |
| `onMove`                                                                                                          | `(email, folder: string) => void`  | -         | Shows the Move to folder menu.                                                                      |
| `onSendDraft`                                                                                                     | `(draft) => void \| Promise<void>` | -         | Shows Send on drafts. "Sending..." shows until the promise settles.                                 |
| `onClose`                                                                                                         | `() => void`                       | -         | Close (or Back on small screens).                                                                   |

### `EmailClient.Compose`

| Prop            | Type                                           | Default     | Description                                                                                                                                             |
| --------------- | ---------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onSend`        | `(values) => void \| Promise<void>`            | -           | Required. "Sending..." shows until the promise settles. A rejection's message shows above the form.                                                     |
| `onSaveDraft`   | `(values) => void \| Promise<void>`            | -           | Adds Save as Draft to the Send button's menu.                                                                                                           |
| `onDiscard`     | `() => void`                                   | -           | Discard (after a confirmation), the close button and closing the modal.                                                                                 |
| `initialValues` | `Partial<EmailClientComposeValues>`            | -           | `to`, `cc`, `bcc`, `subject`, `body` (HTML), `template` and `templateProps`, such as from `getComposeValues`. Read on mount: set a `key` to start over. |
| `contacts`      | `EmailClientContact[]`                         | -           | People To suggests by name or address. A contact's recipient pill shows their avatar, which opens a card about them. See [Recipients](#recipients).     |
| `templates`     | `EmailClientTemplate[]`                        | -           | Shows a Template field. A picked one adds its `schema`'s fields and replaces the editor with its preview. See [Templates](#templates).                  |
| `mode`          | `"new" \| "reply" \| "reply-all" \| "forward"` | `"new"`     | Picks the title.                                                                                                                                        |
| `title`         | `string`                                       | From `mode` | Such as "Edit Draft".                                                                                                                                   |
| `children`      | `ReactNode`                                    | -           | Shown over the form, under the title's bar, such as a notice or your own attachments. |
| `variant`       | `"panel" \| "modal"`                           | `"panel"`   | `modal` shows the form in a `Modal` while `open`.                                                                                                       |

### `EmailClient.Agent`

| Prop                  | Type                                               | Default                      | Description                                                                  |
| --------------------- | -------------------------------------------------- | ---------------------------- | ---------------------------------------------------------------------------- |
| `messages`            | `EmailClientAgentMessage[]`                        | -                            | Required. AI SDK `UIMessage`s fit.                                           |
| `onSend`              | `(text: string) => void \| Promise<void>`          | -                            | Required.                                                                    |
| `status`              | `"ready" \| "submitted" \| "streaming" \| "error"` | `"ready"`                    | "Thinking..." while `submitted`. Sending is off while a reply is on its way. |
| `onStop`              | `() => void`                                       | -                            | The submit button stops a streaming reply.                                   |
| `onClear`             | `() => void`                                       | -                            | Shows Clear chat, which asks to confirm.                                     |
| `onEditDraft`         | `(message) => void`                                | -                            | "Edit & send in composer" under replies with a `draft_reply` tool call.      |
| `suggestions`         | `string[]`                                         | Three prompts                | Offered before the first message.                                            |
| `mcpUrl` / `mcpTools` | `string` / `EmailClientMcpTool[]`                  | - / `EMAIL_CLIENT_MCP_TOOLS` | Shows the Agent and MCP tabs.                                                |
| `width`               | `number`                                           | `380`                        | The starting width in pixels. Drag the panel's edge to resize it.            |

### `EmailClient.Settings`

| Prop                | Type                                | Default                  | Description                                            |
| ------------------- | ----------------------------------- | ------------------------ | ------------------------------------------------------ |
| `mailbox`           | `EmailClientMailbox`                | -                        | Required.                                              |
| `displayName`       | `string`                            | `mailbox.name`           | The current display name.                              |
| `agentPrompt`       | `string`                            | `""`                     | The current system prompt. Empty means the default.    |
| `promptPlaceholder` | `string`                            | A summary of the default | Shown in the empty prompt box.                         |
| `onSave`            | `(values) => void \| Promise<void>` | -                        | Required. "Saving..." shows until the promise settles. |
| `initialValues`     | `Record<string, unknown>`           | -                        | The starting values of custom fields, by field name.   |
| `children`          | `ReactNode`                         | -                        | Custom fields, shown after the built-in sections.      |

Pass your own `Field`s as children, grouped in `EmailClient.Settings.Card` (`title`, optional `end`) to match the built-in sections. `onSave` receives their values by field name, next to `displayName` and `agentPrompt`:

```tsx
<EmailClient.Settings
  mailbox={mailbox}
  initialValues={{ signature }}
  onSave={({ displayName, agentPrompt, signature }) =>
    save({ displayName, agentPrompt, signature: String(signature ?? "") })
  }>
  <EmailClient.Settings.Card title="Signature">
    <Field name="signature" size="sm">
      <Field.Label>Signature</Field.Label>
      <TextArea rows={4} />
    </Field>
  </EmailClient.Settings.Card>
</EmailClient.Settings>
```

### `EmailClient.Mailboxes`

| Prop               | Type                                         | Default    | Description                                                                                                      |
| ------------------ | -------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------- |
| `mailboxes`        | `EmailClientMailbox[]`                       | -          | Required.                                                                                                        |
| `domains`          | `string[]`                                   | `[]`       | Listed under the title. New mailboxes are created on one of them.                                                |
| `loading`          | `boolean`                                    | `false`    | Shows a spinner.                                                                                                 |
| `onOpen`           | `(mailbox) => void`                          | -          | Called when a mailbox is opened.                                                                                 |
| `onCreate`         | `({ email, name }) => void \| Promise<void>` | -          | Shows New Mailbox. A rejection's message shows in the dialog.                                                    |
| `onDelete`         | `(mailbox) => void \| Promise<void>`         | -          | Shows delete buttons, which ask to confirm.                                                                      |
| `chromeColor`      | `string`                                     | `"sunken"` | The page's color around the list, as in the client.                                                              |
| `chromeBackground` | `ReactNode`                                  | -          | Drawn behind the page, over `chromeColor`, such as a [`<TopographicBackground />`](./topographic-background.md). |
| `children`         | `ReactNode`                                  | -          | Custom actions, such as `EmailClient.HeaderAction`s, beside the title before New Mailbox.                        |

## Security

`EmailClient.Body` treats email HTML as hostile:

- It is sanitized with [DOMPurify](https://github.com/cure53/DOMPurify) in the browser.
- It is shown in an `iframe` whose sandbox leaves out `allow-scripts`, so nothing in it runs even if it gets past the sanitizer. `allow-same-origin` only lets the page measure the email's height.
- A Content Security Policy blocks remote scripts, frames, fonts and stylesheets. Remote images still load.
- Links open in a new tab with `rel="noopener noreferrer"`.

`EmailClient.Editor` is the [Rich Text Editor](./rich-text-editor.md#security): it keeps only the formats it supports from the HTML it is given, and refuses links that would run script. `getComposeValues` escapes the quoted text of replies and forwards.

## Accessibility

- **Landmarks.** The sidebar is a `<nav>` named "Folders", the header a `<header>`, and the agent panel an `<aside>` named "Email agent".
- **Lists.** Rows are list items. Each row's main button opens the email, and the open row has `aria-current`. Its hover actions also show while one of them has keyboard focus.
- **Buttons.** Icon buttons have names and tooltips. Toggles (star, agent, settings) set `aria-pressed`.
- **Threads.** Each message is a group named after its sender. A collapsed message is a button with `aria-expanded="false"`.
- **Toggle groups.** The editor's formats and the Default / Custom prompt choice are `role="group"` [`ToggleGroup`](./toggle-group.md)s of `aria-pressed` toggles.
- **Tabs.** The Agent and MCP tabs are a `tablist` with `aria-selected` and `aria-controls`.
- **Resizing.** Each panel's edge is a focusable `separator` ("Resize sidebar", "Resize list", "Resize agent panel") with `aria-valuenow`, `aria-valuemin` and `aria-valuemax`. The arrow keys resize it 16 px at a time; Home and End take it to its minimum and maximum.
- **Recipients.** To is a `combobox` with a `listbox` of suggestions (arrow keys, Enter and Escape). Each pill has a "Remove" button, and a contact's avatar is a button named after them that opens their card.
- **Dialogs.** The create folder, create mailbox and compose dialogs focus their first field when they open.
- **Confirmations.** Deleting an email or mailbox, discarding a draft or an email being written, and clearing the agent chat ask first, in a `danger` [`AlertDialog`](./alert-dialog.md) with Cancel and the action. On large screens it is about 30% of the screen wide; on smaller ones it spans the screen inside a small margin.

## Related

- [Navigation Sidebar](./navigation-sidebar.md)
- [Chat](./chat.md), [Prompt Message](./prompt-message.md), [Prompt Input](./prompt-input.md) and [Trace](./trace.md)
- [Attachment](./attachment.md) and [File Viewer Dialog](./file-viewer-dialog.md)
- [Form](./form.md)
- [Multi Input](./multi-input.md) and [Avatar](./avatar.md)

## Source

- [`components/email-client/src/EmailClient.tsx`](../../../components/email-client/src/EmailClient.tsx)
- [`components/email-client/src/EmailClient.stories.tsx`](../../../components/email-client/src/EmailClient.stories.tsx) (title: `Blocks/EmailClient`)

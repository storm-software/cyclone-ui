---
title: Rich Text Editor
description: A rich text editor built on Tiptap, with a block menu, format toggles, a link popover, undo and redo, Markdown shortcuts, and live word, character and reading-time counts.
documentType: reference
tags: [component, editor, rich-text, tiptap, block]
component:
  name: rich-text-editor
  package: "@cyclone-ui/rich-text-editor"
  stories:
    - title: Blocks/RichTextEditor
      file: components/rich-text-editor/src/RichTextEditor.stories.tsx
---

# Rich Text Editor

`RichTextEditor` edits a formatted document and reports it as HTML. It is built on [Tiptap](https://tiptap.dev). The toolbar along the top holds:

- a menu that turns the selected blocks into a paragraph, Heading 1, Heading 2, a quote, or a bulleted or numbered list;
- bold, italic, strikethrough, code and link toggles, pressed where the selection has that format;
- undo and redo;
- an optional `status`, such as "Saving…" or "Saved".

The document sits in a centered column (672px at most), under an optional `header` such as a title and byline. The footer counts the words and characters, estimates the reading time, and notes that Markdown shortcuts are on.

`RichTextEditor` is web only: Tiptap edits the browser's DOM. It renders on the client, so server rendering shows the frame and toolbar with an empty page.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add rich-text-editor
pnpm install
```

- **Files:** `RichTextEditor.tsx` and `utils.ts`. The CLI writes them to `<path>/rich-text-editor/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Button](./button.md), [Context Menu](./context-menu.md), [Icons](../icons/index.md), [Input](./input.md), [Popover](./popover.md), [Scroll View](./scroll-view.md), [Toggle](./toggle.md), and [Tooltip](./tooltip.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core`, `@tiptap/extensions`, `@tiptap/pm`, `@tiptap/react`, and `@tiptap/starter-kit`.

## Import

```tsx
import { RichTextEditor } from "@cyclone-ui/rich-text-editor";
```

## Usage

```tsx
const [html, setHtml] = useState(initialHtml);

<RichTextEditor
  height={640}
  value={html}
  onValueChange={setHtml}
  status={saving ? "Saving…" : "Saved"}
/>;
```

The editor is uncontrolled when you pass `defaultValue` instead of `value`. When it is controlled, it shows a new `value` without losing the cursor or the undo history when that value is the HTML it just reported.

Given a height (or `flex`), the page scrolls inside the editor. Without one, as in a form, the editor is at least 320px tall and grows with the document.

Put a title and byline above the text with `header`:

```tsx
<RichTextEditor
  defaultValue={draft}
  header={
    <View gap="lg">
      <InputValue aria-label="Document title" placeholder="Untitled" />
      <BodyText size="xs" fontWeight="normal" color="subtle">
        Draft by Sam Carter
      </BodyText>
    </View>
  }
/>
```

## Formatting

| Format        | Toolbar       | Markdown shortcut    | Keyboard shortcut               |
| ------------- | ------------- | -------------------- | ------------------------------- |
| Heading 1     | Block menu    | `# `                 | `Mod-Alt-1`                     |
| Heading 2     | Block menu    | `## `                | `Mod-Alt-2`                     |
| Quote         | Block menu    | `> `                 | `Mod-Shift-B`                   |
| Bulleted list | Block menu    | `- `, `* ` or `+ `   | `Mod-Shift-8`                   |
| Numbered list | Block menu    | `1. `                | `Mod-Shift-7`                   |
| Bold          | Bold          | `**text**`           | `Mod-B`                         |
| Italic        | Italic        | `*text*` or `_text_` | `Mod-I`                         |
| Strikethrough | Strikethrough | `~~text~~`           | `Mod-Shift-S`                   |
| Code          | Code          | `` `text` ``         | `Mod-E`                         |
| Link          | Link          | None                 | None                            |
| Underline     | None          | None                 | `Mod-U`                         |
| Rule          | None          | `---`                | None                            |
| Line break    | None          | None                 | `Shift-Enter`                   |
| Undo, redo    | Undo, Redo    | None                 | `Mod-Z`, `Mod-Shift-Z`, `Mod-Y` |

`Mod` is `Cmd` on macOS and `Ctrl` elsewhere. The block menu converts every selected block, and it shows the kind of block the selection starts in. Code can't hold other formats, so Bold, Italic and Strikethrough turn off inside it.

The Link toggle opens a popover with the address, filled in when the selection is in a link. Enter or Apply links the selection (or, with nothing selected, inserts the address as a link), and Remove unlinks it. An address without a scheme, such as `example.com`, gets `https://`.

## Output

`onValueChange` receives the document as HTML: `<p>`, `<h1>`, `<h2>`, `<blockquote>`, `<ul>`, `<ol>` and `<li>`, `<strong>`, `<em>`, `<s>`, `<u>`, `<code>`, `<a>`, `<hr>` and `<br>`. It receives `""` once the document holds no text. A document that ends in a heading, list or quote ends with an empty `<p></p>`, so there is always a line to keep writing on.

## Security

The editor reads HTML through its schema, so anything else it is given, such as scripts, styles, attributes (including event handlers) and images, is dropped and never reaches its output. Tables keep only their text, and other headings and code blocks become paragraphs. Links open in a new tab with `rel="noopener noreferrer nofollow"`. The Link popover only accepts `http`, `https`, `mailto` and `tel` addresses, and links that would run script, such as `javascript:` URLs, are refused when they are pasted too.

## Anatomy

| Part         | Renders                                                                                        | Purpose                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Toolbar      | A `toolbar` named "Formatting"                                                                 | Holds the controls below, and the `status`.                                  |
| Block menu   | A [Button](./button.md) showing the block's kind, opening a [Context Menu](./context-menu.md)  | Turns the selection into another kind of block. The current kind is checked. |
| Toggles      | [Toggle](./toggle.md)s named Bold, Italic, Strikethrough, Code, and Link, with tooltips        | Pressed where the selection has the format.                                  |
| Link popover | A [Popover](./popover.md) with a text box named "Link URL", Apply, and Remove                  | Sets or removes the selection's link.                                        |
| Status       | A `status` region at the end of the toolbar                                                    | Announces changes such as "Saving…" and "Saved".                             |
| Page         | A [Scroll View](./scroll-view.md) with the `header` above a `textbox`                          | The document, centered at 672px wide.                                        |
| Footer       | A `<footer>` with the word, character and reading-time counts, and "Markdown shortcuts are on" | Counts the document. Read-only editors leave out the shortcut note.          |

## Accessibility

- The editable text is a multiline `textbox` named by `label` ("Document body" by default), with `aria-placeholder` set to `placeholder`. A read-only editor sets `aria-readonly`.
- The toolbar is named "Formatting". Its toggles are toggle buttons whose pressed state follows the selection, and its icon buttons have names and tooltips.
- Toolbar buttons keep the focus (and the selection) in the text when pressed with a pointer. Choosing a kind of block, or applying, removing or dismissing a link, returns the focus to the text; dismissing the block menu returns it to the menu's button.
- The `status` is a live region, so screen readers announce "Saving…" and "Saved".

## Examples

The examples are the stories in [`RichTextEditor.stories.tsx`](../../../components/rich-text-editor/src/RichTextEditor.stories.tsx).

| Stories             | What they show                                                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Base`              | Design notes with a title, byline and save status. The play function checks the counts, the Bold state in bold text, typing, the save status, and undo. |
| `Formatting`        | Italic, Code (and Bold turning off inside it), and each kind of block from the menu, with the HTML they make.                                           |
| `MarkdownShortcuts` | An empty document: the placeholder, then a heading, a list with bold and code, and a quote typed with Markdown shortcuts.                               |
| `Links`             | Linking a word from the popover, refusing a `javascript:` address, and removing the link.                                                               |
| `Controlled`        | A controlled value: edits keep their undo history, and a new value replaces the document.                                                               |
| `ReadOnly`          | A read-only document with a status. The toolbar is disabled.                                                                                            |
| `FullScreen`        | `fullScreen`: edge to edge, without the outer border and rounded corners.                                                                               |

## Props

`RichTextEditor` accepts the `View` props, such as `height` and `flex`, and adds these props:

| Prop            | Type                      | Default            | Description                                                                                |
| --------------- | ------------------------- | ------------------ | ------------------------------------------------------------------------------------------ |
| `value`         | `string`                  | None               | The document's HTML. Setting it makes the editor controlled.                               |
| `defaultValue`  | `string`                  | `""`               | The HTML when uncontrolled.                                                                |
| `onValueChange` | `(value: string) => void` | None               | Called with the HTML as it is edited, or `""` once the document holds no text.             |
| `label`         | `string`                  | `"Document body"`  | The accessible name of the editable text.                                                  |
| `placeholder`   | `string`                  | `"Start writing…"` | Shown while the document is empty.                                                         |
| `readOnly`      | `boolean`                 | `false`            | Shows the document without letting it be edited, and disables the toolbar.                 |
| `status`        | `ReactNode`               | None               | Shown at the end of the toolbar, such as "Saved". A string is drawn as small, subtle text. |
| `header`        | `ReactNode`               | None               | Shown above the text in the page's column, such as the document's title and byline.        |
| `fullScreen`    | `boolean`                 | `false`            | Fills the page edge to edge, without the outer border and rounded corners.                 |

### Types

| Type                  | Description                                                                                                           |
| --------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `RichTextEditorBlock` | `"paragraph" \| "heading-1" \| "heading-2" \| "quote" \| "bulleted-list" \| "numbered-list"`: the block menu's kinds. |

### Utilities

| Function                   | Description                                                                                                                  |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `getReadingMinutes(words)` | The minutes it takes to read `words` words at 200 words a minute, rounded up.                                                |
| `normalizeUrl(url)`        | The link a typed address makes: `http`, `https`, `mailto` and `tel` are kept, no scheme gets `https://`, others give `null`. |

## Related

- [Markdown Editor](./markdown-editor.md) for editing Markdown source beside its preview.
- [Text Area](./text-area.md) for a plain multiline field in a form.
- [Email Client](./email-client.md), whose compose form uses this editor for the message.

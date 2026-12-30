---
title: Markdown Editor
description: A Markdown editor with Write, Split and Preview views, a live word count, and a preview that renders Markdown with Cyclone UI components.
documentType: reference
tags: [component, markdown, editor, preview, block]
component:
  name: markdown-editor
  package: "@cyclone-ui/markdown-editor"
  stories:
    - title: Blocks/MarkdownEditor
      file: components/markdown-editor/src/MarkdownEditor.stories.tsx
---

# Markdown Editor

`MarkdownEditor` edits a Markdown document. Its header shows the document's `title`, a live word count, and a picker for three views: Write shows the monospace source text box, Preview shows the rendered page, and Split shows both side by side. On small screens, Split stacks the source over the preview.

`MarkdownPreview` is the renderer the editor uses, and you can use it alone to display Markdown. It parses the source with [marked](https://marked.js.org) and draws each part with Cyclone UI components: headings with [Heading Text](./heading-text.md), paragraphs with [Body Text](./body-text.md), inline code with [Inline Code Text](./inline-code-text.md), fenced code with [Code Block](./code-block.md), tables with [Table](./table.md), task list items with a read-only [Checkbox](./checkbox.md), and links with [Link](./link.md). It supports GitHub's tables, task lists, and strikethrough.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add markdown-editor
pnpm install
```

- **Files:** `MarkdownEditor.tsx`, `MarkdownPreview.tsx`, and `utils.ts`. The CLI writes them to `<path>/markdown-editor/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Checkbox](./checkbox.md), [Code Block](./code-block.md), [Divider](./divider.md), [Heading Text](./heading-text.md), [Icons](../icons/index.md), [Inline Code Text](./inline-code-text.md), [Input](./input.md), [Link](./link.md), [Scroll View](./scroll-view.md), [Table](./table.md), [Toggle](./toggle.md), and [Toggle Group](./toggle-group.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core`, `@tamagui/use-controllable-state`, and `marked`.

## Import

```tsx
import { MarkdownEditor, MarkdownPreview } from "@cyclone-ui/markdown-editor"
```

## Usage

```tsx
const [source, setSource] = useState(initialSource)

;<MarkdownEditor
  title="release-notes.md"
  height={640}
  value={source}
  onValueChange={setSource}
/>
```

The editor fills the height you give it, and the source and preview scroll inside it. The source is uncontrolled when you pass `defaultValue` instead of `value`. The view starts at Split; pass `defaultView`, or `view` and `onViewChange` to control it.

To show Markdown without the editor:

```tsx
<MarkdownPreview source={source} />
```

## Anatomy

| Part        | Renders                                                                               | Purpose                                                                 |
| ----------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Header      | A `<header>` with an `<h2>` title, the word count, and "Markdown"                     | Names the document and counts its words.                                |
| View picker | A [Toggle Group](./toggle-group.md) named "View" with Write, Split, and Preview       | Picks the view. One view is always picked.                              |
| Source      | A "Source" label and a `<textarea>` named "Markdown source"                           | The Markdown, in the code font, with spell check off.                   |
| Preview     | A region named "Preview" with a "Preview" label and a [Scroll View](./scroll-view.md) | The rendered page. In Preview view, its text is centered at 672px wide. |

## Security

`MarkdownPreview` never renders raw HTML: it drops the tags and shows the text between them. A link renders only when its URL is relative or uses `http`, `https`, `mailto`, or `tel`, and an image only when its URL is relative, `http`, `https`, or a `data:image/` URL. Other links, such as `javascript:` URLs, render as plain text. Links open in a new tab.

## Accessibility

- The view picker's buttons are toggle buttons in a group named "View", and the picked one is pressed.
- The source text box is named "Markdown source", and the preview is a region named "Preview".
- Headings keep their levels, so `##` renders an `<h2>`, and lists render as `<ul>` or `<ol>`.
- A task list item's checkbox is read-only and named "Done" or "To do".

## Examples

The examples are the stories in [`MarkdownEditor.stories.tsx`](../../../components/markdown-editor/src/MarkdownEditor.stories.tsx).

| Stories    | What they show                                                                                                                                                                                                         |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Base`     | Release notes in Split view. The play function replaces the source, checks the preview and word count, then switches to Write and Preview.                                                                             |
| `Preview`  | The same notes in Preview view.                                                                                                                                                                                        |
| `Syntax`   | Task lists, a table, a fenced code block, links, a line break, raw HTML, a rule, and an image. The play function checks the checkboxes, table, and links, and that the `javascript:` link and the HTML render as text. |
| `Empty`    | No source: the placeholder and "Nothing to preview".                                                                                                                                                                   |
| `ReadOnly` | A read-only source in Write view.                                                                                                                                                                                      |
| `FullScreen` | `fullScreen`: edge to edge, without the outer border and rounded corners.                                                                                                                                              |

## Props

### `MarkdownEditor`

`MarkdownEditor` accepts the `View` props, such as `height` and `flex`, and adds these props:

| Prop            | Type                                 | Default             | Description                                                      |
| --------------- | ------------------------------------ | ------------------- | ---------------------------------------------------------------- |
| `title`         | `ReactNode`                          | None                | The document's name in the header, such as `streaming-meter.md`. |
| `value`         | `string`                             | None                | The Markdown source. Setting it makes the editor controlled.     |
| `defaultValue`  | `string`                             | `""`                | The source when uncontrolled.                                    |
| `onValueChange` | `(value: string) => void`            | None                | Called with the source as it is edited.                          |
| `view`          | `"write" \| "split" \| "preview"`    | None                | The view. Setting it makes the view controlled.                  |
| `defaultView`   | `"write" \| "split" \| "preview"`    | `"split"`           | The view when uncontrolled.                                      |
| `onViewChange`  | `(view: MarkdownEditorView) => void` | None                | Called with the view when another is picked.                     |
| `placeholder`   | `string`                             | `"Write Markdown…"` | Shown in an empty source.                                        |
| `readOnly`      | `boolean`                            | `false`             | Shows the source without letting it be edited.                   |
| `fullScreen`    | `boolean`                            | `false`             | Fills the page edge to edge, without the outer border and rounded corners. |

### `MarkdownPreview`

`MarkdownPreview` accepts the `View` props and adds these:

| Prop     | Type         | Default  | Description                                                |
| -------- | ------------ | -------- | ---------------------------------------------------------- |
| `source` | `string`     | Required | The Markdown to render.                                    |
| `color`  | A text color | `"ink"`  | The text's color, such as `emphasis` for an agent's reply. |

### Utilities

| Function                          | Description                                                                                          |
| --------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `countMarkdownWords(source)`      | The number of words in Markdown source. Syntax such as `#`, `-`, `>` and list numbers doesn't count. |
| `getSafeMarkdownUrl(url, image?)` | The URL when it is safe to follow as a link (or, with `image`, to load as an image), or `undefined`. |

## Related

- [Text Area](./text-area.md) for a plain multiline field in a form.
- [Code Block](./code-block.md) for showing highlighted code.
- [Rich Text Editor](./rich-text-editor.md) for editing formatted text.

# Use Tiptap for rich text editing

- Status: accepted
- Deciders: sullivanpj
- Date: 2026-12-05

Technical Story: Add a `RichTextEditor` component package (modeled on the React Bits Pro "Editor 1" layout) built on Tiptap, and use it in `@cyclone-ui/email-client`.

## Context and Problem Statement

`@cyclone-ui/email-client` shipped its own `RichTextEditor`: a `contentEditable` area driven by the browser's `document.execCommand`, which is deprecated, gives no document model, and leaves the HTML to whatever the browser writes (so it needed DOMPurify, and list commands broke under the global CSS reset). Its own comment noted that it should move to Tiptap once it needed more than basic formatting. A reusable rich text editor with a block menu, mark state that follows the selection, Markdown shortcuts and word counts needed a real editing engine.

## Decision Drivers

- The user asked for the editor to use [Tiptap](https://tiptap.dev/docs/editor/getting-started/overview).
- One editor shared by the design system and the email client, instead of a private one in a block.
- Output limited to known formats, so HTML pasted or loaded into the editor can't carry scripts or event handlers into an email.

## Considered Options

- Tiptap 3 (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extensions`, `@tiptap/pm`) in a new `@cyclone-ui/rich-text-editor` package
- Keep the `contentEditable` + `document.execCommand` editor in `@cyclone-ui/email-client`

## Decision Outcome

Chosen option: "Tiptap 3 in a new `@cyclone-ui/rich-text-editor` package", because it is what the user asked for and its ProseMirror schema, commands and input rules cover the toolbar, selection state, Markdown shortcuts and output filtering that the hand-rolled editor could not.

### Positive Consequences

- The editor's HTML only holds the formats its schema supports; scripts, styles, attributes and `javascript:` links are dropped on input.
- Block conversion, mark state, undo history, Markdown shortcuts and character counts come from Tiptap instead of custom DOM code.
- `@cyclone-ui/email-client` drops its editor and uses the shared package for `Compose` and `EmailClient.Editor`.

### Negative Consequences

- New dependencies in the catalog: Tiptap 3 and ProseMirror, pinned together (`@tiptap/react` requires matching `@tiptap/core` and `@tiptap/pm` versions).
- The editor is web only, and it renders on the client (`immediatelyRender: false`), so server rendering shows an empty page until it mounts.
- The HTML changes shape: `<strong>`/`<em>` instead of `<b>`/`<i>`, list items wrap a `<p>`, and a document ending in a heading, list or quote ends with an empty `<p></p>`.
- `@cyclone-ui/email-client` no longer exports `RichTextEditor`; consumers import it from `@cyclone-ui/rich-text-editor`.
- `useEditorState` (3.35) keeps the snapshot of the editor it mounted with until the next transaction, so the toolbar and footer remount once the editor exists.

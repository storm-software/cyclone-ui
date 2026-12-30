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

import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type { MarkdownEditorProps } from "./MarkdownEditor";
import { MarkdownEditor } from "./MarkdownEditor";
import { MarkdownPreview } from "./MarkdownPreview";

const RELEASE_NOTES = `# Moving search to the new index

Search now reads from a single shared index instead of one per workspace. This note covers what changes for teams and what to check if results look off.

## What changes

- Results show up within **a few seconds** of an edit, not after the hourly sync.
- Archived pages are *still searchable*; only new edits use the new path.
- The \`/v2/search\` endpoint keeps its response shape.

## Rollout

1. Turn the flag on for the design team.
2. Reindex the last 90 days and compare result counts.
3. Enable it for everyone else.

> Counts may differ by a few results while both indexes run side by side.

Questions go to the #search channel.`;

const SYNTAX = `## Launch checklist

- [x] Write the announcement
- [ ] Record the demo
- [ ] ~~Print flyers~~

| Plan | Seats | Price |
| :--- | :---: | ----: |
| Starter | 5 | $0 |
| Team | 25 | $120 |

\`\`\`ts
export const greet = (name: string) => \`Hello, \${name}!\`;
\`\`\`

Read the [guide](https://stormsoftware.com) or [this unsafe link](javascript:alert(1)).
Line one  
line two, with <b>raw HTML</b> shown as text.

---

![Cyclone UI](https://public.storm-cdn.com/cyclone-ui/media/banner-1280x320-dark.gif)`;

const meta: Meta<MarkdownEditorProps> = {
  title: "Blocks/MarkdownEditor",
  component: MarkdownEditor,
  tags: ["autodocs"],
  args: {
    title: "search-index.md",
    defaultValue: RELEASE_NOTES,
    onValueChange: fn(),
    onViewChange: fn()
  },
  decorators: [
    (Story, { args }) =>
      args.fullScreen ? (
        <View height="100vh">
          <Story />
        </View>
      ) : (
        <View
          padding="xl"
          maxWidth={1100}
          width="100%"
          height={640}
          alignSelf="center">
          <Story />
        </View>
      )
  ]
} satisfies Meta<MarkdownEditorProps>;

export default meta;
type Story = StoryObj<MarkdownEditorProps>;

export const Base: Story = {
  args: { flex: 1 },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const source = canvas.getByRole("textbox", { name: "Markdown source" });
    const preview = canvas.getByRole("region", { name: "Preview" });

    await expect(
      within(preview).getByRole("heading", {
        name: "Moving search to the new index"
      })
    ).toBeVisible();
    await expect(canvas.getByText("113 words")).toBeVisible();

    // Edits render in the preview and update the word count.
    await userEvent.clear(source);
    await userEvent.type(source, "## Hello **there**");
    await waitFor(async () =>
      expect(
        within(preview).getByRole("heading", { name: "Hello there" })
      ).toBeVisible()
    );
    await expect(canvas.getByText("2 words")).toBeVisible();
    await expect(args.onValueChange).toHaveBeenLastCalledWith(
      "## Hello **there**"
    );

    // Write hides the preview; Preview hides the source.
    await userEvent.click(canvas.getByRole("button", { name: "Write" }));
    await expect(args.onViewChange).toHaveBeenLastCalledWith("write");
    await expect(canvas.queryByRole("region", { name: "Preview" })).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Preview" }));
    await expect(
      canvas.queryByRole("textbox", { name: "Markdown source" })
    ).toBeNull();
    await expect(
      canvas.getByRole("heading", { name: "Hello there" })
    ).toBeVisible();
  }
};

export const Preview: Story = {
  args: { flex: 1, defaultView: "preview" }
};

export const Syntax: Story = {
  args: { flex: 1, title: "launch.md", defaultValue: SYNTAX },
  play: async ({ canvasElement }) => {
    const preview = within(
      within(canvasElement).getByRole("region", { name: "Preview" })
    );

    await expect(preview.getByRole("checkbox", { name: "Done" })).toBeVisible();
    await expect(
      preview.getAllByRole("checkbox", { name: "To do" })
    ).toHaveLength(2);
    await expect(preview.getByRole("table")).toBeVisible();
    await expect(preview.getByRole("link", { name: "guide" })).toHaveAttribute(
      "href",
      "https://stormsoftware.com"
    );
    // Script URLs render as plain text, and raw HTML as its text.
    await expect(
      preview.queryByRole("link", { name: "this unsafe link" })
    ).toBeNull();
    await expect(preview.getByText(/this unsafe link/)).toBeVisible();
    await expect(preview.getByText(/raw HTML/)).toBeVisible();
    await expect(canvasElement.querySelector("b")).toBeNull();
  }
};

const NAMES = [
  ".agents",
  ".claude",
  ".claude-plugin",
  ".codex-plugin",
  ".cursor",
  ".devenv",
  ".github",
  ".vscode"
];

/** Inline code on neighbouring lines keeps a gap between its boxes. */
export const InlineCode: Story = {
  args: {
    flex: 1,
    maxWidth: 400,
    defaultView: "preview",
    defaultValue: `- **Hidden:** ${NAMES.map(name => `\`${name}\``).join(", ")}`
  },
  play: async ({ canvasElement }) => {
    const boxes = NAMES.flatMap(name => [
      ...within(canvasElement).getByText(name).getClientRects()
    ]);
    const lines = [...new Set(boxes.map(({ top }) => top))].sort(
      (a, b) => a - b
    );
    await expect(lines.length).toBeGreaterThan(1);
    for (const [index, top] of lines.slice(1).entries()) {
      await expect(top - lines[index]!).toBeGreaterThan(boxes[0]!.height);
    }
  }
};

export const Empty: Story = {
  args: { flex: 1, title: undefined, defaultValue: "" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("0 words")).toBeVisible();
    await expect(canvas.getByText("Nothing to preview")).toBeVisible();
    await expect(canvas.getByPlaceholderText("Write Markdown…")).toBeVisible();
  }
};

export const ReadOnly: Story = {
  args: { flex: 1, readOnly: true, defaultView: "write" },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("textbox", { name: "Markdown source" })
    ).toHaveAttribute("readonly");
  }
};

/**
 * `fullScreen`: edge to edge, without the outer border and rounded corners,
 * for a page that is all editor.
 */
export const FullScreen: Story = {
  args: { fullScreen: true, flex: 1 },
  parameters: { layout: "fullscreen" }
};

/** `color` on `MarkdownPreview`: paragraphs as strong as the bold text in them. */
export const PreviewColor: Story = {
  render: () => (
    <MarkdownPreview
      source={"Search is **ready**.\n\n- One item"}
      color="emphasis"
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const color = (text: string | RegExp) =>
      (globalThis as any).getComputedStyle(canvas.getByText(text)).color;

    await expect(color(/Search is/)).toBe(color("ready"));
    await expect(color("One item")).toBe(color("ready"));
  }
};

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

import { BodyText } from "@cyclone-ui/body-text";
import { InputValue } from "@cyclone-ui/input/InputValue";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import { useEffect, useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type { RichTextEditorProps } from "./RichTextEditor";
import { RichTextEditor } from "./RichTextEditor";

const DESIGN_NOTES =
  "<p>The mobile app keeps a local copy of each open project and syncs it when the connection returns. Edits made offline are queued in the order they happened, with the time and the device that made them.</p>" +
  "<p>When two devices change the same field, the later edit wins and the earlier one is kept in the field’s history, so nothing typed is ever lost.</p>" +
  "<p>Sync runs every <strong>thirty seconds</strong> on Wi-Fi and every five minutes on cellular.</p>";

/** A title field and byline, as a document editor shows above the text. */
const DocumentHeader = () => {
  const [title, setTitle] = useState("Offline sync design notes");

  return (
    <View gap="lg">
      <InputValue
        aria-label="Document title"
        placeholder="Untitled"
        value={title}
        onChange={(event: CustomEvent<string>) => setTitle(event.detail)}
        nativePaddingInline="0px"
        fontSize={24}
        lineHeight="30px"
        fontWeight="500"
        color="emphasis"
      />
      <View flexDirection="row" flexWrap="wrap" gap="2xl">
        <BodyText size="xs" fontWeight="normal" color="subtle">
          Draft by Sam Carter
        </BodyText>
        <BodyText size="xs" fontWeight="normal" color="subtle">
          Last edited 4 minutes ago
        </BodyText>
      </View>
    </View>
  );
};

/** "Saving…" after each edit, then "Saved" once edits pause. */
const useSaveStatus = () => {
  const [status, setStatus] = useState("Saved");
  const [edits, setEdits] = useState(0);
  useEffect(() => {
    if (!edits) {
      return;
    }
    const timeout = setTimeout(() => setStatus("Saved"), 800);

    return () => clearTimeout(timeout);
  }, [edits]);

  return [
    status,
    () => {
      setStatus("Saving…");
      setEdits(count => count + 1);
    }
  ] as const;
};

/** The editor beside the HTML it reports, for the play functions. */
const WithHtml = (args: RichTextEditorProps) => {
  const [html, setHtml] = useState(args.defaultValue ?? "");

  return (
    <View flex={1} gap="xl">
      <RichTextEditor
        {...args}
        flex={1}
        onValueChange={value => {
          args.onValueChange?.(value);
          setHtml(value);
        }}
      />
      <BodyText render="pre" size="xs" fontWeight="normal" data-testid="html">
        {html}
      </BodyText>
    </View>
  );
};

/**
 * Selects `text` in the editor, or puts the caret at `offset` within it, as a
 * pointer would: the editor follows the page's selection. (Simulated clicks
 * and arrow keys don't move the selection in editable text.)
 */
const select = async (editor: HTMLElement, text: string, offset?: number) => {
  const walker = editor.ownerDocument.createTreeWalker(
    editor,
    NodeFilter.SHOW_TEXT
  );
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const start = node.textContent!.indexOf(text);
    if (start >= 0) {
      editor.focus();
      const selection = editor.ownerDocument.getSelection()!;
      if (offset === undefined) {
        selection.setBaseAndExtent(node, start, node, start + text.length);
      } else {
        selection.collapse(node, start + offset);
      }
      // The editor reads the selection when the page reports the change.
      await new Promise(resolve => {
        setTimeout(resolve, 50);
      });

      return;
    }
  }
  throw new Error(`"${text}" is not in the editor`);
};

const meta: Meta<RichTextEditorProps> = {
  title: "Blocks/RichTextEditor",
  component: RichTextEditor,
  tags: ["autodocs"],
  args: {
    defaultValue: DESIGN_NOTES,
    onValueChange: fn()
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
          height={680}
          alignSelf="center">
          <Story />
        </View>
      )
  ]
} satisfies Meta<RichTextEditorProps>;

export default meta;
type Story = StoryObj<RichTextEditorProps>;

/** A document with a title, byline and save status. */
export const Base: Story = {
  render: args => {
    const [status, markEdited] = useSaveStatus();

    return (
      <RichTextEditor
        {...args}
        flex={1}
        status={status}
        header={<DocumentHeader />}
        onValueChange={value => {
          args.onValueChange?.(value);
          markEdited();
        }}
      />
    );
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const editor = await canvas.findByRole("textbox", {
      name: "Document body"
    });

    await expect(
      canvas.getByRole("toolbar", { name: "Formatting" })
    ).toBeVisible();
    await expect(canvas.getByText("77 words")).toBeVisible();
    await expect(canvas.getByText("416 characters")).toBeVisible();
    await expect(canvas.getByText("1 min read")).toBeVisible();
    await expect(canvas.getByRole("status")).toHaveTextContent("Saved");
    await expect(canvas.getByRole("button", { name: "Undo" })).toBeDisabled();

    // The text is bold where the caret is.
    await select(editor, "thirty seconds", 3);
    await waitFor(async () =>
      expect(canvas.getByRole("button", { name: "Bold" })).toHaveAttribute(
        "aria-pressed",
        "true"
      )
    );

    // Typing reports the HTML, updates the counts and the save status.
    await select(editor, "ever lost.", "ever lost.".length);
    await userEvent.keyboard(" Really.");
    await expect(canvas.getByRole("status")).toHaveTextContent("Saving…");
    await expect(canvas.getByText("78 words")).toBeVisible();
    await expect(args.onValueChange).toHaveBeenLastCalledWith(
      expect.stringContaining("ever lost. Really.</p>")
    );
    await waitFor(async () =>
      expect(canvas.getByRole("status")).toHaveTextContent("Saved")
    );

    // Undo takes the edit back.
    await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
    await waitFor(async () =>
      expect(canvas.getByText("77 words")).toBeVisible()
    );
    await expect(canvas.getByRole("button", { name: "Redo" })).toBeEnabled();
  }
};

/** Marks and the block menu change the selection. */
export const Formatting: Story = {
  args: { defaultValue: "<p>Ship the beta</p>" },
  render: args => <WithHtml {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    const editor = await canvas.findByRole("textbox", {
      name: "Document body"
    });
    const html = () => canvas.getByTestId("html").textContent;

    await select(editor, "Ship the beta");
    await userEvent.click(canvas.getByRole("button", { name: "Italic" }));
    await waitFor(async () =>
      expect(html()).toBe("<p><em>Ship the beta</em></p>")
    );
    await expect(
      canvas.getByRole("button", { name: "Italic" })
    ).toHaveAttribute("aria-pressed", "true");

    // Code can't hold other marks, so Bold turns off inside it.
    await userEvent.click(canvas.getByRole("button", { name: "Code" }));
    await waitFor(async () =>
      expect(html()).toBe("<p><code>Ship the beta</code></p>")
    );
    await expect(canvas.getByRole("button", { name: "Bold" })).toBeDisabled();
    await userEvent.click(canvas.getByRole("button", { name: "Code" }));

    const pick = async (from: string, to: string) => {
      await userEvent.click(canvas.getByRole("button", { name: from }));
      await userEvent.click(await page.findByRole("button", { name: to }));
      await waitFor(async () =>
        expect(canvas.getByRole("button", { name: to })).toBeVisible()
      );
      // Back to the text, to keep writing.
      await waitFor(async () => expect(editor).toHaveFocus());
    };

    // A paragraph follows a last heading or list, to keep writing after it.
    await pick("Paragraph", "Heading 1");
    await expect(html()).toBe("<h1>Ship the beta</h1><p></p>");

    await pick("Heading 1", "Bulleted list");
    await expect(html()).toBe("<ul><li><p>Ship the beta</p></li></ul><p></p>");

    // Switching list types leaves one list.
    await pick("Bulleted list", "Numbered list");
    await expect(html()).toBe("<ol><li><p>Ship the beta</p></li></ol><p></p>");

    await pick("Numbered list", "Quote");
    await expect(html()).toBe(
      "<blockquote><p>Ship the beta</p></blockquote><p></p>"
    );

    await pick("Quote", "Paragraph");
    await expect(html()).toBe("<p>Ship the beta</p><p></p>");
  }
};

/** Markdown shortcuts format as you type. */
export const MarkdownShortcuts: Story = {
  args: { defaultValue: "" },
  render: args => <WithHtml {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const editor = await canvas.findByRole("textbox", {
      name: "Document body"
    });
    const html = () => canvas.getByTestId("html").textContent;

    // The placeholder shows in the empty first block.
    await expect(editor).toHaveAttribute("aria-placeholder", "Start writing…");
    const empty = editor.querySelector(".is-editor-empty")!;
    await expect(
      getComputedStyle(empty, "::before").getPropertyValue("content")
    ).toBe('"Start writing…"');
    await expect(canvas.getByText("0 words")).toBeVisible();

    await userEvent.click(editor);
    await userEvent.keyboard(
      "## Plan{Enter}- **First** step{Enter}`code` here{Enter}{Enter}> Quote"
    );
    await waitFor(async () =>
      expect(html()).toBe(
        "<h2>Plan</h2><ul><li><p><strong>First</strong> step</p></li><li><p><code>code</code> here</p></li></ul><blockquote><p>Quote</p></blockquote><p></p>"
      )
    );
    await expect(canvas.getByText("Markdown shortcuts are on")).toBeVisible();
  }
};

/** Links are added and removed from a popover; script links are refused. */
export const Links: Story = {
  args: { defaultValue: "<p>Read the guide first.</p>" },
  render: args => <WithHtml {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    const editor = await canvas.findByRole("textbox", {
      name: "Document body"
    });
    const html = () => canvas.getByTestId("html").textContent;

    await select(editor, "guide");
    await userEvent.click(canvas.getByRole("button", { name: "Link" }));
    const url = await page.findByRole("textbox", { name: "Link URL" });

    await userEvent.type(url, "javascript:alert(1)");
    await expect(page.getByRole("button", { name: "Apply" })).toBeDisabled();

    await userEvent.clear(url);
    await userEvent.type(url, "example.com/guide{Enter}");
    await waitFor(async () => expect(editor).toHaveFocus());
    await waitFor(async () =>
      expect(html()).toBe(
        '<p>Read the <a target="_blank" rel="noopener noreferrer nofollow" href="https://example.com/guide">guide</a> first.</p>'
      )
    );
    await expect(canvas.getByRole("button", { name: "Link" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    // The link's address fills the popover, which can remove it.
    await userEvent.click(canvas.getByRole("button", { name: "Link" }));
    await expect(
      await page.findByRole("textbox", { name: "Link URL" })
    ).toHaveValue("https://example.com/guide");
    await userEvent.click(page.getByRole("button", { name: "Remove" }));
    await waitFor(async () =>
      expect(html()).toBe("<p>Read the guide first.</p>")
    );
  }
};

/** The value follows the `value` prop. */
export const Controlled: Story = {
  render: args => {
    const [value, setValue] = useState("<p>First draft</p>");

    return (
      <View flex={1} gap="xl">
        <BodyText
          render="button"
          size="sm"
          fontWeight="normal"
          color="primary"
          cursor="pointer"
          onPress={() => setValue("<p>Restored from the server</p>")}>
          Restore
        </BodyText>
        <RichTextEditor
          {...args}
          flex={1}
          value={value}
          onValueChange={next => {
            args.onValueChange?.(next);
            setValue(next);
          }}
        />
      </View>
    );
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const editor = await canvas.findByRole("textbox", {
      name: "Document body"
    });

    await waitFor(async () => expect(editor).toHaveTextContent("First draft"));
    await select(editor, "First draft", "First draft".length);
    await userEvent.keyboard("!");
    await expect(args.onValueChange).toHaveBeenLastCalledWith(
      "<p>First draft!</p>"
    );
    // The echoed value keeps the edit (and its undo history).
    await expect(canvas.getByRole("button", { name: "Undo" })).toBeEnabled();

    await userEvent.click(canvas.getByRole("button", { name: "Restore" }));
    await waitFor(async () =>
      expect(editor).toHaveTextContent("Restored from the server")
    );
  }
};

/** The document can be read and selected, not edited. */
export const ReadOnly: Story = {
  args: { readOnly: true, status: "Locked by Sam" },
  render: args => <RichTextEditor {...args} flex={1} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const editor = await canvas.findByRole("textbox", {
      name: "Document body"
    });

    await waitFor(async () =>
      expect(editor).toHaveAttribute("contenteditable", "false")
    );
    await expect(editor).toHaveAttribute("aria-readonly", "true");
    await expect(canvas.getByRole("button", { name: "Bold" })).toBeDisabled();
    await expect(
      canvas.getByRole("button", { name: "Paragraph" })
    ).toBeDisabled();
    await expect(canvas.queryByText("Markdown shortcuts are on")).toBeNull();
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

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

"use client";

import { BodyText } from "@cyclone-ui/body-text";
import type { IconProps } from "@cyclone-ui/icons";
import {
  Bold,
  FormatQuoteOpen,
  Italic,
  Link,
  List,
  ListIndented,
  Minus,
  Strikethrough,
  Underline,
  Undo2
} from "@cyclone-ui/icons";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import type { ViewProps } from "@tamagui/core";
import { View } from "@tamagui/core";
import DOMPurify from "dompurify";
import type { ComponentType } from "react";
import { Fragment, useEffect, useRef, useState } from "react";
import {
  EmailClientBarDivider,
  EmailClientIconButton,
  EmailClientToggleItem
} from "./parts";

// A global reset clears these elements' display, which also stops the
// browser's list commands from finding list items (they nest instead of
// converting or ending a list), so restore it.
const EDITOR_STYLES = `
.cyclone-email-editor:focus { outline: none; }
.cyclone-email-editor :is(p, div, ul, ol, blockquote, hr) { display: block; }
.cyclone-email-editor li { display: list-item; }
.cyclone-email-editor p { margin: 0; }
.cyclone-email-editor ul, .cyclone-email-editor ol { margin: 0.5em 0; padding-left: 1.5em; }
.cyclone-email-editor ul { list-style: disc; }
.cyclone-email-editor ol { list-style: decimal; }
.cyclone-email-editor a { color: var(--primary); text-decoration: underline; }
.cyclone-email-editor hr { border: 0; border-top: 1px solid var(--hairline); margin: 1em 0; }
.cyclone-email-editor blockquote {
  margin: 0.5em 0;
  padding: 0.25em 0 0.25em 0.75em;
  border-left: 2px solid var(--hairline);
  color: var(--subtle);
}
`;

// Built-in commands, with `blockquote` toggled through `formatBlock`.
type Command =
  | "bold"
  | "italic"
  | "underline"
  | "strikeThrough"
  | "insertUnorderedList"
  | "insertOrderedList"
  | "blockquote"
  | "link"
  | "insertHorizontalRule"
  | "undo"
  | "redo";

const Redo = (props: IconProps) => (
  <View scaleX={-1}>
    <Undo2 {...props} />
  </View>
);

interface Tool {
  command: Command;
  label: string;
  icon: ComponentType<IconProps>;
}

// The formats the selection can have, each a group of toggles that shows
// which ones it has. A selection is in at most one kind of list.
const FORMAT_GROUPS: { label: string; multiple: boolean; tools: Tool[] }[] = [
  {
    label: "Text style",
    multiple: true,
    tools: [
      { command: "bold", label: "Bold", icon: Bold },
      { command: "italic", label: "Italic", icon: Italic },
      { command: "underline", label: "Underline", icon: Underline },
      { command: "strikeThrough", label: "Strikethrough", icon: Strikethrough }
    ]
  },
  {
    label: "List",
    multiple: false,
    tools: [
      { command: "insertUnorderedList", label: "Bullet list", icon: List },
      {
        command: "insertOrderedList",
        label: "Numbered list",
        icon: ListIndented
      }
    ]
  },
  {
    label: "Block",
    multiple: true,
    tools: [
      { command: "blockquote", label: "Blockquote", icon: FormatQuoteOpen },
      { command: "link", label: "Link", icon: Link }
    ]
  }
];

const HISTORY: Tool[] = [
  { command: "undo", label: "Undo", icon: Undo2 },
  { command: "redo", label: "Redo", icon: Redo }
];

/**
 * The tool a toggle group's new value turns on, or else the one it turns
 * off (switching lists turns one off and the other on).
 */
const getToggledTool = (
  tools: Tool[],
  selected: string[],
  next: string | string[] | null
) => {
  const after = next == null ? [] : Array.isArray(next) ? next : [next];

  return (
    tools.find(
      tool => after.includes(tool.command) && !selected.includes(tool.command)
    ) ??
    tools.find(
      tool => !after.includes(tool.command) && selected.includes(tool.command)
    )
  );
};

// Keeps the selection in the editor when a toolbar button is pressed.
const keepSelection = (event: { preventDefault: () => void }) =>
  event.preventDefault();

const TOGGLES = new Set<Command>([
  "bold",
  "italic",
  "underline",
  "strikeThrough",
  "insertUnorderedList",
  "insertOrderedList"
]);

// Links typed without a scheme get `https://`; other schemes (such as
// `javascript:`) are refused.
const normalizeUrl = (url: string) =>
  /^(?:https?:|mailto:)/i.test(url)
    ? url
    : /^[a-z][\w+.-]*:/i.test(url)
      ? null
      : `https://${url}`;

export interface RichTextEditorProps extends Omit<
  ViewProps,
  "children" | "onChange"
> {
  /** The message's HTML. It is sanitized before it is shown. */
  value: string;
  onChange: (html: string) => void;
  /** @default "Message" */
  label?: string;
  /** The editable area's minimum height. @default 180 */
  minHeight?: number;
}

/**
 * A rich text editor for an email body: a toolbar of bold, italic, underline,
 * strikethrough, lists, blockquote, link, horizontal rule, undo and redo over
 * an editable area. Web only; it uses the browser's `contentEditable` editing
 * commands.
 */
// ponytail: `document.execCommand` is deprecated but still the only built-in
// rich text editing API; swap in TipTap if it needs tables, images or mentions.
export const RichTextEditor = ({
  value,
  onChange,
  label = "Message",
  minHeight = 180,
  ...props
}: RichTextEditorProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<Partial<Record<Command, boolean>>>({});

  // Show `value` unless it is what the editor already holds (its own edit).
  useEffect(() => {
    const editor = ref.current;
    if (editor && editor.innerHTML !== value) {
      editor.innerHTML = DOMPurify.sanitize(value);
    }
  }, [value]);

  // The pressed toolbar buttons follow the selection.
  useEffect(() => {
    const update = () => {
      const editor = ref.current;
      const node = document.getSelection()?.anchorNode;
      if (!editor || !node || !editor.contains(node)) {
        return;
      }
      const element = node instanceof Element ? node : node.parentElement;
      const next: Partial<Record<Command, boolean>> = {
        blockquote: Boolean(element?.closest("blockquote")),
        link: Boolean(element?.closest("a")),
        undo: document.queryCommandEnabled("undo"),
        redo: document.queryCommandEnabled("redo")
      };
      for (const command of TOGGLES) {
        next[command] = document.queryCommandState(command);
      }
      setActive(next);
    };
    document.addEventListener("selectionchange", update);

    return () => document.removeEventListener("selectionchange", update);
  }, []);

  const run = (command: Command) => {
    const editor = ref.current;
    if (!editor) {
      return;
    }
    editor.focus();
    if (command === "blockquote") {
      document.execCommand(
        "formatBlock",
        false,
        active.blockquote ? "p" : "blockquote"
      );
    } else if (command === "link") {
      const href =
        document
          .getSelection()
          ?.anchorNode?.parentElement?.closest("a")
          ?.getAttribute("href") ?? "";
      const url = window.prompt("URL", href);
      if (url === null) {
        return;
      }
      const normalized = url.trim() ? normalizeUrl(url.trim()) : null;
      if (normalized) {
        document.execCommand("createLink", false, normalized);
      } else {
        document.execCommand("unlink");
      }
    } else {
      document.execCommand(command);
    }
    // The commands fire `input`, which reports the change.
  };

  return (
    <View
      borderWidth={1}
      borderColor="hairline"
      borderRadius="lg"
      overflow="hidden"
      {...props}>
      <style href="cyclone-email-editor" precedence="cyclone-ui">
        {EDITOR_STYLES}
      </style>
      <View
        role="toolbar"
        aria-label="Formatting"
        flexDirection="row"
        flexWrap="wrap"
        alignItems="center"
        gap="md"
        paddingHorizontal="xl"
        paddingVertical="lg"
        backgroundColor="elevated"
        borderBottomWidth={1}
        borderBottomColor="hairline">
        {FORMAT_GROUPS.map((group, index) => {
          const selected = group.tools
            .filter(tool => active[tool.command])
            .map(tool => tool.command);

          return (
            <Fragment key={group.label}>
              {index > 0 ? <EmailClientBarDivider /> : null}
              <ToggleGroup
                aria-label={group.label}
                size="sm"
                borderless={true}
                multiple={group.multiple}
                value={group.multiple ? selected : (selected[0] ?? null)}
                onValueChange={next => {
                  const tool = getToggledTool(group.tools, selected, next);
                  if (tool) {
                    run(tool.command);
                  }
                }}>
                {group.tools.map(({ command, label: name, icon }) => (
                  <EmailClientToggleItem
                    key={command}
                    value={command}
                    label={name}
                    icon={icon}
                    hoveredBackgroundColor="surface-hovered"
                    onMouseDown={keepSelection}
                  />
                ))}
              </ToggleGroup>
            </Fragment>
          );
        })}
        <EmailClientBarDivider />
        <EmailClientIconButton
          label="Horizontal rule"
          onMouseDown={keepSelection}
          onPress={() => run("insertHorizontalRule")}>
          <Minus />
        </EmailClientIconButton>
        {/* Undo and redo sit at the end, so a wrapped row starts cleanly. */}
        <View flexDirection="row" gap="md" marginLeft="auto">
          {HISTORY.map(({ command, label: name, icon: Icon }) => (
            <EmailClientIconButton
              key={command}
              label={name}
              disabled={active[command] === false}
              onMouseDown={keepSelection}
              onPress={() => run(command)}>
              <Icon />
            </EmailClientIconButton>
          ))}
        </View>
      </View>
      <BodyText
        ref={ref as never}
        render="div"
        size="sm"
        color="ink"
        className="cyclone-email-editor"
        aria-multiline={true}
        aria-label={label}
        minHeight={minHeight}
        paddingHorizontal="4xl"
        paddingVertical="3xl"
        cursor="text"
        {...({
          role: "textbox",
          contentEditable: true,
          suppressContentEditableWarning: true,
          onInput: () => onChange(ref.current?.innerHTML ?? "")
        } as object)}
      />
    </View>
  );
};

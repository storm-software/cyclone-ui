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
import { Button } from "@cyclone-ui/button";
import { ContextMenu } from "@cyclone-ui/context-menu";
import { useNonce } from "@cyclone-ui/helpers/nonce";
import type { IconProps } from "@cyclone-ui/icons";
import {
  Bold,
  ChevronDown,
  Code,
  FormatQuoteOpen,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Heading5,
  Heading6,
  Italic,
  Link,
  List,
  ListNumbered,
  Paragraph,
  Strikethrough,
  Trash,
  Undo2
} from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { Popover } from "@cyclone-ui/popover";
import { ScrollView } from "@cyclone-ui/scroll-view";
import type { ToggleProps } from "@cyclone-ui/toggle";
import { Toggle, ToggleText } from "@cyclone-ui/toggle";
import { Tooltip } from "@cyclone-ui/tooltip";
import type { ViewProps } from "@tamagui/core";
import { getConfig, getVariableValue, isWeb, View } from "@tamagui/core";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { Selection } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type { ComponentType, CSSProperties, ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { getReadingMinutes, normalizeUrl } from "./utils";

const CLASS_NAME = "cyclone-rich-text-editor";
const CODE_FONT = "--cyclone-rich-text-editor-code-font";
const PLACEHOLDER = "--cyclone-rich-text-editor-placeholder";

// The document's elements, which a global reset strips of their display,
// margins and list markers. The resets use `:where()`, so the spacing rules
// after them win. Colors come from the theme.
const STYLES = `
.${CLASS_NAME} { display: flex; flex-direction: column; flex-grow: 1; }
.${CLASS_NAME} .tiptap { flex-grow: 1; outline: none; white-space: pre-wrap; overflow-wrap: break-word; }
.${CLASS_NAME} .tiptap :where(p, h1, h2, ul, ol, blockquote) { display: block; margin: 0; }
.${CLASS_NAME} .tiptap :where(li) { display: list-item; }
.${CLASS_NAME} .tiptap > * + *, .${CLASS_NAME} .tiptap blockquote > * + * { margin-top: 0.875em; }
.${CLASS_NAME} .tiptap li + li { margin-top: 0.25em; }
.${CLASS_NAME} .tiptap * + :is(h1, h2) { margin-top: 1.25em; }
.${CLASS_NAME} .tiptap :is(h1, h2) { color: var(--emphasis); font-weight: 600; }
.${CLASS_NAME} .tiptap h1 { font-size: 1.5em; line-height: 1.25; }
.${CLASS_NAME} .tiptap h2 { font-size: 1.25em; line-height: 1.3; }
.${CLASS_NAME} .tiptap :is(ul, ol) { padding-left: 1.5em; }
.${CLASS_NAME} .tiptap ul { list-style: disc; }
.${CLASS_NAME} .tiptap ol { list-style: decimal; }
.${CLASS_NAME} .tiptap blockquote { padding-left: 1em; border-left: 2px solid var(--hairline); color: var(--subtle); }
.${CLASS_NAME} .tiptap strong { font-weight: 600; }
.${CLASS_NAME} .tiptap em { font-style: italic; }
.${CLASS_NAME} .tiptap s { text-decoration: line-through; }
.${CLASS_NAME} .tiptap u { text-decoration: underline; }
.${CLASS_NAME} .tiptap a { color: var(--primary); text-decoration: underline; cursor: text; }
.${CLASS_NAME} .tiptap code {
  font-family: var(${CODE_FONT}, monospace);
  font-size: 0.875em;
  padding: 0.125em 0.375em;
  border: 1px solid var(--hairline);
  border-radius: var(--t-radius-sm);
  background-color: var(--floating-active);
  color: var(--primary);
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
}
.${CLASS_NAME} .tiptap hr { display: block; border: 0; border-top: 1px solid var(--hairline); margin: 1.5em 0; }
.${CLASS_NAME} .tiptap .is-editor-empty:first-child::before {
  content: var(${PLACEHOLDER});
  float: left;
  height: 0;
  color: var(--subtle);
  pointer-events: none;
}
`;

/** How long the pointer rests on a toolbar button before its tooltip shows. */
const TOOLTIP_DELAY = { open: 600 };

/** The kinds of block the toolbar's menu turns the selected blocks into. */
export type RichTextEditorBlock =
  | "paragraph"
  | "heading-1"
  | "heading-2"
  | "heading-3"
  | "heading-4"
  | "heading-5"
  | "heading-6"
  | "quote"
  | "bulleted-list"
  | "numbered-list";

const BLOCKS: {
  value: RichTextEditorBlock;
  label: string;
  icon: ComponentType<IconProps>;
}[] = [
  { value: "paragraph", label: "Paragraph", icon: Paragraph },
  { value: "heading-1", label: "Heading 1", icon: Heading1 },
  { value: "heading-2", label: "Heading 2", icon: Heading2 },
  { value: "heading-3", label: "Heading 3", icon: Heading3 },
  { value: "heading-4", label: "Heading 4", icon: Heading4 },
  { value: "heading-5", label: "Heading 5", icon: Heading5 },
  { value: "heading-6", label: "Heading 6", icon: Heading6 },
  { value: "quote", label: "Quote", icon: FormatQuoteOpen },
  { value: "bulleted-list", label: "Bulleted list", icon: List },
  { value: "numbered-list", label: "Numbered list", icon: ListNumbered }
];

type Mark = "bold" | "italic" | "strike" | "code";

const MARKS: { mark: Mark; label: string; icon: ComponentType<IconProps> }[] = [
  { mark: "bold", label: "Bold", icon: Bold },
  { mark: "italic", label: "Italic", icon: Italic },
  { mark: "strike", label: "Strikethrough", icon: Strikethrough },
  { mark: "code", label: "Code", icon: Code }
];

const Redo = (props: IconProps) => <Undo2 mirrored={true} {...props} />;

const HISTORY = [
  { command: "undo", label: "Undo", icon: Undo2 },
  { command: "redo", label: "Redo", icon: Redo }
] as const;

const BLOCK_NODES: Record<string, RichTextEditorBlock> = {
  bulletList: "bulleted-list",
  orderedList: "numbered-list",
  blockquote: "quote"
};

/**
 * The kind of block the selection starts in: its closest list or quote, or
 * else its heading or paragraph. (A selection of the whole document starts
 * in the first text.)
 */
const getBlock = ({ state }: Editor): RichTextEditorBlock => {
  const { $from } = state.selection;
  const $text = $from.parent.inlineContent
    ? $from
    : (Selection.findFrom($from, 1, true)?.$from ?? $from);
  for (let depth = $text.depth; depth > 0; depth--) {
    const node = $text.node(depth);
    if (node.type.name === "heading") {
      return node.attrs.level === 1 ? "heading-1" : "heading-2";
    }
    const block = BLOCK_NODES[node.type.name];
    if (block) {
      return block;
    }
  }

  return "paragraph";
};

/** Turns the selected blocks into paragraphs, then into `block`. */
const setBlock = (editor: Editor, block: RichTextEditorBlock) => {
  const chain = editor.chain().focus().clearNodes();
  if (block === "heading-1" || block === "heading-2") {
    chain.setHeading({ level: block === "heading-1" ? 1 : 2 });
  } else if (block === "quote") {
    chain.setBlockquote();
  } else if (block === "bulleted-list") {
    chain.toggleBulletList();
  } else if (block === "numbered-list") {
    chain.toggleOrderedList();
  }
  chain.run();
};

/** The editor's HTML, or `""` when it holds no text. */
const getHtml = (editor: Editor) => (editor.isEmpty ? "" : editor.getHTML());

/** The theme's code font, for inline code (the HTML carries no class). */
const getCodeFont = () => {
  const family = getConfig().fonts.code?.family;

  return family ? String(getVariableValue(family)) : undefined;
};

// Keeps the editor focused (and its selection shown) when a toolbar button is
// pressed with the mouse; the command then runs on that selection.
const keepFocus = (event: { preventDefault: () => void }) =>
  event.preventDefault();

/** A thin vertical line between groups of toolbar buttons. */
const ToolbarDivider = () => (
  <View
    aria-hidden={true}
    width={1}
    height={20}
    marginHorizontal="md"
    alignSelf="center"
    backgroundColor="hairline"
  />
);

/**
 * A square, borderless icon toggle with a tooltip, such as Bold. Off, its
 * icon matches the toolbar's ghost buttons rather than a dimmed toggle.
 */
const ToolbarToggle = ({
  label,
  icon: Icon,
  pressed = false,
  ...props
}: Omit<ToggleProps, "children"> & {
  label: string;
  icon: ComponentType<IconProps>;

}) => (
  <Tooltip delay={TOOLTIP_DELAY} placement="top">
    <Tooltip.Trigger asChild={true} aria-expanded={undefined}>
      <Toggle
        aria-label={label}
        size="sm"
        borderless={true}
        hoveredBackgroundColor="surface-hovered"
        pressed={pressed}
        onMouseDown={keepFocus}
        {...props}>
        <ToggleText
          display="flex"
          active={pressed}
          {...(!pressed && { color: "primary" })}>
          <Icon aria-hidden={true} size={pressed ? 20 : 16} color="currentColor" variant={pressed ? "bold" : "regular"} animated={true} />
        </ToggleText>
      </Toggle>
    </Tooltip.Trigger>
    <Tooltip.Content>
      <View paddingVertical="2xl" paddingHorizontal="3xl">
        <BodyText>{label}</BodyText>
      </View>
    </Tooltip.Content>
  </Tooltip>
);

// A call rather than a component, so the icon picked during render isn't a
// component created during render.
const renderIcon = (Icon: ComponentType<IconProps>) => <Icon animated={true} />;

/** The block menu: the selection's kind of block, and the others. */
const BlockMenu = ({
  editor,
  block,
  disabled
}: {
  editor: Editor | null;
  block: RichTextEditorBlock;
  disabled: boolean;
}) => {
  const [open, setOpen] = useState(false);
  // Set by a pick, so the menu hands focus back to the text rather than to
  // its button (as it does when dismissed).
  const pickedRef = useRef(false);
  const { label, icon } =
    BLOCKS.find(option => option.value === block) ?? BLOCKS[0]!;

  return (
    <ContextMenu
      open={open}
      onOpenChange={setOpen}
      size="sm"
      separator={false}
      value={block}
      onValueChange={(next: string) => {
        pickedRef.current = true;
        setOpen(false);
        if (editor) {
          // The menu's items are `BLOCKS`' values.
          setBlock(editor, next as RichTextEditorBlock);
        }
      }}>
      <ContextMenu.Trigger asChild={true}>
        <Button
          aria-label={label}
          tooltip={label}
          variant="ghost"
          size="sm"
          flexGrow={0}
          disabled={disabled}>
          <Button.Icon>{renderIcon(icon)}</Button.Icon>
          <Button.Icon>
            <ChevronDown />
          </Button.Icon>
        </Button>
      </ContextMenu.Trigger>
      <ContextMenu.Content
        // Half again its content width, so the selected item's check mark
        // sits clear of its icon.
        width={104}
        onCloseAutoFocus={event => {
          if (pickedRef.current) {
            pickedRef.current = false;
            event.cancel();
            editor?.commands.focus();
          }
        }}>
        {/* Icons only; the name shows on hover. */}
        {BLOCKS.map(({ value, label: name, icon: OptionIcon }) => (
          <Tooltip
            key={value}
            groupId="rich-text-editor-block"
            delay={TOOLTIP_DELAY}
            placement="right">
            <Tooltip.Trigger asChild={true} aria-expanded={undefined}>
              <ContextMenu.Item aria-label={name} value={value}>
                <ContextMenu.Item.Icon marginRight={0}>
                  <OptionIcon size={16} color="currentColor" variant="bold" />
                </ContextMenu.Item.Icon>
              </ContextMenu.Item>
            </Tooltip.Trigger>
            <Tooltip.Content>
              <View paddingVertical="2xl" paddingHorizontal="3xl">
                <BodyText>{name}</BodyText>
              </View>
            </Tooltip.Content>
          </Tooltip>
        ))}
      </ContextMenu.Content>
    </ContextMenu>
  );
};

/**
 * The link toggle, pressed inside a link. It opens a popover to enter the
 * address (filled with the link's own), apply it, or remove the link.
 */
const LinkControl = ({
  editor,
  active,
  disabled
}: {
  editor: Editor | null;
  active: boolean;
  disabled: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const href = normalizeUrl(url);

  const apply = () => {
    if (!editor || !href) {
      return;
    }
    if (editor.state.selection.empty && !active) {
      // Nothing selected: insert the address as a link, and keep typing after
      // it without the link.
      editor
        .chain()
        .focus()
        .insertContent({
          type: "text",
          text: href,
          marks: [{ type: "link", attrs: { href } }]
        })
        .unsetMark("link")
        .run();
    } else {
      editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    }
    setOpen(false);
  };

  const remove = () => {
    editor?.chain().focus().extendMarkRange("link").unsetLink().run();
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen} placement="bottom-start" offset={8}>
      <Popover.Anchor>
        <ToolbarToggle
          label="Link"
          icon={Link}
          pressed={active}
          disabled={disabled}
          onPressedChange={() => {
            setUrl(editor?.getAttributes("link").href ?? "");
            setOpen(true);
          }}
        />
      </Popover.Anchor>
      <Popover.Content
        // Back to the text (and its selection), however the popover closes.
        onCloseAutoFocus={event => {
          event.cancel();
          editor?.commands.focus();
        }}>
        <View
          flexDirection="row"
          alignItems="center"
          gap="2xl"
          width={380}
          maxWidth="100%">
          <View flex={1} minWidth={0}>
            <Input size="sm">
              <Input.TextBox>
                <Input.TextBox.Value
                  aria-label="Link URL"
                  placeholder="https://example.com"
                  value={url}
                  onChange={(event: CustomEvent<string>) => setUrl(event.detail)}
                  // Typed for web and native at once, as in `ContextMenu`.
                  onKeyDown={(event: any) => {
                    if (event.key === "Enter") {
                      // Enter applies the link, and never submits a form the
                      // editor sits in.
                      event.preventDefault();
                      apply();
                    }
                  }}
                />
              </Input.TextBox>
            </Input>
          </View>
          <Button
            variant="primary"
            size="sm"
            flexGrow={0}
            disabled={!href}
            onPress={apply}>
            <Button.Text>Apply</Button.Text>
          </Button>
          {active ? (
            <Button
              aria-label="Remove"
              tooltip="Remove link"
              variant="ghost"
              size="sm"
              tight={true}
              aspectRatio={1}
              flexGrow={0}
              onPress={remove}>
              <Button.Icon>
                <Trash animated={true} />
              </Button.Icon>
            </Button>
          ) : null}
        </View>
      </Popover.Content>
    </Popover>
  );
};

interface ToolbarProps {
  editor: Editor | null;
  readOnly: boolean;
  status?: ReactNode;
  actions?: ReactNode;
}

const Toolbar = ({ editor, readOnly, status, actions }: ToolbarProps) => {
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      if (!current) {
        return null;
      }
      const can = current.can();

      return {
        block: getBlock(current),
        marks: MARKS.map(({ mark }) => ({
          active: current.isActive(mark),
          enabled: can.toggleMark(mark)
        })),
        link: current.isActive("link"),
        undo: can.undo(),
        redo: can.redo()
      };
    }
  });
  const editable = Boolean(editor && state) && !readOnly;

  return (
    <View
      role="toolbar"
      aria-label="Formatting"
      flexDirection="row"
      flexWrap="wrap"
      alignItems="center"
      gap="md"
      padding="xl"
      backgroundColor="surface"
      borderBottomWidth={1}
      borderBottomColor="hairline">
      <BlockMenu
        editor={editor}
        block={state?.block ?? "paragraph"}
        disabled={!editable}
      />
      <ToolbarDivider />
      {MARKS.map(({ mark, label, icon }, index) => (
        <ToolbarToggle
          key={mark}
          label={label}
          icon={icon}
          pressed={state?.marks[index]?.active}
          disabled={!editable || !state?.marks[index]?.enabled}
          onPressedChange={() => editor?.chain().focus().toggleMark(mark).run()}
        />
      ))}
      <LinkControl
        editor={editor}
        active={Boolean(state?.link)}
        disabled={!editable}
      />
      <ToolbarDivider />
      {HISTORY.map(({ command, label, icon: Icon }) => (
        <Button
          key={command}
          aria-label={label}
          tooltip={label}
          variant="ghost"
          size="sm"
          tight={true}
          aspectRatio={1}
          flexGrow={0}
          disabled={!editable || !state?.[command]}
          onMouseDown={keepFocus}
          onPress={() => editor?.chain().focus()[command]().run()}>
          <Button.Icon>
            <Icon />
          </Button.Icon>
        </Button>
      ))}
      {actions && !readOnly ? (
        <>
          <ToolbarDivider />
          {actions}
        </>
      ) : null}
      {status === undefined ? null : (
        <View
          role="status"
          marginLeft="auto"
          paddingHorizontal="lg"
          flexDirection="row"
          alignItems="center">
          {typeof status === "string" ? (
            <BodyText size="xs" fontWeight="normal" color="subtle">
              {status}
            </BodyText>
          ) : (
            status
          )}
        </View>
      )}
    </View>
  );
};

const FooterText = ({ children }: { children: ReactNode }) => (
  <BodyText size="xxs" fontWeight="normal" color="subtle">
    {children}
  </BodyText>
);

const Footer = ({
  editor,
  readOnly
}: {
  editor: Editor | null;
  readOnly: boolean;
}) => {
  const counts = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      current && {
        words: current.storage.characterCount.words(),
        characters: current.storage.characterCount.characters()
      }
  });
  const words = counts?.words ?? 0;
  const characters = counts?.characters ?? 0;

  return (
    <View
      render="footer"
      flexDirection="row"
      flexWrap="wrap"
      alignItems="center"
      justifyContent="space-between"
      gap="2xl"
      paddingHorizontal="5xl"
      paddingVertical="2xl"
      borderTopWidth={1}
      borderTopColor="hairline">
      <View flexDirection="row" flexWrap="wrap" gap="3xl">
        <FooterText>
          {words} {words === 1 ? "word" : "words"}
        </FooterText>
        <FooterText>
          {characters} {characters === 1 ? "character" : "characters"}
        </FooterText>
        <FooterText>{getReadingMinutes(words)} min read</FooterText>
      </View>
      {readOnly ? null : <FooterText>Markdown shortcuts are on</FooterText>}
    </View>
  );
};

export interface RichTextEditorProps extends Omit<ViewProps, "children"> {
  /** The document's HTML. Makes the editor controlled. */
  value?: string;
  /** The HTML when uncontrolled. */
  defaultValue?: string;
  /** Called with the HTML as it is edited: `""` once it holds no text. */
  onValueChange?: (value: string) => void;
  /**
   * The accessible name of the editable text.
   *
   * @defaultValue "Document body"
   */
  label?: string;
  /**
   * Shown while the document is empty.
   *
   * @defaultValue "Start writing…"
   */
  placeholder?: string;
  /** Show the document without letting it be edited. */
  readOnly?: boolean;
  /**
   * Shown at the end of the toolbar, such as "Saving…" or "Saved". Screen
   * readers announce its changes.
   */
  status?: ReactNode;
  /**
   * Buttons after undo and redo, such as one that writes the text with AI.
   * Hidden while `readOnly`.
   */
  toolbarActions?: ReactNode;
  /**
   * Shown above the text in the page's column, such as the document's title
   * and byline.
   */
  header?: ReactNode;
  /**
   * Fills the page edge to edge: drops the outer border and rounded corners,
   * for a full-screen layout.
   *
   * @defaultValue false
   */
  fullScreen?: boolean;
}

const RichTextEditorRoot = ({
  value,
  defaultValue = "",
  onValueChange,
  label = "Document body",
  placeholder = "Start writing…",
  readOnly = false,
  status,
  toolbarActions,
  header,
  fullScreen = false,
  ...props
}: RichTextEditorProps) => {
  const nonce = useNonce();
  const [initialContent] = useState(value ?? defaultValue);
  // The HTML the editor last reported or was given, so a controlled `value`
  // that echoes an edit doesn't reset the document (and its history).
  const htmlRef = useRef(initialContent);

  // Stable, so the editor only takes new options when its attributes change
  // (it compares them by identity on every render).
  const [extensions] = useState(() => [
    StarterKit.configure({
      // The block menu's kinds; other headings and code blocks are pasted as
      // paragraphs.
      heading: { levels: [1, 2] },
      codeBlock: false,
      link: { openOnClick: false, defaultProtocol: "https" }
    }),
    // Marks the empty first block; the text comes from the stylesheet, so it
    // follows `placeholder`.
    Placeholder.configure({ placeholder: "" }),
    CharacterCount
  ]);
  const editorProps = useMemo(
    () => ({
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
        "aria-placeholder": placeholder,
        ...(readOnly && { "aria-readonly": "true" })
      }
    }),
    [label, placeholder, readOnly]
  );

  const editor = useEditor({
    extensions,
    content: initialContent,
    editable: !readOnly,
    // Rendered on the client only, so server rendering doesn't mismatch.
    immediatelyRender: false,
    // The toolbar and footer follow the editor's state themselves.
    shouldRerenderOnTransaction: false,
    editorProps
  });

  useEffect(() => {
    if (!editor) {
      return;
    }
    const report = () => {
      htmlRef.current = getHtml(editor);
      onValueChange?.(htmlRef.current);
    };
    editor.on("update", report);

    return () => {
      editor.off("update", report);
    };
  }, [editor, onValueChange]);

  // Show a controlled `value` unless it is the editor's own last edit.
  useEffect(() => {
    if (editor && value !== undefined && value !== htmlRef.current) {
      htmlRef.current = value;
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [editor, value]);

  useEffect(() => {
    editor?.setEditable(!readOnly, false);
  }, [editor, readOnly]);

  // `useEditorState` reads the editor it mounts with and then only updates on
  // a transaction, so the toolbar and footer mount again once it exists.
  const ready = editor ? "ready" : "pending";

  return (
    <View
      minHeight={320}
      overflow="hidden"
      borderWidth={fullScreen ? 0 : 1}
      borderColor="hairline"
      borderRadius={fullScreen ? 0 : "container"}
      backgroundColor="surface"
      {...props}>
      <style nonce={nonce} href={CLASS_NAME} precedence="cyclone-ui">
        {STYLES}
      </style>
      <Toolbar
        key={`toolbar-${ready}`}
        editor={editor}
        readOnly={readOnly}
        status={status}
        actions={toolbarActions}
      />
      {/* As tall as the document where the editor's height is free (such as
          in a form), and scrolling where the editor is given a height. */}
      <ScrollView
        size="lg"
        flexGrow={1}
        flexShrink={1}
        flexBasis="auto"
        minHeight={0}
        contentContainerStyle={{ flexGrow: 1 }}>
        <View
          flexGrow={1}
          width="100%"
          gap="7xl"
          paddingHorizontal="5xl"
          paddingVertical="4xl">
          {header}
          <BodyText
            render="div"
            size="sm"
            fontWeight="normal"
            color="ink"
            flexGrow={1}
            display="flex"
            flexDirection="column"
            cursor="text">
            <EditorContent
              editor={editor}
              className={CLASS_NAME}
              style={
                {
                  [CODE_FONT]: getCodeFont(),
                  // A CSS string.
                  [PLACEHOLDER]: JSON.stringify(placeholder)
                } as CSSProperties
              }
            />
          </BodyText>
        </View>
      </ScrollView>
      <Footer key={`footer-${ready}`} editor={editor} readOnly={readOnly} />
    </View>
  );
};

/**
 * A rich text editor built on Tiptap. The toolbar holds a menu that turns
 * the selected blocks into a paragraph, heading, quote or list, shown as
 * icons named on hover; bold, italic,
 * strikethrough, code and link toggles; undo and redo; and the `status`. The
 * page fills the editor's width under an optional `header`, and the footer shows
 * the word and character counts and reading time. Markdown shortcuts (such as
 * `# `, `- `, `> ` and `**bold**`) format as you type. Web only.
 */
export const RichTextEditor = isWeb
  ? RichTextEditorRoot
  : // Tiptap edits a browser document, which would crash a native app.
    (_props: RichTextEditorProps) => (
      <BodyText color="subtle">The editor only works on the web.</BodyText>
    );

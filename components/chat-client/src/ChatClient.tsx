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

import { Attachment } from "@cyclone-ui/attachment";
import { Avatar } from "@cyclone-ui/avatar";
import { BodyText } from "@cyclone-ui/body-text";
import type { ButtonProps } from "@cyclone-ui/button";
import { Button } from "@cyclone-ui/button";
import { Chat } from "@cyclone-ui/chat";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import {
  Account,
  EmojiSmile,
  Hash,
  Loading,
  Menu,
  Paperclip,
  Pin,
  Plus,
  Search
} from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { Modal } from "@cyclone-ui/modal";
import { NavigationSidebar } from "@cyclone-ui/navigation-sidebar";
import { Popover } from "@cyclone-ui/popover";
import type { PromptInputMessage } from "@cyclone-ui/prompt-input";
import { PromptInput, usePromptInput } from "@cyclone-ui/prompt-input";
import { PromptMessage } from "@cyclone-ui/prompt-message";
import type { CallbackContext, FieldAtoms } from "@cyclone-ui/state/form";
import type { ViewProps } from "@tamagui/core";
import { Text, useMedia, View } from "@tamagui/core";
import { useControllableState } from "@tamagui/use-controllable-state";
import type { KeyboardEvent, PointerEvent, ReactNode } from "react";
import { Fragment, useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { ChatClientAuthor, ChatClientMessage } from "./utils";
import {
  formatChatClientDay,
  formatChatClientTyping,
  groupChatClientMessages,
  toChatClientChannelName
} from "./utils";

/** A channel in the sidebar. */
export interface ChatClientChannel {
  id: string;
  /** The name, shown after a `#`. */
  name: string;
  /** What the channel is for, under its name in the header. */
  topic?: string;
  /** Messages the user hasn't read. Opening the channel clears it. */
  unreadCount?: number;
  /** How many people are in it, on the header's members button. */
  memberCount?: number;
}

export interface ChatClientProps extends Omit<ViewProps, "children"> {
  /** The channels. Makes the list controlled; pass `onChannelsChange` too. */
  channels?: ChatClientChannel[];
  /** The channels when uncontrolled. */
  defaultChannels?: ChatClientChannel[];
  /** Called when a channel is added or opening one clears its unread count. */
  onChannelsChange?: (channels: ChatClientChannel[]) => void;
  /** The open channel's id. Makes it controlled. */
  channel?: string;
  /** The channel open at first when uncontrolled. Defaults to the first. */
  defaultChannel?: string;
  onChannelChange?: (channel: string) => void;
  /**
   * Every channel's messages, oldest first; each shows in its `channelId`'s
   * channel. Makes them controlled; pass `onMessagesChange` too.
   */
  messages?: ChatClientMessage[];
  /** The messages when uncontrolled. */
  defaultMessages?: ChatClientMessage[];
  /** Called with the messages once the user sends one. */
  onMessagesChange?: (messages: ChatClientMessage[]) => void;
  /**
   * The signed-in user, who sends the composer's messages.
   *
   * @defaultValue `{ id: "me", name: "You" }`
   */
  user?: ChatClientAuthor;
  /**
   * Called with a message the user sends, before it is added to the
   * messages. A rejected promise keeps it in the composer, to try again.
   */
  onSend?: (message: ChatClientMessage) => void | Promise<void>;
  /**
   * Shows an Add channel button, which asks for a name and calls this with
   * the new channel before adding and opening it. Names are made lowercase
   * with hyphens, and an existing name opens that channel instead.
   */
  onAddChannel?: (channel: ChatClientChannel) => void | Promise<void>;
  /** The names of the people typing in the open channel. */
  typing?: string[];
  /** Shows a pinned messages button in the header. */
  onPinnedPress?: (channel: ChatClientChannel) => void;
  /** Shows a members button, with the channel's `memberCount`, in the header. */
  onMembersPress?: (channel: ChatClientChannel) => void;
  /** The locale for dates and times. Defaults to the browser's. */
  locale?: string;
  /**
   * The color of the chrome: the sidebar, the header and the composer's row
   * around the messages. A color token or a CSS color.
   *
   * @defaultValue "elevated"
   */
  chromeColor?: string;
  /**
   * Drawn behind the chrome, over `chromeColor`, such as a
   * `<TopographicBackground />` or an SVG. It fills the client, so one
   * pattern runs through every chrome region; the messages cover the rest.
   */
  chromeBackground?: ReactNode;
}

const NO_CHANNELS: ChatClientChannel[] = [];
const NO_MESSAGES: ChatClientMessage[] = [];
const NO_TYPING: string[] = [];
const ME: ChatClientAuthor = { id: "me", name: "You" };

const EMOJI = [
  ["👍", "Thumbs up"],
  ["❤️", "Red heart"],
  ["😂", "Face with tears of joy"],
  ["🎉", "Party popper"],
  ["🙏", "Folded hands"],
  ["👀", "Eyes"],
  ["🔥", "Fire"],
  ["✅", "Check mark"],
  ["😊", "Smiling face"],
  ["🤔", "Thinking face"],
  ["👏", "Clapping hands"],
  ["🚀", "Rocket"],
  ["💯", "Hundred points"],
  ["😅", "Grinning face with sweat"],
  ["🙌", "Raising hands"],
  ["👋", "Waving hand"]
] as const;

interface IconButtonProps extends ButtonProps {
  /** The tooltip and accessible name. */
  label: string;
}

/** A small ghost icon button with a tooltip. */
const IconButton = ({ label, children, ...props }: IconButtonProps) => (
  <Button
    variant="ghost"
    size="sm"
    circular={true}
    flexGrow={0}
    tooltip={label}
    aria-label={label}
    {...props}>
    <Button.Icon>{children}</Button.Icon>
  </Button>
);

/**
 * The composer's buttons: attach files, an emoji picker that types at the
 * cursor, and send.
 */
const ComposerTools = () => {
  const { openFileDialog, text, setText, textareaRef } = usePromptInput();
  const [open, setOpen] = useState(false);
  // Where the cursor goes once the popover closes after a pick.
  const caretRef = useRef<number | null>(null);
  const insert = (emoji: string) => {
    const area = textareaRef.current;
    const start = area?.selectionStart ?? text.length;
    const end = area?.selectionEnd ?? text.length;
    setText(text.slice(0, start) + emoji + text.slice(end));
    caretRef.current = start + emoji.length;
    setOpen(false);
  };

  return (
    <View
      flexDirection="row"
      alignItems="center"
      gap="md"
      flexShrink={0}
      padding="xl">
      <IconButton label="Attach file" onPress={openFileDialog}>
        <Paperclip />
      </IconButton>
      <Popover open={open} onOpenChange={setOpen} placement="top-end">
        <Popover.Trigger asChild={true}>
          <IconButton label="Add emoji">
            <EmojiSmile />
          </IconButton>
        </Popover.Trigger>
        <Popover.Content
          padding="lg"
          // Back to the composer after a pick, instead of the emoji button.
          onCloseAutoFocus={event => {
            const caret = caretRef.current;
            caretRef.current = null;
            if (caret === null) {
              return;
            }
            event.cancel();
            textareaRef.current?.focus();
            textareaRef.current?.setSelectionRange(caret, caret);
          }}>
          <View
            role="group"
            aria-label="Emoji"
            flexDirection="row"
            flexWrap="wrap"
            // Four small buttons a row.
            width={128}>
            {EMOJI.map(([emoji, name]) => (
              <Button
                key={name}
                variant="ghost"
                size="sm"
                circular={true}
                flexGrow={0}
                aria-label={name}
                onPress={() => insert(emoji)}>
                <Button.Text>{emoji}</Button.Text>
              </Button>
            ))}
          </View>
        </Popover.Content>
      </Popover>
      <PromptInput.Submit />
    </View>
  );
};

/**
 * The resizable panels' sizes in pixels: the sidebar's width and the
 * composer's height (its least is the composer's own height, with one line).
 */
const CHAT_CLIENT_PANEL_SIZES = {
  sidebar: { initial: 272, min: 200, max: 400 },
  composer: { initial: 55, min: 55, max: 480 }
} as const;

/** The messages' least height, above a resized composer. */
const MESSAGES_MIN_HEIGHT = 160;

/** The main column's least width, beside a resized sidebar. */
const MAIN_MIN_WIDTH = 360;

const RESIZE_STEP = 16;

const clamp = (size: number, min: number, max: number) =>
  Math.round(Math.min(Math.max(size, min), Math.max(min, max)));

/**
 * The largest the panel can get: its maximum, or less where its flexible
 * neighbors (the main column, or the messages) would get smaller than their
 * own minimum.
 */
const getMaxSize = (panel: HTMLElement, max: number, vertical: boolean) => {
  let room = 0;
  for (const sibling of panel.parentElement?.children ?? []) {
    const style = getComputedStyle(sibling);
    if (sibling !== panel && Number(style.flexGrow) > 0) {
      room += vertical
        ? (sibling as HTMLElement).offsetHeight -
          (Number.parseFloat(style.minHeight) || 0)
        : (sibling as HTMLElement).offsetWidth -
          (Number.parseFloat(style.minWidth) || 0);
    }
  }
  const current = vertical ? panel.offsetHeight : panel.offsetWidth;

  return Math.min(max, current + Math.max(0, room));
};

interface SplitterDrag {
  pointerId: number;
  panel: HTMLElement;
  start: number;
  startSize: number;
  max: number;
  size: number;
}

interface SplitterProps {
  /** The sidebar's right edge, or the composer's top edge. */
  panel: keyof typeof CHAT_CLIENT_PANEL_SIZES;
  /** The accessible name, such as "Resize sidebar". */
  label: string;
  size: number;
  onSizeChange: (size: number) => void;
}

/**
 * The handle on a panel's edge that resizes it by dragging, or with the arrow
 * keys, Home and End. Render it in the panel, which must be positioned. While
 * dragging, it sizes the panel itself, so the panel's content doesn't
 * re-render on every move; the size is committed on release.
 */
const Splitter = ({ panel, label, size, onSizeChange }: SplitterProps) => {
  const { min, max } = CHAT_CLIENT_PANEL_SIZES[panel];
  // The composer grows upward from its top edge; the sidebar rightward.
  const vertical = panel === "composer";
  // The composer only sets its least height, so its text and files never
  // overflow it.
  const property = vertical ? "minHeight" : "width";
  const dragRef = useRef<SplitterDrag | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const measure = (element: HTMLElement) =>
    vertical ? element.offsetHeight : element.offsetWidth;

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    const element = event.currentTarget;
    const frame = element.parentElement;
    if (event.button !== 0 || !frame) {
      return;
    }
    // Stops the drag from selecting text.
    event.preventDefault();
    element.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      panel: frame,
      start: vertical ? event.clientY : event.clientX,
      // What it shows, which is less than `size` where the window squeezed it.
      startSize: measure(frame),
      max: getMaxSize(frame, max, vertical),
      size: measure(frame)
    };
    setDragging(true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (drag?.pointerId !== event.pointerId) {
      return;
    }
    const delta = vertical
      ? drag.start - event.clientY
      : event.clientX - drag.start;
    drag.size = clamp(drag.startSize + delta, min, drag.max);
    drag.panel.style[property] = `${drag.size}px`;
  };

  const handlePointerEnd = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (drag?.pointerId !== event.pointerId) {
      return;
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current = null;
    // A drag that didn't move the panel keeps the size it comes back to when
    // there's room again.
    if (drag.size !== drag.startSize) {
      // The new size must be rendered before the panel's style is handed
      // back to React, or it would flash back to its old size.
      // eslint-disable-next-line react-dom/no-flush-sync
      flushSync(() => onSizeChange(drag.size));
    }
    drag.panel.style[property] = "";
    setDragging(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const frame = event.currentTarget.parentElement;
    if (!frame) {
      return;
    }
    const current = measure(frame);
    const grow = vertical ? "ArrowUp" : "ArrowRight";
    const shrink = vertical ? "ArrowDown" : "ArrowLeft";
    const next =
      event.key === grow
        ? current + RESIZE_STEP
        : event.key === shrink
          ? current - RESIZE_STEP
          : event.key === "Home"
            ? min
            : event.key === "End"
              ? max
              : undefined;
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    onSizeChange(clamp(next, min, getMaxSize(frame, max, vertical)));
  };

  return (
    <View
      role="separator"
      aria-label={label}
      aria-orientation={vertical ? "horizontal" : "vertical"}
      aria-valuenow={size}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      position="absolute"
      zIndex={10}
      // Centered on the edge: the gap between the sidebar and the messages,
      // or between the messages and the composer.
      {...(vertical
        ? { top: -2, left: 0, right: 0, height: 11, cursor: "ns-resize" }
        : { top: 0, bottom: 0, right: -5, width: 9, cursor: "ew-resize" })}
      alignItems="center"
      justifyContent="center"
      // The primary line shows focus instead of the browser's ring.
      outlineStyle="none"
      style={{ touchAction: "none" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}>
      <View
        {...(vertical
          ? { height: 2, width: "100%" }
          : { width: 2, height: "100%" })}
        backgroundColor={
          hovered || focused || dragging ? "primary" : "transparent"
        }
      />
    </View>
  );
};

/** A message's text and files, under its author's name. */
const MessageContent = ({ message }: { message: ChatClientMessage }) => (
  <>
    {message.text ? (
      <PromptMessage.Content>{message.text}</PromptMessage.Content>
    ) : null}
    {message.files?.length ? (
      <View flexDirection="row" flexWrap="wrap" gap="lg">
        {message.files.map(file => (
          <Attachment
            key={file.url}
            uri={file.url}
            name={file.filename ?? "Attachment"}
            mimeType={file.mediaType}
          />
        ))}
      </View>
    ) : null}
  </>
);

/** Focuses a dialog's first field once it opens. */
const FocusFirstField = () => {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current
      ?.closest('[role="dialog"], dialog')
      ?.querySelector<HTMLElement>("input:not([disabled]), textarea")
      ?.focus();
  }, []);

  return <View ref={ref as never} display="none" />;
};

/**
 * A team chat block: a sidebar of channels with a search box, unread counts
 * and an Add channel button, beside the open channel's header (its name,
 * topic, and pinned messages and members buttons), its messages (by day,
 * under each author's name and avatar, with who is typing) and a composer
 * that sends text, emoji and files.
 *
 * The chrome (`chromeColor`, `chromeBackground`) shows around the `canvas`
 * messages. On small screens the sidebar opens over the page from the
 * header's menu button. Drag the sidebar's edge, or the line above the
 * composer, to resize them (or focus it and use the arrow keys, Home and
 * End). It fills its container, which must have a height.
 */
export const ChatClient = ({
  channels: channelsProp,
  defaultChannels = NO_CHANNELS,
  onChannelsChange,
  channel: channelProp,
  defaultChannel,
  onChannelChange,
  messages: messagesProp,
  defaultMessages = NO_MESSAGES,
  onMessagesChange,
  user = ME,
  onSend,
  onAddChannel,
  typing = NO_TYPING,
  onPinnedPress,
  onMembersPress,
  locale,
  chromeColor = "elevated",
  chromeBackground,
  ...props
}: ChatClientProps) => {
  const [channels, setChannels] = useControllableState({
    prop: channelsProp,
    defaultProp: defaultChannels,
    onChange: onChannelsChange
  });
  const [channelId, setChannelId] = useControllableState({
    prop: channelProp,
    defaultProp: defaultChannel ?? channels[0]?.id ?? "",
    onChange: onChannelChange
  });
  const [messages, setMessages] = useControllableState({
    prop: messagesProp,
    defaultProp: defaultMessages,
    onChange: onMessagesChange
  });
  const [query, setQuery] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [adding, setAdding] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState<number>(
    CHAT_CLIENT_PANEL_SIZES.sidebar.initial
  );
  // Unset until the composer is resized: then it fits its text.
  const [composerHeight, setComposerHeight] = useState<number>();
  // Over the page on small screens, so it needs its own background there.
  const overlay = useMedia()["max-md"] ?? false;
  const formName = `chat-client-channel-${useId()}`;
  const nextIdRef = useRef(0);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);

    return () => clearInterval(timer);
  }, []);

  const active = channels.find(item => item.id === channelId) ?? channels[0];
  const search = query.trim().toLocaleLowerCase();
  const shown = channels.filter(item =>
    item.name.toLocaleLowerCase().includes(search)
  );
  const days = active
    ? groupChatClientMessages(
        messages.filter(message => message.channelId === active.id)
      )
    : [];
  const typingText = formatChatClientTyping(typing);
  const time = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit"
  });

  const select = (id: string) => {
    // Keeps what was typed in the channel being left, for when it reopens.
    const draft = composerRef.current?.value ?? "";
    if (active) {
      setDrafts(current => ({ ...current, [active.id]: draft }));
    }
    setChannelId(id);
    setSidebarOpen(false);
    if (channels.some(item => item.id === id && item.unreadCount)) {
      setChannels(current =>
        current.map(item =>
          item.id === id ? { ...item, unreadCount: 0 } : item
        )
      );
    }
  };

  const add = async (typed: string) => {
    const name = toChatClientChannelName(typed);
    if (!name) {
      return;
    }
    const existing = channels.find(item => item.name === name);
    if (!existing) {
      const created = { id: name, name };
      await onAddChannel?.(created);
      setChannels(current => [...current, created]);
    }
    select(existing?.id ?? name);
  };

  const send = async ({ text, files }: PromptInputMessage) => {
    if (!active) {
      return;
    }
    const message: ChatClientMessage = {
      id: `${Date.now().toString(36)}-${nextIdRef.current++}`,
      channelId: active.id,
      author: user,
      sentAt: new Date(),
      text: text.trim(),
      ...(files.length > 0 ? { files } : {})
    };
    await onSend?.(message);
    setMessages(current => [...current, message]);
  };

  return (
    <View
      position="relative"
      // A stacking context, so the background paints under the content.
      zIndex={0}
      flex={1}
      flexDirection="row"
      minHeight={0}
      overflow="hidden"
      borderRadius="container"
      borderWidth={1}
      borderColor="hairline"
      backgroundColor={chromeColor as never}
      {...props}>
      {chromeBackground ? (
        <View
          aria-hidden={true}
          position="absolute"
          inset={0}
          zIndex={-1}
          overflow="hidden"
          pointerEvents="none">
          {chromeBackground}
        </View>
      ) : null}
      {sidebarOpen ? (
        <View
          aria-hidden={true}
          display="none max-md:flex"
          position="absolute"
          inset={0}
          zIndex={20}
          backgroundColor="black/30"
          onPress={() => setSidebarOpen(false)}
        />
      ) : null}
      <View
        display={sidebarOpen ? "flex" : "flex max-md:none"}
        position="relative max-md:absolute"
        top={0}
        bottom={0}
        left={0}
        zIndex={30}
        width={sidebarWidth}
        minWidth={CHAT_CLIENT_PANEL_SIZES.sidebar.min}
        // Gives way to the main column, down to its minimum width.
        flexShrink={1}
        backgroundColor={(overlay ? chromeColor : "transparent") as never}>
        <NavigationSidebar aria-label="Channels">
          <NavigationSidebar.Header>
            <Form
              name={`${formName}-search`}
              {...({ role: "search" } as object)}
              initialValues={{ query: "" }}>
              <Field
                name="query"
                size="sm"
                clearable={true}
                onChange={({
                  get,
                  atoms
                }: CallbackContext<FieldAtoms<string>>) =>
                  setQuery(get(atoms.value) ?? "")
                }>
                <Input>
                  <Input.TextBox>
                    {/* Decorative: the list filters as you type. */}
                    <Field.Icon
                      position="start"
                      aria-hidden={true}
                      tabIndex={-1}>
                      <Search />
                    </Field.Icon>
                    <Input.TextBox.Value
                      aria-label="Search channels"
                      placeholder="Search"
                    />
                  </Input.TextBox>
                </Input>
              </Field>
            </Form>
          </NavigationSidebar.Header>
          <NavigationSidebar.Body>
            <NavigationSidebar.Group label="Channels">
              {shown.map(item => {
                // No count for 0.
                const unread =
                  item.unreadCount === 0 ? undefined : item.unreadCount;

                return (
                  <NavigationSidebar.Item
                    key={item.id}
                    icon={
                      <Hash aria-hidden={true} size={16} color="currentColor" />
                    }
                    active={item.id === active?.id}
                    aria-label={
                      unread ? `${item.name}, ${unread} unread` : undefined
                    }
                    end={
                      unread ? (
                        <View
                          render="span"
                          aria-hidden={true}
                          minWidth={20}
                          height={20}
                          paddingHorizontal="lg"
                          alignItems="center"
                          justifyContent="center"
                          borderRadius="md"
                          backgroundColor="surface-active">
                          <BodyText
                            render="span"
                            size="xs"
                            color="ink"
                            fontWeight="600">
                            {unread}
                          </BodyText>
                        </View>
                      ) : undefined
                    }
                    onPress={() => select(item.id)}>
                    {item.name}
                  </NavigationSidebar.Item>
                );
              })}
              {shown.length === 0 && search ? (
                <BodyText
                  size="sm"
                  color="subtle"
                  paddingHorizontal="2xl"
                  paddingVertical="xl">
                  No channels match “{query.trim()}”
                </BodyText>
              ) : null}
              {onAddChannel ? (
                <NavigationSidebar.Item
                  icon={
                    <Plus aria-hidden={true} size={16} color="currentColor" />
                  }
                  onPress={() => setAdding(true)}>
                  Add channel
                </NavigationSidebar.Item>
              ) : null}
            </NavigationSidebar.Group>
          </NavigationSidebar.Body>
        </NavigationSidebar>
        {overlay ? null : (
          <Splitter
            panel="sidebar"
            label="Resize sidebar"
            size={sidebarWidth}
            onSizeChange={setSidebarWidth}
          />
        )}
      </View>
      <View
        flex={1}
        minWidth={overlay ? 0 : MAIN_MIN_WIDTH}
        flexDirection="column"
        paddingRight="xl max-md:lg"
        paddingBottom="xl max-md:lg"
        paddingLeft="zero max-md:lg">
        <View
          render="header"
          flexDirection="row"
          alignItems="center"
          gap="xl"
          flexShrink={0}
          minHeight={64}
          paddingHorizontal="3xl max-md:md"
          paddingVertical="xl">
          <View display="none max-md:flex">
            <IconButton
              label="Open channels"
              onPress={() => setSidebarOpen(true)}>
              <Menu />
            </IconButton>
          </View>
          <View flex={1} minWidth={0} gap="xs">
            {active ? (
              <>
                <View flexDirection="row" alignItems="center" gap="lg">
                  <Text display="flex" color="subtle">
                    <Hash aria-hidden={true} size={16} color="currentColor" />
                  </Text>
                  <BodyText
                    render="h2"
                    size="md"
                    color="emphasis"
                    fontWeight="600"
                    numberOfLines={1}>
                    {active.name}
                  </BodyText>
                </View>
                {active.topic ? (
                  <BodyText size="sm" color="subtle" numberOfLines={1}>
                    {active.topic}
                  </BodyText>
                ) : null}
              </>
            ) : null}
          </View>
          {active && onPinnedPress ? (
            <IconButton
              label="Pinned messages"
              onPress={() => onPinnedPress(active)}>
              <Pin />
            </IconButton>
          ) : null}
          {active && onMembersPress ? (
            <Button
              variant="ghost"
              size="sm"
              circular={active.memberCount === undefined}
              flexGrow={0}
              tooltip="Members"
              aria-label={
                active.memberCount === undefined
                  ? "Members"
                  : `Members, ${active.memberCount}`
              }
              onPress={() => onMembersPress(active)}>
              <Button.Icon>
                <Account />
              </Button.Icon>
              {active.memberCount === undefined ? null : (
                <Button.Text>{active.memberCount}</Button.Text>
              )}
            </Button>
          ) : null}
        </View>
        <Chat
          minHeight={MESSAGES_MIN_HEIGHT}
          backgroundColor="canvas"
          borderWidth={1}
          borderColor="hairline"
          borderRadius="container"
          overflow="hidden">
          {days.length === 0 ? (
            <Chat.EmptyState
              icon={<Hash aria-hidden={true} size={32} color="currentColor" />}
              title={active ? `Welcome to #${active.name}` : "No channels yet"}
              description={
                active
                  ? "This is the start of the channel. Say hello!"
                  : "Add a channel to start talking."
              }
            />
          ) : (
            <Chat.Content
              // A channel opens at its latest messages.
              key={active?.id}
              // The messages sit at the bottom, by the composer.
              flexGrow={1}
              justifyContent="flex-end"
              gap="6xl">
              {days.map(day => (
                <Fragment key={day.id}>
                  <Chat.Item>
                    <BodyText size="xs" color="subtle" textAlign="center">
                      {formatChatClientDay(day.date, now, locale)}
                    </BodyText>
                  </Chat.Item>
                  {day.groups.map(group => (
                    <Chat.Item key={group.id}>
                      <PromptMessage
                        avatar={
                          <Avatar
                            name={group.author.name}
                            src={group.author.avatar}
                            size="sm"
                          />
                        }>
                        <PromptMessage.Header>
                          <BodyText
                            size="sm"
                            color="emphasis"
                            fontWeight="600"
                            numberOfLines={1}>
                            {group.author.name}
                          </BodyText>
                          <BodyText
                            render="time"
                            size="xs"
                            color="subtle"
                            fontFamily="code"
                            fontWeight="400"
                            {...({
                              dateTime: group.sentAt.toISOString()
                            } as object)}>
                            {time.format(group.sentAt)}
                          </BodyText>
                        </PromptMessage.Header>
                        {group.messages.map(message => (
                          <MessageContent key={message.id} message={message} />
                        ))}
                      </PromptMessage>
                    </Chat.Item>
                  ))}
                </Fragment>
              ))}
            </Chat.Content>
          )}
          <View
            flexDirection="row"
            alignItems="center"
            gap="lg"
            flexShrink={0}
            minHeight={28}
            paddingHorizontal="4xl"
            paddingBottom="lg"
            aria-live="polite">
            {typingText ? (
              <>
                <Text display="flex" color="subtle">
                  <Loading aria-hidden={true} size={14} color="currentColor" />
                </Text>
                <BodyText size="xs" color="subtle">
                  {typingText}
                </BodyText>
              </>
            ) : null}
          </View>
          <Chat.ScrollButton />
        </Chat>
        {active ? (
          <View
            position="relative"
            flexShrink={0}
            minHeight={composerHeight}
            paddingTop="xl">
            <Splitter
              panel="composer"
              label="Resize composer"
              size={composerHeight ?? CHAT_CLIENT_PANEL_SIZES.composer.initial}
              onSizeChange={setComposerHeight}
            />
            <PromptInput
              // Each channel keeps its own draft.
              key={active.id}
              defaultValue={drafts[active.id] ?? ""}
              onSubmit={send}
              // Fills a resized composer.
              flexGrow={1}>
              <PromptInput.Header />
              <View flexDirection="row" alignItems="flex-end" flexGrow={1}>
                <PromptInput.Textarea
                  ref={composerRef}
                  aria-label={`Message #${active.name}`}
                  placeholder={`Message #${active.name}`}
                  flex={1}
                  alignSelf="stretch"
                  minHeight={46}
                  // Its text grows it up to its usual limit, or to the
                  // height it was resized to.
                  {...(composerHeight === undefined
                    ? {}
                    : { maxHeight: composerHeight })}
                  paddingTop="2xl"
                  paddingBottom="2xl"
                />
                <ComposerTools />
              </View>
            </PromptInput>
          </View>
        ) : null}
      </View>
      {onAddChannel ? (
        <Modal open={adding} onOpenChange={setAdding}>
          <Modal.Frame>
            <Modal.Content>
              <Modal.Header closable={true}>
                <Modal.Title>Add channel</Modal.Title>
              </Modal.Header>
              <FocusFirstField />
              <Form
                name={formName}
                initialValues={{ channelName: "" }}
                onSubmit={async ({ get, atoms }) => {
                  await add(String(get(atoms.values).channelName));
                  setAdding(false);
                }}>
                <Field name="channelName" required={true}>
                  <Field.Label>Channel name</Field.Label>
                  <Input>
                    <Input.TextBox>
                      <Input.TextBox.Value placeholder="e.g. launch-room" />
                    </Input.TextBox>
                  </Input>
                </Field>
              </Form>
            </Modal.Content>
            <Modal.Footer>
              <Modal.Footer.Actions.Secondary>
                <Button variant="secondary" onPress={() => setAdding(false)}>
                  <Button.Text>Cancel</Button.Text>
                </Button>
              </Modal.Footer.Actions.Secondary>
              <Modal.Footer.Actions.Primary>
                <Button
                  variant="primary"
                  type="submit"
                  {...({ form: formName } as object)}>
                  <Button.Text>Add</Button.Text>
                </Button>
              </Modal.Footer.Actions.Primary>
            </Modal.Footer>
          </Modal.Frame>
        </Modal>
      ) : null}
    </View>
  );
};

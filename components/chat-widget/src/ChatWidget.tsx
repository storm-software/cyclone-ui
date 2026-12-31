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
import { Avatar, AvatarGroup } from "@cyclone-ui/avatar";
import { Badge } from "@cyclone-ui/badge";
import { Button } from "@cyclone-ui/button";
import { Chat } from "@cyclone-ui/chat";
import { containerShadows } from "@cyclone-ui/container";
import { ContextMenu } from "@cyclone-ui/context-menu";
import { ChatRound, ChevronDown, Close } from "@cyclone-ui/icons";
import { SpinCube } from "@cyclone-ui/icons/vectors/SpinCube";
import type { PromptInputMessage } from "@cyclone-ui/prompt-input";
import { PromptInput } from "@cyclone-ui/prompt-input";
import { PromptMessage } from "@cyclone-ui/prompt-message";
import { Suggestion, Suggestions } from "@cyclone-ui/suggestion";
import { Trace } from "@cyclone-ui/trace";
import { AnimatePresence } from "@tamagui/animate-presence";
import type { TamaguiElement, ViewProps } from "@tamagui/core";
import { isWeb, useMedia, View } from "@tamagui/core";
import { useControllableState } from "@tamagui/use-controllable-state";
import { Fragment, useEffect, useRef, useState } from "react";
import { useWindowDimensions } from "react-native";
import type { ChatWidgetChat, ChatWidgetMessage } from "./utils";
import { CHAT_WIDGET_INITIAL_STATE, syncChatWidgetState } from "./utils";

/** How many chats the taskbar shows when the rest go in its menu. */
const VISIBLE_CHATS = 3;

// A `+1` would take an avatar's place to hide one avatar, so one chat more
// than `VISIBLE_CHATS` shows them all, and the menu holds two or more.
const getVisibleCount = (total: number) =>
  total > VISIBLE_CHATS + 1 ? VISIBLE_CHATS : total;

// The gap between the widget and the corner of the page, in pixels.
const INSET = 16;

// An elevated `Container`'s surface, with `Chat`'s hairline border. Not a `Container`, whose full-width
// wrapper and default radius don't suit a box that fits its content.
const SURFACE = {
  backgroundColor: "elevated",
  borderWidth: 1,
  borderColor: "hairline",
  boxShadow: containerShadows.elevated
} as const;

// `Chat.Download`'s look, for the header's buttons.
const HEADER_BUTTON = {
  size: "sm",
  variant: "ghost",
  paddingHorizontal: "lg",
  flexGrow: 0
} as const;

// A native badge can't rise above the next avatar, which covers its right side.
const NATIVE_BADGE = isWeb
  ? {}
  : ({ anchorOrigin: { vertical: "top", horizontal: "left" } } as const);

const TIME = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit"
});

const formatTime = (sentAt: ChatWidgetMessage["sentAt"]) =>
  sentAt === undefined ? "" : TIME.format(new Date(sentAt));

// Native has no `CSS.escape`, and no selectors to use this in.
const chatSelector = (id: string) =>
  isWeb ? `[data-chat-id="${CSS.escape(id)}"]` : "";

const unreadLabel = (name: string, unread: number) =>
  unread > 0
    ? `${name}, ${unread} unread ${unread === 1 ? "message" : "messages"}`
    : name;

export interface ChatWidgetProps extends Omit<ViewProps, "children"> {
  /** The open chats, in the order the taskbar first lists them. */
  chats: ChatWidgetChat[];
  /** The expanded chat's id, or `null` while minimized. Makes it controlled. */
  openChatId?: string | null;
  /** The expanded chat's id when uncontrolled. Defaults to `null`. */
  defaultOpenChatId?: string | null;
  /** Called when a chat is expanded, or with `null` when it is minimized. */
  onOpenChatChange?: (chatId: string | null) => void;
  /**
   * Called with a chat's id and the message (text and files, as data URLs)
   * sent from its composer or quick replies. Add it to the chat's `messages`.
   * The composer clears once it returns, or once its promise resolves.
   */
  onSend: (chatId: string, message: PromptInputMessage) => void | Promise<void>;
  /**
   * Called with an agent chat's id by the composer's stop button, shown while
   * the chat's `status` is `submitted` or `streaming`.
   */
  onStop?: (chatId: string) => void;
  /**
   * Called by the close button in a chat's header, and for every chat by the
   * dock's close button (shown while it is hovered or focused): remove the
   * chat from `chats`. Without it there are no close buttons.
   */
  onClose?: (chatId: string) => void;
}

/**
 * Chats in the bottom-right corner of the page. Minimized, they are a taskbar
 * of overlapping avatars with unread counts: up to four, or the three most
 * recent and a count of the rest that opens a menu of every chat. A new message from the other side counts as unread and moves its chat
 * to the front. Pressing an avatar expands its chat above the taskbar, with
 * a header, the messages (files and quick replies included) and a composer.
 * A chat with an AI agent (`agent`) marks it with an AI icon and streams its
 * replies like `Chat`, following the chat's `status`.
 */
export const ChatWidget = ({
  chats,
  openChatId: openChatIdProp,
  defaultOpenChatId = null,
  onOpenChatChange,
  onSend,
  onStop,
  onClose,
  ...props
}: ChatWidgetProps) => {
  const [openChatId, setOpenChatId] = useControllableState<string | null>({
    prop: openChatIdProp,
    defaultProp: defaultOpenChatId,
    onChange: onOpenChatChange
  });
  const active = chats.find(chat => chat.id === openChatId);
  const activeId = active?.id ?? null;

  const visible = getVisibleCount(chats.length);
  // Derived from the previous render's chats, to spot new messages.
  const [synced, setSynced] = useState(() =>
    syncChatWidgetState(CHAT_WIDGET_INITIAL_STATE, chats, activeId, visible)
  );
  let state = synced;
  if (state.chats !== chats || state.openChatId !== activeId) {
    state = syncChatWidgetState(state, chats, activeId, visible);
    setSynced(state);
  }

  const byId = new Map(chats.map(chat => [chat.id, chat]));
  const ordered = state.order.flatMap(id => byId.get(id) ?? []);
  const shown = ordered.slice(0, visible);
  const hiddenUnread = ordered
    .slice(visible)
    .reduce((sum, chat) => sum + (state.unread[chat.id] ?? 0), 0);

  const rootRef = useRef<TamaguiElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  // Set when a chat is picked from the menu, whose focus trap holds on to
  // focus until it closes: the composer takes it then.
  const pickedRef = useRef(false);
  // Only a chat the user opens takes focus, not one open on the first render.
  const [focusComposer, setFocusComposer] = useState(false);
  // The dock's close button shows while the pointer, or keyboard focus, is on
  // the dock.
  const [dockHovered, setDockHovered] = useState(false);
  const [dockFocused, setDockFocused] = useState(false);
  // Touch screens can't hover the dock to reveal its close button.
  const touchable = (useMedia().touchable ?? false) || !isWeb;
  const screen = useWindowDimensions();

  const open = (chatId: string | null) => {
    setOpenChatId(chatId);
    setFocusComposer(chatId !== null);
  };

  // Focus to the composer, or back to the taskbar once the panel (and the
  // button pressed in it) is gone.
  const focus = (selector: string) => {
    if (isWeb) {
      (rootRef.current as HTMLElement | null)
        ?.querySelector<HTMLElement>(selector)
        ?.focus();
    }
  };

  useEffect(() => {
    // On native it would open the keyboard over the chat.
    if (isWeb && focusComposer) {
      (rootRef.current as HTMLElement | null)
        ?.querySelector<HTMLElement>("textarea")
        ?.focus();
    }
  }, [activeId, focusComposer]);

  // Runs of messages from one sender, each shown as one turn, as in `Chat`.
  const turns: ChatWidgetMessage[][] = [];
  for (const message of active?.messages ?? []) {
    const previous = turns.at(-1)?.at(-1);
    if (previous?.from === message.from && previous.author === message.author) {
      turns.at(-1)!.push(message);
    } else {
      turns.push([message]);
    }
  }
  // Quick replies to the last message, above the composer.
  const lastMessage = active?.messages.at(-1);
  const suggestions =
    lastMessage?.from === "user" ? undefined : lastMessage?.suggestions;
  const thinking = active?.status === "submitted";

  return (
    <View
      ref={rootRef}
      position="fixed"
      right={INSET}
      bottom={INSET}
      zIndex={1000}
      alignItems="flex-end"
      gap="2xl"
      pointerEvents="box-none"
      {...props}>
      <AnimatePresence>
        {active ? (
          <View
            key="panel"
            // Rises and grows out of the taskbar, and sinks back into it.
            // Naming `exit` keeps the exit timing (see `Alert`).
            transition={{ duration: "200ms", exit: "150ms ease-in" }}
            transformOrigin="bottom right"
            opacity="1 enter:0 exit:0"
            y="zero enter:4xl exit:4xl"
            scale="1 enter:0.96 exit:0.96">
            <View
              key={active.id}
              role="region"
              aria-label={active.name}
              {...SURFACE}
              // The transcript sits on the page's canvas, as in `Chat`.
              backgroundColor="canvas"
              borderRadius="container"
              overflow="hidden"
              width={420}
              height={640}
              // Room for the taskbar under it.
              {...(isWeb
                ? {
                    maxWidth: `calc(100vw - ${INSET * 2}px)`,
                    maxHeight: `calc(100dvh - ${INSET * 2 + 90}px)`
                  }
                : {
                    maxWidth: screen.width - INSET * 2,
                    // And the status bar over it.
                    maxHeight: screen.height - INSET * 2 - 120
                  })}>
              <View
                flexDirection="row"
                alignItems="center"
                gap="xl"
                padding="4xl"
                borderBottomWidth={1}
                borderColor="hairline"
                backgroundColor="elevated">
                <Avatar
                  src={active.src}
                  name={active.name}
                  agent={active.agent}
                  size="sm"
                  showName={true}
                  description={active.description || undefined}
                  flex={1}
                />
                <Button
                  {...HEADER_BUTTON}
                  tooltip="Minimize"
                  onPress={() => {
                    open(null);
                    // Its own button, or the menu's while it is in the menu.
                    focus(`${chatSelector(active.id)}, [data-chat-more]`);
                  }}>
                  <Button.Icon>
                    <ChevronDown />
                  </Button.Icon>
                </Button>
                {onClose ? (
                  <Button
                    {...HEADER_BUTTON}
                    tooltip="Close chat"
                    onPress={() => {
                      open(null);
                      onClose(active.id);
                      focus(`[data-chat-id]:not(${chatSelector(active.id)})`);
                    }}>
                    <Button.Icon>
                      <Close />
                    </Button.Icon>
                  </Button>
                ) : null}
              </View>

              <Chat>
                {turns.length > 0 || thinking ? (
                  <Chat.Content
                    aria-busy={thinking || active.status === "streaming"}>
                    {turns.map(turn => {
                      const last = turn.at(-1)!;
                      const user = last.from === "user";
                      const time = formatTime(last.sentAt);
                      const author =
                        last.author ?? (user ? "You" : active.name);

                      return (
                        <Chat.Item
                          key={turn[0]!.id}
                          // An agent's reply streams in under the user's
                          // message, which scrolls near the top.
                          scrollAnchor={user && active.agent}>
                          <PromptMessage from={user ? "user" : "assistant"}>
                            {turn.map(message => (
                              <Fragment key={message.id}>
                                {message.files?.length ? (
                                  <View
                                    flexDirection="row"
                                    flexWrap="wrap"
                                    justifyContent={
                                      user ? "flex-end" : "flex-start"
                                    }
                                    gap="lg">
                                    {message.files.map(file => (
                                      <Attachment
                                        key={file.url}
                                        uri={file.url}
                                        name={file.filename ?? "Attachment"}
                                        mimeType={file.mediaType}
                                        unsafe={file.unsafe}
                                      />
                                    ))}
                                  </View>
                                ) : null}
                                {message.text ? (
                                  <PromptMessage.Content color="emphasis">
                                    {message.text}
                                  </PromptMessage.Content>
                                ) : null}
                              </Fragment>
                            ))}
                            <PromptMessage.Header color="subtle">
                              {time ? `${author} · ${time}` : author}
                            </PromptMessage.Header>
                          </PromptMessage>
                        </Chat.Item>
                      );
                    })}
                    {thinking ? (
                      <Chat.Item>
                        <PromptMessage from="assistant">
                          <Trace.Line status="running">
                            <Trace.Icon>
                              <SpinCube />
                            </Trace.Icon>
                            <Trace.Title>Thinking...</Trace.Title>
                          </Trace.Line>
                        </PromptMessage>
                      </Chat.Item>
                    ) : null}
                  </Chat.Content>
                ) : (
                  <Chat.EmptyState
                    icon={<ChatRound animated={true} />}
                    description="Send a message to start the conversation"
                  />
                )}
                <Chat.ScrollButton />
              </Chat>

              <View gap="xl" paddingHorizontal="4xl" paddingBottom="4xl">
                {suggestions?.length ? (
                  <Suggestions role="group" aria-label="Quick replies">
                    {suggestions.map(suggestion => (
                      <Suggestion
                        key={suggestion}
                        suggestion={suggestion}
                        onClick={text =>
                          void onSend(active.id, { text, files: [] })
                        }
                      />
                    ))}
                  </Suggestions>
                ) : null}
                <PromptInput
                  status={active.status}
                  onStop={onStop ? () => onStop(active.id) : undefined}
                  onSubmit={(message: PromptInputMessage) =>
                    onSend(active.id, message)
                  }>
                  <PromptInput.Header />
                  <PromptInput.Textarea placeholder="Type your reply" />
                  <PromptInput.Footer>
                    <PromptInput.Tools>
                      <PromptInput.AddAttachments />
                    </PromptInput.Tools>
                    <PromptInput.Submit />
                  </PromptInput.Footer>
                </PromptInput>
              </View>
            </View>
          </View>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {chats.length > 0 ? (
          <View
            key="dock"
            // Room for the close button over its corner.
            position="relative"
            transition={{ duration: "200ms", exit: "150ms ease-in" }}
            transformOrigin="bottom right"
            opacity="1 enter:0 exit:0"
            scale="1 enter:0.9 exit:0.9"
            onMouseEnter={() => setDockHovered(true)}
            onMouseLeave={() => setDockHovered(false)}
            // Keyboard focus only: minimizing a chat with the mouse moves focus
            // back to the dock, which mustn't keep the button up.
            onFocus={event =>
              setDockFocused(
                isWeb &&
                  (event.target as unknown as HTMLElement).matches(
                    ":focus-visible"
                  )
              )
            }
            onBlur={event => {
              const dock = event.currentTarget as unknown as HTMLElement;
              if (!isWeb || !dock.contains(event.relatedTarget)) {
                setDockFocused(false);
              }
            }}>
            <AvatarGroup
              role="group"
              aria-label="Chats"
              group="chatWidgetDock"
              size="md"
              // Tight, and spread out while hovered or focused.
              spacing="sm"
              spacingOnHover="md"
              // The avatars' rings match the taskbar.
              // (`group-hover` styles descendants only, so the dock itself uses `hover`.)
              ringColor="floating group-hover/chatWidgetDock:floating-hovered"
              {...SURFACE}
              borderWidth={0}
              backgroundColor="floating hover:floating-hovered"
              // A pill: the `full` radius token is 100%, which draws an ellipse.
              borderRadius={1000}
              // Room for the open chat's 3px ring.
              padding="lg">
              {shown.map(chat => {
                const unread = state.unread[chat.id] ?? 0;
                const expanded = chat.id === activeId;

                return (
                  <Badge
                    key={chat.id}
                    badgeContent={unread}
                    theme="brand"
                    color="primary"
                    overlap="circular"
                    {...NATIVE_BADGE}
                    // Its ring over the next avatar.
                    {...(expanded ? { zIndex: 1 } : {})}>
                    {/* The button fills the avatar, under its status dot: around
                        it, the button's `overflow: hidden` circle would clip the
                        dot, which sits over the avatar's edge. */}
                    <Avatar src={chat.src} name={chat.name} agent={chat.agent}>
                      <Button
                        data-chat-id={chat.id}
                        variant="ghost"
                        size="10xl"
                        circular={true}
                        tight={true}
                        position="absolute"
                        inset={0}
                        width="100%"
                        height="100%"
                        tooltip={chat.name}
                        aria-label={unreadLabel(chat.name, unread)}
                        aria-expanded={expanded}
                        // Spread: an undefined prop would replace the focus ring.
                        {...(expanded ? { boxShadow: "ring" } : {})}
                        onPress={() => open(expanded ? null : chat.id)}
                      />
                    </Avatar>
                  </Badge>
                );
              })}
              {ordered.length > visible ? (
                <ContextMenu
                  size="sm"
                  placement="top-end"
                  open={menuOpen}
                  onOpenChange={setMenuOpen}
                  onValueChange={(chatId: string) => {
                    setMenuOpen(false);
                    pickedRef.current = true;
                    open(chatId);
                  }}>
                  <Badge
                    badgeContent={hiddenUnread}
                    theme="brand"
                    color="primary"
                    overlap="circular"
                    {...NATIVE_BADGE}>
                    <ContextMenu.Trigger asChild={true}>
                      <Button
                        data-chat-more=""
                        variant="ghost"
                        size="10xl"
                        circular={true}
                        tight={true}
                        // No tooltip: it would cover the menu.
                        aria-label={unreadLabel("All chats", hiddenUnread)}>
                        <AvatarGroup.Count>
                          {`+${ordered.length - visible}`}
                        </AvatarGroup.Count>
                      </Button>
                    </ContextMenu.Trigger>
                  </Badge>
                  <ContextMenu.Content
                    minWidth={240}
                    onCloseAutoFocus={event => {
                      if (pickedRef.current) {
                        pickedRef.current = false;
                        event.cancel();
                        focus("textarea");
                      }
                    }}>
                    <ContextMenu.Content.ScrollView>
                      {ordered.map(chat => {
                        const unread = state.unread[chat.id] ?? 0;

                        return (
                          <ContextMenu.Item
                            key={chat.id}
                            value={chat.id}
                            aria-label={unreadLabel(chat.name, unread)}>
                            <ContextMenu.Item.Icon>
                              <Avatar
                                src={chat.src}
                                name={chat.name}
                                agent={chat.agent}
                                size="xs"
                                aria-hidden={true}
                              />
                            </ContextMenu.Item.Icon>
                            <ContextMenu.Item.Label>
                              {chat.name}
                            </ContextMenu.Item.Label>
                            {unread > 0 ? (
                              // Red, like the avatars' badges.
                              <ContextMenu.Item.Badge
                                badgeContent={unread}
                                theme="brand"
                                color="primary"
                              />
                            ) : null}
                          </ContextMenu.Item>
                        );
                      })}
                    </ContextMenu.Content.ScrollView>
                  </ContextMenu.Content>
                </ContextMenu>
              ) : null}
            </AvatarGroup>
            <AnimatePresence>
              {onClose && (dockHovered || dockFocused || touchable) ? (
                <View
                  key="close"
                  position="absolute"
                  // Half off the corner, mostly clear of the count's badge.
                  top={-12}
                  right={-12}
                  zIndex={1}
                  // Grows out of the corner, and shrinks back into it. Not
                  // from 0: a `scale(0)` transform doesn't interpolate.
                  transition={{ duration: "150ms", exit: "100ms ease-in" }}
                  opacity="1 enter:0 exit:0"
                  scale="1 enter:0.4 exit:0.4">
                  <Button
                    variant="ghost"
                    circular={true}
                    size="xs"
                    tooltip="Close all chats"
                    onPress={() => {
                      open(null);
                      for (const chat of chats) {
                        onClose(chat.id);
                      }
                    }}>
                    <Button.Icon>
                      <Close animated={true} />
                    </Button.Icon>
                  </Button>
                </View>
              ) : null}
            </AnimatePresence>
          </View>
        ) : null}
      </AnimatePresence>
    </View>
  );
};

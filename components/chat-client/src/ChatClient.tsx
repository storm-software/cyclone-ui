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

import { AlertDialog } from "@cyclone-ui/alert-dialog";
import { Attachment } from "@cyclone-ui/attachment";
import { Avatar, AvatarDetailsCard } from "@cyclone-ui/avatar";
import { BodyText } from "@cyclone-ui/body-text";
import type { ButtonProps } from "@cyclone-ui/button";
import { ActionButtons, Button } from "@cyclone-ui/button";
import { Chat } from "@cyclone-ui/chat";
import { ContextMenu } from "@cyclone-ui/context-menu";
import { Empty } from "@cyclone-ui/empty";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import {
  Account,
  Close,
  Compass,
  DotsHorizontal,
  Edit,
  EmojiSmile,
  Flag,
  Hash,
  Loading,
  Lock,
  Menu,
  Message,
  Paperclip,
  Phone,
  Pin,
  PinOff,
  Plus,
  Reply,
  Search,
  Security,
  Trash
} from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { Modal } from "@cyclone-ui/modal";
import { NavigationSidebar } from "@cyclone-ui/navigation-sidebar";
import { Popover } from "@cyclone-ui/popover";
import type { PromptInputMessage } from "@cyclone-ui/prompt-input";
import { PromptInput, usePromptInput } from "@cyclone-ui/prompt-input";
import { PromptMessage } from "@cyclone-ui/prompt-message";
import type { CallbackContext, FieldAtoms } from "@cyclone-ui/state/form";
import { Switch } from "@cyclone-ui/switch";
import { TextArea } from "@cyclone-ui/text-area";
import type { UserPickerUser } from "@cyclone-ui/user-picker";
import { UserPicker } from "@cyclone-ui/user-picker";
import { isSameAddress, parseAddress } from "@cyclone-ui/user-picker/utils";
import type { MediaQueryKey, ViewProps } from "@tamagui/core";
import { Text, useMedia, View, withStaticProperties } from "@tamagui/core";
import { Image } from "@tamagui/image";
import { useControllableState } from "@tamagui/use-controllable-state";
import type { KeyboardEvent, PointerEvent, ReactNode, RefObject } from "react";
import {
  createContext,
  Fragment,
  use,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from "react";
import { flushSync } from "react-dom";
import type {
  ChatClientAuthor,
  ChatClientMessage,
  ChatClientPresence
} from "./utils";
import {
  formatChatClientDay,
  formatChatClientNames,
  formatChatClientTyping,
  groupChatClientMessages,
  splitChatClientMentions,
  toChatClientChannelName,
  toggleChatClientReaction
} from "./utils";

/** A channel in the sidebar, or a direct conversation. */
export interface ChatClientChannel {
  id: string;
  /** The name, shown after a `#` (or, when `direct`, the other person's). */
  name: string;
  /** What the channel is for, under its name in the header. */
  topic?: string;
  /**
   * More about the channel, such as who it's for and its rules: shown while
   * it has no messages, and on its invitation.
   */
  description?: string;
  /** Messages the user hasn't read. Opening the channel clears it. */
  unreadCount?: number;
  /**
   * Unread messages that mention the user: a `primary` count, shown even
   * when `muted`. Opening the channel clears it.
   */
  mentionCount?: number;
  /**
   * How many people are in it, on the header's members button. Defaults to
   * the number of `members`.
   */
  memberCount?: number;
  /**
   * Who is in it, by address (or `Name <address>`): edited with Add and Edit
   * channel, and picked with New message.
   */
  members?: string[];
  /**
   * A direct conversation, named for the other person: their `avatar` and
   * `presence` instead of a `#`, under Direct messages.
   */
  direct?: boolean;
  /**
   * The channel's picture, in place of its `#` (or, when `direct`, the
   * other person's avatar).
   */
  avatar?: string;
  /** When `direct`, the other person's presence. */
  presence?: ChatClientPresence;
  /**
   * The sidebar group it is listed in, such as "Favorites" or a space's
   * name. Defaults to "Direct messages" when `direct`, or "Channels".
   */
  section?: string;
  /** Only people who are invited can join: a lock instead of a `#`. */
  private?: boolean;
  /** Its messages are end-to-end encrypted: the header says so. */
  encrypted?: boolean;
  /** Notifications are off: its name is dimmed and its unread count hidden. */
  muted?: boolean;
  /**
   * An invitation the user hasn't answered, listed under Invites. Opening it
   * shows who sent it, with Join and Decline (`onInviteResponse`), in place
   * of the messages.
   */
  invite?: { from?: ChatClientAuthor };
  /**
   * There are older messages than the ones given: the messages start with a
   * Load earlier messages button, which calls `onLoadMore`.
   */
  hasMore?: boolean;
  /** The id of the last message the user read: a "New" line goes under it. */
  lastReadId?: string;
  /**
   * The user can't send messages here, such as without permission or in a
   * channel that was replaced: a note in place of the composer. `true` reads
   * "You can't send messages in this channel."
   */
  readOnly?: ReactNode;
  /**
   * The user can delete anyone's messages, pin messages, and edit the
   * channel (`onEditChannel`). Channels the user adds have it.
   */
  moderator?: boolean;
  /** A call is going on: the call button reads Join call. */
  callActive?: boolean;
}

export interface ChatClientProps extends ViewProps {
  /** The channels. Makes the list controlled; pass `onChannelsChange` too. */
  channels?: ChatClientChannel[];
  /** The channels when uncontrolled. */
  defaultChannels?: ChatClientChannel[];
  /**
   * Called when a channel is added, muted, joined or left, or opening one
   * clears its unread count.
   */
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
  /**
   * Called with the messages once the user sends, edits, deletes, pins or
   * reacts to one.
   */
  onMessagesChange?: (messages: ChatClientMessage[]) => void;
  /**
   * The signed-in user, who sends the composer's messages.
   *
   * @defaultValue `{ id: "me", name: "You" }`
   */
  user?: ChatClientAuthor;
  /**
   * Called with a message the user sends (with `replyTo` for a reply, and
   * `threadId` in a thread), before it is added to the messages. A rejected
   * promise keeps it in the composer, to try again.
   */
  onSend?: (message: ChatClientMessage) => void | Promise<void>;
  /**
   * Called with the emoji the user reacts to a message with, or takes back,
   * before the message's `reactions` change.
   */
  onReact?: (message: ChatClientMessage, key: string) => void | Promise<void>;
  /**
   * Shows Edit on the user's messages, which edits them in the composer.
   * Called with the new text before the message changes.
   */
  onEdit?: (message: ChatClientMessage, text: string) => void | Promise<void>;
  /**
   * Shows Delete on the user's messages (anyone's where they're a
   * `moderator`). Called once they confirm, before it reads "Message
   * deleted".
   */
  onDelete?: (message: ChatClientMessage) => void | Promise<void>;
  /** Shows Pin and Unpin on messages, in channels where the user is a `moderator`. */
  onPinChange?: (
    message: ChatClientMessage,
    pinned: boolean
  ) => void | Promise<void>;
  /** Shows Report on other people's messages. */
  onReport?: (message: ChatClientMessage) => void;
  /**
   * Called when the user asks for a `hasMore` channel's earlier messages; add
   * them to the messages. The button shows a spinner until a returned promise
   * settles.
   */
  onLoadMore?: (channel: ChatClientChannel) => void | Promise<void>;
  /**
   * Called when the user joins (`true`) or declines (`false`) an invitation,
   * before it is joined or removed.
   */
  onInviteResponse?: (
    channel: ChatClientChannel,
    accepted: boolean
  ) => void | Promise<void>;
  /**
   * Called as the user types in the open channel's composer, with whether it
   * has text: `false` once it is sent or cleared.
   */
  onTyping?: (channel: ChatClientChannel, typing: boolean) => void;
  /**
   * Shows an Add channel button, which asks for a name, a topic, a
   * description, a picture, its `members` and whether it is private, and
   * calls this with
   * the new channel before adding and opening it. Names are made lowercase
   * with hyphens, and an existing name opens that channel instead. The
   * picture is a `data:` URL.
   */
  onAddChannel?: (channel: ChatClientChannel) => void | Promise<void>;
  /**
   * Shows Edit channel in the header's menu where the user is a
   * `moderator` (not in direct conversations), which changes the same
   * fields as Add channel. Called with the changed channel before it
   * changes; its `id` stays the same.
   */
  onEditChannel?: (channel: ChatClientChannel) => void | Promise<void>;
  /** Shows Browse channels in the sidebar, such as for a channel directory. */
  onBrowseChannelsPress?: () => void;
  /** Shows New message under Direct messages, to pick someone to message. */
  onNewDirectMessagePress?: () => void;
  /**
   * Shows New message under Direct messages, which asks who to message (one
   * person, or several for a group) and calls this with the new direct
   * conversation before adding and opening it. Picking the same people as an
   * existing one opens it instead. Takes the place of
   * `onNewDirectMessagePress`.
   */
  onAddDirectMessage?: (channel: ChatClientChannel) => void | Promise<void>;
  /**
   * People the channel dialog's Members field and New message suggest by name
   * or address, with their avatars.
   */
  users?: readonly UserPickerUser[];
  /** The names of the people typing in the open channel. */
  typing?: string[];
  /** Shows a call button in the header. */
  onCallPress?: (channel: ChatClientChannel) => void;
  /** Shows a search button in the header, such as for a message search. */
  onSearchPress?: (channel: ChatClientChannel) => void;
  /** Shows a pinned messages button in the header. */
  onPinnedPress?: (channel: ChatClientChannel) => void;
  /** Shows a members button, with the channel's `memberCount`, in the header. */
  onMembersPress?: (channel: ChatClientChannel) => void;
  /**
   * Shows Mute and Unmute in the header's menu. Called before the channel's
   * `muted` changes.
   */
  onMutedChange?: (
    channel: ChatClientChannel,
    muted: boolean
  ) => void | Promise<void>;
  /** Shows Settings in the header's menu. */
  onSettingsPress?: (channel: ChatClientChannel) => void;
  /**
   * Shows Leave in the header's menu. Called once the user confirms, before
   * the channel is removed.
   */
  onLeaveChannel?: (channel: ChatClientChannel) => void | Promise<void>;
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
  /**
   * Fills the page edge to edge: drops the outer border and rounded corners,
   * for a full-screen layout. A media query key, such as `"max-sm"`, does so
   * only under that query, in CSS, so server-rendered HTML already matches.
   *
   * @defaultValue false
   */
  fullScreen?: boolean | MediaQueryKey;
  /**
   * Custom header actions, such as `ChatClient.HeaderAction`s, shown in the
   * open channel's header before its menu (not for invitations).
   */
  children?: ReactNode;
  /**
   * Header actions for the whole client, such as `ChatClient.Action`s (a
   * full-screen toggle), shown after the channel's menu whatever is open: a
   * channel, an invitation or nothing.
   */
  actions?: ReactNode;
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
  ["✔️", "Check mark"],
  ["👏", "Clapping hands"],
  ["🚀", "Rocket"],
  ["💯", "Hundred points"],
  ["😅", "Grinning face with sweat"],
  ["🙌", "Raising hands"],
  ["👋", "Waving hand"],
  ["💬", "Speech bubble"],
  ["🔍", "Magnifying glass"],
  ["🔗", "Link"],
  ["📎", "Paperclip"],
  ["📄", "Document"],
  ["📅", "Calendar"],
  ["😊", "Smiling face"],
  ["🤔", "Thinking face"],
  ["😍", "Smiling face with heart-eyes"],
  ["🤣", "Rolling on the floor laughing"],
  ["😭", "Loudly crying face"],
  ["😮", "Face with open mouth"],
  ["😎", "Smiling face with sunglasses"],
  ["🥳", "Partying face"],
  ["🤯", "Exploding head"],
  ["🙄", "Face with rolling eyes"],
  ["😴", "Sleeping face"],
  ["🤗", "Smiling face with open hands"],
  ["😉", "Winking face"],
  ["😢", "Crying face"],
  ["💔", "Broken heart"],
  ["💪", "Flexed biceps"],
  ["🤝", "Handshake"],
  ["✌️", "Victory hand"],
  ["🤦", "Person facepalming"],
  ["⭐", "Star"],
  ["✨", "Sparkles"],
  ["💡", "Light bulb"],
  ["📌", "Pushpin"],
  ["✅", "Check mark button"],
  ["❌", "Cross mark"],
  ["⚠️", "Warning"],
  ["🎯", "Direct hit"],
  ["☕", "Hot beverage"],
  ["🎂", "Birthday cake"],
  ["💀", "Skull"],
  ["👻", "Ghost"],
  ["👽", "Alien"],
  ["👾", "Alien monster"],
  ["🤖", "Robot"],
  ["🎤", "Microphone"],
  ["🎧", "Headphones"],
  ["🎺", "Trumpet"],
  ["🎷", "Saxophone"],
  ["🎸", "Guitar"],
  ["🎹", "Keyboard"],
  ["⚡", "Lightning"],
  ["🔋", "Battery"],
  ["🔌", "Plug"],
  ["🔦", "Flashlight"],
  ["🌙", "Moon"],
  ["🌑", "New moon face"],
  ["🌒", "First quarter moon face"],
  ["🌓", "Waxing crescent moon face"],
  ["🌔", "Full moon face"],
  ["🌕", "Waning crescent moon face"],
  ["🌖", "Last quarter moon face"],
  ["🌗", "Waning gibbous moon face"],
  ["🌘", "Waxing gibbous moon face"],
  ["☀️", "Sun"],
  ["🌍", "Earth globe"],
  ["🌎", "Earth globe 2"],
  ["🌐", "Globe with meridians"]
] as const;

const PRESENCE = {
  online: { status: "success", statusLabel: "Online" },
  unavailable: { status: "warning", statusLabel: "Away" },
  offline: { status: "default", statusLabel: "Offline" }
} as const;

/** An avatar's status dot for someone's presence. */
const presenceProps = (presence?: ChatClientPresence) =>
  presence ? PRESENCE[presence] : {};

/** A channel's name with its `#`; a direct conversation's is the person's. */
const channelTitle = (channel: ChatClientChannel) =>
  channel.direct ? channel.name : `#${channel.name}`;

/**
 * The other person's avatar, the channel's picture, a lock for a private
 * channel, or a `#`.
 */
const ChannelIcon = ({
  channel,
  large = false
}: {
  channel: ChatClientChannel;
  large?: boolean;
}) =>
  channel.direct || channel.avatar ? (
    // Decorative: the name (and, in the sidebar, the presence) is the label.
    <View aria-hidden={true}>
      <Avatar
        name={channel.name}
        src={channel.avatar}
        size={large ? "lg" : "xs"}
        // A channel's picture has rounded corners; a person's is round.
        circular={Boolean(channel.direct)}
        {...presenceProps(channel.direct ? channel.presence : undefined)}
      />
    </View>
  ) : channel.private ? (
    <Lock aria-hidden={true} size={16} color="currentColor" />
  ) : (
    <Hash aria-hidden={true} size={16} color="currentColor" />
  );

/** A channel's avatar, or its icon on a tile, above an empty thread's title. */
const ChannelMedia = ({ channel }: { channel: ChatClientChannel }) =>
  channel.direct || channel.avatar ? (
    <Empty.Media>
      <ChannelIcon channel={channel} large={true} />
    </Empty.Media>
  ) : (
    <Empty.Media variant="icon">
      {channel.private ? <Lock animated={true} /> : <Hash animated={true} />}
    </Empty.Media>
  );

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
 * A small ghost icon button with a tooltip, for `actions`. Its child is the
 * icon.
 */
export const ChatClientAction = IconButton;

// The open channel, for the custom header actions.
const HeaderChannelContext = createContext<ChatClientChannel | null>(null);

export interface ChatClientHeaderActionProps extends Omit<
  IconButtonProps,
  "onPress"
> {
  /** Called with the open channel. */
  onPress?: (channel: ChatClientChannel) => void;
}

/**
 * A small ghost icon button with a tooltip, for the open channel's header:
 * pass it to `ChatClient` as a child. Its child is the icon.
 */
export const ChatClientHeaderAction = ({
  onPress,
  ...props
}: ChatClientHeaderActionProps) => {
  const channel = use(HeaderChannelContext);

  return (
    <IconButton
      {...props}
      onPress={channel && onPress ? () => onPress(channel) : undefined}
    />
  );
};

/** The emoji to pick from, four small buttons a row. */
const EmojiGrid = ({ onPick }: { onPick: (emoji: string) => void }) => (
  <View
    role="group"
    aria-label="Emoji"
    flexDirection="row"
    flexWrap="wrap"
    width={256}>
    {EMOJI.map(([emoji, name]) => (
      <Button
        key={name}
        variant="ghost"
        size="sm"
        circular={true}
        flexGrow={0}
        aria-label={name}
        onPress={() => onPick(emoji)}>
        <Button.Text>{emoji}</Button.Text>
      </Button>
    ))}
  </View>
);

/**
 * The composer's buttons: attach files (not while editing), an emoji picker
 * that types at the cursor, and send.
 */
const ComposerTools = ({ editing }: { editing: boolean }) => {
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
      {editing ? null : (
        <IconButton label="Attach file" onPress={openFileDialog}>
          <Paperclip />
        </IconButton>
      )}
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
          <EmojiGrid onPick={insert} />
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

/** An open thread's width beside the messages, and its least. */
const THREAD_WIDTH = 380;
const THREAD_MIN_WIDTH = 300;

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

/** The channel's composer, or the open thread's. */
type ComposerPlace = "main" | "thread";

/** A message the composer replies to, or edits. */
interface ComposerTarget {
  mode: "reply" | "edit";
  message: ChatClientMessage;
}

/** What the messages need from the client: lookups and their actions. */
interface MessageActions {
  user: ChatClientAuthor;
  /** The user can delete anyone's messages. */
  moderator: boolean;
  time: Intl.DateTimeFormat;
  /** The open channel's messages by id, for the replies' quotes. */
  byId: ReadonlyMap<string, ChatClientMessage>;
  /** Each thread's replies, by the id of its first message. */
  replies: ReadonlyMap<string, ChatClientMessage[]>;
  /** The people who can be mentioned (`@name`), by name. */
  people: ReadonlyMap<string, ChatClientAuthor>;
  /** The element id of a message's row. */
  rowId: (id: string, place: ComposerPlace) => string;
  // Each is missing where the user can't do it.
  react?: (message: ChatClientMessage, key: string) => void;
  reply?: (message: ChatClientMessage, place: ComposerPlace) => void;
  openThread: (message: ChatClientMessage) => void;
  edit?: (message: ChatClientMessage, place: ComposerPlace) => void;
  remove?: (message: ChatClientMessage) => void;
  pin?: (message: ChatClientMessage) => void;
  report?: (message: ChatClientMessage) => void;
}

const MessageActionsContext = createContext<MessageActions | null>(null);

const useMessageActions = () => use(MessageActionsContext)!;

/** The Add reaction button and its emoji. */
const ReactionPicker = ({ onPick }: { onPick: (emoji: string) => void }) => {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen} placement="top-end">
      <Popover.Trigger asChild={true}>
        <IconButton label="Add reaction">
          <EmojiSmile />
        </IconButton>
      </Popover.Trigger>
      <Popover.Content padding="lg">
        <EmojiGrid
          onPick={emoji => {
            setOpen(false);
            onPick(emoji);
          }}
        />
      </Popover.Content>
    </Popover>
  );
};

/**
 * The message a reply answers: its author and first line. Pressing it
 * scrolls to that message and focuses it.
 */
const ReplyQuote = ({
  parent,
  place
}: {
  parent?: ChatClientMessage;
  place: ComposerPlace;
}) => {
  const { rowId } = useMessageActions();
  const text = parent
    ? parent.deleted
      ? "Message deleted"
      : parent.text || "Attachment"
    : "A message that isn't loaded";

  return (
    <View
      render="button"
      {...({ type: "button" } as object)}
      disabled={!parent}
      aria-label={parent ? `Reply to ${parent.author.name}: ${text}` : text}
      flexDirection="row"
      alignItems="center"
      gap="md"
      alignSelf="flex-start"
      maxWidth="100%"
      paddingVertical="xs"
      paddingHorizontal="lg"
      borderWidth={0}
      borderLeftWidth={2}
      borderLeftColor="hairline-active"
      backgroundColor="transparent"
      cursor={parent ? "pointer" : "default"}
      outlineWidth={0}
      boxShadow="focus-visible:ring-offset"
      onPress={() => {
        if (!parent) {
          return;
        }
        // A thread's reply can quote a message of the channel.
        const row =
          document.getElementById(rowId(parent.id, place)) ??
          document.getElementById(rowId(parent.id, "main"));
        row?.scrollIntoView({ block: "center", behavior: "smooth" });
        row?.focus({ preventScroll: true });
      }}>
      {parent ? (
        <BodyText
          render="span"
          size="xs"
          color="emphasis"
          fontWeight="600"
          flexShrink={0}>
          {parent.author.name}
        </BodyText>
      ) : null}
      <BodyText render="span" size="xs" color="subtle" numberOfLines={1}>
        {text}
      </BodyText>
    </View>
  );
};

/**
 * A mention of someone (`@name`). With their `details`, it is a button that opens
 * the card about them, like their avatar.
 */
const Mention = ({ person }: { person: ChatClientAuthor }) => {
  const { details } = person;
  const mention = (
    <BodyText
      render={details ? "button" : "span"}
      {...(details ? { type: "button" } : {})}
      size="sm"
      color="primary"
      fontWeight="600"
      paddingHorizontal={2}
      borderWidth={0}
      borderRadius="sm"
      backgroundColor={details ? "primary/10 hover:primary/20" : "primary/10"}
      cursor={details ? "pointer" : undefined}
      outlineWidth={0}
      boxShadow="focus-visible:ring-offset">
      {`@${person.name}`}
    </BodyText>
  );

  return details ? (
    <AvatarDetailsCard
      details={details}
      name={person.name}
      avatar={
        // The name follows it in the card.
        <Avatar
          aria-hidden={true}
          name={person.name}
          src={person.avatar}
          size="xl"
          {...presenceProps(person.presence)}
        />
      }>
      <AvatarDetailsCard.Trigger>{mention}</AvatarDetailsCard.Trigger>
    </AvatarDetailsCard>
  ) : (
    mention
  );
};

/** A message's text, with its mentions (`@name`) of the channel's people. */
const MessageText = ({ text }: { text: string }) => {
  const { people } = useMessageActions();

  return splitChatClientMentions(text, [...people.keys()]).map((part, index) =>
    index % 2 === 0 ? (
      part
    ) : (
      // eslint-disable-next-line react/no-array-index-key -- Parts have no ids.
      <Mention key={index} person={people.get(part)!} />
    )
  );
};

interface MessageRowProps {
  message: ChatClientMessage;
  place: ComposerPlace;
}

/**
 * One message of a group: what it replies to, its text (or `content`),
 * files, link cards, reactions, thread replies and read receipts, with its
 * actions on hover or focus.
 */
const MessageRow = ({ message, place }: MessageRowProps) => {
  const actions = useMessageActions();
  const { user, moderator } = actions;
  const own = message.author.id === user.id;
  const replies =
    place === "main" ? actions.replies.get(message.id) : undefined;
  const canEdit = Boolean(actions.edit) && own;
  const canRemove = Boolean(actions.remove) && (own || moderator);
  const canReport = Boolean(actions.report) && !own;
  // The actions show while the pointer is over the row or focus is in it.
  // Tamagui's `pointerEvents="none"` also disables the children, so a
  // pseudo state can't turn them back on: track it here.
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const showActions = hovered || focused;
  const edited =
    message.editedAt === undefined ? null : (
      <BodyText render="span" size="xs" color="subtle">
        {" (edited)"}
      </BodyText>
    );

  return (
    <View
      id={actions.rowId(message.id, place)}
      position="relative"
      alignSelf="stretch"
      gap="lg"
      // Even inset; the negative margin keeps text aligned with the header.
      margin={-8}
      padding={8}
      borderRadius="md"
      // Focused by pressing a reply's quote of it.
      tabIndex={-1}
      outlineStyle="none"
      backgroundColor={
        message.mentioned
          ? "primary/10"
          : "transparent hover:primary/5 focus:primary/10"
      }
      transition="200ms"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event: { currentTarget: Element; relatedTarget: unknown }) =>
        setFocused(event.currentTarget.contains(event.relatedTarget as Node))
      }>
      {message.pinned ? (
        <View flexDirection="row" alignItems="center" gap="sm">
          <Text display="flex" color="subtle">
            <Pin
              aria-hidden={true}
              size={12}
              color="currentColor"
              variant="filled"
              animated={true}
            />
          </Text>
          <BodyText size="xs" color="subtle">
            Pinned
          </BodyText>
        </View>
      ) : null}
      {message.replyTo === undefined ? null : (
        <ReplyQuote parent={actions.byId.get(message.replyTo)} place={place} />
      )}
      {message.deleted ? (
        <BodyText size="sm" color="subtle" fontStyle="italic">
          Message deleted
        </BodyText>
      ) : (
        <>
          {message.content ? (
            <>
              {message.content}
              {edited}
            </>
          ) : message.text ? (
            <BodyText
              size="sm"
              whiteSpace="pre-wrap"
              wordBreak="break-word"
              color={message.kind === "notice" ? "subtle" : "ink"}
              fontStyle={message.kind === "emote" ? "italic" : undefined}>
              {message.kind === "emote" ? `* ${message.author.name} ` : null}
              <MessageText text={message.text} />
              {edited}
            </BodyText>
          ) : null}
          {message.files?.length ? (
            <View flexDirection="row" flexWrap="wrap" gap="lg">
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
          {message.previews?.map(preview => (
            <View
              key={preview.url}
              render="a"
              {...({
                href: preview.url,
                target: "_blank",
                rel: "noopener noreferrer"
              } as object)}
              flexDirection="row"
              gap="xl"
              alignSelf="flex-start"
              width="100%"
              maxWidth={480}
              padding="xl"
              borderRadius="lg"
              borderWidth={1}
              borderColor="hairline"
              backgroundColor="surface hover:surface-hovered"
              textDecorationLine="none"
              outlineWidth={0}
              boxShadow="focus-visible:ring-offset">
              <View flex={1} minWidth={0} gap="xs">
                <BodyText
                  size="sm"
                  color="primary"
                  fontWeight="600"
                  numberOfLines={1}>
                  {preview.title ?? preview.url}
                </BodyText>
                {preview.description ? (
                  <BodyText size="xs" color="subtle" numberOfLines={2}>
                    {preview.description}
                  </BodyText>
                ) : null}
              </View>
              {preview.image ? (
                <Image
                  src={preview.image}
                  width={56}
                  height={56}
                  borderRadius="md"
                  objectFit="cover"
                />
              ) : null}
            </View>
          ))}
          {message.reactions?.length ? (
            <View
              role="group"
              aria-label="Reactions"
              flexDirection="row"
              flexWrap="wrap"
              gap="md">
              {message.reactions.map(reaction => {
                const reacted = reaction.authors.some(
                  author => author.id === user.id
                );
                const label = `${formatChatClientNames(
                  reaction.authors.map(author =>
                    author.id === user.id ? "You" : author.name
                  )
                )} reacted with ${reaction.key}`;

                return (
                  <Button
                    key={reaction.key}
                    variant={reacted ? "outlined" : "ghost"}
                    size="xs"
                    flexGrow={0}
                    paddingHorizontal="xl"
                    tooltip={label}
                    aria-label={label}
                    aria-pressed={reacted}
                    disabled={!actions.react}
                    onPress={() => actions.react?.(message, reaction.key)}>
                    <Button.Text>{`${reaction.key} ${reaction.authors.length}`}</Button.Text>
                  </Button>
                );
              })}
            </View>
          ) : null}
        </>
      )}
      {replies?.length ? (
        <Button
          variant="ghost"
          size="sm"
          flexGrow={0}
          alignSelf="flex-start"
          onPress={() => actions.openThread(message)}>
          <Button.Icon>
            <Message />
          </Button.Icon>
          <Button.Text>
            {replies.length === 1 ? "1 reply" : `${replies.length} replies`}
          </Button.Text>
        </Button>
      ) : null}
      {message.readBy?.length ? (
        <View
          role="img"
          aria-label={`Read by ${formatChatClientNames(
            message.readBy.map(author => author.name)
          )}`}
          flexDirection="row"
          alignItems="center"
          alignSelf="flex-end"
          gap="xs">
          {message.readBy.slice(0, 3).map(author => (
            <Avatar
              key={author.id}
              name={author.name}
              src={author.avatar}
              size="xs"
            />
          ))}
          {message.readBy.length > 3 ? (
            <BodyText size="xs" color="subtle">
              +{message.readBy.length - 3}
            </BodyText>
          ) : null}
        </View>
      ) : null}
      {message.deleted ? null : (
        <View
          role="toolbar"
          aria-label="Message actions"
          position="absolute"
          top={-16}
          right={8}
          zIndex={1}
          flexDirection="row"
          alignItems="center"
          gap="xs"
          padding="xs"
          borderRadius="lg"
          borderWidth={1}
          borderColor="hairline"
          backgroundColor="elevated"
          opacity={showActions ? 1 : 0}
          pointerEvents={showActions ? "auto" : "none"}>
          {actions.react ? (
            <ReactionPicker onPick={key => actions.react?.(message, key)} />
          ) : null}
          {actions.reply ? (
            <IconButton
              label="Reply"
              onPress={() => actions.reply?.(message, place)}>
              <Reply />
            </IconButton>
          ) : null}
          {place === "main" ? (
            <IconButton
              label="Reply in thread"
              onPress={() => actions.openThread(message)}>
              <Message />
            </IconButton>
          ) : null}
          {canEdit ? (
            <IconButton
              label="Edit"
              onPress={() => actions.edit?.(message, place)}>
              <Edit />
            </IconButton>
          ) : null}
          {actions.pin ? (
            <IconButton
              label={message.pinned ? "Unpin" : "Pin"}
              onPress={() => actions.pin?.(message)}>
              {message.pinned ? (
                <PinOff
                  aria-hidden={true}
                  size={12}
                  color="currentColor"
                  animated={true}
                />
              ) : (
                <Pin aria-hidden={true} size={12} color="currentColor" animated={true} />
              )}
            </IconButton>
          ) : null}
          {canReport ? (
            <IconButton
              label="Report"
              onPress={() => actions.report?.(message)}>
              <Flag />
            </IconButton>
          ) : null}
          {canRemove ? (
            <IconButton
              label="Delete"
              theme="danger"
              onPress={() => actions.remove?.(message)}>
              <Trash />
            </IconButton>
          ) : null}
        </View>
      )}
    </View>
  );
};

interface TimelineProps {
  /** Oldest first. */
  messages: ChatClientMessage[];
  place: ComposerPlace;
  /** The last message the user read, with a "New" line after it. */
  lastReadId?: string;
  now: Date;
  locale?: string;
  /** Shows a Load earlier messages button above the messages. */
  onLoadMore?: () => void | Promise<void>;
}

/**
 * The rows of a transcript: day labels, a "New" line after the last read
 * message, event lines, and each author's groups of messages.
 */
const Timeline = ({
  messages,
  place,
  lastReadId,
  now,
  locale,
  onLoadMore
}: TimelineProps) => {
  const { time } = useMessageActions();
  const [loading, setLoading] = useState(false);

  return (
    <>
      {onLoadMore ? (
        <Chat.Item alignItems="center">
          <Button
            variant="ghost"
            size="sm"
            flexGrow={0}
            aria-busy={loading}
            onPress={async () => {
              if (loading) {
                return;
              }
              setLoading(true);
              try {
                await onLoadMore();
              } finally {
                setLoading(false);
              }
            }}>
            {loading ? (
              <Button.Icon>
                <Loading />
              </Button.Icon>
            ) : null}
            <Button.Text>Load earlier messages</Button.Text>
          </Button>
        </Chat.Item>
      ) : null}
      {groupChatClientMessages(messages, lastReadId).map(day => (
        <Fragment key={day.id}>
          <Chat.Item>
            <BodyText size="xs" color="subtle" textAlign="center">
              {formatChatClientDay(day.date, now, locale)}
            </BodyText>
          </Chat.Item>
          {day.groups.map(group => (
            <Fragment key={group.id}>
              {group.unread ? (
                <Chat.Item
                  role="separator"
                  aria-label="New messages"
                  flexDirection="row"
                  alignItems="center"
                  gap="lg">
                  <View flex={1} height={1} backgroundColor="primary" />
                  <BodyText size="xs" color="primary" fontWeight="600">
                    New
                  </BodyText>
                  <View flex={1} height={1} backgroundColor="primary" />
                </Chat.Item>
              ) : null}
              <Chat.Item>
                {group.messages[0]?.kind === "event" ? (
                  <BodyText size="xs" color="subtle" textAlign="center">
                    {group.messages[0].content ?? group.messages[0].text}
                  </BodyText>
                ) : (
                  <PromptMessage
                    avatar={
                      <Avatar
                        name={group.author.name}
                        src={group.author.avatar}
                        size="sm"
                        details={group.author.details}
                        {...presenceProps(group.author.presence)}
                      />
                    }>
                    {/* Clears the rows' -8 margin (their hover inset). */}
                    <PromptMessage.Header marginBottom={8}>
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
                      <MessageRow
                        key={message.id}
                        message={message}
                        place={place}
                      />
                    ))}
                  </PromptMessage>
                )}
              </Chat.Item>
            </Fragment>
          ))}
        </Fragment>
      ))}
    </>
  );
};

interface ComposerProps {
  /** The text box's name and placeholder, such as "Message #general". */
  label: string;
  /** The draft it opens with. */
  defaultValue: string;
  /** A message it replies to, or edits. */
  target?: ComposerTarget;
  onCancelTarget: () => void;
  onSubmit: (message: PromptInputMessage) => Promise<void>;
  onValueChange?: (text: string) => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  /** Focuses the text box (at its end) when it mounts or its target changes. */
  grabFocus?: boolean;
  /** The text box's most height, filling a resized composer. */
  maxHeight?: number;
}

/**
 * A channel's or thread's composer. While it replies to a message, or edits
 * one, a line above the text says so, with a cancel button (or Escape).
 */
const Composer = ({
  label,
  defaultValue,
  target,
  onCancelTarget,
  onSubmit,
  onValueChange,
  textareaRef,
  grabFocus = false,
  maxHeight
}: ComposerProps) => {
  const editing = target?.mode === "edit";
  useEffect(() => {
    const area = textareaRef.current;
    if (grabFocus && area) {
      area.focus();
      area.setSelectionRange(area.value.length, area.value.length);
    }
  }, [grabFocus, target, textareaRef]);

  return (
    <PromptInput
      defaultValue={editing ? target.message.text : defaultValue}
      onSubmit={onSubmit}
      onValueChange={onValueChange}
      // Fills a resized composer.
      flexGrow={1}>
      {target ? (
        <View
          flexDirection="row"
          alignItems="center"
          gap="lg"
          paddingLeft="3xl"
          paddingRight="lg"
          paddingTop="md">
          <Text display="flex" color="subtle">
            {editing ? (
              <Edit aria-hidden={true} size={14} color="currentColor" animated={true} />
            ) : (
              <Reply aria-hidden={true} size={14} color="currentColor" animated={true} />
            )}
          </Text>
          <BodyText size="xs" color="subtle" flex={1} numberOfLines={1}>
            {editing
              ? "Editing message"
              : `Replying to ${target.message.author.name}`}
          </BodyText>
          <IconButton
            label={editing ? "Cancel editing" : "Cancel reply"}
            onPress={onCancelTarget}>
            <Close animated={true} />
          </IconButton>
        </View>
      ) : null}
      <PromptInput.Header />
      <View flexDirection="row" alignItems="flex-end" flexGrow={1}>
        <PromptInput.Textarea
          ref={textareaRef}
          aria-label={label}
          placeholder={label}
          flex={1}
          alignSelf="stretch"
          minHeight={46}
          // Its text grows it up to its usual limit, or to the height it was
          // resized to.
          {...(maxHeight === undefined ? {} : { maxHeight })}
          paddingTop="2xl"
          paddingBottom="2xl"
          {...({
            onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => {
              if (event.key === "Escape" && target) {
                event.preventDefault();
                onCancelTarget();
              }
            }
          } as object)}
        />
        <ComposerTools editing={editing} />
      </View>
    </PromptInput>
  );
};

interface ConfirmRequest {
  title: string;
  description: string;
  /** The confirm button's text, such as "Delete". */
  action: string;
  onConfirm: () => Promise<void>;
}

/** A `danger` confirmation before a message is deleted or a channel left. */
const Confirm = ({
  request,
  onClose
}: {
  request?: ConfirmRequest;
  onClose: () => void;
}) => (
  <AlertDialog
    theme="danger"
    open={Boolean(request)}
    onOpenChange={(open: boolean) => {
      if (!open) {
        onClose();
      }
    }}>
    <AlertDialog.Container>
      <AlertDialog.Container.Icon />
      <AlertDialog.Container.Content>
        <AlertDialog.Container.Content.Heading>
          {request?.title}
        </AlertDialog.Container.Content.Heading>
        <AlertDialog.Container.Content.Body>
          {request?.description}
        </AlertDialog.Container.Content.Body>
        <ActionButtons gap="xl" marginTop="xl">
          <ActionButtons.Secondary>
            <AlertDialog.Container.Close>
              <AlertDialog.Container.Close.Text>
                Cancel
              </AlertDialog.Container.Close.Text>
            </AlertDialog.Container.Close>
          </ActionButtons.Secondary>
          <ActionButtons.Primary>
            <AlertDialog.Container.Action
              onPress={async () => {
                await request?.onConfirm();
                onClose();
              }}>
              <AlertDialog.Container.Action.Text>
                {request?.action}
              </AlertDialog.Container.Action.Text>
            </AlertDialog.Container.Action>
          </ActionButtons.Primary>
        </ActionButtons>
      </AlertDialog.Container.Content>
    </AlertDialog.Container>
  </AlertDialog>
);

/** Focuses a dialog's first field once it opens. */
const FocusFirstField = () => {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current
      ?.closest('[role="dialog"], dialog')
      // Not a hidden file input, such as an editable avatar's.
      ?.querySelector<HTMLElement>(
        "input:not([disabled]):not([type=file]), textarea"
      )
      ?.focus();
  }, []);

  return <View ref={ref as never} display="none" />;
};

/** What the channel dialog asks for. */
interface ChannelValues {
  name: string;
  topic: string;
  description: string;
  /** The picture, as a `data:` URL. */
  avatar?: string;
  private: boolean;
  members: string[];
}

/** Reads a file as a `data:` URL. */
const readDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () =>
      reject(reader.error ?? new Error(`Can't read ${file.name}`));
    reader.readAsDataURL(file);
  });

/** Leaves out the keys whose value is `undefined`. */
const withoutUndefined = <T extends object>(value: T) =>
  Object.fromEntries(
    Object.entries(value).filter(([, item]) => item !== undefined)
  ) as T;

interface ChannelFormProps {
  formName: string;
  /** The channel to edit; adds one when missing. */
  channel?: ChatClientChannel;
  /** Every channel, so a renamed channel can't take another's name. */
  channels: ChatClientChannel[];
  /** Suggested in the Members field. */
  users?: readonly UserPickerUser[];
  onSave: (values: ChannelValues) => Promise<void>;
}

/** The channel dialog's fields, starting from `channel`'s values. */
const ChannelForm = ({
  formName,
  channel,
  channels,
  users,
  onSave
}: ChannelFormProps) => {
  const [picture, setPicture] = useState(channel?.avatar);
  // The form keeps the submit handler it mounted with, so it reads this.
  const pictureRef = useRef(picture);
  const changePicture = (value?: string) => {
    pictureRef.current = value;
    setPicture(value);
  };
  const validateName = useMemo(
    () => ({
      onChange: [
        (value: string | null) => {
          const name = toChatClientChannelName(value ?? "");
          // Adding a taken name opens that channel instead.
          const taken =
            channel &&
            channels.some(
              item =>
                item.id !== channel.id && !item.direct && item.name === name
            );

          return taken
            ? [{ type: "danger" as const, message: `#${name} already exists` }]
            : [];
        }
      ]
    }),
    [channel, channels]
  );

  return (
    <Form
      name={formName}
      initialValues={{
        channelName: channel?.name ?? "",
        topic: channel?.topic ?? "",
        description: channel?.description ?? "",
        members: channel?.members ?? [],
        private: channel?.private ?? false
      }}
      onSubmit={async ({ get, atoms }) => {
        const values = get(atoms.values);
        await onSave({
          name: String(values.channelName ?? ""),
          topic: String(values.topic ?? ""),
          description: String(values.description ?? ""),
          avatar: pictureRef.current,
          private: Boolean(values.private),
          members: (values.members as string[] | undefined) ?? []
        });
      }}>
      <View gap="6xl">
        <View flexDirection="row" alignItems="center" gap="3xl">
          <Avatar
            size="lg"
            circular={false}
            editable={true}
            src={picture}
            fallback={
              <Text display="flex" color="subtle">
                <Hash aria-hidden={true} size={24} color="currentColor" />
              </Text>
            }
            onUpload={async file => changePicture(await readDataUrl(file))}
          />
          <View flex={1} minWidth={0} gap="xs" alignItems="flex-start">
            {/* Styled like the fields' labels and details. */}
            <BodyText size="md" color="primary" fontWeight="600">
              Picture
            </BodyText>
            <BodyText size="xs" color="subtle" fontStyle="italic">
              Shown in place of the #. Press the image to upload one.
            </BodyText>
          </View>
          {picture ? (
            <Button
              variant="quaternary"
              size="sm"
              flexGrow={0}
              aria-label="Remove picture"
              onPress={() => changePicture(undefined)}>
              <Button.Text>Remove</Button.Text>
            </Button>
          ) : null}
        </View>
        <Field
          size="sm"
          name="channelName"
          required={true}
          validate={validateName}>
          <Field.Label variant="above">Channel name</Field.Label>
          <Input>
            <Input.TextBox>
              <Input.TextBox.Value placeholder="e.g. launch-room" />
            </Input.TextBox>
          </Input>
          <Field.Details>Lowercase, with hyphens for spaces</Field.Details>
        </Field>
        <Field size="sm" name="topic">
          <Field.Label variant="above">Topic</Field.Label>
          <Input>
            <Input.TextBox>
              <Input.TextBox.Value placeholder="What it's for" />
            </Input.TextBox>
          </Input>
          <Field.Details>
            Shown under the name, above the messages
          </Field.Details>
        </Field>
        <Field size="sm" name="description">
          <Field.Label variant="above">Description</Field.Label>
          <TextArea placeholder="Who it's for, and how to use it" rows={3} />
        </Field>
        <Field size="sm" name="members">
          <Field.Label variant="above">Members</Field.Label>
          <UserPicker placeholder="Add people" users={users} />
        </Field>
        <Field size="sm" name="private">
          <View flexDirection="row" alignItems="flex-start" gap="xl">
            <Switch size="sm" />
            <View flex={1} minWidth={0}>
              <Field.Label paddingBottom={0}>Private</Field.Label>
              <Field.Details>
                Only people who are invited can join
              </Field.Details>
            </View>
          </View>
        </Field>
      </View>
    </Form>
  );
};

interface ChannelDialogProps extends Omit<
  ChannelFormProps,
  "formName" | "onSave"
> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: ChannelFormProps["onSave"];
}

/** Adds a channel, or edits `channel`. */
const ChannelDialog = ({
  open,
  onOpenChange,
  channel,
  ...props
}: ChannelDialogProps) => {
  const formName = `chat-client-channel-${useId()}`;

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <Modal.Frame maxWidth={520}>
        <Modal.Content>
          <Modal.Header closable={true}>
            <Modal.Title>
              {channel ? "Edit channel" : "Add channel"}
            </Modal.Title>
            <Modal.Description>
              {channel
                ? `Everyone in ${channelTitle(channel)} sees the changes.`
                : "A place for your team to talk about one subject."}
            </Modal.Description>
          </Modal.Header>
          <FocusFirstField />
          <ChannelForm formName={formName} channel={channel} {...props} />
        </Modal.Content>
        <Modal.Footer>
          <Modal.Footer.Actions.Secondary>
            <Button
              variant="quaternary"
              size="sm"
              onPress={() => onOpenChange(false)}>
              <Button.Text>Cancel</Button.Text>
            </Button>
          </Modal.Footer.Actions.Secondary>
          <Modal.Footer.Actions.Primary>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              {...({ form: formName } as object)}>
              <Button.Text>{channel ? "Save" : "Add"}</Button.Text>
            </Button>
          </Modal.Footer.Actions.Primary>
        </Modal.Footer>
      </Modal.Frame>
    </Modal>
  );
};

interface DirectMessageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Suggested in the To field. */
  users?: readonly UserPickerUser[];
  /** Called with the people picked, by address. */
  onSave: (members: string[]) => Promise<void>;
}

/** New message: asks who to message, one person or several. */
const DirectMessageDialog = ({
  open,
  onOpenChange,
  users,
  onSave
}: DirectMessageDialogProps) => {
  const formName = `chat-client-direct-${useId()}`;

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <Modal.Frame maxWidth={520}>
        <Modal.Content>
          <Modal.Header closable={true}>
            <Modal.Title>New message</Modal.Title>
            <Modal.Description>
              Message one person, or several people as a group.
            </Modal.Description>
          </Modal.Header>
          <FocusFirstField />
          <Form
            name={formName}
            initialValues={{ to: [] }}
            onSubmit={async ({ get, atoms }) => {
              await onSave(
                (get(atoms.values).to as string[] | undefined) ?? []
              );
            }}>
            <Field size="sm" name="to" required={true}>
              <Field.Label variant="above">To</Field.Label>
              <UserPicker placeholder="Name or address" users={users} />
            </Field>
          </Form>
        </Modal.Content>
        <Modal.Footer>
          <Modal.Footer.Actions.Secondary>
            <Button
              variant="quaternary"
              size="sm"
              onPress={() => onOpenChange(false)}>
              <Button.Text>Cancel</Button.Text>
            </Button>
          </Modal.Footer.Actions.Secondary>
          <Modal.Footer.Actions.Primary>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              {...({ form: formName } as object)}>
              <Button.Text>Start</Button.Text>
            </Button>
          </Modal.Footer.Actions.Primary>
        </Modal.Footer>
      </Modal.Frame>
    </Modal>
  );
};

const ChatClientRoot = ({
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
  onReact,
  onEdit,
  onDelete,
  onPinChange,
  onReport,
  onLoadMore,
  onInviteResponse,
  onTyping,
  onAddChannel,
  onEditChannel,
  onBrowseChannelsPress,
  onNewDirectMessagePress,
  onAddDirectMessage,
  users,
  typing = NO_TYPING,
  onCallPress,
  onSearchPress,
  onPinnedPress,
  onMembersPress,
  onMutedChange,
  onSettingsPress,
  onLeaveChannel,
  locale,
  chromeColor = "elevated",
  chromeBackground,
  fullScreen = false,
  children,
  actions,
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
  // By channel id, and `thread:<id>` for a thread.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  // The channel dialog, adding a channel or editing `channel`. It keeps the
  // channel while it closes.
  const [channelDialog, setChannelDialog] = useState<{
    open: boolean;
    channel?: ChatClientChannel;
  }>({ open: false });
  const [directDialogOpen, setDirectDialogOpen] = useState(false);
  // Each New message starts empty, with its To field focused.
  const [directDialogKey, setDirectDialogKey] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState<number>(
    CHAT_CLIENT_PANEL_SIZES.sidebar.initial
  );
  // Unset until the composer is resized: then it fits its text.
  const [composerHeight, setComposerHeight] = useState<number>();
  // The id of the thread's first message, while it is open.
  const [threadId, setThreadId] = useState<string>();
  const [targets, setTargets] = useState<
    Partial<Record<ComposerPlace, ComposerTarget>>
  >({});
  // The composer to focus once it (re)mounts, or its target changes.
  const [focusPlace, setFocusPlace] = useState<ComposerPlace>();
  const [confirm, setConfirm] = useState<ConfirmRequest>();
  const [menuOpen, setMenuOpen] = useState(false);
  // Set when a menu choice opens a dialog (Edit channel, or Leave's
  // confirmation), which keeps focus: the menu doesn't return it to its
  // trigger behind the dialog, which could close it. A ref, since the menu
  // keeps the props it closed with while it animates out.
  const menuOpensDialogRef = useRef(false);
  // Over the page on small screens, so it needs its own background there.
  const overlay = useMedia()["max-md"] ?? false;
  const formName = `chat-client-search-${useId()}`;
  const rowBaseId = useId();
  const nextIdRef = useRef(0);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const threadComposerRef = useRef<HTMLTextAreaElement>(null);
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
  // The sidebar's groups, in the order they first appear; invitations first.
  const sections = new Map<string, ChatClientChannel[]>();
  for (const item of shown) {
    const label = item.invite
      ? "Invites"
      : (item.section ?? (item.direct ? "Direct messages" : "Channels"));
    sections.set(label, [...(sections.get(label) ?? []), item]);
  }
  if ((onAddChannel || onBrowseChannelsPress) && !sections.has("Channels")) {
    sections.set("Channels", []);
  }
  const newDirectMessage = onAddDirectMessage
    ? () => {
        setDirectDialogKey(key => key + 1);
        setDirectDialogOpen(true);
      }
    : onNewDirectMessagePress;
  if (newDirectMessage && !sections.has("Direct messages")) {
    sections.set("Direct messages", []);
  }
  const sectionList = [...sections].sort(
    ([a], [b]) => Number(b === "Invites") - Number(a === "Invites")
  );

  const channelMessages = active
    ? messages.filter(message => message.channelId === active.id)
    : [];
  const byId = new Map(channelMessages.map(message => [message.id, message]));
  const replies = new Map<string, ChatClientMessage[]>();
  for (const message of channelMessages) {
    if (message.threadId !== undefined) {
      const thread = replies.get(message.threadId);
      if (thread) {
        thread.push(message);
      } else {
        replies.set(message.threadId, [message]);
      }
    }
  }
  const timeline = channelMessages.filter(
    message => message.threadId === undefined
  );
  // The channel's authors, and the user (whose `details` win).
  const people = new Map(
    [...channelMessages.map(message => message.author), user].map(person => [
      person.name,
      person
    ])
  );
  const threadRoot = threadId === undefined ? undefined : byId.get(threadId);
  const canSend = Boolean(active && !active.invite && !active.readOnly);
  const memberCount = active?.memberCount ?? active?.members?.length;
  const canEditChannel = Boolean(
    onEditChannel && active?.moderator && !active.direct
  );
  const typingText = formatChatClientTyping(typing);
  const time = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit"
  });

  const composerOf = (place: ComposerPlace) =>
    place === "main" ? composerRef : threadComposerRef;
  const draftKey = (place: ComposerPlace) =>
    place === "main" ? (active?.id ?? "") : `thread:${threadId}`;
  // Keeps what was typed, for when the composer comes back; not while it
  // edits a message.
  const saveDraft = (place: ComposerPlace) => {
    const area = composerOf(place).current;
    if (area && targets[place]?.mode !== "edit") {
      setDrafts(current => ({ ...current, [draftKey(place)]: area.value }));
    }
  };
  const setTarget = (place: ComposerPlace, target?: ComposerTarget) => {
    setTargets(current => ({ ...current, [place]: target }));
    setFocusPlace(place);
  };

  const updateMessage = (
    id: string,
    change: (message: ChatClientMessage) => ChatClientMessage
  ) =>
    setMessages(current =>
      current.map(item => (item.id === id ? change(item) : item))
    );
  const updateChannel = (
    id: string,
    change: (channel: ChatClientChannel) => ChatClientChannel
  ) =>
    setChannels(current =>
      current.map(item => (item.id === id ? change(item) : item))
    );

  /**
   * Opens a channel, clearing its unread and mention counts. `list` is the
   * channels to set, when they change too.
   */
  const select = (id: string, list?: ChatClientChannel[]) => {
    if (active) {
      saveDraft("main");
    }
    if (threadRoot) {
      saveDraft("thread");
    }
    setChannelId(id);
    setSidebarOpen(false);
    setThreadId(undefined);
    setTargets({});
    setFocusPlace(undefined);
    const base = list ?? channels;
    const opening = (item: ChatClientChannel) =>
      item.id === id && (item.unreadCount ?? 0) + (item.mentionCount ?? 0) > 0;
    if (list || base.some(opening)) {
      setChannels(
        base.map(item =>
          opening(item) ? { ...item, unreadCount: 0, mentionCount: 0 } : item
        )
      );
    }
  };

  /** Takes a channel out of the list, and opens the next one. */
  const removeChannel = (id: string) => {
    const rest = channels.filter(item => item.id !== id);
    const next = rest.find(item => !item.invite) ?? rest[0];
    if (next) {
      select(next.id, rest);
    } else {
      setChannels(rest);
    }
  };

  /** Changes `channel`, or adds a channel (and opens it) without one. */
  const saveChannel = async (
    values: ChannelValues,
    channel?: ChatClientChannel
  ) => {
    const name = toChatClientChannelName(values.name);
    if (!name) {
      return;
    }
    // Empty fields are left out (or cleared).
    const fields = {
      name,
      topic: values.topic.trim() || undefined,
      description: values.description.trim() || undefined,
      avatar: values.avatar,
      private: values.private || undefined,
      members: values.members.length ? values.members : undefined
    };
    if (channel) {
      await onEditChannel?.(withoutUndefined({ ...channel, ...fields }));
      updateChannel(channel.id, item =>
        withoutUndefined({ ...item, ...fields })
      );

      return;
    }
    const existing = channels.find(item => item.name === name);
    if (!existing) {
      // Whoever adds a channel moderates it.
      const created = withoutUndefined({
        id: name,
        ...fields,
        moderator: true
      });
      await onAddChannel?.(created);
      setChannels(current => [...current, created]);
    }
    select(existing?.id ?? name);
  };

  /**
   * Opens the direct conversation with `members`, adding it (named for them)
   * when there isn't one yet.
   */
  const saveDirectMessage = async (members: string[]) => {
    if (!members.length) {
      return;
    }
    const existing = channels.find(
      item =>
        item.direct &&
        item.members?.length === members.length &&
        members.every(member =>
          item.members!.some(other => isSameAddress(member, other))
        )
    );
    let id = existing?.id;
    if (!id) {
      const people = members.map(member =>
        users?.find(person => isSameAddress(person.email, member))
      );
      const created = withoutUndefined({
        id: `direct:${members
          .map(member => parseAddress(member).address.toLowerCase())
          .toSorted()
          .join(",")}`,
        name: formatChatClientNames(
          members.map(
            (member, index) =>
              people[index]?.name ??
              parseAddress(member).name ??
              parseAddress(member).address
          )
        ),
        direct: true,
        // A group shows its name's initials.
        avatar: members.length === 1 ? people[0]?.avatar : undefined,
        members
      } satisfies ChatClientChannel);
      await onAddDirectMessage?.(created);
      setChannels(current => [...current, created]);
      id = created.id;
    }
    select(id);
  };

  const openThread = (message: ChatClientMessage) => {
    if (threadRoot) {
      saveDraft("thread");
    }
    setThreadId(message.id);
    setTarget("thread", undefined);
  };
  const closeThread = () => {
    saveDraft("thread");
    setThreadId(undefined);
    setTargets(current => ({ ...current, thread: undefined }));
  };

  const editMessage = async (message: ChatClientMessage, text: string) => {
    if (text === message.text) {
      return;
    }
    await onEdit?.(message, text);
    updateMessage(message.id, item => ({
      ...item,
      text,
      // Its formatted text is out of date.
      content: undefined,
      editedAt: new Date()
    }));
  };

  const send = async (
    { text, files }: PromptInputMessage,
    place: ComposerPlace
  ) => {
    if (!active) {
      return;
    }
    const target = targets[place];
    if (target?.mode === "edit") {
      await editMessage(target.message, text.trim());
    } else {
      const sentAt = new Date();
      const message: ChatClientMessage = {
        id: `${sentAt.getTime().toString(36)}-${nextIdRef.current++}`,
        channelId: active.id,
        author: user,
        sentAt,
        text: text.trim(),
        ...(files.length > 0 ? { files } : {}),
        ...(target ? { replyTo: target.message.id } : {}),
        ...(place === "thread" && threadId !== undefined ? { threadId } : {})
      };
      await onSend?.(message);
      setMessages(current => [...current, message]);
    }
    if (target) {
      setTarget(place, undefined);
    }
  };

  const react = async (message: ChatClientMessage, key: string) => {
    await onReact?.(message, key);
    updateMessage(message.id, item => ({
      ...item,
      reactions: toggleChatClientReaction(item.reactions, key, user)
    }));
  };

  const pin = async (message: ChatClientMessage) => {
    await onPinChange?.(message, !message.pinned);
    updateMessage(message.id, item => ({ ...item, pinned: !item.pinned }));
  };

  const remove = (message: ChatClientMessage) =>
    setConfirm({
      title: "Delete message?",
      description: "It will read “Message deleted” for everyone.",
      action: "Delete",
      onConfirm: async () => {
        await onDelete?.(message);
        // Only what places it: its text, files and reactions go.
        updateMessage(message.id, item => ({
          id: item.id,
          channelId: item.channelId,
          author: item.author,
          sentAt: item.sentAt,
          text: "",
          deleted: true,
          ...(item.threadId === undefined ? {} : { threadId: item.threadId })
        }));
      }
    });

  const respond = async (channel: ChatClientChannel, accepted: boolean) => {
    await onInviteResponse?.(channel, accepted);
    if (accepted) {
      updateChannel(channel.id, item => ({ ...item, invite: undefined }));
    } else {
      removeChannel(channel.id);
    }
  };

  const toggleMuted = async (channel: ChatClientChannel) => {
    await onMutedChange?.(channel, !channel.muted);
    updateChannel(channel.id, item => ({ ...item, muted: !item.muted }));
  };

  const leave = (channel: ChatClientChannel) =>
    setConfirm({
      title: `Leave ${channelTitle(channel)}?`,
      description: channel.private
        ? "You will need an invitation to join it again."
        : "You can join it again later.",
      action: "Leave",
      onConfirm: async () => {
        await onLeaveChannel?.(channel);
        removeChannel(channel.id);
      }
    });

  const messageActions: MessageActions = {
    user,
    moderator: Boolean(active?.moderator),
    time,
    byId,
    replies,
    people,
    rowId: (id, place) => `${rowBaseId}-${place}-${id}`,
    react: canSend
      ? (message, key) => {
          void react(message, key);
        }
      : undefined,
    reply: canSend
      ? (message, place) => setTarget(place, { mode: "reply", message })
      : undefined,
    openThread,
    edit:
      canSend && onEdit
        ? (message, place) => {
            saveDraft(place);
            setTarget(place, { mode: "edit", message });
          }
        : undefined,
    remove: onDelete ? remove : undefined,
    pin:
      onPinChange && active?.moderator
        ? message => {
            void pin(message);
          }
        : undefined,
    report: onReport
  };

  const composerFor = (place: ComposerPlace, label: string) => {
    const target = targets[place];

    return (
      <Composer
        // Each channel and thread keeps its own draft; editing a message
        // starts from its text.
        key={`${draftKey(place)}:${target?.mode === "edit" ? target.message.id : ""}`}
        label={label}
        defaultValue={drafts[draftKey(place)] ?? ""}
        target={target}
        onCancelTarget={() => setTarget(place, undefined)}
        onSubmit={message => send(message, place)}
        onValueChange={
          place === "main" && active && onTyping && target?.mode !== "edit"
            ? text => onTyping(active, text.trim() !== "")
            : undefined
        }
        textareaRef={composerOf(place)}
        grabFocus={focusPlace === place}
        {...(place === "main" && composerHeight !== undefined
          ? { maxHeight: composerHeight }
          : {})}
      />
    );
  };

  const renderChannel = (item: ChatClientChannel) => {
    // No unread count for 0, or while muted.
    const unread = item.muted ? 0 : (item.unreadCount ?? 0);
    const mentions = item.mentionCount ?? 0;
    const label = [
      item.name,
      item.direct && item.presence
        ? PRESENCE[item.presence].statusLabel.toLocaleLowerCase()
        : "",
      unread ? `${unread} unread` : "",
      mentions ? `${mentions} ${mentions === 1 ? "mention" : "mentions"}` : "",
      item.muted ? "muted" : ""
    ]
      .filter(Boolean)
      .join(", ");

    return (
      <NavigationSidebar.Item
        key={item.id}
        icon={<ChannelIcon channel={item} />}
        active={item.id === active?.id}
        opacity={item.muted ? 0.6 : 1}
        aria-label={label === item.name ? undefined : label}
        end={
          mentions || unread ? (
            <View
              render="span"
              aria-hidden={true}
              minWidth={20}
              height={20}
              paddingHorizontal="lg"
              alignItems="center"
              justifyContent="center"
              borderRadius="md"
              backgroundColor={mentions ? "primary" : "surface-active"}>
              <BodyText
                render="span"
                size="xs"
                color={mentions ? "on-primary" : "ink"}
                fontWeight="600">
                {mentions || unread}
              </BodyText>
            </View>
          ) : undefined
        }
        onPress={() => select(item.id)}>
        {item.name}
      </NavigationSidebar.Item>
    );
  };

  return (
    <MessageActionsContext value={messageActions}>
      <View
        position="relative"
        // A stacking context, so the background paints under the content.
        zIndex={0}
        flex={1}
        flexDirection="row"
        minHeight={0}
        overflow="hidden"
        {...(fullScreen === true
          ? { borderRadius: 0, borderWidth: 0 }
          : fullScreen
            ? {
                borderRadius: `container ${fullScreen}:0px`,
                borderWidth: `1px ${fullScreen}:0px`
              }
            : { borderRadius: "container", borderWidth: 1 })}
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
                name={formName}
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
              {sectionList.map(([label, items]) => (
                <NavigationSidebar.Group key={label} label={label}>
                  {items.map(renderChannel)}
                  {label === "Channels" && onAddChannel ? (
                    <NavigationSidebar.Item
                      icon={
                        <Plus
                          aria-hidden={true}
                          size={16}
                          color="currentColor"
                        />
                      }
                      onPress={() => setChannelDialog({ open: true })}>
                      Add channel
                    </NavigationSidebar.Item>
                  ) : null}
                  {label === "Channels" && onBrowseChannelsPress ? (
                    <NavigationSidebar.Item
                      icon={
                        <Compass
                          aria-hidden={true}
                          size={16}
                          color="currentColor"
                        />
                      }
                      onPress={onBrowseChannelsPress}>
                      Browse channels
                    </NavigationSidebar.Item>
                  ) : null}
                  {label === "Direct messages" && newDirectMessage ? (
                    <NavigationSidebar.Item
                      icon={
                        <Plus
                          aria-hidden={true}
                          size={16}
                          color="currentColor"
                        />
                      }
                      onPress={newDirectMessage}>
                      New message
                    </NavigationSidebar.Item>
                  ) : null}
                </NavigationSidebar.Group>
              ))}
              {shown.length === 0 && search ? (
                <BodyText
                  size="sm"
                  color="subtle"
                  paddingHorizontal="2xl"
                  paddingVertical="xl">
                  No channels match “{query.trim()}”
                </BodyText>
              ) : null}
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
            // The buttons wrap under the name when there are too many.
            flexWrap="wrap"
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
            <View flex={1} minWidth={160} gap="xs">
              {active ? (
                <>
                  <View flexDirection="row" alignItems="center" gap="lg">
                    <Text display="flex" color="subtle">
                      <ChannelIcon channel={active} />
                    </Text>
                    <BodyText
                      render="h2"
                      size="md"
                      color="emphasis"
                      fontWeight="600"
                      numberOfLines={1}>
                      {active.name}
                    </BodyText>
                    {active.encrypted ? (
                      <Text
                        display="flex"
                        color="subtle"
                        role="img"
                        aria-label="End-to-end encrypted">
                        <Security
                          aria-hidden={true}
                          size={14}
                          color="currentColor"
                          variant="filled"
                        />
                      </Text>
                    ) : null}
                  </View>
                  {active.topic ? (
                    <BodyText size="sm" color="subtle" numberOfLines={1}>
                      {active.topic}
                    </BodyText>
                  ) : null}
                </>
              ) : null}
            </View>
            {(active && !active.invite) || actions ? (
              <View
                flexDirection="row"
                alignItems="center"
                gap="xl"
                marginLeft="auto">
                {active && !active.invite ? (
                  <>
                    {onCallPress ? (
                      active.callActive ? (
                        <Button
                          variant="primary"
                          size="sm"
                          flexGrow={0}
                          onPress={() => onCallPress(active)}>
                          <Button.Icon>
                            <Phone />
                          </Button.Icon>
                          <Button.Text>Join call</Button.Text>
                        </Button>
                      ) : (
                        <IconButton
                          label="Start call"
                          onPress={() => onCallPress(active)}>
                          <Phone />
                        </IconButton>
                      )
                    ) : null}
                    {onSearchPress ? (
                      <IconButton
                        label="Search messages"
                        onPress={() => onSearchPress(active)}>
                        <Search />
                      </IconButton>
                    ) : null}
                    {onPinnedPress ? (
                      <IconButton
                        label="Pinned messages"
                        onPress={() => onPinnedPress(active)}>
                        <Pin />
                      </IconButton>
                    ) : null}
                    {onMembersPress ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        circular={memberCount === undefined}
                        flexGrow={0}
                        tooltip="Members"
                        aria-label={
                          memberCount === undefined
                            ? "Members"
                            : `Members, ${memberCount}`
                        }
                        onPress={() => onMembersPress(active)}>
                        <Button.Icon>
                          <Account />
                        </Button.Icon>
                        {memberCount === undefined ? null : (
                          <Button.Text>{memberCount}</Button.Text>
                        )}
                      </Button>
                    ) : null}
                    <HeaderChannelContext value={active}>
                      {children}
                    </HeaderChannelContext>
                    {onMutedChange ||
                    canEditChannel ||
                    onSettingsPress ||
                    onLeaveChannel ? (
                      <ContextMenu
                        size="sm"
                        placement="bottom-end"
                        open={menuOpen}
                        onOpenChange={setMenuOpen}
                        onValueChange={(value: string) => {
                          setMenuOpen(false);
                          menuOpensDialogRef.current =
                            value === "edit" || value === "leave";
                          if (value === "mute") {
                            void toggleMuted(active);
                          } else if (value === "edit") {
                            setChannelDialog({ open: true, channel: active });
                          } else if (value === "settings") {
                            onSettingsPress?.(active);
                          } else {
                            leave(active);
                          }
                        }}>
                        <ContextMenu.Trigger asChild={true}>
                          <IconButton label="Channel options">
                            <DotsHorizontal />
                          </IconButton>
                        </ContextMenu.Trigger>
                        <ContextMenu.Content
                          onCloseAutoFocus={event => {
                            if (menuOpensDialogRef.current) {
                              menuOpensDialogRef.current = false;
                              event.cancel();
                            }
                          }}>
                          <ContextMenu.Content.ScrollView>
                            {onMutedChange ? (
                              <ContextMenu.Item value="mute">
                                <ContextMenu.Item.Text>
                                  {active.muted ? "Unmute" : "Mute"}
                                </ContextMenu.Item.Text>
                              </ContextMenu.Item>
                            ) : null}
                            {canEditChannel ? (
                              <ContextMenu.Item value="edit">
                                <ContextMenu.Item.Text>
                                  Edit channel
                                </ContextMenu.Item.Text>
                              </ContextMenu.Item>
                            ) : null}
                            {onSettingsPress ? (
                              <ContextMenu.Item value="settings">
                                <ContextMenu.Item.Text>
                                  Settings
                                </ContextMenu.Item.Text>
                              </ContextMenu.Item>
                            ) : null}
                            {onLeaveChannel ? (
                              <ContextMenu.Item value="leave" theme="danger">
                                <ContextMenu.Item.Text>
                                  Leave
                                </ContextMenu.Item.Text>
                              </ContextMenu.Item>
                            ) : null}
                          </ContextMenu.Content.ScrollView>
                        </ContextMenu.Content>
                      </ContextMenu>
                    ) : null}
                  </>
                ) : null}
                {actions}
              </View>
            ) : null}
          </View>
          <Chat
            minHeight={MESSAGES_MIN_HEIGHT}
            backgroundColor="canvas"
            borderWidth={1}
            borderColor="hairline"
            borderRadius="container"
            overflow="hidden">
            {active?.invite ? (
              <Chat.EmptyState>
                <Empty.Header>
                  <ChannelMedia channel={active} />
                  <Empty.Title>
                    {active.direct
                      ? `${active.invite.from?.name ?? active.name} wants to message you`
                      : active.invite.from
                        ? `${active.invite.from.name} invited you to #${active.name}`
                        : `You're invited to #${active.name}`}
                  </Empty.Title>
                  {[active.topic, active.description].map(text =>
                    text ? (
                      <Empty.Description key={text}>{text}</Empty.Description>
                    ) : null
                  )}
                </Empty.Header>
                {onInviteResponse ? (
                  <Empty.Content flexDirection="row" justifyContent="center">
                    <Button
                      variant="quaternary"
                      onPress={() => respond(active, false)}>
                      <Button.Text>Decline</Button.Text>
                    </Button>
                    <Button
                      variant="primary"
                      onPress={() => respond(active, true)}>
                      <Button.Text>Join</Button.Text>
                    </Button>
                  </Empty.Content>
                ) : null}
              </Chat.EmptyState>
            ) : timeline.length === 0 && !active?.hasMore ? (
              <Chat.EmptyState>
                <Empty.Header>
                  {active ? (
                    <ChannelMedia channel={active} />
                  ) : (
                    <Empty.Media variant="icon">
                      <Hash animated={true} />
                    </Empty.Media>
                  )}
                  <Empty.Title>
                    {active
                      ? `Welcome to ${channelTitle(active)}`
                      : "No channels yet"}
                  </Empty.Title>
                  <Empty.Description>
                    {active
                      ? (active.description ??
                        "This is the start of the channel. Say hello!")
                      : "Add a channel to start talking."}
                  </Empty.Description>
                </Empty.Header>
              </Chat.EmptyState>
            ) : (
              <Chat.Content
                // A channel opens at its latest messages.
                key={active?.id}
                // The messages sit at the bottom, by the composer.
                flexGrow={1}
                justifyContent="flex-end"
                gap="6xl">
                <Timeline
                  messages={timeline}
                  place="main"
                  lastReadId={active?.lastReadId}
                  now={now}
                  locale={locale}
                  onLoadMore={
                    active?.hasMore && onLoadMore
                      ? () => onLoadMore(active)
                      : undefined
                  }
                />
              </Chat.Content>
            )}
            <View
              flexDirection="row"
              alignItems="baseline"
              gap="lg"
              flexShrink={0}
              minHeight={28}
              paddingHorizontal="4xl"
              paddingBottom="2xl"
              aria-live="polite">
              {typingText ? (
                <>
                  <BodyText size="xs" color="subtle">
                    {typingText}
                  </BodyText>
                  {/* Baseline-aligned by the icon's bottom; the dots sit
                      7.9px (of 18) above it, so drop them onto the text. */}
                  <Text display="flex" color="subtle" y={8}>
                    <DotsHorizontal
                      aria-hidden={true}
                      variant="loop"
                      size={18}
                      color="currentColor"
                    />
                  </Text>
                </>
              ) : null}
            </View>
            <Chat.ScrollButton />
          </Chat>
          {active && !active.invite ? (
            active.readOnly ? (
              <View flexShrink={0} paddingTop="xl">
                <View
                  alignItems="center"
                  padding="2xl"
                  borderRadius="container"
                  borderWidth={1}
                  borderColor="hairline"
                  backgroundColor="surface">
                  {active.readOnly === true ||
                  typeof active.readOnly === "string" ? (
                    <BodyText size="sm" color="subtle" textAlign="center">
                      {active.readOnly === true
                        ? "You can't send messages in this channel."
                        : active.readOnly}
                    </BodyText>
                  ) : (
                    active.readOnly
                  )}
                </View>
              </View>
            ) : (
              <View
                position="relative"
                flexShrink={0}
                minHeight={composerHeight}
                paddingTop="xl">
                <Splitter
                  panel="composer"
                  label="Resize composer"
                  size={
                    composerHeight ?? CHAT_CLIENT_PANEL_SIZES.composer.initial
                  }
                  onSizeChange={setComposerHeight}
                />
                {composerFor("main", `Message ${channelTitle(active)}`)}
              </View>
            )
          ) : null}
        </View>
        {active && threadRoot ? (
          <View
            render="aside"
            aria-label="Thread"
            flexDirection="column"
            {...(overlay
              ? {
                  position: "absolute",
                  inset: 0,
                  zIndex: 25,
                  padding: "lg",
                  backgroundColor: chromeColor as never
                }
              : {
                  width: THREAD_WIDTH,
                  minWidth: THREAD_MIN_WIDTH,
                  flexShrink: 1,
                  paddingRight: "xl",
                  paddingBottom: "xl"
                })}>
            <View
              render="header"
              flexDirection="row"
              alignItems="center"
              gap="xl"
              flexShrink={0}
              minHeight={64}
              paddingHorizontal="xl"
              paddingVertical="xl">
              <View flex={1} minWidth={0} gap="xs">
                <BodyText
                  render="h3"
                  size="md"
                  color="emphasis"
                  fontWeight="600">
                  Thread
                </BodyText>
                <BodyText size="sm" color="subtle" numberOfLines={1}>
                  {channelTitle(active)}
                </BodyText>
              </View>
              <IconButton label="Close thread" onPress={closeThread}>
                <Close />
              </IconButton>
            </View>
            <Chat
              minHeight={MESSAGES_MIN_HEIGHT}
              backgroundColor="canvas"
              borderWidth={1}
              borderColor="hairline"
              borderRadius="container"
              overflow="hidden">
              <Chat.Content
                key={threadRoot.id}
                flexGrow={1}
                justifyContent="flex-end"
                gap="6xl">
                <Timeline
                  messages={[threadRoot, ...(replies.get(threadRoot.id) ?? [])]}
                  place="thread"
                  now={now}
                  locale={locale}
                />
              </Chat.Content>
              <Chat.ScrollButton />
            </Chat>
            {canSend ? (
              <View flexShrink={0} paddingTop="xl">
                {composerFor("thread", "Reply in thread")}
              </View>
            ) : null}
          </View>
        ) : null}
        {onAddChannel || onEditChannel ? (
          <ChannelDialog
            open={channelDialog.open}
            onOpenChange={open =>
              setChannelDialog(current => ({ ...current, open }))
            }
            channel={channelDialog.channel}
            channels={channels}
            users={users}
            onSave={async values => {
              await saveChannel(values, channelDialog.channel);
              setChannelDialog(current => ({ ...current, open: false }));
            }}
          />
        ) : null}
        {onAddDirectMessage ? (
          <DirectMessageDialog
            key={directDialogKey}
            open={directDialogOpen}
            onOpenChange={setDirectDialogOpen}
            users={users}
            onSave={async members => {
              await saveDirectMessage(members);
              setDirectDialogOpen(false);
            }}
          />
        ) : null}
        <Confirm request={confirm} onClose={() => setConfirm(undefined)} />
      </View>
    </MessageActionsContext>
  );
};

/**
 * A team chat block: a sidebar of channels and direct conversations (in
 * sections, with a search box, unread and mention counts, invitations and
 * an Add channel button), beside the open channel's header (its name, topic,
 * call, search, pinned messages and members buttons, and a menu), its
 * messages and a composer. Messages are grouped by day under each author's
 * name and avatar; each can be reacted to, replied to (quoted, or in a
 * thread that opens beside the messages), edited, pinned, deleted or
 * reported.
 *
 * The chrome (`chromeColor`, `chromeBackground`) shows around the `canvas`
 * messages. On small screens the sidebar opens over the page from the
 * header's menu button, and a thread covers the messages. Drag the sidebar's
 * edge, or the line above the composer, to resize them (or focus it and use
 * the arrow keys, Home and End). It fills its container, which must have a
 * height. Children are custom header actions for the open channel, such as
 * `ChatClient.HeaderAction`s (`ChatClientHeaderAction` in React Server
 * Components, where `ChatClient.HeaderAction` is undefined); `actions` are
 * for the whole client, such as `ChatClient.Action`s (`ChatClientAction`).
 */
export const ChatClient = withStaticProperties(ChatClientRoot, {
  HeaderAction: ChatClientHeaderAction,
  Action: ChatClientAction
});

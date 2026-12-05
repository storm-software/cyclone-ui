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

import type { AvatarDetails } from "@cyclone-ui/avatar";
import type { PromptInputFile } from "@cyclone-ui/prompt-input";
import type { ReactNode } from "react";

/**
 * Whether someone is around: `online`, `unavailable` (away or idle) or
 * `offline`. Their avatar shows a green, amber or grey dot.
 */
export type ChatClientPresence = "online" | "unavailable" | "offline";

/** Who sent a message. */
export interface ChatClientAuthor {
  id: string;
  name: string;
  /** A profile image URL. Without it, the avatar shows the name's initials. */
  avatar?: string;
  /** Shows a dot on their avatar. */
  presence?: ChatClientPresence;
  /**
   * A card about them (status, username, bio, facts and an action) that
   * opens from their avatar beside their messages.
   */
  details?: AvatarDetails;
}

/** One emoji (or text) people reacted to a message with. */
export interface ChatClientReaction {
  /** The emoji, such as "👍". */
  key: string;
  /** Who reacted with it. */
  authors: ChatClientAuthor[];
}

/** A card for a link in a message, such as a page's Open Graph details. */
export interface ChatClientLinkPreview {
  url: string;
  title?: string;
  description?: string;
  /** An image URL, such as the page's `og:image`. */
  image?: string;
}

/**
 * How a message reads: `text`, an `emote` ("* Jordan waves"), a `notice`
 * (from a bot or the server, in muted text), or an `event`: a line about the
 * channel, such as "Sofia Alvarez joined", centered between the messages.
 */
export type ChatClientMessageKind = "text" | "emote" | "notice" | "event";

/** A message in a channel. */
export interface ChatClientMessage {
  id: string;
  /** The channel it was sent in. */
  channelId: string;
  author: ChatClientAuthor;
  /** When it was sent. */
  sentAt: Date | string | number;
  /** The plain text, also quoted by replies to it. */
  text: string;
  /** Files sent with it, such as ones attached in the composer. */
  files?: PromptInputFile[];
  /** @defaultValue "text" */
  kind?: ChatClientMessageKind;
  /**
   * Shown instead of `text`, such as formatted text (HTML you sanitized),
   * a location or a poll.
   */
  content?: ReactNode;
  /** The id of the message it replies to, quoted above it. */
  replyTo?: string;
  /**
   * The id of the message whose thread it is in. It shows in the thread,
   * not in the channel; the thread's first message counts its replies.
   */
  threadId?: string;
  /** When it was last edited: it reads "(edited)". */
  editedAt?: Date | string | number;
  /** Deleted (redacted): it reads "Message deleted". */
  deleted?: boolean;
  reactions?: ChatClientReaction[];
  /** The people whose latest read message this is, as small avatars. */
  readBy?: ChatClientAuthor[];
  /** Pinned to the channel. */
  pinned?: boolean;
  /** Mentions the user: it is highlighted. */
  mentioned?: boolean;
  /** Cards for the links in it. */
  previews?: ChatClientLinkPreview[];
}

/**
 * Consecutive messages from one author, shown under one name and avatar, or
 * one `event` message.
 */
export interface ChatClientMessageGroup {
  /** The first message's id. */
  id: string;
  author: ChatClientAuthor;
  /** When the first message was sent. */
  sentAt: Date;
  messages: ChatClientMessage[];
  /** The first group after the last read message: a "New" line goes above it. */
  unread?: boolean;
}

/** A calendar day of a channel's messages. */
export interface ChatClientDay {
  /** The first message's id. */
  id: string;
  date: Date;
  groups: ChatClientMessageGroup[];
}

/**
 * How long after an author's message (in milliseconds) their next one still
 * joins it under the same name and avatar.
 */
export const CHAT_CLIENT_GROUP_WINDOW = 5 * 60_000;

export const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

/**
 * Splits messages (oldest first) into calendar days, and each day into groups
 * of consecutive messages from one author, sent within
 * `CHAT_CLIENT_GROUP_WINDOW` of each other. An `event` message is a group of
 * its own, and the message after `lastReadId` starts an `unread` group.
 */
export const groupChatClientMessages = (
  messages: readonly ChatClientMessage[],
  lastReadId?: string
) => {
  const days: ChatClientDay[] = [];
  let previous: ChatClientMessage | undefined;
  for (const message of messages) {
    const sentAt = new Date(message.sentAt);
    const unread = lastReadId !== undefined && previous?.id === lastReadId;
    let day = days.at(-1);
    if (!day || !isSameDay(day.date, sentAt)) {
      day = { id: message.id, date: sentAt, groups: [] };
      days.push(day);
    }

    const group = day.groups.at(-1);
    const last = group?.messages.at(-1);
    if (
      group &&
      last &&
      !unread &&
      last.kind !== "event" &&
      message.kind !== "event" &&
      group.author.id === message.author.id &&
      sentAt.getTime() - new Date(last.sentAt).getTime() <=
        CHAT_CLIENT_GROUP_WINDOW
    ) {
      group.messages.push(message);
    } else {
      day.groups.push({
        id: message.id,
        author: message.author,
        sentAt,
        messages: [message],
        ...(unread && { unread })
      });
    }
    previous = message;
  }

  return days;
};

/**
 * A day's label over its messages: "Today", "Yesterday", or the date, with
 * the year only when it isn't this one.
 */
export const formatChatClientDay = (date: Date, now: Date, locale?: string) => {
  if (isSameDay(date, now)) {
    return "Today";
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(date, yesterday)) {
    return "Yesterday";
  }

  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    month: "long",
    day: "numeric",
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" })
  }).format(date);
};

/** The line under the messages while people type: "Sofia is typing". */
export const formatChatClientTyping = (names: readonly string[]) =>
  names.length === 0
    ? ""
    : names.length === 1
      ? `${names[0]} is typing`
      : names.length === 2
        ? `${names[0]} and ${names[1]} are typing`
        : "Several people are typing";

/**
 * A channel name as typed, made lowercase with hyphens for spaces and
 * punctuation: "Launch Room!" becomes "launch-room".
 */
export const toChatClientChannelName = (name: string) =>
  name
    .trim()
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}_-]+/gu, "-")
    .replace(/^-+|-+$/g, "");

/**
 * Names in a sentence, up to three of them: "Amelia", "Amelia and Marcus",
 * "Amelia, Marcus and Sofia", or "Amelia, Marcus, Sofia and 2 others".
 */
export const formatChatClientNames = (names: readonly string[]) =>
  names.length <= 1
    ? (names[0] ?? "")
    : names.length <= 3
      ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`
      : `${names.slice(0, 3).join(", ")} and ${names.length - 3} ${
          names.length === 4 ? "other" : "others"
        }`;

/**
 * A message's reactions after `author` presses `key`: adds them to it, or
 * takes them off if they had reacted with it. An emoji with nobody left goes.
 */
export const toggleChatClientReaction = (
  reactions: readonly ChatClientReaction[] = [],
  key: string,
  author: ChatClientAuthor
): ChatClientReaction[] => {
  const reaction = reactions.find(item => item.key === key);
  if (!reaction) {
    return [...reactions, { key, authors: [author] }];
  }
  const reacted = reaction.authors.some(item => item.id === author.id);

  return reactions.flatMap(item => {
    if (item !== reaction) {
      return [item];
    }
    const authors = reacted
      ? item.authors.filter(other => other.id !== author.id)
      : [...item.authors, author];

    return authors.length > 0 ? [{ ...item, authors }] : [];
  });
};

/**
 * Splits a message's text around mentions of the given names, such as
 * `@Jordan Lee`. A mention ends where the name does, not inside a longer
 * word (`@Jordan Leeds` isn't one).
 *
 * @param text - The message's text.
 * @param names - The names that can be mentioned.
 * @returns The text and the mentioned names, alternating: the names are at
 * the odd indexes.
 */
export const splitChatClientMentions = (
  text: string,
  names: readonly string[]
) => {
  const escaped = names
    .filter(Boolean)
    // The longest first, so "@Jordan Lee" beats "@Jordan".
    .toSorted((a, b) => b.length - a.length)
    .map(name => name.replace(/[$()*+.?[\\\]^{|}]/g, "\\$&"));

  return escaped.length > 0
    ? text.split(new RegExp(`@(${escaped.join("|")})(?![\\p{L}\\p{N}_])`, "u"))
    : [text];
};

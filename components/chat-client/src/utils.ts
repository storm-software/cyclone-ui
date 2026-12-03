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

import type { PromptInputFile } from "@cyclone-ui/prompt-input";

/** Who sent a message. */
export interface ChatClientAuthor {
  id: string;
  name: string;
  /** A profile image URL. Without it, the avatar shows the name's initials. */
  avatar?: string;
}

/** A message in a channel. */
export interface ChatClientMessage {
  id: string;
  /** The channel it was sent in. */
  channelId: string;
  author: ChatClientAuthor;
  /** When it was sent. */
  sentAt: Date | string | number;
  text: string;
  /** Files sent with it, such as ones attached in the composer. */
  files?: PromptInputFile[];
}

/** Consecutive messages from one author, shown under one name and avatar. */
export interface ChatClientMessageGroup {
  /** The first message's id. */
  id: string;
  author: ChatClientAuthor;
  /** When the first message was sent. */
  sentAt: Date;
  messages: ChatClientMessage[];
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
 * `CHAT_CLIENT_GROUP_WINDOW` of each other.
 */
export const groupChatClientMessages = (
  messages: readonly ChatClientMessage[]
) => {
  const days: ChatClientDay[] = [];
  for (const message of messages) {
    const sentAt = new Date(message.sentAt);
    let day = days.at(-1);
    if (!day || !isSameDay(day.date, sentAt)) {
      day = { id: message.id, date: sentAt, groups: [] };
      days.push(day);
    }

    const group = day.groups.at(-1);
    const previous = group?.messages.at(-1);
    if (
      group &&
      previous &&
      group.author.id === message.author.id &&
      sentAt.getTime() - new Date(previous.sentAt).getTime() <=
        CHAT_CLIENT_GROUP_WINDOW
    ) {
      group.messages.push(message);
    } else {
      day.groups.push({
        id: message.id,
        author: message.author,
        sentAt,
        messages: [message]
      });
    }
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

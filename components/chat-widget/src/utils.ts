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

import type { ChatStatus, PromptInputFile } from "@cyclone-ui/prompt-input";

/** One message of a chat. */
export interface ChatWidgetMessage {
  id: string;
  /** Who sent it: the person using the widget (`user`), or the other side of the chat (`contact`). */
  from: "user" | "contact";
  /**
   * The sender's name, under the message. Defaults to "You" for the user's
   * messages and the chat's name for the others.
   */
  author?: string;
  /** When it was sent: the time under the message. */
  sentAt?: Date | string | number;
  text: string;
  /** Files sent with it, such as ones attached in the composer. */
  files?: PromptInputFile[];
  /**
   * Quick replies, shown above the composer while this is the chat's last
   * message. Pressing one sends it.
   */
  suggestions?: string[];
}

/** An open chat. */
export interface ChatWidgetChat {
  id: string;
  /** The person, team or bot on the other side: the title, and the avatar's initials. */
  name: string;
  /** The avatar image URL. */
  src?: string | null;
  /** A line under the name, such as "Online" or "Replies in a few minutes". */
  description?: string;
  /**
   * The other side is an AI agent: an AI icon by its name and on its avatar,
   * and each of the user's messages scrolls near the top while the agent's
   * reply (a `contact` message whose text grows) streams in under it.
   */
  agent?: boolean;
  /**
   * The agent's reply, as the AI SDK's `useChat` reports it. While
   * `submitted`, a "Thinking..." line shows under the user's message; while
   * `submitted` or `streaming`, sending is off and the composer's button
   * calls `onStop`.
   *
   * @defaultValue "ready"
   */
  status?: ChatStatus;
  messages: ChatWidgetMessage[];
  /**
   * The unread messages when the chat is added. After that the widget counts
   * the `contact` messages that arrive while the chat is closed.
   */
  defaultUnreadCount?: number;
}

/** What the widget keeps about its chats between renders. */
export interface ChatWidgetState {
  /** The chats' ids, the most recent first. */
  order: string[];
  /** Each chat's unread messages. */
  unread: Record<string, number>;
  /** Each chat's last message id when it was last synced. */
  last: Record<string, string | undefined>;
  chats: readonly ChatWidgetChat[];
  openChatId: string | null;
}

export const CHAT_WIDGET_INITIAL_STATE: ChatWidgetState = {
  order: [],
  unread: {},
  last: {},
  chats: [],
  openChatId: null
};

/**
 * The state for new `chats` or a new open chat. An added chat goes to the
 * front with its `defaultUnreadCount`. `contact` messages added after the
 * last synced one count as unread (unless their chat is open) and move their
 * chat to the front. Opening a chat clears its count and, if it was past the
 * first `visible` chats, moves it to the front.
 */
export const syncChatWidgetState = (
  state: ChatWidgetState,
  chats: readonly ChatWidgetChat[],
  openChatId: string | null,
  visible: number
): ChatWidgetState => {
  const front: string[] = [];
  const unread: Record<string, number> = {};
  const last: Record<string, string | undefined> = {};

  for (const chat of chats) {
    const lastId = chat.messages.at(-1)?.id;
    let count = state.unread[chat.id] ?? 0;

    if (!(chat.id in state.last)) {
      count = chat.defaultUnreadCount ?? 0;
      front.push(chat.id);
    } else if (lastId !== state.last[chat.id]) {
      const seenId = state.last[chat.id];
      const seen =
        seenId === undefined
          ? -1
          : chat.messages.findIndex(message => message.id === seenId);
      // Without the last seen message the list was replaced, not added to.
      const incoming =
        seenId !== undefined && seen === -1
          ? 0
          : chat.messages
              .slice(seen + 1)
              .filter(message => message.from !== "user").length;
      if (incoming > 0) {
        count += incoming;
        front.push(chat.id);
      }
    }

    unread[chat.id] = chat.id === openChatId ? 0 : count;
    last[chat.id] = lastId;
  }

  let order = [
    ...front,
    ...state.order.filter(id => id in last && !front.includes(id))
  ];
  if (
    openChatId !== null &&
    openChatId !== state.openChatId &&
    order.indexOf(openChatId) >= visible
  ) {
    order = [openChatId, ...order.filter(id => id !== openChatId)];
  }

  return { order, unread, last, chats, openChatId };
};

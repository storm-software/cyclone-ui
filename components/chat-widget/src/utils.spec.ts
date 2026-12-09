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

import { describe, expect, it } from "vitest";
import type { ChatWidgetChat, ChatWidgetMessage } from "./utils";
import { CHAT_WIDGET_INITIAL_STATE, syncChatWidgetState } from "./utils";

const message = (
  id: string,
  from: ChatWidgetMessage["from"] = "contact"
): ChatWidgetMessage => ({ id, from, text: id });

const chat = (
  id: string,
  messages: ChatWidgetMessage[] = [message(`${id}-1`)],
  defaultUnreadCount?: number
): ChatWidgetChat => ({ id, name: id, messages, defaultUnreadCount });

const sync = (
  state: typeof CHAT_WIDGET_INITIAL_STATE,
  chats: ChatWidgetChat[],
  open: string | null = null
) => syncChatWidgetState(state, chats, open, 3);

describe("syncChatWidgetState", () => {
  it("keeps the given order and unread counts at first", () => {
    const state = sync(CHAT_WIDGET_INITIAL_STATE, [
      chat("a"),
      chat("b", undefined, 2)
    ]);

    expect(state.order).toEqual(["a", "b"]);
    expect(state.unread).toEqual({ a: 0, b: 2 });
  });

  it("counts new contact messages and moves their chat to the front", () => {
    const chats = [chat("a"), chat("b"), chat("c")];
    let state = sync(CHAT_WIDGET_INITIAL_STATE, chats);
    const c = chats[2]!;
    state = sync(state, [
      chats[0]!,
      chats[1]!,
      {
        ...c,
        messages: [...c.messages, message("c-2"), message("c-3", "user")]
      }
    ]);

    expect(state.order).toEqual(["c", "a", "b"]);
    expect(state.unread.c).toBe(1);

    // The user's own message neither counts nor moves the chat.
    const b = chats[1]!;
    state = sync(state, [
      chats[0]!,
      { ...b, messages: [...b.messages, message("b-2", "user")] },
      state.chats[2]!
    ]);
    expect(state.order).toEqual(["c", "a", "b"]);
    expect(state.unread.b).toBe(0);
  });

  it("doesn't count messages in the open chat", () => {
    const a = chat("a");
    let state = sync(CHAT_WIDGET_INITIAL_STATE, [chat("b"), a], "a");
    state = sync(
      state,
      [state.chats[0]!, { ...a, messages: [...a.messages, message("a-2")] }],
      "a"
    );

    expect(state.unread.a).toBe(0);
    expect(state.order[0]).toBe("a");
  });

  it("clears a chat's count and brings it forward when it opens", () => {
    const chats = ["a", "b", "c", "d"].map(id => chat(id, undefined, 1));
    let state = sync(CHAT_WIDGET_INITIAL_STATE, chats);
    state = sync(state, chats, "b");

    expect(state.unread.b).toBe(0);
    // Already among the first three.
    expect(state.order).toEqual(["a", "b", "c", "d"]);

    state = sync(state, chats, "d");
    expect(state.order).toEqual(["d", "a", "b", "c"]);
  });

  it("adds new chats to the front and drops closed ones", () => {
    let state = sync(CHAT_WIDGET_INITIAL_STATE, [chat("a"), chat("b")]);
    state = sync(state, [chat("b"), chat("c")]);

    expect(state.order).toEqual(["c", "b"]);
  });

  it("ignores a replaced message list", () => {
    let state = sync(CHAT_WIDGET_INITIAL_STATE, [chat("a")]);
    state = sync(state, [chat("a", [message("x"), message("y")])]);

    expect(state.unread.a).toBe(0);
  });
});

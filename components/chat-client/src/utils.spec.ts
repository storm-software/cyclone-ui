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
import type { ChatClientMessage } from "./utils";
import {
  formatChatClientDay,
  formatChatClientTyping,
  groupChatClientMessages,
  toChatClientChannelName
} from "./utils";

const AMELIA = { id: "amelia", name: "Amelia Whitfield" };
const MARCUS = { id: "marcus", name: "Marcus Bell" };

const message = (
  id: string,
  author: typeof AMELIA,
  sentAt: Date
): ChatClientMessage => ({
  id,
  channelId: "general",
  author,
  sentAt,
  text: id
});

describe("groupChatClientMessages", () => {
  it("groups an author's consecutive messages within five minutes", () => {
    const days = groupChatClientMessages([
      message("1", AMELIA, new Date(2026, 11, 2, 9, 0)),
      message("2", AMELIA, new Date(2026, 11, 2, 9, 4)),
      // Too long after the last one.
      message("3", AMELIA, new Date(2026, 11, 2, 9, 10)),
      message("4", MARCUS, new Date(2026, 11, 2, 9, 11)),
      // Another author came between.
      message("5", AMELIA, new Date(2026, 11, 2, 9, 12)),
      // A new day starts a new group, even within the window.
      message("6", AMELIA, new Date(2026, 11, 3, 0, 1))
    ]);

    expect(
      days.map(day => day.groups.map(group => group.messages.map(m => m.id)))
    ).toEqual([[["1", "2"], ["3"], ["4"], ["5"]], [["6"]]]);
  });
});

describe("formatChatClientDay", () => {
  const now = new Date(2026, 11, 3, 0, 30);

  it("names today and yesterday by calendar day", () => {
    expect(formatChatClientDay(new Date(2026, 11, 3, 0, 1), now)).toBe("Today");
    expect(formatChatClientDay(new Date(2026, 11, 2, 23, 59), now)).toBe(
      "Yesterday"
    );
    expect(formatChatClientDay(new Date(2026, 10, 30), now, "en-US")).toBe(
      "Monday, November 30"
    );
    expect(formatChatClientDay(new Date(2025, 11, 3), now, "en-US")).toBe(
      "Wednesday, December 3, 2025"
    );
  });
});

describe("formatChatClientTyping", () => {
  it("names up to two people", () => {
    expect(formatChatClientTyping([])).toBe("");
    expect(formatChatClientTyping(["Sofia"])).toBe("Sofia is typing");
    expect(formatChatClientTyping(["Sofia", "Marcus"])).toBe(
      "Sofia and Marcus are typing"
    );
    expect(formatChatClientTyping(["A", "B", "C"])).toBe(
      "Several people are typing"
    );
  });
});

describe("toChatClientChannelName", () => {
  it("lowercases and hyphenates", () => {
    expect(toChatClientChannelName("  Launch Room! ")).toBe("launch-room");
    expect(toChatClientChannelName("Q3 / Planning_2")).toBe("q3-planning_2");
  });
});

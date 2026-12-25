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
import type { AgentThread } from "./types";
import {
  changeModel,
  formatAge,
  formatDuration,
  formatSchedule,
  getSnoozeOptions,
  groupAgentThreads,
  parsePatch
} from "./utils";

const NOW = new Date(2026, 11, 25, 12, 0);

const thread = (id: string, rest?: Partial<AgentThread>): AgentThread => ({
  id,
  title: id,
  status: "idle",
  updatedAt: new Date(2026, 11, 25, 9, 0),
  settings: {
    agent: "codex",
    model: "m",
    permission: "supervised",
    plan: false
  },
  turns: [],
  ...rest
});

const question = { id: "q", question: "Which one?" };

describe("groupAgentThreads", () => {
  const group = (...threads: AgentThread[]) =>
    groupAgentThreads(threads, NOW).map(
      section => [section.id, section.threads.map(item => item.id)] as const
    );

  it("lists the threads that wait for you first", () => {
    expect(
      group(
        thread("idle"),
        thread("pinned", { pinned: true }),
        thread("working", { status: "working" }),
        thread("asks", { status: "working", questions: [question] })
      )
    ).toEqual([
      ["waiting", ["asks"]],
      ["pinned", ["pinned"]],
      ["active", ["idle"]],
      ["working", ["working"]]
    ]);
  });

  it("brings back snoozed and settled threads that ask, not archived ones", () => {
    const later = new Date(2026, 11, 26);
    expect(
      group(
        thread("snoozed", { snoozedUntil: later, questions: [question] }),
        thread("settled", { settled: true, questions: [question] }),
        thread("archived", { archived: true, questions: [question] })
      )
    ).toEqual([
      ["waiting", ["snoozed", "settled"]],
      ["archived", ["archived"]]
    ]);
  });

  it("wakes a thread once its snooze is over", () => {
    expect(
      group(
        thread("woken", { snoozedUntil: new Date(2026, 11, 25, 11, 59) }),
        thread("asleep", { snoozedUntil: new Date(2026, 11, 25, 12, 1) })
      )
    ).toEqual([
      ["active", ["woken"]],
      ["snoozed", ["asleep"]]
    ]);
  });

  it("only waits for approvals that are pending", () => {
    const request = { id: "a", title: "Run it", requestedAt: NOW };
    expect(
      group(
        thread("decided", {
          approvals: [{ ...request, status: "approved" }]
        }),
        thread("pending", { approvals: [{ ...request, status: "pending" }] })
      )
    ).toEqual([
      ["waiting", ["pending"]],
      ["active", ["decided"]]
    ]);
  });

  it("sorts each section by the latest update", () => {
    expect(
      group(
        thread("old", { updatedAt: "2026-12-01T00:00:00Z" }),
        thread("new", { updatedAt: "2026-12-24T00:00:00Z" })
      )
    ).toEqual([["active", ["new", "old"]]]);
  });
});

describe("parsePatch", () => {
  it("numbers lines and drops file headers", () => {
    expect(
      parsePatch(
        [
          "diff --git a/a.ts b/a.ts",
          "--- a/a.ts",
          "+++ b/a.ts",
          "@@ -4,3 +4,3 @@ fn",
          " one",
          "-two",
          "+2",
          " three",
          "\\ No newline at end of file",
          ""
        ].join("\n")
      )
    ).toEqual([
      { type: "hunk", text: "@@ -4,3 +4,3 @@ fn" },
      { type: "context", text: "one", number: 4 },
      { type: "remove", text: "two", number: 5 },
      { type: "add", text: "2", number: 5 },
      { type: "context", text: "three", number: 6 }
    ]);
  });

  it("keeps changed lines that look like headers", () => {
    expect(
      parsePatch("@@ -1 +1 @@\n--- old comment\n+++ new\n@@ -9 +9 @@\n-a\n+b")
    ).toEqual([
      { type: "hunk", text: "@@ -1 +1 @@" },
      { type: "remove", text: "-- old comment", number: 1 },
      { type: "add", text: "++ new", number: 1 },
      { type: "hunk", text: "@@ -9 +9 @@" },
      { type: "remove", text: "a", number: 9 },
      { type: "add", text: "b", number: 9 }
    ]);
  });
});

describe("changeModel", () => {
  it("drops an effort and permission the agent doesn't have", () => {
    const settings = {
      effort: "max",
      permission: "full-access",
      plan: true
    } as const;
    const models = [{ id: "m", name: "M" }];

    expect(
      changeModel(
        settings,
        { id: "cursor", models, permissions: ["supervised"] },
        "m"
      )
    ).toEqual({
      agent: "cursor",
      model: "m",
      effort: undefined,
      permission: "supervised",
      plan: true
    });
    expect(
      changeModel(
        settings,
        { id: "codex", models, efforts: [{ id: "max", name: "Max" }] },
        "m"
      )
    ).toMatchObject({ effort: "max", permission: "full-access" });
  });
});

describe("times", () => {
  it("formats ages and durations", () => {
    const ago = (minutes: number) =>
      formatAge(NOW.getTime() - minutes * 60_000, NOW);
    expect([ago(0), ago(7), ago(119), ago(3000)]).toEqual([
      "now",
      "7m",
      "1h",
      "2d"
    ]);
    expect([20_000, 60_000, 185_000, 3_720_000].map(formatDuration)).toEqual([
      "20s",
      "1m",
      "3m 5s",
      "1h 2m"
    ]);
  });

  it("snoozes until 9 in the morning, and a Monday that is ahead", () => {
    const monday = (date: Date) => getSnoozeOptions(date)[2]!.until;
    // 25 December 2026 is a Friday, the 27th a Sunday, the 28th a Monday.
    expect(getSnoozeOptions(NOW)[1]!.until).toEqual(new Date(2026, 11, 26, 9));
    expect(monday(NOW)).toEqual(new Date(2026, 11, 28, 9));
    expect(monday(new Date(2026, 11, 27, 8))).toEqual(
      new Date(2026, 11, 28, 9)
    );
    expect(monday(new Date(2026, 11, 28, 8))).toEqual(new Date(2027, 0, 4, 9));
  });

  it("describes a schedule", () => {
    expect(formatSchedule({ repeat: "hourly" })).toBe("Every hour");
    expect(
      formatSchedule({ repeat: "weekly", weekday: 5, time: "14:30" })
    ).toMatch(/^Every Friday at (2:30\sPM|14:30)$/);
  });
});

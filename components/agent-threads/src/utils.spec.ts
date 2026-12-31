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

import { afterEach, describe, expect, it, vi } from "vitest";
import type { AgentThread, AgentThreadsAgent } from "./types";
import {
  changeModel,
  formatAge,
  formatDuration,
  formatTime,
  formatTrigger,
  getAssistantName,
  getChangedFiles,
  getCompletedWord,
  getDevice,
  getDeviceProjects,
  getNumberError,
  getSnoozeOptions,
  groupAgentThreads,
  hasChanges,
  isSshTarget,
  parsePatch,
  readSaved,
  restoreSettings,
  toFile,
  updateSaved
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

describe("getAssistantName", () => {
  it.each([
    ["claude-code", "claude-opus-5-6", "Claude"],
    ["claude-code", "", "Claude"],
    ["claude-code", "sonnet", "Claude"],
    ["opencode", "anthropic/claude-sonnet-5-6", "Claude"],
    ["cursor", "claude-sonnet-5-6", "Claude"],
    ["codex", "gpt-5.3-codex", "ChatGPT"],
    ["codex", "", "ChatGPT"],
    ["opencode", "openai/o3", "ChatGPT"],
    ["cursor", "auto", "Cursor"],
    ["cursor", "composer-2", "Cursor"],
    ["opencode", "deepseek/deepseek-r1-distill-llama-70b", "DeepSeek"],
    ["opencode", "google/gemini-3.1-pro", "Gemini"],
    ["opencode", "xai/grok-4.7", "Grok"],
    ["opencode", "openai-compatible/qwen3-coder", "Qwen"],
    ["opencode", "ollama/something", undefined],
    ["opencode", "", undefined]
  ])("names %s with %j %s", (agent, model, name) => {
    expect(getAssistantName({ agent, model })).toBe(name);
  });

  it("reads the model's name when its id doesn't tell", () => {
    expect(
      getAssistantName({ agent: "opencode", model: "m1" }, "Kimi K2")
    ).toBe("Kimi");
  });
});

describe("formatTime", () => {
  it("adds the date when it isn't today", () => {
    const today = formatTime(new Date(2026, 11, 25, 9, 5), NOW);
    expect(today).toMatch(/9.05/);
    expect(today).not.toMatch(/25/);
    expect(formatTime(new Date(2026, 11, 24, 9, 5), NOW)).toMatch(/24/);
    expect(formatTime(new Date(2025, 11, 25, 9, 5), NOW)).toMatch(/2025/);
  });
});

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

  it("describes what starts an automation", () => {
    expect(formatTrigger({ type: "schedule", repeat: "hourly" })).toBe(
      "Every hour"
    );
    expect(
      formatTrigger({
        type: "schedule",
        repeat: "weekly",
        weekday: 5,
        time: "14:30"
      })
    ).toMatch(/^Every Friday at (2:30\sPM|14:30)$/);

    const events = [
      {
        id: "usage",
        name: "Usage left",
        value: { comparison: "above" as const, unit: "%" },
        sources: [{ id: "a", name: "Work" }]
      },
      {
        id: "spend",
        name: "Spend",
        value: { comparison: "below" as const, unit: "$" }
      },
      { id: "failed", name: "A check fails" }
    ];
    expect(
      formatTrigger(
        {
          type: "event",
          event: "usage",
          value: 0,
          withinHours: 12,
          sources: ["a", "gone"]
        },
        events
      )
    ).toBe(
      "Usage left above 0%, in the last 12 hours before it resets (Work, gone)"
    );
    expect(
      formatTrigger({ type: "event", event: "spend", value: 100 }, events)
    ).toBe("Spend below $100");
    expect(formatTrigger({ type: "event", event: "failed" }, events)).toBe(
      "A check fails"
    );
    // One that is no longer offered.
    expect(formatTrigger({ type: "event", event: "gone", value: 5 })).toBe(
      "gone at 5"
    );
  });
});

describe("devices", () => {
  const lists = {
    devices: [
      { id: "a", name: "A", status: "online" as const },
      { id: "b", name: "B", status: "offline" as const }
    ],
    projects: [
      { id: "on-a", name: "one", deviceId: "a" },
      { id: "on-b", name: "two", deviceId: "b" },
      { id: "anywhere", name: "three" }
    ]
  };

  it("finds the device of a thread, its own before its project's", () => {
    expect(getDevice(lists, { projectId: "on-b" })?.id).toBe("b");
    expect(getDevice(lists, { projectId: "on-b", deviceId: "a" })?.id).toBe(
      "a"
    );
    expect(getDevice(lists, { projectId: "anywhere" })).toBeUndefined();
    expect(getDevice({}, { projectId: "on-a" })).toBeUndefined();
  });

  it("lists a device's projects, with those that are on every one", () => {
    expect(
      getDeviceProjects(lists.projects, lists.devices[1]).map(({ id }) => id)
    ).toEqual(["on-b", "anywhere"]);
    expect(getDeviceProjects(lists.projects)).toHaveLength(3);
  });

  it("refuses what ssh would read as an option, or a shell as more", () => {
    expect(
      ["build@10.0.0.7", "gpu", "ssh://me@host:22", "me@[::1]"].every(
        isSshTarget
      )
    ).toBe(true);
    expect(
      ["-oProxyCommand=id", "a b", "a;b", "$(id)", "a\nb", ""].some(isSshTarget)
    ).toBe(false);
  });
});

describe("getNumberError", () => {
  it("takes a number in its limits, and nothing else", () => {
    expect(getNumberError("0", 0, 99)).toBeUndefined();
    expect(getNumberError(99, 0, 99)).toBeUndefined();
    expect(getNumberError("-1", 0, 99)).toBe("Must be at least 0.");
    expect(getNumberError("120", 0, 99)).toBe("Must be at most 99.");
    for (const value of ["", undefined, null, "x"]) {
      expect(getNumberError(value)).toBe("Enter a number.");
    }
  });
});

describe("getCompletedWord", () => {
  // The caret is at the bar.
  const at = (text: string) =>
    getCompletedWord(text.replace("|", ""), text.indexOf("|"));

  it("completes a command only at the start", () => {
    expect(at("/rev|")).toEqual({ trigger: "/", query: "rev", start: 0 });
    expect(at("$|")).toEqual({ trigger: "$", query: "", start: 0 });
    expect(at("see /rev|")).toBeUndefined();
    expect(at("/review this|")).toBeUndefined();
  });

  it("completes a file anywhere, up to the caret", () => {
    expect(at("read @src/a|pp.ts now")).toEqual({
      trigger: "@",
      query: "src/a",
      start: 5
    });
    expect(at("two\n@|")).toEqual({ trigger: "@", query: "", start: 4 });
    expect(at("me@example.com|")).toBeUndefined();
    expect(at("|")).toBeUndefined();
  });
});

describe("restoreSettings", () => {
  const agents: AgentThreadsAgent[] = [
    {
      id: "a",
      models: [
        { id: "a1", name: "A1" },
        { id: "a2", name: "A2" }
      ],
      efforts: [{ id: "high", name: "High" }],
      permissions: ["supervised", "full-access"]
    },
    { id: "b", models: [{ id: "b1", name: "B1" }] }
  ];

  it("picks what was used last, except plan mode", () => {
    expect(
      restoreSettings(agents, {
        agent: "a",
        model: "a2",
        effort: "high",
        permission: "full-access",
        plan: true
      })
    ).toEqual({
      agent: "a",
      model: "a2",
      effort: "high",
      permission: "full-access",
      plan: false
    });
  });

  it("falls back when something is gone or was never saved", () => {
    const first = {
      agent: "a",
      model: "a1",
      effort: undefined,
      permission: "supervised",
      plan: false
    };
    expect(restoreSettings(agents)).toEqual(first);
    expect(
      restoreSettings(agents, {
        agent: "gone",
        model: "b1",
        permission: "auto"
      })
    ).toEqual(first);
    expect(restoreSettings([], { agent: "a" })).toBeUndefined();
  });
});

describe("saved drafts", () => {
  afterEach(() => vi.unstubAllGlobals());

  const stub = (initial?: string) => {
    let value = initial;
    vi.stubGlobal("localStorage", {
      getItem: () => value ?? null,
      setItem: (_key: string, next: string) => {
        value = next;
      }
    });
  };

  it("keeps what another tab saved", () => {
    stub('{"drafts":{"other":"theirs"}}');
    updateSaved("key", saved => ({
      ...saved,
      drafts: { ...saved.drafts, mine: "text" }
    }));
    expect(readSaved("key").drafts).toEqual({ other: "theirs", mine: "text" });
  });

  it("ignores what it can't read", () => {
    for (const broken of ["{", "null", "3", '{"drafts":{"a":1}}']) {
      stub(broken);
      expect(readSaved("key").drafts).toEqual({});
    }
    vi.stubGlobal("localStorage", undefined);
    expect(readSaved("key").drafts).toEqual({});
    expect(() => updateSaved("key", saved => saved)).not.toThrow();
  });

  it("saves nothing without a key", () => {
    stub('{"drafts":{"a":"b"}}');
    expect(readSaved().drafts).toEqual({});
  });
});

describe("toFile", () => {
  it("turns a data URL back into its file", async () => {
    const file = await toFile({
      type: "file",
      mediaType: "text/plain",
      filename: "a.txt",
      url: `data:text/plain;base64,${btoa("hello")}`
    });
    expect([file.name, file.type, await file.text()]).toEqual([
      "a.txt",
      "text/plain",
      "hello"
    ]);
  });
});

describe("hasChanges", () => {
  it("trusts the changes once they are there", () => {
    const turn = { id: "t", prompt: "", sentAt: 0 };
    expect(hasChanges(turn)).toBe(false);
    expect(hasChanges({ ...turn, hasChanges: true })).toBe(true);
    expect(hasChanges({ ...turn, hasChanges: true, changes: [] })).toBe(false);
  });
});

describe("getChangedFiles", () => {
  const change = (path: string, additions = 1, previousPath?: string) => ({
    path,
    previousPath,
    additions,
    deletions: 1
  });
  const turn = (id: string, ...changes: ReturnType<typeof change>[]) => ({
    id,
    prompt: "",
    sentAt: 0,
    changes
  });

  it("merges the turns, and opens a file at its latest", () => {
    const files = getChangedFiles(
      thread("t", {
        turns: [
          turn("1", change("a"), change("b")),
          turn("2", change("a", 2)),
          turn("3", change("c", 4, "b"))
        ]
      })
    );
    expect(
      files.map(file => [file.change.path, file.change.additions, file.turnId])
    ).toEqual([
      ["a", 3, "2"],
      ["c", 5, "3"]
    ]);
  });

  it("leaves out the branch's files that no turn touched", () => {
    const git = { branch: "x", changes: [change("a", 9), change("z")] };
    expect(getChangedFiles(thread("t", { git }))).toEqual([]);
    expect(
      getChangedFiles(thread("t", { git, turns: [turn("1", change("a"))] }))
    ).toEqual([{ change: git.changes[0] }]);
  });

  it("keeps all of the branch's files while a turn isn't loaded", () => {
    const git = { branch: "x", changes: [change("a"), change("z")] };
    const unloaded = { id: "1", prompt: "", sentAt: 0, hasChanges: true };
    expect(
      getChangedFiles(thread("t", { git, turns: [unloaded] }))
    ).toHaveLength(2);
  });
});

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

import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { ClipboardList, Star, Wrench } from "@cyclone-ui/icons";
import { MobilePage } from "@cyclone-ui/mobile-page";
import { Tool } from "@cyclone-ui/tool";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import { useRef, useState } from "react";
import {
  expect,
  fireEvent,
  fn,
  mocked,
  screen,
  userEvent,
  waitFor,
  within
} from "storybook/test";
import { AgentThreads } from "./AgentThreads";
import type {
  AgentThread,
  AgentThreadAutomation,
  AgentThreadAutomationDraft,
  AgentThreadsAgent,
  AgentThreadsAutomationEvent,
  AgentThreadsCompletionRequest,
  AgentThreadsDevice,
  AgentThreadSettings,
  AgentThreadsProject,
  AgentThreadsProps
} from "./types";

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);
const inHours = (hours: number) => new Date(Date.now() + hours * 3_600_000);

const EFFORTS = [
  { id: "low", name: "Low" },
  { id: "medium", name: "Medium" },
  { id: "high", name: "High" }
];

const AGENTS: AgentThreadsAgent[] = [
  {
    id: "claude-code",
    models: [
      {
        id: "claude-opus-5-6",
        name: "Opus 5.6",
        description: "For long, complex work"
      },
      {
        id: "claude-sonnet-5-6",
        name: "Sonnet 5.6",
        description: "For everyday coding"
      }
    ],
    efforts: EFFORTS
  },
  {
    id: "codex",
    models: [
      { id: "gpt-5", name: "GPT-5", description: "Best for multi-step work" },
      { id: "gpt-5-mini", name: "GPT-5 mini", description: "Fast" }
    ],
    efforts: EFFORTS
  },
  {
    id: "cursor",
    models: [{ id: "auto", name: "Cursor Auto" }],
    permissions: ["supervised", "full-access"]
  },
  {
    id: "opencode",
    models: [{ id: "anthropic/claude-sonnet-5-6", name: "Sonnet 5.6" }],
    permissions: ["supervised", "auto-accept-edits", "full-access"]
  }
];

const DEVICES: AgentThreadsDevice[] = [
  { id: "laptop", name: "Laptop", status: "online" },
  { id: "build-box", name: "Build box", status: "offline", relay: true }
];

const PROJECTS: AgentThreadsProject[] = [
  {
    id: "storefront",
    name: "storefront",
    path: "~/code/storefront",
    deviceId: "laptop",
    git: true
  },
  {
    id: "notes",
    name: "notes",
    path: "~/notes",
    deviceId: "laptop"
  },
  {
    id: "pipeline",
    name: "pipeline",
    path: "/srv/pipeline",
    deviceId: "build-box",
    git: true
  }
];

const settings = (
  agent: string,
  model: string,
  rest?: Partial<AgentThreadSettings>
): AgentThreadSettings => ({
  agent,
  model,
  permission: "supervised",
  plan: false,
  ...rest
});

const LINKS_PATCH = `@@ -0,0 +1,9 @@
+import { randomBytes } from "node:crypto";
+
+const DAY = 86_400_000;
+
+export const createShareLink = (draftId: string, days = 7) => ({
+  draftId,
+  token: randomBytes(24).toString("base64url"),
+  expiresAt: new Date(Date.now() + days * DAY)
+});
`;

const ROUTE_PATCH = `@@ -12,7 +12,10 @@ export const GET = async (request: Request) => {
   const link = await findLink(token);

-  if (!link) {
+  if (!link || link.expiresAt < new Date()) {
     return new Response("Not found", { status: 404 });
   }

+  await recordVisit(link);
+
   return renderDraft(link.draftId);
`;

const LINKS_CHANGE = {
  path: "src/share/links.ts",
  status: "added" as const,
  additions: 9,
  deletions: 0,
  patch: LINKS_PATCH
};
const ROUTE_CHANGE = {
  path: "src/share/route.ts",
  additions: 3,
  deletions: 1,
  patch: ROUTE_PATCH
};

const RanCommand = ({
  command,
  output
}: {
  command: string;
  output?: string;
}) => (
  <Tool>
    <Tool.Header
      type="tool-runCommand"
      state={output === undefined ? "input-available" : "output-available"}
      title={command}
    />
    <Tool.Content>
      <Tool.Output output={output} errorText={undefined} />
    </Tool.Content>
  </Tool>
);

const THREADS: AgentThread[] = [
  {
    id: "share-links",
    title: "Add expiring share links to drafts",
    projectId: "storefront",
    settings: settings("claude-code", "claude-opus-5-6", { effort: "high" }),
    status: "working",
    updatedAt: minutesAgo(1),
    worktree: true,
    git: {
      branch: "share-links",
      base: "main",
      uncommitted: true,
      unpushed: 2,
      changes: [LINKS_CHANGE, ROUTE_CHANGE]
    },
    turns: [
      {
        id: "t1",
        prompt: "Add share links to drafts. They should expire after a week.",
        sentAt: minutesAgo(12),
        duration: 84_000,
        activity: (
          <>
            <RanCommand
              command="git grep -n findLink"
              output="src/share/route.ts:12:  const link = await findLink(token);"
            />
            <RanCommand command="pnpm test share" output="12 passed" />
          </>
        ),
        response:
          "Drafts now have share links that expire after 7 days.\n\nThe tests pass. Expired links still open, though: the route doesn't check the date yet.",
        changes: [LINKS_CHANGE]
      },
      {
        id: "t2",
        prompt: "Make expired links return a 404, and count visits.",
        sentAt: minutesAgo(1),
        activity: <RanCommand command="pnpm test share" />,
        changes: [ROUTE_CHANGE]
      }
    ],
    context: {
      usedTokens: 10_660,
      maxTokens: 128_000,
      usage: { inputTokens: 8420, outputTokens: 1260, reasoningTokens: 980 }
    },
    approvals: [
      {
        id: "migrate",
        title: "Run pnpm db:migrate",
        status: "pending",
        risk: "medium",
        requestedAt: minutesAgo(0),
        description: "Adds a visits column to the share_links table.",
        request: "pnpm db:migrate --name add-link-visits",
        requestLanguage: "bash"
      }
    ],
    terminal: [
      {
        id: "c1",
        command: "git status --short",
        output: " M src/share/route.ts\n?? src/share/links.ts",
        exitCode: 0
      }
    ]
  },
  {
    id: "login",
    title: "Require login for uploads",
    projectId: "storefront",
    settings: settings("codex", "gpt-5", { effort: "medium" }),
    status: "working",
    updatedAt: minutesAgo(3),
    git: { branch: "login-uploads", base: "main" },
    turns: [
      {
        id: "t1",
        prompt: "Only signed-in people should be able to upload files.",
        sentAt: minutesAgo(4)
      }
    ],
    questions: [
      {
        id: "q1",
        question: "What should signed-out people see on the upload page?",
        options: [
          { label: "Redirect to login", description: "Then back to the page" },
          { label: "Show a message" }
        ]
      }
    ]
  },
  {
    id: "dark-mode",
    title: "Dark mode for the dashboard",
    projectId: "storefront",
    settings: settings("claude-code", "claude-sonnet-5-6", { plan: true }),
    status: "idle",
    updatedAt: minutesAgo(9),
    git: { branch: "main", base: "main" },
    turns: [
      {
        id: "t1",
        prompt: "Plan dark mode for the dashboard.",
        sentAt: minutesAgo(10),
        duration: 41_000
      }
    ],
    plan: {
      id: "p1",
      title: "dark mode for the dashboard",
      steps: [
        "Move the dashboard's colors to theme tokens",
        "Add a theme switch to the account menu",
        "Check the charts' contrast in both themes"
      ]
    }
  },
  {
    id: "release-notes",
    title: "Draft the 2.6 release notes",
    projectId: "notes",
    settings: settings("opencode", "anthropic/claude-sonnet-5-6"),
    status: "idle",
    updatedAt: minutesAgo(27),
    pinned: true,
    turns: [
      {
        id: "t1",
        prompt: "Draft release notes for 2.6 from the changelog.",
        sentAt: minutesAgo(30),
        duration: 20_000,
        response: "The draft is in releases/2.6.md."
      }
    ]
  },
  {
    id: "flaky-test",
    title: "Fix the flaky hydration test",
    projectId: "storefront",
    settings: settings("cursor", "auto", { permission: "full-access" }),
    status: "done",
    updatedAt: minutesAgo(43),
    git: { branch: "flaky-test", base: "main", unpushed: 0 },
    turns: [
      {
        id: "t1",
        prompt: "The hydration test fails about once in ten runs. Fix it.",
        sentAt: minutesAgo(50),
        duration: 312_000,
        response: "It read the clock twice. It passed 200 runs in a row."
      }
    ]
  },
  {
    id: "upgrade",
    title: "Upgrade to TypeScript 6",
    projectId: "storefront",
    settings: settings("codex", "gpt-5-mini"),
    status: "working",
    updatedAt: minutesAgo(2),
    git: { branch: "typescript-6", base: "main" },
    turns: [
      {
        id: "t1",
        prompt: "Upgrade TypeScript to version 6 and fix the errors.",
        sentAt: minutesAgo(2),
        activity: <RanCommand command="pnpm typecheck" />
      }
    ],
    queue: [{ id: "m1", text: "Then update the CI image too" }]
  },
  {
    id: "disk",
    title: "Why is the nightly build out of disk?",
    projectId: "pipeline",
    settings: settings("codex", "gpt-5"),
    status: "idle",
    updatedAt: minutesAgo(300),
    git: { branch: "main", base: "main" },
    turns: [
      {
        id: "t1",
        prompt: "The nightly build runs out of disk. Find out why.",
        sentAt: minutesAgo(310),
        duration: 95_000,
        response: "Old Docker layers use 180 GB."
      }
    ]
  },
  {
    id: "onboarding",
    title: "Shorten the onboarding emails",
    projectId: "notes",
    settings: settings("claude-code", "claude-sonnet-5-6"),
    status: "idle",
    updatedAt: minutesAgo(2000),
    snoozedUntil: inHours(20),
    turns: []
  },
  {
    id: "favicon",
    title: "Replace the favicon",
    projectId: "storefront",
    settings: settings("cursor", "auto"),
    status: "idle",
    updatedAt: minutesAgo(4000),
    settled: true,
    turns: []
  }
];

const EVENTS: AgentThreadsAutomationEvent[] = [
  {
    id: "usage-remaining",
    name: "Subscription usage left",
    description: "Checked every five minutes, for each account by itself.",
    value: {
      comparison: "above",
      unit: "%",
      defaultValue: 75,
      min: 0,
      max: 99
    },
    withinHours: 12,
    sources: [
      { id: "work", name: "Work · 7d", deviceId: "laptop" },
      { id: "personal", name: "Personal · 7d", deviceId: "laptop" },
      { id: "ci", name: "CI · 7d", deviceId: "build-box" }
    ]
  },
  {
    id: "spend",
    name: "API spend this month",
    value: { comparison: "below", unit: "$", defaultValue: 100, min: 1 }
  },
  {
    id: "check-failed",
    name: "A check fails on a pull request"
  }
];

const AUTOMATIONS: AgentThreadAutomation[] = [
  {
    id: "triage",
    name: "Triage new issues",
    prompt: "Label the issues opened since yesterday, and draft replies.",
    projectId: "storefront",
    settings: settings("claude-code", "claude-sonnet-5-6"),
    trigger: { type: "schedule", repeat: "weekdays", time: "09:00" },
    enabled: true,
    nextRunAt: inHours(18)
  },
  {
    id: "deps",
    name: "Update dependencies",
    prompt: "Update the minor versions, and open a pull request.",
    projectId: "pipeline",
    settings: settings("codex", "gpt-5"),
    trigger: { type: "schedule", repeat: "weekly", weekday: 1, time: "07:30" },
    enabled: false
  },
  {
    id: "security",
    name: "Security review",
    prompt: "Review the changes since the last review for security problems.",
    projectId: "storefront",
    settings: settings("claude-code", "claude-opus-5-6"),
    trigger: {
      type: "event",
      event: "usage-remaining",
      value: 75,
      withinHours: 12,
      sources: ["work"]
    },
    enabled: true,
    nextRunAt: inHours(30),
    note: "Work resets in 2 days"
  }
];

/** Stands in for the server: changes the data from the callbacks. */
const Demo = (props: AgentThreadsProps) => {
  const [threads, setThreads] = useState(props.threads);
  const [automations, setAutomations] = useState(props.automations);
  const [devices, setDevices] = useState(props.devices);
  const nextIdRef = useRef(0);
  const newId = () => `new-${nextIdRef.current++}`;
  const update = (
    id: string,
    change: (thread: AgentThread) => Partial<AgentThread>
  ) =>
    setThreads(current =>
      current.map(item =>
        item.id === id ? { ...item, ...change(item) } : item
      )
    );
  const turn = (prompt: string, { agent, model }: AgentThreadSettings) => ({
    id: newId(),
    prompt,
    sentAt: new Date(),
    settings: { agent, model }
  });
  const removeQueued = (thread: AgentThread, id: string) =>
    update(thread.id, item => ({
      queue: item.queue?.filter(message => message.id !== id)
    }));
  const updateGit = (
    thread: AgentThread,
    change: Partial<NonNullable<AgentThread["git"]>>
  ) =>
    update(thread.id, item => ({
      git: item.git && { ...item.git, ...change }
    }));

  return (
    <AgentThreads
      {...props}
      threads={threads}
      automations={automations}
      devices={devices}
      onCreateThread={async draft => {
        await props.onCreateThread?.(draft);
        const id = newId();
        setThreads(current => [
          {
            id,
            title: draft.message.text.slice(0, 60),
            projectId: draft.projectId,
            deviceId: draft.deviceId,
            settings: draft.settings,
            status: "working",
            updatedAt: new Date(),
            worktree: draft.worktree,
            git: draft.worktree
              ? { branch: "new-worktree", base: "main" }
              : undefined,
            turns: [turn(draft.message.text, draft.settings)]
          },
          ...current
        ]);

        return id;
      }}
      onSend={async (thread, message, delivery) => {
        await props.onSend?.(thread, message, delivery);
        update(thread.id, item =>
          delivery === "queue"
            ? {
                queue: [
                  ...(item.queue ?? []),
                  { id: newId(), text: message.text }
                ]
              }
            : {
                status: "working",
                updatedAt: new Date(),
                plan: undefined,
                turns: [...item.turns, turn(message.text, item.settings)]
              }
        );
      }}
      onStop={thread =>
        update(thread.id, () => ({
          status: "idle",
          approvals: undefined,
          questions: undefined,
          queue: undefined
        }))
      }
      onQueuedSteer={(thread, message) => {
        removeQueued(thread, message.id);
        update(thread.id, item => ({
          turns: [...item.turns, turn(message.text, item.settings)]
        }));
      }}
      onQueuedRemove={(thread, message) => removeQueued(thread, message.id)}
      onQueuedEdit={
        props.onQueuedEdit &&
        (async (thread, message, text) => {
          await props.onQueuedEdit?.(thread, message, text);
          update(thread.id, item => ({
            queue: item.queue?.map(queued =>
              queued.id === message.id ? { ...queued, text } : queued
            )
          }));
        })
      }
      onSettingsChange={(thread, next) => {
        void props.onSettingsChange?.(thread, next);
        update(thread.id, () => ({ settings: next }));
      }}
      onApprovalDecision={(thread, request, approved) => {
        void props.onApprovalDecision?.(thread, request, approved);
        update(thread.id, item => ({
          approvals: item.approvals?.filter(({ id }) => id !== request.id)
        }));
      }}
      onQuestionAnswer={(thread, question, answers) => {
        void props.onQuestionAnswer?.(thread, question, answers);
        update(thread.id, item => ({
          questions: item.questions?.filter(({ id }) => id !== question.id)
        }));
      }}
      onQuestionSkip={
        props.onQuestionSkip &&
        ((thread, question) => {
          void props.onQuestionSkip?.(thread, question);
          update(thread.id, item => ({
            questions: item.questions?.filter(({ id }) => id !== question.id)
          }));
        })
      }
      onLoadChanges={async (thread, { id }) => {
        await props.onLoadChanges?.(thread, thread.turns[0]!);
        update(thread.id, item => ({
          turns: item.turns.map(old =>
            old.id === id ? { ...old, changes: [LINKS_CHANGE] } : old
          )
        }));
      }}
      onPlanDecision={(thread, plan, approved) => {
        void props.onPlanDecision?.(thread, plan, approved);
        update(thread.id, () => ({
          plan: undefined,
          status: approved ? "working" : "idle"
        }));
      }}
      onCommit={async (thread, message) => {
        await props.onCommit?.(thread, message);
        updateGit(thread, {
          uncommitted: false,
          unpushed: (thread.git?.unpushed ?? 0) + 1
        });
      }}
      onPush={async thread => {
        await props.onPush?.(thread);
        updateGit(thread, { unpushed: 0 });
      }}
      onCreatePullRequest={thread =>
        updateGit(thread, {
          unpushed: 0,
          pullRequest: { number: 128, url: "https://example.com/pull/128" }
        })
      }
      onRewind={(thread, from, options) => {
        void props.onRewind?.(thread, from, options);
        update(thread.id, item => ({
          turns: item.turns.slice(
            0,
            item.turns.findIndex(({ id }) => id === from.id)
          )
        }));
      }}
      onRetry={
        props.onRetry &&
        (async (thread, from) => {
          await props.onRetry?.(thread, from);
          update(thread.id, item => ({
            status: "working",
            turns: [
              ...item.turns.slice(
                0,
                item.turns.findIndex(({ id }) => id === from.id)
              ),
              turn(from.prompt, item.settings)
            ]
          }));
        })
      }
      onEdit={
        props.onEdit &&
        (async (thread, from, prompt) => {
          await props.onEdit?.(thread, from, prompt);
          update(thread.id, item => ({
            status: "working",
            turns: [
              ...item.turns.slice(
                0,
                item.turns.findIndex(({ id }) => id === from.id)
              ),
              turn(prompt, item.settings)
            ]
          }));
        })
      }
      onFeedback={
        props.onFeedback &&
        (async (thread, from, feedback) => {
          await props.onFeedback?.(thread, from, feedback);
          update(thread.id, item => ({
            turns: item.turns.map(old =>
              old.id === from.id ? { ...old, feedback } : old
            )
          }));
        })
      }
      onFork={thread => {
        const id = newId();
        setThreads(current => [
          {
            ...thread,
            id,
            title: `${thread.title} (fork)`,
            status: "idle",
            approvals: undefined,
            questions: undefined,
            pinned: false,
            updatedAt: new Date()
          },
          ...current
        ]);

        return id;
      }}
      onPinnedChange={(thread, pinned) => update(thread.id, () => ({ pinned }))}
      onSettledChange={(thread, settled) =>
        update(thread.id, () => ({ settled }))
      }
      onSnooze={(thread, until) =>
        update(thread.id, () => ({ snoozedUntil: until ?? undefined }))
      }
      onArchivedChange={(thread, archived) =>
        update(thread.id, () => ({ archived }))
      }
      onDelete={thread =>
        setThreads(current => current.filter(({ id }) => id !== thread.id))
      }
      onTerminalInput={(thread, data) => {
        void props.onTerminalInput?.(thread, data);
        update(thread.id, item => {
          const last = item.terminal?.at(-1);

          return last && last.exitCode === undefined
            ? {
                terminal: item.terminal?.map(command =>
                  command === last
                    ? data === "\x03"
                      ? { ...command, exitCode: 130 }
                      : { ...command, output: command.output + data }
                    : command
                )
              }
            : data.trim() && data !== "\x03"
              ? {
                  terminal: [
                    ...(item.terminal ?? []),
                    {
                      id: newId(),
                      command: data.trim(),
                      output: "Watching for changes…\n"
                    }
                  ]
                }
              : {};
        });
      }}
      onAutomationSave={automation => {
        void props.onAutomationSave?.(automation);
        setAutomations((current = []) =>
          automation.id
            ? current.map(item =>
                item.id === automation.id
                  ? { ...automation, id: automation.id }
                  : item
              )
            : [...current, { ...automation, id: newId() }]
        );
      }}
      onAutomationsReorder={
        props.onAutomationsReorder &&
        (async ids => {
          await props.onAutomationsReorder?.(ids);
          setAutomations(current =>
            ids.flatMap(id => current?.filter(item => item.id === id) ?? [])
          );
        })
      }
      onAutomationCheck={props.onAutomationCheck}
      onAutomationRun={props.onAutomationRun}
      onAutomationDelete={automation =>
        setAutomations(current =>
          current?.filter(({ id }) => id !== automation.id)
        )
      }
      onAddDevice={
        props.onAddDevice &&
        (async device => {
          await props.onAddDevice?.(device);
          setDevices((current = []) => [
            ...current,
            {
              id: newId(),
              name: device.name ?? device.target.split("@").at(-1)!,
              status: "online",
              relay: true,
              ssh: device.target
            }
          ]);
        })
      }
      onDeviceRename={
        props.onDeviceRename &&
        (async (device, name) => {
          await props.onDeviceRename?.(device, name);
          setDevices(current =>
            current?.map(item =>
              item.id === device.id ? { ...item, name } : item
            )
          );
        })
      }
      onDeviceRemove={
        props.onDeviceRemove &&
        (async device => {
          await props.onDeviceRemove?.(device);
          setDevices(current => current?.filter(({ id }) => id !== device.id));
        })
      }
      onDeviceConnectedChange={(device, connected) =>
        setDevices(current =>
          current?.map(item =>
            item.id === device.id
              ? { ...item, status: connected ? "online" : "offline" }
              : item
          )
        )
      }
    />
  );
};

const COMPLETIONS: Partial<
  Record<
    AgentThreadsCompletionRequest["trigger"],
    { value: string; description?: string }[]
  >
> = {
  "/": [
    { value: "review", description: "Review the changes so far" },
    { value: "release", description: "Draft the release notes" }
  ],
  "@": [{ value: "src/share/links.ts" }, { value: "src/share/route.ts" }]
};

const STORAGE_KEY = "cyclone-ui:agent-threads-story";

/** Mounts the block again, as a page reload would. */
const Reloadable = (props: AgentThreadsProps) => {
  const [loads, setLoads] = useState(0);

  return (
    <View height={860} padding="2xl" gap="lg">
      <Button
        variant="quaternary"
        flexGrow={0}
        onPress={() => setLoads(loads + 1)}>
        <Button.Text>Reload</Button.Text>
      </Button>
      <View flex={1} minHeight={0}>
        <Demo key={loads} {...props} />
      </View>
    </View>
  );
};

const meta: Meta<typeof AgentThreads> = {
  title: "AI/AgentThreads",
  component: AgentThreads,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: {
    threads: THREADS,
    agents: AGENTS,
    projects: PROJECTS,
    devices: DEVICES,
    automations: AUTOMATIONS,
    automationEvents: EVENTS,
    onAddProject: fn(),
    onCreateThread: fn(),
    onSend: fn(),
    onSettingsChange: fn(),
    onApprovalDecision: fn(),
    onQuestionAnswer: fn(),
    onPlanDecision: fn(),
    onCommit: fn(),
    onPush: fn(),
    onRewind: fn(),
    onTerminalInput: fn(),
    onAutomationSave: fn(),
    onAutomationsReorder: fn(),
    onAutomationCheck: fn(({ name, trigger }: AgentThreadAutomationDraft) => {
      const limit = trigger.type === "event" ? (trigger.value ?? 0) : 0;

      return {
        checks: [
          {
            name: "Work · 7d",
            passed: limit < 92,
            reason: "92% is left, and it resets in 9 hours"
          },
          {
            name: "Personal · 7d",
            passed: false,
            reason: "It resets in 4 days"
          },
          { name: "CI · 7d", reason: "Its usage couldn't be read" }
        ],
        starts: limit < 92 ? [`${name} (Work)`] : []
      };
    }),
    onAutomationRun: fn(),
    onDeviceRename: fn(),
    onDeviceRemove: fn(),
    onTranscribe: () => "Add a test for expired links",
    onAddDevice: fn(),
    onPairDevice: () => "K7QF-2M9X"
  },
  render: args =>
    args.fullScreen === true ? (
      <View height="100dvh">
        <Demo {...args} />
      </View>
    ) : (
      // A responsive `fullScreen` also fills the page under its query.
      <View
        height={args.fullScreen ? `860px ${args.fullScreen}:100dvh` : 860}
        padding={args.fullScreen ? `2xl ${args.fullScreen}:0px` : "2xl"}>
        <Demo {...args} />
      </View>
    )
} satisfies Meta<typeof AgentThreads>;

export default meta;

type Story = StoryObj<typeof AgentThreads>;

const openThread = async (canvasElement: HTMLElement, name: RegExp) => {
  const sidebar = within(
    within(canvasElement).getByRole("navigation", { name: "Threads" })
  );
  await userEvent.click(sidebar.getByRole("button", { name }));
};

/** The threads that wait for you come first, and the first one is open. */
export const Base: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const groups = within(
      canvas.getByRole("navigation", { name: "Threads" })
    ).getAllByRole("group");
    await expect(groups[0]).toHaveAccessibleName("Needs you");
    await expect(
      within(groups[0]!).getAllByRole("button", {
        name: /Approval|Question|Plan/
      })
    ).toHaveLength(3);
    await expect(
      canvas.getByRole("heading", { name: /Add expiring share links/ })
    ).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Approve" }));
    await expect(args.onApprovalDecision).toHaveBeenCalledWith(
      expect.objectContaining({ id: "share-links" }),
      expect.objectContaining({ id: "migrate" }),
      true
    );
  }
};

export const AnswerQuestion: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await openThread(canvasElement, /^Require login/);
    const answer = await canvas.findByRole("button", { name: "Answer" });
    await expect(answer).toBeDisabled();
    // It fades in.
    await waitFor(() =>
      expect(canvas.getByText("Then back to the page")).toBeVisible()
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "Redirect to login" })
    );
    // Only one option can be picked.
    await userEvent.click(
      canvas.getByRole("button", { name: "Show a message" })
    );
    await expect(
      canvas.getByRole("button", { name: "Redirect to login" })
    ).toHaveAttribute("aria-pressed", "false");
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Another answer" }),
      "with a login button"
    );
    await userEvent.click(answer);
    await expect(args.onQuestionAnswer).toHaveBeenCalledWith(
      expect.objectContaining({ id: "login" }),
      expect.objectContaining({ id: "q1" }),
      ["Show a message", "with a login button"]
    );
    // And out, before it is removed.
    await waitFor(() =>
      expect(
        canvas.queryByRole("textbox", { name: "Another answer" })
      ).toBeNull()
    );
  }
};

/** Skip goes on without an answer. */
export const SkipQuestion: Story = {
  args: { defaultThread: "login", onQuestionSkip: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Skip" }));
    await expect(args.onQuestionSkip).toHaveBeenCalledWith(
      expect.objectContaining({ id: "login" }),
      expect.objectContaining({ id: "q1" })
    );
    await waitFor(() =>
      expect(canvas.queryByRole("button", { name: "Skip" })).toBeNull()
    );
  }
};

export const ReviewPlan: Story = {
  args: { defaultThread: "dark-mode" },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    // The plan is as wide as the composer under it.
    const plan = canvas.getByRole("group", { name: "Waiting for you" });
    const composer = canvas.getByRole("textbox", { name: /message/i });
    await waitFor(() =>
      expect(plan.getBoundingClientRect().right).toBeGreaterThan(
        composer.getBoundingClientRect().right
      )
    );
    // Its row folds it, and opens it again.
    const row = canvas.getByRole("button", { name: /Needs review/ });
    await expect(row).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(row);
    await waitFor(() =>
      expect(canvas.queryByRole("button", { name: "Approve" })).toBeNull()
    );
    await userEvent.click(row);
    await userEvent.click(
      await canvas.findByRole("button", { name: "Approve" })
    );
    await expect(args.onPlanDecision).toHaveBeenCalledWith(
      expect.objectContaining({ id: "dark-mode" }),
      expect.objectContaining({ id: "p1" }),
      true
    );
    await waitFor(() =>
      expect(canvas.queryByRole("button", { name: "Approve" })).toBeNull()
    );
  }
};

/** While the agent works, a message queues, or steers the current turn. */
export const QueueAndSteer: Story = {
  args: { defaultThread: "upgrade" },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const message = canvas.getByRole("textbox", { name: "Message" });
    const thinking = canvas.getByText("Thinking...");
    await expect(thinking).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Steer" })).toBeNull();

    // The send button stops the turn until something is typed.
    await expect(canvas.getByRole("button", { name: "Stop" })).toBeEnabled();
    await userEvent.type(message, "Keep strict mode on");
    await expect(canvas.getByRole("button", { name: "Queue" })).toBeEnabled();
    await expect(canvas.queryByRole("button", { name: "Stop" })).toBeNull();
    await userEvent.keyboard("{Enter}");
    await expect(args.onSend).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "upgrade" }),
      expect.objectContaining({ text: "Keep strict mode on" }),
      "queue"
    );
    // It waits under the thinking line, and the button stops the turn again.
    const queued = within(
      canvas.getByRole("group", { name: "Queued messages" })
    );
    const queuedText = await queued.findByText("Keep strict mode on");
    await expect(
      thinking.compareDocumentPosition(queuedText) &
        4 /* DOCUMENT_POSITION_FOLLOWING */
    ).toBeTruthy();
    await waitFor(() => expect(message).toHaveValue(""));
    await expect(canvas.getByRole("button", { name: "Stop" })).toBeEnabled();

    // Pressing the text under a queued message steers it.
    const steer = {
      name: "This message is queued. Click to steer it instead: Then update the CI image too"
    };
    // The text is under the message, on the right.
    const steerBox = queued.getByRole("button", steer).getBoundingClientRect();
    const messageBox = queued
      .getByText("Then update the CI image too")
      .getBoundingClientRect();
    await expect(steerBox.top).toBeGreaterThan(messageBox.bottom);
    await expect(steerBox.right).toBeGreaterThan(messageBox.right);
    await userEvent.click(queued.getByRole("button", steer));
    await waitFor(() => expect(canvas.queryByRole("button", steer)).toBeNull());
    await expect(
      canvas.getByText("Then update the CI image too")
    ).toBeInTheDocument();

    await userEvent.type(message, "Skip the tests folder");
    await userEvent.keyboard("{Control>}{Enter}{/Control}");
    await expect(args.onSend).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "upgrade" }),
      expect.objectContaining({ text: "Skip the tests folder" }),
      "steer"
    );
    await waitFor(() => expect(message).toHaveValue(""));

    // Editing a queued message brings it back to the composer.
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit: Keep strict mode on" })
    );
    await waitFor(() => expect(message).toHaveValue("Keep strict mode on"));

    await userEvent.clear(message);
    await userEvent.click(canvas.getByRole("button", { name: "Stop" }));
    await expect(
      await canvas.findByRole("button", { name: "Send" })
    ).toBeDisabled();
    await expect(canvas.queryByText("Thinking...")).toBeNull();
  }
};

/**
 * As the composer narrows, its footer drops the agent's icon and the mode's
 * text, puts the model and effort in one menu, hides the context's percentage,
 * and then cuts the model and effort short.
 */
export const NarrowFooter: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    const form = canvas
      .getByRole("textbox", { name: /message/i })
      .closest("form") as HTMLElement;
    const footer = within(form);
    const state = () => ({
      mode: footer.queryByText("Agent") !== null,
      effort: footer.queryByRole("button", { name: /^Effort:/ }) !== null,
      percent: footer.queryByText(/%$/) !== null
    });
    const seen: string[] = [];
    for (let width = 900; width >= 320; width -= 20) {
      form.style.width = `${width}px`;
      // It always settles on one row, inside the composer.
      await waitFor(() => {
        const boxes = footer
          .getAllByRole("button")
          .map(button => button.getBoundingClientRect());
        const middles = boxes.map(({ top, height }) => top + height / 2);
        void expect(Math.max(...middles) - Math.min(...middles)).toBeLessThan(
          4
        );
        void expect(Math.max(...boxes.map(({ right }) => right))).toBeLessThan(
          form.getBoundingClientRect().right
        );
      });
      const { mode, effort, percent } = state();
      const step = [mode && "mode", effort && "effort", percent && "percent"]
        .filter(Boolean)
        .join(" ");
      if (seen.at(-1) !== step) seen.push(step);
    }
    await expect(seen).toEqual([
      "mode effort percent",
      "effort percent",
      "percent",
      ""
    ]);

    // The combined menu's rows open the efforts and the models.
    const trigger = footer.getByRole("button", { name: /^Model:.*Effort:/ });
    await userEvent.click(trigger);
    await userEvent.click(
      await page.findByRole("button", { name: /^Effort:/ })
    );
    await userEvent.click(await page.findByRole("button", { name: /^Low/ }));
    await expect(args.onSettingsChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "share-links" }),
      expect.objectContaining({ effort: "low" })
    );
    await waitFor(() =>
      expect(page.queryByRole("button", { name: /^Effort:/ })).toBeNull()
    );
    await expect(trigger).toBeInTheDocument();
    await expect(trigger).toHaveAccessibleName(/Effort: Low$/);
  }
};

/** With `cache`, the composer shows how long the prompt cache stays warm. */
export const PromptCache: Story = {
  args: {
    defaultThread: "release-notes",
    onKeepWarm: fn(),
    onCompact: fn(),
    onHandoff: fn(),
    threads: THREADS.map(thread => ({
      ...thread,
      context: {
        usedTokens: 117_000,
        maxTokens: 300_000,
        cost: 3.18
      },
      cache: {
        // Past for "flaky-test".
        expiresAt: new Date(thread.updatedAt).getTime() + 40 * 60_000,
        rewarmCost: 0.47
      }
    }))
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    for (const [name, handler] of [
      ["Keep warm", args.onKeepWarm],
      ["Compact", args.onCompact],
      ["Handoff", args.onHandoff]
    ] as const) {
      await userEvent.click(
        canvas.getByRole("button", { name: /^Cache warm, \d+m left$/ })
      );
      await userEvent.click(await screen.findByRole("button", { name }));
      await expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({ id: "release-notes" })
      );
      await waitFor(() =>
        expect(screen.queryByRole("button", { name })).toBeNull()
      );
    }

    await openThread(canvasElement, /^Fix the flaky/);
    await expect(
      await canvas.findByRole("button", { name: /^Cache cold.*\$0\.47$/ })
    ).toBeVisible();

    // A turn in progress keeps it warm.
    await openThread(canvasElement, /^Upgrade to TypeScript/);
    await expect(await canvas.findByText("Cache warm")).toBeVisible();
  }
};

/** With `onQueuedEdit`, a queued message is edited in its place. */
export const EditQueuedMessage: Story = {
  args: { defaultThread: "upgrade", onQueuedEdit: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const edit = { name: "Edit: Then update the CI image too" };
    await userEvent.click(canvas.getByRole("button", edit));
    let editor = await canvas.findByRole("textbox", { name: "Queued message" });
    await expect(editor).toHaveFocus();
    await userEvent.type(editor, " and more{Escape}");
    await expect(args.onQueuedEdit).not.toHaveBeenCalled();

    await userEvent.click(await canvas.findByRole("button", edit));
    editor = await canvas.findByRole("textbox", { name: "Queued message" });
    await expect(editor).toHaveValue("Then update the CI image too");
    await userEvent.clear(editor);
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    await userEvent.type(editor, "Then update the docs{Enter}");
    await expect(args.onQueuedEdit).toHaveBeenCalledWith(
      expect.objectContaining({ id: "upgrade" }),
      expect.objectContaining({ id: "m1" }),
      "Then update the docs"
    );
    await expect(
      await canvas.findByRole("button", { name: "Edit: Then update the docs" })
    ).toBeVisible();
    await expect(canvas.getByRole("textbox", { name: "Message" })).toHaveValue(
      ""
    );

    // A message that leaves the queue meanwhile keeps its new text.
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit: Then update the docs" })
    );
    await userEvent.type(
      await canvas.findByRole("textbox", { name: "Queued message" }),
      "!"
    );
    await userEvent.click(canvas.getByRole("button", { name: "Stop" }));
    await waitFor(() =>
      expect(canvas.getByRole("textbox", { name: "Message" })).toHaveValue(
        "Then update the docs!"
      )
    );
  }
};

/** Commands complete at the start of a message, and files anywhere in it. */
export const CompleteCommandsAndFiles: Story = {
  args: {
    defaultThread: "flaky-test",
    onComplete: fn(
      ({ trigger, query }: AgentThreadsCompletionRequest) =>
        COMPLETIONS[trigger]?.filter(({ value }) => value.includes(query)) ?? []
    )
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const message = canvas.getByRole("textbox", { name: "Message" });
    await userEvent.type(message, "/re");
    const commands = within(
      await screen.findByRole("listbox", { name: "Commands" })
    );
    await expect(
      commands.getByRole("option", { name: /^\/review/ })
    ).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect(message).toHaveValue("/release ");
    await expect(args.onSend).not.toHaveBeenCalled();

    await userEvent.type(message, "with @links");
    await userEvent.click(
      await screen.findByRole("option", { name: "@src/share/links.ts" })
    );
    await expect(message).toHaveValue("/release with @src/share/links.ts ");
    await waitFor(() => expect(message).toHaveFocus());
    await expect(args.onComplete).toHaveBeenLastCalledWith({
      trigger: "@",
      query: "links",
      agent: "cursor",
      projectId: "storefront",
      thread: expect.objectContaining({ id: "flaky-test" })
    });

    // Escape closes the menu, and Enter then sends what is typed.
    await userEvent.type(message, "@src");
    await screen.findByRole("listbox", { name: "Files" });
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    await userEvent.keyboard("{Enter}");
    await expect(args.onSend).toHaveBeenCalledWith(
      expect.objectContaining({ id: "flaky-test" }),
      expect.objectContaining({
        text: "/release with @src/share/links.ts @src"
      }),
      "start"
    );
  }
};

/** Cursor and OpenCode can't be steered: their messages only queue. */
export const WithoutSteering: Story = {
  args: {
    threads: [
      {
        ...THREADS[4]!,
        status: "working",
        queue: [{ id: "m1", text: "Then run it on Windows too" }]
      }
    ]
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("This message is queued")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: /steer/i })).toBeNull();
  }
};

export const NewThread: Story = {
  args: { defaultThread: null },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /^Work in/ }));
    await userEvent.click(
      await screen.findByRole("button", { name: /^New worktree/ })
    );
    await userEvent.click(canvas.getByRole("button", { name: /^Model:/ }));
    await userEvent.click(
      await screen.findByRole("button", { name: /^GPT-5 B/ })
    );
    await userEvent.click(canvas.getByRole("button", { name: "Mode: Agent" }));
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Message" }),
      "Add a sitemap{Enter}"
    );
    await waitFor(() =>
      expect(args.onCreateThread).toHaveBeenCalledWith({
        projectId: "storefront",
        deviceId: "laptop",
        worktree: true,
        settings: {
          agent: "codex",
          model: "gpt-5",
          effort: undefined,
          permission: "supervised",
          plan: true
        },
        message: { text: "Add a sitemap", files: [] }
      })
    );
    await expect(
      await canvas.findByRole("heading", { name: "Add a sitemap" })
    ).toBeVisible();
  }
};

/** A new worktree can start from another branch. */
export const BaseBranch: Story = {
  args: {
    defaultThread: null,
    onListBranches: fn(() => ["main", "release/2.6"])
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /^Work in/ }));
    await userEvent.click(
      await screen.findByRole("button", { name: /^New worktree/ })
    );
    await userEvent.click(await canvas.findByRole("button", { name: /^From/ }));
    await userEvent.click(
      await screen.findByRole("button", { name: "release/2.6" })
    );
    // The closing menu still holds the focus.
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "release/2.6" })).toBeNull()
    );
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Message" }),
      "Backport it{Enter}"
    );
    await waitFor(() =>
      expect(args.onCreateThread).toHaveBeenCalledWith(
        expect.objectContaining({ worktree: true, base: "release/2.6" })
      )
    );
  }
};

/**
 * With a `storageKey`, unsent text and the last new thread's settings survive
 * a reload.
 */
export const SurvivesReload: Story = {
  args: { defaultThread: "flaky-test", storageKey: STORAGE_KEY },
  beforeEach: () => {
    globalThis.localStorage?.removeItem(STORAGE_KEY);

    return () => globalThis.localStorage?.removeItem(STORAGE_KEY);
  },
  render: args => <Reloadable {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const reload = () =>
      userEvent.click(canvas.getByRole("button", { name: "Reload" }));
    const message = () => canvas.getByRole("textbox", { name: "Message" });
    await userEvent.type(message(), "Unsent");
    await reload();
    await waitFor(() => expect(message()).toHaveValue("Unsent"));

    await userEvent.click(canvas.getByRole("button", { name: "New thread" }));
    await userEvent.click(canvas.getByRole("button", { name: /^Effort/ }));
    await userEvent.click(await screen.findByRole("button", { name: "High" }));
    await userEvent.click(canvas.getByRole("button", { name: /^Permissions/ }));
    await userEvent.click(
      await screen.findByRole("button", { name: /^Full access/ })
    );
    // The closing menu still holds the focus.
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: /^Full access/ })).toBeNull()
    );
    await userEvent.type(message(), "Start{Enter}");
    await waitFor(() => expect(args.onCreateThread).toHaveBeenCalled());
    await canvas.findByRole("heading", { name: "Start", level: 1 });

    await reload();
    await userEvent.click(canvas.getByRole("button", { name: "New thread" }));
    await expect(message()).toHaveValue("");
    await expect(
      canvas.getByRole("button", { name: /^Effort/ })
    ).toHaveTextContent("High");
    await expect(
      canvas.getByRole("button", { name: "Permissions: Full access" })
    ).toBeVisible();
  }
};

/** The changes of an older turn load once the panel shows them. */
export const LoadChanges: Story = {
  args: {
    threads: [
      {
        ...THREADS[0]!,
        status: "idle",
        approvals: undefined,
        turns: [
          { ...THREADS[0]!.turns[0]!, changes: undefined, hasChanges: true },
          THREADS[0]!.turns[1]!
        ]
      }
    ],
    onLoadChanges: fn()
  },
  beforeEach: ({ args }) => {
    mocked(args.onLoadChanges!).mockRejectedValueOnce(
      new Error("The server is busy.")
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Files changed" })
    );
    const panel = within(canvas.getByRole("region", { name: "Changes" }));
    await userEvent.click(
      await panel.findByRole("button", { name: "Load the changes again" })
    );
    await expect(
      await panel.findByRole("button", { name: /src\/share\/links.ts/ })
    ).toBeVisible();
  }
};

/** The diff of the branch or a turn, with commit, push and pull request. */
export const ReviewChanges: Story = {
  args: {
    threads: [{ ...THREADS[0]!, status: "idle", approvals: undefined }]
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Changes" }));
    const panel = within(canvas.getByRole("region", { name: "Changes" }));
    await expect(
      panel.getByRole("button", { name: /src\/share\/links.ts/ })
    ).toBeVisible();

    // The second turn only changed the route.
    await userEvent.click(panel.getByRole("button", { name: /^Show/ }));
    await userEvent.click(
      await screen.findByRole("button", { name: /^Turn 2/ })
    );
    await waitFor(() =>
      expect(
        panel.queryByRole("button", { name: /src\/share\/links.ts/ })
      ).toBeNull()
    );

    // The menu gives focus back as it closes, which would take the typing below.
    await waitFor(() =>
      expect(panel.getByRole("button", { name: /^Show/ })).toHaveFocus()
    );

    const commit = panel.getByRole("button", { name: "Commit" });
    await expect(commit).toBeDisabled();
    await userEvent.type(
      panel.getByRole("textbox", { name: "Commit message" }),
      "Expire share links"
    );
    await userEvent.click(commit);
    await expect(args.onCommit).toHaveBeenCalledWith(
      expect.objectContaining({ id: "share-links" }),
      "Expire share links"
    );
    await userEvent.click(await panel.findByRole("button", { name: "Push 3" }));
    await userEvent.click(panel.getByRole("button", { name: "Create PR" }));
    await expect(
      await panel.findByRole("link", { name: /Pull request #128/ })
    ).toBeVisible();
  }
};

/** The files the thread changed, on top of the composer. Each opens its diff. */
export const ChangedFiles: Story = {
  args: {
    threads: [{ ...THREADS[0]!, status: "idle", approvals: undefined }]
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const files = within(canvas.getByRole("group", { name: "Changed files" }));
    // Resting on a file shows its full path.
    const row = files.getByRole("button", { name: /src\/share\/route.ts/ });
    await userEvent.hover(row);
    await waitFor(() =>
      expect(
        within(canvasElement.ownerDocument.body).getByRole("tooltip")
      ).toHaveTextContent("src/share/route.ts")
    );
    await userEvent.unhover(row);
    await userEvent.click(
      files.getByRole("button", { name: /src\/share\/route.ts/ })
    );
    const panel = within(canvas.getByRole("region", { name: "Changes" }));
    const diff = panel.getByRole("button", { name: /src\/share\/route.ts/ });
    await expect(diff).toHaveAttribute("aria-expanded", "true");

    // A folded file unfolds when it is picked again.
    await userEvent.click(diff);
    await expect(diff).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(
      files.getByRole("button", { name: /src\/share\/route.ts/ })
    );
    await expect(diff).toHaveAttribute("aria-expanded", "true");

    await userEvent.click(files.getByRole("button", { name: "2 Files" }));
    // The list closes before it is removed.
    await waitFor(() =>
      expect(
        files.queryByRole("button", { name: /src\/share\/route.ts/ })
      ).toBeNull()
    );
  }
};

/** Rewinding removes a message, and puts it back in the composer. */
export const Rewind: Story = {
  args: {
    threads: [
      {
        ...THREADS[0]!,
        status: "idle",
        approvals: undefined,
        turns: [
          THREADS[0]!.turns[0]!,
          {
            ...THREADS[0]!.turns[1]!,
            files: [
              {
                type: "file",
                mediaType: "text/plain",
                filename: "visits.txt",
                url: `data:text/plain;base64,${btoa("12 visits")}`
              }
            ]
          }
        ]
      }
    ]
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getAllByRole("button", { name: "Rewind to here" })[1]!
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Rewind chat and files" })
    );
    await expect(args.onRewind).toHaveBeenCalledWith(
      expect.objectContaining({ id: "share-links" }),
      expect.objectContaining({ id: "t2" }),
      { files: true }
    );
    await waitFor(() =>
      expect(canvasElement.querySelector("textarea")).toHaveValue(
        "Make expired links return a 404, and count visits."
      )
    );
    // Its file is attached again, once.
    const composer = within(
      canvas.getByRole("form", { name: /^Message Claude Code/ })
    );
    await expect(await composer.findAllByText("visits.txt")).toHaveLength(1);
  }
};

/** Search, and a menu to pin, settle, snooze, fork, archive and delete. */
export const Organize: Story = {
  args: { defaultThread: "flaky-test" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const sidebar = within(canvas.getByRole("navigation", { name: "Threads" }));
    const choose = async (name: RegExp) => {
      await userEvent.click(
        sidebar.getByRole("button", { name: /^Options for Fix the flaky/ })
      );
      await userEvent.click(await screen.findByRole("button", { name }));
    };

    await choose(/^Pin$/);
    await waitFor(() =>
      expect(
        within(sidebar.getByRole("group", { name: "Pinned" })).getByRole(
          "button",
          { name: /^Fix the flaky/ }
        )
      ).toBeVisible()
    );
    await choose(/^Settle$/);
    await expect(
      await sidebar.findByRole("button", { name: "Settled (2)" })
    ).toBeVisible();

    // Search also finds settled threads.
    const search = sidebar.getByRole("combobox", { name: "Search threads" });
    await userEvent.type(search, "flaky");
    await waitFor(() =>
      expect(
        sidebar.getByRole("button", { name: /^Fix the flaky/ })
      ).toBeVisible()
    );
    await expect(
      sidebar.queryByRole("button", { name: /^Require login/ })
    ).toBeNull();

    await choose(/^Delete$/);
    const dialog = within(
      await screen.findByRole("dialog", { name: /^Delete "/ })
    );
    await userEvent.click(dialog.getByRole("button", { name: "Delete" }));
    await expect(
      await sidebar.findByText('No threads match "flaky".')
    ).toBeVisible();
  }
};

/** A line to run commands, answer the running one, or stop it. */
export const InteractiveTerminal: Story = {
  args: {
    threads: [{ ...THREADS[0]!, status: "idle", approvals: undefined }]
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Terminal" }));
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Command" }),
      "pnpm dev{Enter}"
    );
    await expect(args.onTerminalInput).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "share-links" }),
      "pnpm dev\n"
    );
    const input = await canvas.findByRole("textbox", {
      name: "Input for pnpm dev"
    });
    await userEvent.type(input, "r{Enter}");
    await expect(args.onTerminalInput).toHaveBeenLastCalledWith(
      expect.anything(),
      "r\n"
    );
    await userEvent.keyboard("{Control>}c{/Control}");
    await expect(args.onTerminalInput).toHaveBeenLastCalledWith(
      expect.anything(),
      "\x03"
    );
    const command = await canvas.findByRole("textbox", { name: "Command" });
    await userEvent.type(command, "{ArrowUp}{ArrowUp}");
    await expect(command).toHaveValue("git status --short");
  }
};

/**
 * Drag the edge of the sidebar, the changes or the terminal to resize it, or
 * focus the edge and use the arrow keys, Home and End.
 */
export const ResizePanels: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const panelOf = (separator: HTMLElement) =>
      separator.parentElement!.getBoundingClientRect();
    const separator = (name: string) =>
      canvas.findByRole("separator", { name: `Resize ${name}` });

    // 16px a key press, from the least size (Home) to the most (End).
    const sidebar = await separator("sidebar");
    sidebar.focus();
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(panelOf(sidebar).width).toBe(316));
    await userEvent.keyboard("{Home}");
    await waitFor(() => expect(panelOf(sidebar).width).toBe(220));
    await expect(sidebar).toHaveAttribute("aria-valuenow", "220");

    await userEvent.click(canvas.getByRole("button", { name: "Changes" }));
    const changes = await separator("changes");
    changes.focus();
    await userEvent.keyboard("{Home}{ArrowLeft}");
    await waitFor(() => expect(panelOf(changes).width).toBe(336));

    // Dragged 60px taller from its edge.
    await userEvent.click(canvas.getByRole("button", { name: "Terminal" }));
    const terminal = await separator("terminal");
    const { height, top } = panelOf(terminal);
    const pointer = { button: 0, pointerId: 1, clientX: 600 };
    await fireEvent.pointerDown(terminal, { ...pointer, clientY: top });
    await fireEvent.pointerMove(terminal, { ...pointer, clientY: top + 60 });
    await fireEvent.pointerUp(terminal, { ...pointer, clientY: top + 60 });
    // It is sized in whole pixels, also from where the window squeezed it.
    await waitFor(() =>
      expect(panelOf(terminal).height).toBe(Math.round(height) - 60)
    );

    // A panel that closes comes back at its size.
    await userEvent.click(canvas.getByRole("button", { name: "Changes" }));
    await userEvent.click(canvas.getByRole("button", { name: "Changes" }));
    const reopened = await separator("changes");
    await expect(panelOf(reopened).width).toBe(336);
  }
};

/** Keeps the state of its own buttons, as an app would. */
const CustomActionsDemo = (props: AgentThreadsProps) => {
  const [previews, setPreviews] = useState<string[]>([]);

  return (
    <Demo
      {...props}
      headerToggles={({ id }) => [
        {
          id: "tools",
          label: "Tools",
          icon: <Wrench />,
          pressed: previews.includes(id),
          onPress: () =>
            setPreviews(current =>
              current.includes(id)
                ? current.filter(item => item !== id)
                : [...current, id]
            )
        }
      ]}
    />
  );
};

/**
 * Your own icon toggles in the header, options in a thread's menu, and buttons
 * in the sidebar's footer.
 */
export const CustomActions: Story = {
  args: {
    onPinnedChange: fn(),
    menuOptions: fn(() => [
      { id: "star", label: "Add to favorites", icon: <Star />, onSelect: fn() },
      {
        id: "copy",
        label: "Copy link",
        icon: <ClipboardList />,
        onSelect: fn()
      }
    ]),
    sidebarButtons: [
      { id: "usage", label: "Usage", icon: <Wrench />, onPress: fn() }
    ]
  },
  render: args => (
    <View height={860} padding="2xl">
      <CustomActionsDemo {...args} />
    </View>
  ),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const tools = canvas.getByRole("button", { name: "Tools" });
    await expect(tools).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(tools);
    await expect(tools).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(
      canvas.getAllByRole("button", { name: /^Options for/ }).at(-1)!
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Copy link" })
    );
    const results = mocked(args.menuOptions!).mock.results;
    await expect(
      results.some(
        ({ value }) => mocked(value[1].onSelect).mock.calls.length > 0
      )
    ).toBe(true);

    await userEvent.click(canvas.getByRole("button", { name: "Usage" }));
    await expect(args.sidebarButtons![0]!.onPress).toHaveBeenCalled();
  }
};

const openAutomations = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole("button", { name: "Automations" }));

  return canvas;
};

const openNewAutomation = async (canvasElement: HTMLElement) => {
  const canvas = await openAutomations(canvasElement);
  await userEvent.click(canvas.getByRole("button", { name: "New automation" }));

  return within(await screen.findByRole("dialog"));
};

const pickOption = async (
  dialog: ReturnType<typeof within>,
  name: RegExp,
  option: string
) => {
  await userEvent.click(dialog.getByRole("combobox", { name }));
  await userEvent.click(await screen.findByRole("option", { name: option }));
};

/** Prompts that start a thread by themselves, here on a schedule. */
export const ScheduledAutomations: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = await openAutomations(canvasElement);
    await userEvent.click(
      canvas.getByRole("switch", {
        name: "Run Update dependencies automatically"
      })
    );
    await expect(args.onAutomationSave).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "deps", enabled: true })
    );

    const dialog = await openNewAutomation(canvasElement);
    await userEvent.type(
      dialog.getByRole("textbox", { name: /Name/ }),
      "Check links"
    );
    await userEvent.type(
      dialog.getByRole("textbox", { name: /Prompt/ }),
      "Find broken links in the docs"
    );
    await userEvent.click(
      dialog.getByRole("button", { name: "Add automation" })
    );
    await waitFor(() =>
      expect(args.onAutomationSave).toHaveBeenLastCalledWith(
        expect.objectContaining({
          name: "Check links",
          prompt: "Find broken links in the docs",
          projectId: "storefront",
          deviceId: "laptop",
          trigger: expect.objectContaining({
            type: "schedule",
            repeat: "daily",
            time: "09:00"
          }),
          enabled: true
        })
      )
    );
    await expect(
      await canvas.findByRole("group", { name: "Check links" })
    ).toBeVisible();
  }
};

/**
 * An automation can also start on one of the `automationEvents`, such as the
 * usage that is left shortly before it resets.
 */
export const TriggeredAutomations: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = await openAutomations(canvasElement);
    await expect(
      canvas.getByText(
        "Subscription usage left above 75%, in the last 12 hours before it resets (Work · 7d)"
      )
    ).toBeVisible();

    const dialog = await openNewAutomation(canvasElement);
    await userEvent.type(
      dialog.getByRole("textbox", { name: /Name/ }),
      "Clean up the docs"
    );
    await userEvent.type(
      dialog.getByRole("textbox", { name: /Prompt/ }),
      "Fix what is out of date"
    );
    await userEvent.click(dialog.getByRole("button", { name: "On an event" }));
    // Only the accounts of the device it runs on.
    await expect(
      dialog.queryByRole("button", { name: "CI · 7d" })
    ).not.toBeInTheDocument();
    await userEvent.click(
      dialog.getByRole("button", { name: "Personal · 7d" })
    );
    const limit = dialog.getByRole("spinbutton", { name: /Start when above/ });
    await userEvent.clear(limit);
    await userEvent.type(limit, "120");
    const add = dialog.getByRole("button", { name: "Add automation" });
    await userEvent.click(add);
    // It fades in.
    await waitFor(() =>
      expect(dialog.getByText("Must be at most 99.")).toBeVisible()
    );
    await expect(args.onAutomationSave).not.toHaveBeenCalled();
    await userEvent.clear(limit);
    await userEvent.type(limit, "60");
    await waitFor(() =>
      expect(dialog.queryByText("Must be at most 99.")).not.toBeInTheDocument()
    );
    await userEvent.click(add);
    await waitFor(() =>
      expect(args.onAutomationSave).toHaveBeenLastCalledWith(
        expect.objectContaining({
          name: "Clean up the docs",
          deviceId: "laptop",
          trigger: {
            type: "event",
            event: "usage-remaining",
            value: 60,
            withinHours: 12,
            sources: ["personal"]
          }
        })
      )
    );
  }
};

/**
 * The automations are in the order they start in when several could: drag one
 * by its handle, or move it with the arrow keys.
 */
export const ReorderAutomations: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = await openAutomations(canvasElement);
    const getNames = () =>
      within(canvas.getByRole("list", { name: "Automations" }))
        .getAllByRole("group")
        .map(item => item.getAttribute("aria-label"));
    canvas.getByRole("button", { name: "Move Security review" }).focus();
    await userEvent.keyboard("{ArrowUp}");
    await waitFor(() =>
      expect(args.onAutomationsReorder).toHaveBeenLastCalledWith([
        "triage",
        "security",
        "deps"
      ])
    );
    await waitFor(() =>
      expect(getNames()).toEqual([
        "Triage new issues",
        "Security review",
        "Update dependencies"
      ])
    );

    // One that isn't saved goes back to where it was.
    mocked(args.onAutomationsReorder!).mockRejectedValueOnce(
      new Error("Could not save the order.")
    );
    await userEvent.keyboard("{ArrowUp}");
    // It fades in.
    await waitFor(() =>
      expect(canvas.getByText("Could not save the order.")).toBeVisible()
    );
    await waitFor(() => expect(getNames()[0]).toBe("Triage new issues"));
  }
};

/** Check now shows what an event would start, before anything is saved. */
export const CheckAutomation: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = await openAutomations(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit Security review" })
    );
    const dialog = within(await screen.findByRole("dialog"));
    const check = dialog.getByRole("button", { name: "Check now" });
    await userEvent.click(check);
    const result = dialog.getByRole("status", { name: "Check result" });
    await waitFor(() =>
      expect(result).toHaveTextContent(
        "It would start now: Security review (Work)."
      )
    );
    await expect(args.onAutomationCheck).toHaveBeenLastCalledWith(
      expect.objectContaining({
        id: "security",
        trigger: expect.objectContaining({ value: 75, sources: ["work"] })
      })
    );

    // It was about the form as it was then.
    const limit = dialog.getByRole("spinbutton", { name: /Start when above/ });
    await userEvent.clear(limit);
    await userEvent.type(limit, "95");
    await waitFor(() => expect(result).toBeEmptyDOMElement());
    await userEvent.click(check);
    await waitFor(() =>
      expect(result).toHaveTextContent("It wouldn't start now.")
    );

    // What can't be checked isn't sent.
    const calls = mocked(args.onAutomationCheck!).mock.calls.length;
    await userEvent.clear(limit);
    await userEvent.type(limit, "120");
    await userEvent.click(check);
    await waitFor(() =>
      expect(result).toHaveTextContent("Limit: Must be at most 99.")
    );
    await expect(args.onAutomationCheck).toHaveBeenCalledTimes(calls);

    await userEvent.clear(limit);
    await userEvent.type(limit, "75");
    mocked(args.onAutomationCheck!).mockRejectedValueOnce(
      new Error("Could not read the usage.")
    );
    await userEvent.click(check);
    await waitFor(() =>
      expect(result).toHaveTextContent("Could not read the usage.")
    );
    await expect(args.onAutomationSave).not.toHaveBeenCalled();

    // A schedule has nothing to check.
    await userEvent.click(
      dialog.getByRole("button", { name: "On a schedule" })
    );
    await waitFor(() => expect(check).not.toBeInTheDocument());
  }
};

/** A field that is wrong doesn't hold up the form once it is out of it. */
export const SwitchTrigger: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = await openAutomations(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit Security review" })
    );
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.clear(
      dialog.getByRole("spinbutton", { name: /Start when above/ })
    );
    const save = dialog.getByRole("button", { name: "Save" });
    await userEvent.click(save);
    await expect(args.onAutomationSave).not.toHaveBeenCalled();
    await userEvent.click(
      dialog.getByRole("button", { name: "On a schedule" })
    );
    await userEvent.click(save);
    await waitFor(() =>
      expect(args.onAutomationSave).toHaveBeenLastCalledWith(
        expect.objectContaining({
          id: "security",
          trigger: expect.objectContaining({ type: "schedule" })
        })
      )
    );
  }
};

/** A project of several repositories: the thread works in those picked. */
export const SeveralRepositories: Story = {
  args: {
    defaultThread: undefined,
    threads: [],
    projects: [
      { id: "platform", name: "Platform", repos: ["api", "web", "infra"] }
    ]
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const repos = within(await canvas.findByRole("group", { name: "Repos" }));
    await userEvent.click(repos.getByRole("button", { name: "infra" }));
    await expect(repos.getByRole("button", { name: "infra" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Message" }),
      "Add pagination{Enter}"
    );
    await waitFor(() =>
      expect(args.onCreateThread).toHaveBeenLastCalledWith(
        expect.objectContaining({
          projectId: "platform",
          members: ["api", "web"]
        })
      )
    );
  }
};

/** A new automation starts from a template, which fills its form. */
export const AutomationTemplates: Story = {
  args: {
    automationTemplates: [
      {
        name: "Write the changelog",
        prompt: "Write this week's changelog from the merged pull requests.",
        trigger: {
          type: "schedule",
          repeat: "weekly",
          weekday: 5,
          time: "16:00"
        }
      },
      {
        name: "Fix failing checks",
        prompt: "Find out why the check fails, and fix the cause.",
        trigger: { type: "event", event: "check-failed" }
      }
    ]
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openNewAutomation(canvasElement);
    await userEvent.click(
      dialog.getByRole("button", { name: "Write the changelog" })
    );
    await waitFor(() =>
      expect(dialog.getByRole("textbox", { name: /Name/ })).toHaveValue(
        "Write the changelog"
      )
    );
    // Nothing is saved until the automation is added.
    await expect(args.onAutomationSave).not.toHaveBeenCalled();
    await userEvent.click(
      dialog.getByRole("button", { name: "Add automation" })
    );
    await waitFor(() =>
      expect(args.onAutomationSave).toHaveBeenLastCalledWith(
        expect.objectContaining({
          name: "Write the changelog",
          prompt: "Write this week's changelog from the merged pull requests.",
          trigger: {
            type: "schedule",
            repeat: "weekly",
            weekday: 5,
            time: "16:00"
          }
        })
      )
    );
  }
};

const ONLINE = DEVICES.map(device => ({
  ...device,
  status: "online" as const
}));

/**
 * One block for several devices: the threads show where they run, and a new
 * automation or thread picks a device, and then a project on it.
 */
export const SeveralDevices: Story = {
  args: { devices: ONLINE },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", {
        name: /^Why is the nightly build.* on Build box,/
      })
    ).toBeVisible();

    const dialog = await openNewAutomation(canvasElement);
    await userEvent.type(
      dialog.getByRole("textbox", { name: /Name/ }),
      "Free up disk space"
    );
    await userEvent.type(
      dialog.getByRole("textbox", { name: /Prompt/ }),
      "Delete old builds"
    );
    await pickOption(dialog, /Device/, "Build box");
    await waitFor(() =>
      expect(dialog.getByRole("combobox", { name: /Project/ })).toHaveValue(
        "pipeline"
      )
    );
    await userEvent.click(
      dialog.getByRole("button", { name: "Add automation" })
    );
    await waitFor(() =>
      expect(args.onAutomationSave).toHaveBeenLastCalledWith(
        expect.objectContaining({
          projectId: "pipeline",
          deviceId: "build-box"
        })
      )
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
    await userEvent.click(canvas.getByRole("button", { name: "New thread" }));
    await userEvent.click(
      await canvas.findByRole("button", { name: /^Device(?!s)/ })
    );
    await userEvent.click(
      await screen.findByRole("button", { name: /^Build box O/ })
    );
    await waitFor(() =>
      expect(
        canvas.getByRole("button", { name: /^Project.*pipeline/ })
      ).toBeVisible()
    );
    // The menu gives the focus back as it closes.
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: /^Device(?!s)/ })).toHaveFocus()
    );
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Message" }),
      "Why is it slow?{Enter}"
    );
    await waitFor(() =>
      expect(args.onCreateThread).toHaveBeenLastCalledWith(
        expect.objectContaining({
          projectId: "pipeline",
          deviceId: "build-box"
        })
      )
    );
  }
};

/** Devices adds a remote one over SSH, and keeps the form if that fails. */
export const AddDevice: Story = {
  args: {
    onAddDevice: fn(({ target }) =>
      target.endsWith("down")
        ? Promise.reject(new Error(`Could not reach ${target}.`))
        : undefined
    )
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /^Devices/ }));
    const dialog = within(await screen.findByRole("dialog"));
    // The dialog moves the focus to it a moment after it opens.
    await waitFor(() =>
      expect(dialog.getByRole("button", { name: /Close/ })).toHaveFocus()
    );
    await userEvent.click(dialog.getByRole("button", { name: "Add a device" }));
    const target = dialog.getByRole("textbox", { name: /SSH destination/ });
    await waitFor(() => expect(target).toHaveFocus());
    // Not a destination: ssh would read it as an option.
    await userEvent.type(target, "-oProxyCommand=id");
    const add = dialog.getByRole("button", { name: "Add device" });
    await userEvent.click(add);
    await waitFor(() =>
      expect(dialog.getByText(/Enter it as you would for ssh/)).toBeVisible()
    );
    await expect(args.onAddDevice).not.toHaveBeenCalled();

    await userEvent.clear(target);
    await userEvent.type(target, "build@down");
    await waitFor(() =>
      expect(
        dialog.queryByText(/Enter it as you would for ssh/)
      ).not.toBeInTheDocument()
    );
    await userEvent.click(add);
    await waitFor(() =>
      expect(dialog.getByText("Could not reach build@down.")).toBeVisible()
    );
    await expect(target).toHaveValue("build@down");

    await userEvent.clear(target);
    await userEvent.type(target, "build@10.0.0.7");
    await userEvent.type(dialog.getByRole("textbox", { name: /Name/ }), "GPU");
    await waitFor(() => expect(add).toBeEnabled());
    await userEvent.click(add);
    await expect(
      await dialog.findByRole("group", { name: "GPU" })
    ).toBeVisible();
    await expect(args.onAddDevice).toHaveBeenLastCalledWith({
      target: "build@10.0.0.7",
      name: "GPU"
    });
  }
};

/** A device's menu renames it, or removes a remote one. */
export const ManageDevices: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const pick = async (device: string, option: string) => {
      await userEvent.click(
        screen.getByRole("button", { name: `Options for ${device}` })
      );
      await userEvent.click(
        await screen.findByRole("button", { name: option })
      );
    };
    await userEvent.click(canvas.getByRole("button", { name: /^Devices/ }));
    const dialog = within(await screen.findByRole("dialog"));
    await waitFor(() =>
      expect(dialog.getByRole("button", { name: /Close/ })).toHaveFocus()
    );

    await pick("Build box", "Rename");
    const name = await dialog.findByRole("textbox", {
      name: "Name of Build box"
    });
    await waitFor(() => expect(name).toHaveFocus());
    // Escape leaves the name, not the dialog.
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(name).not.toBeInTheDocument());
    await waitFor(() =>
      expect(
        dialog.getByRole("button", { name: "Options for Build box" })
      ).toHaveFocus()
    );
    await expect(
      dialog.getByRole("group", { name: "Build box" })
    ).toBeVisible();

    await pick("Build box", "Rename");
    const again = await dialog.findByRole("textbox", {
      name: "Name of Build box"
    });
    await waitFor(() => expect(again).toHaveFocus());
    await userEvent.clear(again);
    await userEvent.type(again, "  CI runner {Enter}");
    await expect(
      await dialog.findByRole("group", { name: "CI runner" })
    ).toBeVisible();
    await expect(args.onDeviceRename).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "build-box" }),
      "CI runner"
    );

    // This machine isn't remote, so it stays.
    await userEvent.click(
      dialog.getByRole("button", { name: "Options for Laptop" })
    );
    await screen.findByRole("button", { name: "Rename" });
    await expect(
      screen.queryByRole("button", { name: "Remove" })
    ).not.toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "Rename" })
      ).not.toBeInTheDocument()
    );

    await pick("CI runner", "Remove");
    await expect(
      await screen.findByText('Remove "CI runner"?')
    ).toBeInTheDocument();
    await expect(args.onDeviceRemove).not.toHaveBeenCalled();
    // The menu's own Remove fades out.
    await waitFor(() =>
      expect(screen.getAllByRole("button", { name: "Remove" })).toHaveLength(1)
    );
    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() =>
      expect(
        dialog.queryByRole("group", { name: "CI runner" })
      ).not.toBeInTheDocument()
    );
    await expect(dialog.getByRole("group", { name: "Laptop" })).toBeVisible();
  }
};

/** Pairing can give a command to run on the other device, and an expiry. */
export const PairWithCommand: Story = {
  args: {
    onAddDevice: undefined,
    onPairDevice: () => ({
      code: "ABCDE-FGHIJ",
      command: "mindctl relay join https://router.example.com ABCDE-FGHIJ",
      expiresAt: new Date(Date.now() + 600_000)
    })
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /^Devices/ }));
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.click(dialog.getByRole("button", { name: "Add a device" }));
    await userEvent.click(dialog.getByRole("button", { name: "Get a code" }));
    await expect(await dialog.findByText(/mindctl relay join/)).toBeVisible();
    await expect(dialog.getByText(/^Works once, until/)).toBeVisible();
  }
};

/** A thread on a device that is offline waits until the relay connects it. */
export const RemoteRelay: Story = {
  args: { defaultThread: "disk" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/Build box is offline/)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: /^Devices/ }));
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.click(
      dialog.getByRole("button", { name: "Connect Build box" })
    );
    await expect(
      await dialog.findByRole("button", { name: "Disconnect Build box" })
    ).toBeVisible();
    await userEvent.click(dialog.getByRole("button", { name: "Add a device" }));
    await userEvent.click(dialog.getByRole("button", { name: "With a code" }));
    await userEvent.click(dialog.getByRole("button", { name: "Get a code" }));
    await expect(await dialog.findByText("K7QF-2M9X")).toBeVisible();
    // The statuses line up, with or without a button in the row.
    const [laptop, buildBox] = ["Laptop", "Build box"].map(name =>
      within(dialog.getByRole("group", { name }))
        .getByText(/^(?:Online|Connecting)$/)
        .getBoundingClientRect()
    );
    await expect(
      Math.abs(
        laptop!.x + laptop!.width / 2 - buildBox!.x - buildBox!.width / 2
      )
    ).toBeLessThan(1);
    await userEvent.keyboard("{Escape}");
    await expect(
      await canvas.findByRole("textbox", { name: "Message" })
    ).toBeVisible();
  }
};

/** A reply that isn't a string is copied from `responseText`. */
export const RichReply: Story = {
  args: {
    threads: [
      {
        id: "rich",
        title: "List the directories",
        projectId: "storefront",
        settings: settings("claude-code", "claude-sonnet-5-6"),
        status: "idle",
        updatedAt: minutesAgo(15),
        turns: [
          {
            id: "t1",
            prompt: "List the directories in the workspace root",
            sentAt: minutesAgo(15),
            duration: 18_000,
            response: (
              <BodyText size="sm" color="emphasis">
                docs, packages and tools
              </BodyText>
            ),
            responseText: "docs, packages and tools"
          }
        ]
      }
    ]
  },
  play: async ({ canvasElement }) => {
    const transcript = within(canvasElement);
    const fork = await transcript.findByRole("button", {
      name: "Fork from here"
    });
    // The prompt's Copy button comes first, then the reply's.
    const copy = transcript
      .getAllByRole("button", { name: "Copy text" })
      .at(-1)!;
    await waitFor(async () => {
      const copyBox = copy.getBoundingClientRect();
      const forkBox = fork.getBoundingClientRect();
      await expect(
        Math.abs(
          copyBox.y + copyBox.height / 2 - forkBox.y - forkBox.height / 2
        )
      ).toBeLessThan(1);
      await expect(forkBox.left).toBeGreaterThanOrEqual(copyBox.right);
      await expect(forkBox.left - copyBox.right).toBeLessThan(24);
    });
  }
};

/** Retry and Edit under each message; Retry and feedback under each reply. */
export const RetryEditFeedback: Story = {
  args: {
    onRetry: fn(),
    onEdit: fn(),
    onFeedback: fn(),
    threads: [
      {
        id: "retry",
        title: "List the directories",
        projectId: "storefront",
        settings: settings("claude-code", "claude-sonnet-5-6"),
        status: "idle",
        updatedAt: minutesAgo(15),
        turns: [
          {
            id: "t1",
            prompt: "List the directories in the workspace root",
            sentAt: minutesAgo(15),
            duration: 18_000,
            response: "docs, packages and tools"
          }
        ]
      }
    ]
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const good = await canvas.findByRole("button", { name: "Good response" });
    await userEvent.click(good);
    await expect(args.onFeedback).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "retry" }),
      expect.objectContaining({ id: "t1" }),
      "like"
    );
    await waitFor(() => expect(good).toHaveAttribute("aria-pressed", "true"));

    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    const box = await canvas.findByRole("textbox", { name: "Edit message" });
    await userEvent.clear(box);
    await userEvent.type(box, "List the packages{Enter}");
    await expect(args.onEdit).toHaveBeenCalledWith(
      expect.objectContaining({ id: "retry" }),
      expect.objectContaining({ id: "t1" }),
      "List the packages"
    );
    // The edited message is asked again, so the agent is at work.
    await expect(await canvas.findByText("List the packages")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Retry" })).toBeNull();
  }
};

/** Each reply says who gave it, also after the thread moved to another model. */
export const Assistants: Story = {
  args: {
    threads: [
      {
        id: "assistants",
        title: "Compare the assistants",
        projectId: "storefront",
        settings: settings("cursor", "auto"),
        status: "idle",
        updatedAt: minutesAgo(1),
        turns: [
          {
            id: "t1",
            prompt: "Which tests are slow?",
            sentAt: new Date(2025, 0, 2, 9, 30),
            duration: 120_000,
            response: "The hydration tests.",
            settings: { agent: "claude-code", model: "claude-opus-5-6" }
          },
          {
            id: "t2",
            prompt: "Why?",
            sentAt: minutesAgo(3),
            duration: 20_000,
            response: "They render the whole page.",
            settings: { agent: "codex", model: "gpt-5" }
          },
          {
            id: "t3",
            prompt: "Make them faster.",
            sentAt: minutesAgo(2),
            duration: 20_000,
            response: "They now render one component each."
          }
        ]
      }
    ]
  },
  play: async ({ canvasElement }) => {
    const log = within(await within(canvasElement).findByRole("log"));
    await expect(log.getByText("Claude")).toBeInTheDocument();
    await expect(log.getByText(/2025/)).toHaveTextContent(/9.32/);
    await expect(log.getByText("ChatGPT")).toBeInTheDocument();
    await expect(log.getByText("Cursor")).toBeInTheDocument();
  }
};

/**
 * `renderTerminal`: the agent's own interface in place of the transcript, here
 * a placeholder. A real one is a terminal emulator that your app brings.
 */
export const AgentTerminal: Story = {
  args: {
    threads: THREADS.slice(0, 2),
    defaultThread: THREADS[0]!.id,
    renderTerminal: thread =>
      thread.id === THREADS[0]!.id ? (
        <View flex={1} padding="3xl" backgroundColor="canvas">
          <BodyText>The interface of the agent</BodyText>
        </View>
      ) : null
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.queryByText("The interface of the agent")
    ).not.toBeInTheDocument();
    await userEvent.click(
      canvas.getByRole("button", { name: "Agent terminal" })
    );
    await expect(
      within(canvas.getByRole("region", { name: "Agent terminal" })).getByText(
        "The interface of the agent"
      )
    ).toBeVisible();
    await expect(canvas.queryByRole("log")).not.toBeInTheDocument();

    await userEvent.click(canvas.getByRole("button", { name: "Chat" }));
    await expect(canvas.getByRole("log")).toBeVisible();

    // A thread without one has no switch.
    await userEvent.click(canvas.getByText(THREADS[1]!.title));
    await waitFor(() =>
      expect(
        canvas.queryByRole("button", { name: "Agent terminal" })
      ).not.toBeInTheDocument()
    );
  }
};

/** A failed action shows why, and the message stays in the composer. */
export const Failure: Story = {
  args: {
    threads: [{ ...THREADS[0]!, status: "idle", approvals: undefined }],
    onPush: () => Promise.reject(new Error("The remote rejected the push."))
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Changes" }));
    await userEvent.click(canvas.getByRole("button", { name: "Push 2" }));
    await expect(
      await canvas.findByText("The remote rejected the push.")
    ).toBeVisible();
  }
};

export const Empty: Story = {
  args: { threads: [], automations: [], devices: [] }
};

// Story tsconfigs have no DOM lib.
const borderWidth = (element: unknown) =>
  (
    globalThis as unknown as {
      getComputedStyle: (element: unknown) => { borderTopWidth: string };
    }
  ).getComputedStyle(element).borderTopWidth;

/**
 * `fullScreen`: edge to edge, without the outer border and rounded corners,
 * for a page that is all threads.
 */
export const FullScreen: Story = {
  args: { fullScreen: true, testID: "agent-threads" },
  play: async ({ canvasElement }) => {
    await expect(
      borderWidth(within(canvasElement).getByTestId("agent-threads"))
    ).toBe("0px");
  }
};

/**
 * `fullScreen="max-sm"`: framed on wider screens and edge to edge on phones,
 * in CSS, so server-rendered HTML already matches.
 */
export const ResponsiveFullScreen: Story = {
  args: { fullScreen: "max-sm", testID: "agent-threads" },
  play: async ({ canvasElement }) => {
    await expect(
      borderWidth(within(canvasElement).getByTestId("agent-threads"))
    ).toBe("1px");
  }
};

/** `fullScreen="max-sm"` on a phone: no border or rounded corners. */
export const ResponsiveFullScreenMobile: Story = {
  ...ResponsiveFullScreen,
  globals: { viewport: { value: "mobile2" } },
  play: async ({ canvasElement }) => {
    await expect(
      borderWidth(within(canvasElement).getByTestId("agent-threads"))
    ).toBe("0px");
  }
};

const onBack = fn();

/**
 * In a `MobilePage` the open thread's header is the page's: Back comes
 * first, then the agent's icon, on the page's `floating` color.
 */
export const InMobilePage: Story = {
  // It shares the page's height with the safe-area strips.
  args: { fullScreen: true, flex: 1 },
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "mobile2" } },
  render: args => (
    <View height="100dvh">
      <MobilePage onBack={onBack} insets={{ top: 32, bottom: 24 }}>
        <Demo {...args} />
      </MobilePage>
    </View>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Back" }));
    await expect(onBack).toHaveBeenCalled();
    await expect(
      canvas.getByRole("button", { name: "Open threads" })
    ).toBeVisible();
  }
};

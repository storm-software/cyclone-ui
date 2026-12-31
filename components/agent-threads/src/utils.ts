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
import type {
  AgentThread,
  AgentThreadFileChange,
  AgentThreadsAgent,
  AgentThreadsAutomationEvent,
  AgentThreadScheduleTrigger,
  AgentThreadsCompletionRequest,
  AgentThreadsDate,
  AgentThreadsDevice,
  AgentThreadSettings,
  AgentThreadsPermission,
  AgentThreadsProject,
  AgentThreadsProps,
  AgentThreadTrigger,
  AgentThreadTurn
} from "./types";

/** What a thread waits for from you, if anything. */
export const getWaitingFor = (
  thread: AgentThread
): "approval" | "question" | "plan" | undefined =>
  thread.approvals?.some(request => request.status === "pending")
    ? "approval"
    : thread.questions?.length
      ? "question"
      : thread.plan
        ? "plan"
        : undefined;

export type AgentThreadsSectionId =
  | "waiting"
  | "pinned"
  | "active"
  | "working"
  | "snoozed"
  | "settled"
  | "archived";

export interface AgentThreadsSection {
  id: AgentThreadsSectionId;
  threads: AgentThread[];
}

const SECTIONS: AgentThreadsSectionId[] = [
  "waiting",
  "pinned",
  "active",
  "working",
  "snoozed",
  "settled",
  "archived"
];

const getSection = (thread: AgentThread, now: Date): AgentThreadsSectionId => {
  if (thread.archived) return "archived";
  // Ahead of the rest: a snoozed or settled thread comes back to ask.
  if (getWaitingFor(thread)) return "waiting";
  if (
    thread.snoozedUntil !== undefined &&
    new Date(thread.snoozedUntil).getTime() > now.getTime()
  ) {
    return "snoozed";
  }
  if (thread.settled) return "settled";
  if (thread.pinned) return "pinned";

  return thread.status === "working" ? "working" : "active";
};

/**
 * Sorts threads into the sidebar's sections, those that wait for you first
 * and the latest first in each. Empty sections are left out.
 */
export const groupAgentThreads = (
  threads: readonly AgentThread[],
  now = new Date()
): AgentThreadsSection[] => {
  const sections = new Map<AgentThreadsSectionId, AgentThread[]>();
  for (const thread of [...threads].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  )) {
    const id = getSection(thread, now);
    sections.set(id, [...(sections.get(id) ?? []), thread]);
  }

  return SECTIONS.flatMap(id => {
    const items = sections.get(id);

    return items ? [{ id, threads: items }] : [];
  });
};

/** A short age: "now", "7m", "4h", "3d". */
export const formatAge = (date: AgentThreadsDate, now = new Date()) => {
  const minutes = Math.floor(
    (now.getTime() - new Date(date).getTime()) / 60_000
  );

  return minutes < 1
    ? "now"
    : minutes < 60
      ? `${minutes}m`
      : minutes < 1440
        ? `${Math.floor(minutes / 60)}h`
        : `${Math.floor(minutes / 1440)}d`;
};

/** A duration in words: "20s", "3m 5s", "1h 2m". */
export const formatDuration = (milliseconds: number) => {
  const seconds = Math.max(Math.round(milliseconds / 1000), 0);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return seconds % 60 ? `${minutes}m ${seconds % 60}s` : `${minutes}m`;
  }

  return minutes % 60
    ? `${Math.floor(minutes / 60)}h ${minutes % 60}m`
    : `${minutes / 60}h`;
};

/** The time, "3:42 PM", with the date in front when it isn't today. */
export const formatTime = (value: AgentThreadsDate, now = new Date()) => {
  const date = new Date(value);

  return date.toLocaleString(undefined, {
    hour: "numeric",
    minute: "2-digit",
    ...(date.toDateString() !== now.toDateString() && {
      month: "short",
      day: "numeric"
    }),
    ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" })
  });
};

// By the assistant people know the models from, not the model's own name. The
// first match wins: DeepSeek's distilled models have Llama or Qwen in theirs.
const ASSISTANTS: [name: string, models: RegExp][] = [
  ["Claude", /claude|anthropic|opus|sonnet|haiku|fable/i],
  ["DeepSeek", /deepseek/i],
  ["ChatGPT", /gpt|openai|codex|\bo\d/i],
  ["Gemini", /gemini|gemma|google/i],
  ["Grok", /grok|\bx-?ai\b/i],
  ["Kimi", /kimi|moonshot/i],
  ["Qwen", /qwen|qwq/i],
  ["GLM", /\bglm|z-?ai\b|zhipu/i],
  ["MiniMax", /minimax/i],
  ["Mistral", /mi[sx]tral|codestral|devstral|magistral|ministral/i],
  // Not "ollama", which runs any model.
  ["Llama", /\b(?:code)?llama/i],
  ["Cursor", /cursor|composer/i]
];

/**
 * Who answers with a model: "Claude" for all of Anthropic's, "ChatGPT" for all
 * of OpenAI's, and so on. A model that doesn't tell, such as `auto`, goes by
 * its agent, and `undefined` means that doesn't tell either.
 */
export const getAssistantName = (
  { agent, model }: Pick<AgentThreadSettings, "agent" | "model">,
  modelName = ""
) => {
  // The model before its provider: `openai-compatible/qwen3` is Qwen.
  for (const text of [model.split("/").at(-1)!, modelName, model, agent]) {
    const match = ASSISTANTS.find(([, models]) => models.test(text));
    if (match) return match[0];
  }

  return undefined;
};

/** Whether a turn changed files, also when they aren't loaded yet. */
export const hasChanges = (turn: AgentThreadTurn) =>
  turn.changes ? turn.changes.length > 0 : Boolean(turn.hasChanges);

/** A file changed in a thread, and the turn whose diff shows it. */
export interface AgentThreadChangedFile {
  change: AgentThreadFileChange;
  /** Missing when the branch's changes show it. */
  turnId?: string;
}

/**
 * The files a thread's turns changed. They come from the branch's changes,
 * without the files no turn touched, or else from the turns: each file as its
 * latest turn left it, with the lines of all turns counted.
 */
export const getChangedFiles = (
  thread: AgentThread
): AgentThreadChangedFile[] => {
  const files = new Map<string, AgentThreadChangedFile>();
  for (const turn of thread.turns) {
    for (const change of turn.changes ?? []) {
      const before =
        files.get(change.path) ??
        (change.previousPath ? files.get(change.previousPath) : undefined);
      if (change.previousPath) files.delete(change.previousPath);
      files.set(change.path, {
        turnId: turn.id,
        change: {
          ...change,
          additions: change.additions + (before?.change.additions ?? 0),
          deletions: change.deletions + (before?.change.deletions ?? 0)
        }
      });
    }
  }
  const branch = thread.git?.changes;
  if (!branch) return [...files.values()];
  if (!thread.turns.some(hasChanges)) return [];
  // Turns that aren't loaded yet can have changed any of the branch's files.
  const partial = thread.turns.some(turn => !turn.changes && turn.hasChanges);

  return branch
    .filter(
      ({ path, previousPath }) =>
        partial ||
        files.has(path) ||
        (previousPath !== undefined && files.has(previousPath))
    )
    .map(change => ({ change }));
};

/** The times the menu offers to snooze a thread until. */
export const getSnoozeOptions = (now = new Date()) => {
  const at = (days: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 9);

  return [
    {
      id: "hour",
      label: "Snooze for an hour",
      until: new Date(now.getTime() + 3_600_000)
    },
    { id: "tomorrow", label: "Snooze until tomorrow", until: at(1) },
    {
      id: "week",
      label: "Snooze until Monday",
      until: at((8 - now.getDay()) % 7 || 7)
    }
  ];
};

export interface PatchLine {
  type: "hunk" | "add" | "remove" | "context";
  text: string;
  /** Its line number in the new file, or the old one for a removed line. */
  number?: number;
}

/** Splits a file's unified diff into lines, without its file headers. */
export const parsePatch = (patch: string): PatchLine[] => {
  const lines: PatchLine[] = [];
  // Lines left in the hunk. A removed line that starts with "-- " looks like
  // a file header, so the counts tell them apart.
  let oldLeft = 0;
  let newLeft = 0;
  let oldNumber = 0;
  let newNumber = 0;

  for (const line of patch.split(/\r?\n/)) {
    if (oldLeft <= 0 && newLeft <= 0) {
      const hunk = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line);
      if (hunk) {
        oldNumber = Number(hunk[1]);
        oldLeft = Number(hunk[2] ?? 1);
        newNumber = Number(hunk[3]);
        newLeft = Number(hunk[4] ?? 1);
        lines.push({ type: "hunk", text: line });
      }
      continue;
    }
    const text = line.slice(1);
    if (line.startsWith("+")) {
      lines.push({ type: "add", text, number: newNumber++ });
      newLeft--;
    } else if (line.startsWith("-")) {
      lines.push({ type: "remove", text, number: oldNumber++ });
      oldLeft--;
    } else if (!line.startsWith("\\")) {
      // Not "\ No newline at end of file".
      lines.push({ type: "context", text, number: newNumber++ });
      oldNumber++;
      oldLeft--;
      newLeft--;
    }
  }

  return lines;
};

export const PERMISSIONS: Record<
  AgentThreadsPermission,
  { name: string; description: string }
> = {
  supervised: {
    name: "Supervised",
    description: "Asks before commands and file changes"
  },
  "auto-accept-edits": {
    name: "Auto-accept edits",
    description: "Edits files, and asks before commands"
  },
  auto: {
    name: "Auto",
    description: "Approves routine actions, and asks about risky ones"
  },
  "full-access": {
    name: "Full access",
    description: "Runs commands and edits files without asking"
  }
};

export const getPermissions = (agent?: AgentThreadsAgent) =>
  agent?.permissions ?? (Object.keys(PERMISSIONS) as AgentThreadsPermission[]);

/**
 * `settings` moved to another agent and model. An effort or permission the
 * agent doesn't have falls back to its default, or its first, the most
 * careful one.
 */
export const changeModel = (
  settings: Pick<AgentThreadSettings, "effort" | "permission" | "plan">,
  agent: AgentThreadsAgent,
  model: string
): AgentThreadSettings => {
  const permissions = getPermissions(agent);

  return {
    agent: agent.id,
    model,
    effort: agent.efforts?.some(effort => effort.id === settings.effort)
      ? settings.effort
      : undefined,
    permission: permissions.includes(settings.permission)
      ? settings.permission
      : (permissions[0] ?? "supervised"),
    plan: settings.plan
  };
};

/**
 * The settings used last, for a new thread. A model that is gone gives way to
 * the agent's first, and an agent that is gone to the first agent. Plan mode
 * is chosen for each thread.
 */
export const restoreSettings = (
  agents: readonly AgentThreadsAgent[],
  last?: Partial<AgentThreadSettings>
): AgentThreadSettings | undefined => {
  const agent = agents.find(item => item.id === last?.agent) ?? agents[0];
  const model =
    agent?.models.find(item => item.id === last?.model) ?? agent?.models[0];

  return agent && model
    ? changeModel(
        {
          effort: last?.effort,
          permission: last?.permission ?? "supervised",
          plan: false
        },
        agent,
        model.id
      )
    : undefined;
};

/** The word at the caret, if it is one that can be completed. */
export interface CompletedWord extends Pick<
  AgentThreadsCompletionRequest,
  "trigger" | "query"
> {
  /** Where it starts in the text. */
  start: number;
}

/** Commands and skills start a message, and files can be anywhere in it. */
export const getCompletedWord = (
  text: string,
  caret: number
): CompletedWord | undefined => {
  const word = /^[/$]\S*$|(?:^|\s)@\S*$/
    .exec(text.slice(0, caret))?.[0]
    .trimStart();

  return word
    ? {
        trigger: word[0] as CompletedWord["trigger"],
        query: word.slice(1),
        start: caret - word.length
      }
    : undefined;
};

/** A sent file as a `File`, to attach it to a message again. */
export const toFile = async ({ url, filename, mediaType }: PromptInputFile) => {
  const name = filename ?? "Attachment";
  // Not fetched, which a Content Security Policy can refuse for data URLs.
  const base64 = /^data:[^,]*;base64,/.exec(url)?.[0];
  if (base64) {
    const bytes = Uint8Array.from(atob(url.slice(base64.length)), char =>
      char.charCodeAt(0)
    );

    return new File([bytes], name, { type: mediaType });
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${name} could not be attached again.`);

  return new File([await response.blob()], name, { type: mediaType });
};

interface SavedState {
  /** Unsent text, by thread id. */
  drafts: Record<string, string>;
  /** The settings of the last new thread. */
  settings?: Partial<AgentThreadSettings>;
}

/** Reads what `updateSaved` saved. */
export const readSaved = (key?: string): SavedState => {
  try {
    const saved = JSON.parse(
      (key && globalThis.localStorage?.getItem(key)) || "{}"
    ) as Partial<SavedState> | null;

    return {
      drafts: Object.fromEntries(
        Object.entries(saved?.drafts ?? {}).filter(
          ([, text]) => typeof text === "string"
        )
      ),
      settings: saved?.settings
    };
  } catch {
    return { drafts: {} };
  }
};

/** Read first, so two tabs don't drop each other's drafts. */
export const updateSaved = (
  key: string | undefined,
  change: (saved: SavedState) => SavedState
) => {
  if (!key) return;
  try {
    globalThis.localStorage?.setItem(
      key,
      JSON.stringify(change(readSaved(key)))
    );
  } catch {
    // Storage can be full, or unavailable in private browsing.
  }
};

export const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday"
];

const formatSchedule = ({
  repeat,
  time = "09:00",
  weekday = 1
}: AgentThreadScheduleTrigger) => {
  if (repeat === "hourly") return "Every hour";
  const [hours, minutes] = time.split(":").map(Number);
  const at = new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(
    undefined,
    { hour: "numeric", minute: "2-digit" }
  );
  const days =
    repeat === "daily"
      ? "Every day"
      : repeat === "weekdays"
        ? "Weekdays"
        : `Every ${WEEKDAYS[weekday]}`;

  return `${days} at ${at}`;
};

/** A number with its unit: "$100", "75%", "5 GB". */
const formatValue = (value: number, unit = "") =>
  unit === "$"
    ? `$${value}`
    : `${value}${unit && unit !== "%" ? " " : ""}${unit}`;

/**
 * What starts an automation: "Weekdays at 9:00 AM", or "Usage left above 75%,
 * in the last 12 hours before it resets (Work)".
 */
export const formatTrigger = (
  trigger: AgentThreadTrigger,
  events: readonly AgentThreadsAutomationEvent[] = []
) => {
  if (trigger.type === "schedule") return formatSchedule(trigger);
  const event = events.find(item => item.id === trigger.event);
  const { value, withinHours, sources = [] } = trigger;
  const limit =
    value === undefined
      ? ""
      : ` ${event?.value?.comparison ?? "at"} ${formatValue(value, event?.value?.unit)}`;
  const hours = withinHours
    ? `, in the last ${withinHours === 1 ? "hour" : `${withinHours} hours`} before it resets`
    : "";
  const names = sources.map(
    id => event?.sources?.find(item => item.id === id)?.name ?? id
  );

  return `${event?.name ?? trigger.event}${limit}${hours}${
    names.length > 0 ? ` (${names.join(", ")})` : ""
  }`;
};

/** What to show for a rejected promise of a callback. */
export const getErrorMessage = (error: unknown) =>
  error instanceof Error && error.message
    ? error.message
    : "Something went wrong. Try again.";

/** What is wrong with a number that was typed, if anything. */
export const getNumberError = (
  value: unknown,
  min = -Infinity,
  max = Infinity
) => {
  const number =
    value === "" || value === undefined || value === null
      ? Number.NaN
      : Number(value);

  return !Number.isFinite(number)
    ? "Enter a number."
    : number < min
      ? `Must be at least ${min}.`
      : number > max
        ? `Must be at most ${max}.`
        : undefined;
};

/** The device a thread, draft or automation is on: its own, or its project's. */
export const getDevice = (
  { devices, projects }: Pick<AgentThreadsProps, "devices" | "projects">,
  { deviceId, projectId }: { deviceId?: string; projectId?: string }
) => {
  const id =
    deviceId ?? projects?.find(item => item.id === projectId)?.deviceId;

  return devices?.find(item => item.id === id);
};

/** The projects on a device. Those that don't name one are on every device. */
export const getDeviceProjects = (
  projects: readonly AgentThreadsProject[],
  device?: AgentThreadsDevice
) =>
  device
    ? projects.filter(item => !item.deviceId || item.deviceId === device.id)
    : [...projects];

/**
 * Whether a text can be where SSH connects to. It never starts with a dash,
 * which `ssh` would read as an option.
 */
export const isSshTarget = (text: string) =>
  /^[a-z\d[][\w.@:/[\]%+-]*$/i.test(text);

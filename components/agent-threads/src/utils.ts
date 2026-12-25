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

import type {
  AgentThread,
  AgentThreadsAgent,
  AgentThreadSchedule,
  AgentThreadsDate,
  AgentThreadSettings,
  AgentThreadsPermission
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

export const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday"
];

/** When a scheduled task runs: "Weekdays at 9:00 AM". */
export const formatSchedule = ({
  repeat,
  time = "09:00",
  weekday = 1
}: Pick<AgentThreadSchedule, "repeat" | "time" | "weekday">) => {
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

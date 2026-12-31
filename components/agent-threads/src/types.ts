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

import type { AgentApprovalRequest } from "@cyclone-ui/agent-approval";
import type { CacheStatusProps, ContextProps } from "@cyclone-ui/context";
import type { PromptInputFile } from "@cyclone-ui/prompt-input";
import type { PromptMessageFeedbackValue } from "@cyclone-ui/prompt-message";
import type { MediaQueryKey, ViewProps } from "@tamagui/core";
import type { ReactNode } from "react";

/** A date, a timestamp in milliseconds, or an ISO string. */
export type AgentThreadsDate = Date | number | string;

/** One choice in a menu, such as a model or an effort level. */
export interface AgentThreadsOption {
  id: string;
  name: string;
  /** A short line under the name, such as what the model is best at. */
  description?: string;
}

/**
 * What an agent may do without asking:
 *
 * - `supervised`: asks before commands and file changes.
 * - `auto-accept-edits`: edits files, and asks before commands.
 * - `auto`: the agent's own review approves routine actions.
 * - `full-access`: never asks.
 */
export type AgentThreadsPermission =
  "supervised" | "auto-accept-edits" | "auto" | "full-access";

/** A coding agent that threads can run. */
export interface AgentThreadsAgent {
  /**
   * `claude-code`, `codex`, `cursor` and `opencode` come with a name and an
   * icon, and the first two can be steered. Other ids work too.
   */
  id: "claude-code" | "codex" | "cursor" | "opencode" | (string & {});
  /** Defaults to the known agent's name, then the `id`. */
  name?: string;
  /**
   * Defaults to the known agent's logo, in its brand color. Pass `brandColor`
   * to a logo from `@cyclone-ui/icons` for the same look.
   */
  icon?: ReactNode;
  models: AgentThreadsOption[];
  /** The effort levels it offers. Without any, the effort menu is hidden. */
  efforts?: AgentThreadsOption[];
  /** The permission modes it supports. Defaults to all of them. */
  permissions?: AgentThreadsPermission[];
  /** Whether a message can join the turn in progress. */
  canSteer?: boolean;
}

/** How a thread's agent runs. */
export interface AgentThreadSettings {
  /** The agent's `id`. */
  agent: string;
  /** The model's `id`. */
  model: string;
  /** The effort's `id`. Without one, the agent uses its default. */
  effort?: string;
  permission: AgentThreadsPermission;
  /** Plan mode: the agent proposes a plan, and waits before changing files. */
  plan: boolean;
}

/** A machine that threads run on. */
export interface AgentThreadsDevice {
  id: string;
  name: string;
  status: "online" | "connecting" | "offline";
  /** Whether it is reached through the remote relay instead of directly. */
  relay?: boolean;
  /** Where SSH connects to, for a device set up over SSH, shown under its name. */
  ssh?: string;
}

/** A remote device to set up over SSH. */
export interface AgentThreadsNewDevice {
  /** Where to connect, as given to `ssh`: `user@host`, or a configured host. */
  target: string;
  /** What to call it. Without one, that is up to you, such as its host. */
  name?: string;
}

/** What lets one more device join. */
export interface AgentThreadsPairing {
  /** A one-time code to enter on the other device. */
  code: string;
  /** The command to run on the other device, shown instead of the code. */
  command?: string;
  /** Until when it works. */
  expiresAt?: AgentThreadsDate;
}

/** A folder that threads work in. */
export interface AgentThreadsProject {
  id: string;
  name: string;
  /** The folder's path, shown under its name. */
  path?: string;
  /** The `id` of the device it is on. */
  deviceId?: string;
  /** Whether threads can have their own worktree: it is a Git repository. */
  git?: boolean;
  /**
   * The repositories inside a folder that is not one itself. A new thread
   * picks which of them it works in, and can have a worktree of each.
   */
  repos?: string[];
}

/** One file of a diff. */
export interface AgentThreadFileChange {
  path: string;
  /** The path before a rename. */
  previousPath?: string;
  /** Defaults to `modified`. */
  status?: "added" | "modified" | "deleted" | "renamed";
  additions: number;
  deletions: number;
  /** The file's unified diff. Without one, the file doesn't open. */
  patch?: string;
}

/** A message to the agent, and the work and reply that followed. */
export interface AgentThreadTurn {
  id: string;
  /** The person's message. */
  prompt: string;
  files?: PromptInputFile[];
  sentAt: AgentThreadsDate;
  /**
   * What the agent did, such as `Tool`, `Terminal`, `Reasoning` or `Subagent`
   * lines. It shows while the agent works, then folds under "Worked for 20s".
   */
  activity?: ReactNode;
  /** How long the turn took, in milliseconds, once it is done. */
  duration?: number;
  /**
   * The agent and model that answered it, for the name and icon above the
   * reply. Defaults to the thread's `settings`; pass it for turns from before
   * those changed.
   */
  settings?: Pick<AgentThreadSettings, "agent" | "model">;
  /** The agent's reply. A string is shown as text that keeps its line breaks. */
  response?: ReactNode;
  /**
   * The reply as plain text or Markdown, for its Copy button. Pass it when
   * `response` isn't a string.
   */
  responseText?: string;
  /**
   * The Good response / Bad response toggle under the reply, with
   * `onFeedback`. Leave it out to let the toggles keep their own state.
   */
  feedback?: PromptMessageFeedbackValue;
  /** The files the turn changed. */
  changes?: AgentThreadFileChange[];
  /**
   * Whether it changed files that aren't in `changes` yet. `onLoadChanges` is
   * called once the Changes panel shows the turn.
   */
  hasChanges?: boolean;
}

/** A question the agent asks before it goes on. */
export interface AgentThreadQuestion {
  id: string;
  question: string;
  options?: { label: string; description?: string }[];
  /** Whether several options can be picked. */
  multiple?: boolean;
}

/** A plan the agent proposes, waiting for a review. */
export interface AgentThreadPlan {
  id: string;
  title: string;
  steps: string[];
  /** More about it, such as risks, under the steps. */
  details?: ReactNode;
}

/** A message that waits for the turn in progress to end. */
export interface AgentThreadQueuedMessage {
  id: string;
  text: string;
  files?: PromptInputFile[];
}

/** The state of a thread's branch. */
export interface AgentThreadGit {
  branch: string;
  /** The branch it is compared to, and a pull request would merge into. */
  base?: string;
  /** Every change against `base`, which the Changes panel opens with. */
  changes?: AgentThreadFileChange[];
  /** Whether there is something to commit. */
  uncommitted?: boolean;
  /** How many commits there are to push. */
  unpushed?: number;
  /** The branch's open pull request. */
  pullRequest?: { number: number; url: string };
}

/** A command run in a thread's terminal, and its output so far. */
export interface AgentThreadCommand {
  id: string;
  command: string;
  output: string;
  /** The exit code. While there is none, the command is running. */
  exitCode?: number;
}

/** A conversation with an agent about one task. */
export interface AgentThread {
  id: string;
  title: string;
  /** The project's `id`. Without one, the thread has no folder. */
  projectId?: string;
  /** The `id` of the device it runs on. Defaults to its project's. */
  deviceId?: string;
  settings: AgentThreadSettings;
  /**
   * `working` from a message until the end of its turn, also while the agent
   * waits for an answer. `done` and `failed` stay until the thread is read.
   */
  status: "idle" | "working" | "done" | "failed";
  updatedAt: AgentThreadsDate;
  /** Whether it has its own Git worktree. */
  worktree?: boolean;
  git?: AgentThreadGit;
  turns: AgentThreadTurn[];
  /** Commands and edits the agent asks to make. Pending ones wait for you. */
  approvals?: AgentApprovalRequest[];
  /** Questions that wait for an answer. */
  questions?: AgentThreadQuestion[];
  /** A plan that waits for a review. */
  plan?: AgentThreadPlan;
  queue?: AgentThreadQueuedMessage[];
  /**
   * How much of the model's context window the thread uses, shown in the
   * composer. Without it, nothing shows.
   */
  context?: Pick<ContextProps, "usedTokens" | "maxTokens" | "usage" | "cost">;
  /**
   * The state of the model's prompt cache, shown beside `context` in the
   * composer: when it goes cold, and what the next message costs after that.
   * It always shows as warm while the thread is `working`. Without it, nothing
   * shows.
   */
  cache?: Pick<CacheStatusProps, "expiresAt" | "rewarmCost">;
  terminal?: AgentThreadCommand[];
  pinned?: boolean;
  /** Finished: out of the way, but still searchable. */
  settled?: boolean;
  /** Hidden until this time, or until the agent needs an answer. */
  snoozedUntil?: AgentThreadsDate;
  archived?: boolean;
}

/** Starts an automation again and again, at a time. */
export interface AgentThreadScheduleTrigger {
  type: "schedule";
  /** `weekly` runs on `weekday`. */
  repeat: "hourly" | "daily" | "weekdays" | "weekly";
  /** When it runs, as `HH:mm`. Not used by `hourly`. */
  time?: string;
  /** The day a `weekly` automation runs, from 0 (Sunday) to 6. */
  weekday?: number;
}

/** Starts an automation when something happens. */
export interface AgentThreadEventTrigger {
  type: "event";
  /** The `id` of one of the `automationEvents`. */
  event: string;
  /** The value that starts it, for an event that has a `value`. */
  value?: number;
  /**
   * Starts it only in the last hours before the value resets, for an event
   * that has `withinHours`. Without it, that can be at any time.
   */
  withinHours?: number;
  /** The `id`s of the event's `sources` to watch. Without any, all of them. */
  sources?: string[];
}

export type AgentThreadTrigger =
  AgentThreadScheduleTrigger | AgentThreadEventTrigger;

/**
 * Something that can start an automation: a value that passes a limit, such as
 * the usage that is left, or without a `value`, something that happens, such
 * as a failed check. Your server watches for it.
 */
export interface AgentThreadsAutomationEvent {
  id: string;
  /** Such as "Usage left" or "A check fails". */
  name: string;
  /** A short line about it, such as how often it is checked. */
  description?: string;
  /** The value it watches. */
  value?: {
    /** Whether it starts once the value is above or below the limit. */
    comparison: "above" | "below";
    /** `$` goes before the number, and others after it. */
    unit?: string;
    /** The limit a new automation starts with. */
    defaultValue?: number;
    min?: number;
    max?: number;
  };
  /**
   * For a value that resets, such as a weekly allowance: lets the automation
   * start only in the last hours before that. This is what a new one starts
   * with.
   */
  withinHours?: number;
  /**
   * What it can be watched on, such as accounts or repositories. One with a
   * `deviceId` is only offered for automations on that device.
   */
  sources?: (AgentThreadsOption & { deviceId?: string })[];
}

/** A prompt that starts a new thread by itself, at a time or on an event. */
export interface AgentThreadAutomation {
  id: string;
  name: string;
  prompt: string;
  projectId?: string;
  /** The `id` of the device it runs on. Defaults to its project's. */
  deviceId?: string;
  settings: AgentThreadSettings;
  /** What starts it. */
  trigger: AgentThreadTrigger;
  enabled: boolean;
  /** When it runs next, or for an event, when it is checked next. */
  nextRunAt?: AgentThreadsDate;
  /**
   * A line about its latest check or run, such as why it didn't start: "62% is
   * left".
   */
  note?: string;
}

/** An automation as it is saved. A new one has no `id` yet. */
export type AgentThreadAutomationDraft = Omit<AgentThreadAutomation, "id"> & {
  id?: string;
};

/** What an automation would do if its event were checked now. */
export interface AgentThreadAutomationPreview {
  /** What was checked, such as each account it watches. */
  checks?: {
    /** Unique among the checks. */
    name: string;
    /** Whether it lets the automation start. Leave unset if that isn't known. */
    passed?: boolean;
    /** Why, such as "62% is left". */
    reason?: string;
  }[];
  /**
   * The threads it would start, the first one first, such as "Security review
   * (Work)". Empty if it wouldn't start.
   */
  starts: string[];
}

/** An automation to start from: it fills the form of a new one. */
export type AgentThreadAutomationTemplate = Pick<
  AgentThreadAutomation,
  "name" | "prompt" | "trigger"
>;

/** A message from the composer. */
export interface AgentThreadMessage {
  text: string;
  files: PromptInputFile[];
}

/**
 * How a message reaches the agent: it starts a turn, waits for the one in
 * progress to end, or joins it.
 */
export type AgentThreadDelivery = "start" | "queue" | "steer";

/** A word typed in the composer that can be completed. */
export interface AgentThreadsCompletionRequest {
  /**
   * What the word starts with: `/` or `$` for a command or skill, which only
   * start a message, or `@` for a file.
   */
  trigger: "/" | "$" | "@";
  /** What is typed after the trigger so far. */
  query: string;
  /** The `id` of the agent that gets the message. */
  agent: string;
  /** The project's `id`. */
  projectId?: string;
  /** The thread. Without one, the message starts a new thread. */
  thread?: AgentThread;
}

/** A command or a file to complete a word with. */
export interface AgentThreadsCompletion {
  /** What goes after the trigger, such as `review` or `src/app.ts`. */
  value: string;
  /** A short line under it, such as what the command does. */
  description?: string;
}

/** What a new thread starts with. */
export interface AgentThreadDraft {
  projectId?: string;
  /** The `id` of the device to run on, if there are any `devices`. */
  deviceId?: string;
  /** Whether to create a Git worktree for it. */
  worktree: boolean;
  /**
   * The branch the worktree starts from. Without one, it is the project's
   * current branch.
   */
  base?: string;
  /**
   * The repositories to work in, of a project that has several. Without
   * any, it is all of them.
   */
  members?: string[];
  settings: AgentThreadSettings;
  message: AgentThreadMessage;
}

type Action = void | Promise<void>;

/** A button of your own in the open thread's header. */
export interface AgentThreadsHeaderToggle {
  id: string;
  /** Its accessible name and tooltip. */
  label: string;
  /** Sized and colored like the other icons, such as one from `@cyclone-ui/icons`. */
  icon: ReactNode;
  /** Whether it is on. Leave unset for a button that isn't a toggle. */
  pressed?: boolean;
  onPress: () => Action;
}

/** A button of your own in the sidebar's footer. */
export interface AgentThreadsSidebarButton {
  id: string;
  label: string;
  /** Sized and colored like the other icons, such as one from `@cyclone-ui/icons`. */
  icon?: ReactNode;
  onPress: () => Action;
}

/** An option of your own in a thread's menu. */
export interface AgentThreadsMenuOption {
  id: string;
  label: string;
  /** Sized and colored like the other icons, such as one from `@cyclone-ui/icons`. */
  icon?: ReactNode;
  /** Shows it in the danger color, like Delete. */
  danger?: boolean;
  onSelect: () => Action;
}

/**
 * The data comes from your server, so the component doesn't change it: update
 * the props from the callbacks. A control shows only when its callback is set,
 * and a rejected promise shows its message above the composer.
 */
export interface AgentThreadsProps extends Omit<ViewProps, "children"> {
  threads: AgentThread[];
  /** The agents a thread can run. */
  agents: AgentThreadsAgent[];
  projects?: AgentThreadsProject[];
  /** The open thread's id, or `null` for the new thread page. */
  thread?: string | null;
  /**
   * The thread open at first when uncontrolled. Defaults to the first in the
   * list.
   */
  defaultThread?: string | null;
  onThreadChange?: (thread: string | null) => void;
  /**
   * Shows New thread. Return the thread's id to open it. A rejected promise
   * keeps the message in the composer.
   */
  onCreateThread?: (
    draft: AgentThreadDraft
  ) => string | void | Promise<string | void>;
  /**
   * Shows Add project in the new thread's project menu. Called with the device
   * picked there, if there are any `devices`.
   */
  onAddProject?: (device?: AgentThreadsDevice) => void;
  /**
   * Shows a menu for the branch a new worktree starts from, and lists the
   * project's branches for it.
   */
  onListBranches?: (
    project: AgentThreadsProject
  ) => string[] | Promise<string[]>;
  /**
   * Completes commands and files in the composers (on the web). Called as a
   * word that starts with `/`, `$` or `@` is typed; return the best match
   * first. Nothing shows if it returns none, or rejects.
   */
  onComplete?: (
    request: AgentThreadsCompletionRequest
  ) => AgentThreadsCompletion[] | Promise<AgentThreadsCompletion[]>;
  /** Shows the composer. A rejected promise keeps the message in it. */
  onSend?: (
    thread: AgentThread,
    message: AgentThreadMessage,
    delivery: AgentThreadDelivery
  ) => Action;
  /** Stops the turn in progress. */
  onStop?: (thread: AgentThread) => Action;
  /**
   * Shows Keep warm in the menu of a thread's `cache`: sends a small message,
   * so the cache doesn't go cold.
   */
  onKeepWarm?: (thread: AgentThread) => Action;
  /**
   * Shows Compact in the menu of a thread's `cache`: summarizes the
   * conversation, to free up its context.
   */
  onCompact?: (thread: AgentThread) => Action;
  /**
   * Shows Handoff in the menu of a thread's `cache`: writes a summary to
   * continue from in a new thread.
   */
  onHandoff?: (thread: AgentThread) => Action;
  /** Sends a queued message into the turn in progress. */
  onQueuedSteer?: (
    thread: AgentThread,
    message: AgentThreadQueuedMessage
  ) => Action;
  /**
   * Saves a queued message's new text. Without it, editing a message removes
   * it with `onQueuedRemove`, and puts it back in the composer.
   */
  onQueuedEdit?: (
    thread: AgentThread,
    message: AgentThreadQueuedMessage,
    text: string
  ) => Action;
  /** Removes a queued message. */
  onQueuedRemove?: (
    thread: AgentThread,
    message: AgentThreadQueuedMessage
  ) => Action;
  /** Changes a thread's model, effort, permissions or plan mode. */
  onSettingsChange?: (
    thread: AgentThread,
    settings: AgentThreadSettings
  ) => Action;
  /** Allows or denies a command or an edit. */
  onApprovalDecision?: (
    thread: AgentThread,
    request: AgentApprovalRequest,
    approved: boolean
  ) => Action;
  /** Answers a question with the picked options, and any typed answer. */
  onQuestionAnswer?: (
    thread: AgentThread,
    question: AgentThreadQuestion,
    answers: string[]
  ) => Action;
  /** Shows Skip on a question, which goes on without an answer. */
  onQuestionSkip?: (
    thread: AgentThread,
    question: AgentThreadQuestion
  ) => Action;
  /** Approves or rejects a plan. */
  onPlanDecision?: (
    thread: AgentThread,
    plan: AgentThreadPlan,
    approved: boolean
  ) => Action;
  /**
   * Loads the `changes` of a turn that has `hasChanges`. Called when the
   * Changes panel shows it.
   */
  onLoadChanges?: (thread: AgentThread, turn: AgentThreadTurn) => Action;
  onCommit?: (thread: AgentThread, message: string) => Action;
  onPush?: (thread: AgentThread) => Action;
  onCreatePullRequest?: (thread: AgentThread) => Action;
  /**
   * Goes back to before `turn`: removes it and those after it from the chat
   * and, with `files`, restores the files too. Its message returns to the
   * composer, with the files attached to it.
   */
  onRewind?: (
    thread: AgentThread,
    turn: AgentThreadTurn,
    options: { files: boolean }
  ) => Action;
  /**
   * Shows Retry under each message and reply: asks the agent to answer `turn`
   * again. Turns after it are usually dropped, as with a rewind.
   */
  onRetry?: (thread: AgentThread, turn: AgentThreadTurn) => Action;
  /**
   * Shows Edit under each message, which edits it in place. Called with the
   * new text on Save; the agent usually answers it again from that turn.
   */
  onEdit?: (
    thread: AgentThread,
    turn: AgentThreadTurn,
    prompt: string
  ) => Action;
  /**
   * Shows Good response and Bad response under each reply. Called with
   * `null` when the selected one is pressed again. Store it in `feedback`.
   */
  onFeedback?: (
    thread: AgentThread,
    turn: AgentThreadTurn,
    feedback: PromptMessageFeedbackValue
  ) => Action;
  /** Copies a thread up to and including `turn`, or all of it. */
  onFork?: (
    thread: AgentThread,
    turn?: AgentThreadTurn
  ) => string | void | Promise<string | void>;
  onPinnedChange?: (thread: AgentThread, pinned: boolean) => Action;
  onSettledChange?: (thread: AgentThread, settled: boolean) => Action;
  /** Snoozes a thread until a time, or wakes it with `null`. */
  onSnooze?: (thread: AgentThread, until: Date | null) => Action;
  onArchivedChange?: (thread: AgentThread, archived: boolean) => Action;
  /** Called once the user confirms. */
  onDelete?: (thread: AgentThread) => Action;
  /**
   * Shows the terminal. Called with what the user types: a line ending in a
   * newline, for the shell or the running command, or `\x03` for Ctrl+C.
   */
  onTerminalInput?: (thread: AgentThread, data: string) => Action;
  /**
   * Renders the agent's own interface for the open thread, such as a terminal
   * emulator. When it returns a node, the header switches between Chat and
   * Terminal, and the node takes the place of the transcript. It is only
   * mounted while it shows.
   */
  renderTerminal?: (thread: AgentThread) => ReactNode;
  /**
   * Your own icon buttons in the open thread's header, after Terminal and
   * Changes. Keep `pressed` in your state, and change it from `onPress`.
   */
  headerToggles?: (thread: AgentThread) => AgentThreadsHeaderToggle[];
  /**
   * Your own options in a thread's menu, in the sidebar and the header. They
   * come before Delete.
   */
  menuOptions?: (thread: AgentThread) => AgentThreadsMenuOption[];
  /**
   * Your own buttons in the sidebar's footer, after Automations and
   * Devices.
   */
  sidebarButtons?: AgentThreadsSidebarButton[];
  /**
   * Shows a microphone button in the composers, and turns the recorded speech
   * into text.
   */
  onTranscribe?: (audio: Blob) => string | Promise<string>;
  /**
   * The prompts that start threads by themselves, on a schedule or an event.
   * Shows Automations in the sidebar.
   */
  automations?: AgentThreadAutomation[];
  /**
   * What can start an automation besides a schedule. Without any, automations
   * only run on schedules.
   */
  automationEvents?: AgentThreadsAutomationEvent[];
  /**
   * Automations to start a new one from. Picking one fills the form; nothing
   * is saved until the user adds it.
   */
  automationTemplates?: AgentThreadAutomationTemplate[];
  /** Adds an automation (without an `id`), or saves a changed one. */
  onAutomationSave?: (automation: AgentThreadAutomationDraft) => Action;
  /**
   * Lets the user reorder the automations. Called with their `id`s in the new
   * order; pass `automations` back in it. When several could start at once,
   * your server starts the first one first.
   */
  onAutomationsReorder?: (ids: string[]) => Action;
  /**
   * Shows Check now in the form of an automation that starts on an event:
   * resolves to what it would do now. Called with the form as it is, saved or
   * not, so don't save or start anything.
   */
  onAutomationCheck?: (
    automation: AgentThreadAutomationDraft
  ) => AgentThreadAutomationPreview | Promise<AgentThreadAutomationPreview>;
  /** Runs an automation now, whatever starts it. */
  onAutomationRun?: (automation: AgentThreadAutomation) => Action;
  onAutomationDelete?: (automation: AgentThreadAutomation) => Action;
  /**
   * The machines threads run on. Shows Devices in the sidebar. With several,
   * each thread shows its device, and new threads and automations pick one.
   */
  devices?: AgentThreadsDevice[];
  /** Connects or disconnects a device that uses the relay. */
  onDeviceConnectedChange?: (
    device: AgentThreadsDevice,
    connected: boolean
  ) => Action;
  /** Shows Rename in each device's menu. */
  onDeviceRename?: (device: AgentThreadsDevice, name: string) => Action;
  /**
   * Shows Remove in the menu of each device with `relay` or `ssh`: the others
   * are not remote. Called once the user confirms.
   */
  onDeviceRemove?: (device: AgentThreadsDevice) => Action;
  /**
   * Shows Add a device, which sets one up over SSH. Resolve once it is in
   * `devices`. Nothing can answer a password prompt, so SSH has to sign in
   * with a key. `target` is what the user typed: check it, and pass it to `ssh`
   * as an argument after `--`, not through a shell.
   */
  onAddDevice?: (device: AgentThreadsNewDevice) => Action;
  /**
   * Shows Add a device, which lets one join with a one-time code. Resolves to
   * the code, or to a command to run on the other device.
   */
  onPairDevice?: () =>
    string | AgentThreadsPairing | Promise<string | AgentThreadsPairing>;
  /**
   * The `localStorage` key that unsent text and the settings of the last new
   * thread are saved under, so both survive a reload. Attached files are not
   * saved. Without it, nothing is, and nor is anything on native, which has no
   * `localStorage`.
   */
  storageKey?: string;
  /**
   * Fills the page edge to edge: drops the border and rounded corners. A media
   * query key, such as `"max-md"`, does so only under that query.
   *
   * @defaultValue false
   */
  fullScreen?: boolean | MediaQueryKey;
}

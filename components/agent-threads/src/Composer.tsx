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

"use client";

import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { CacheStatus, Context } from "@cyclone-ui/context";
import {
  ChevronDown,
  ChevronRight,
  Close,
  Edit,
  FileIcon,
  Square
} from "@cyclone-ui/icons";
import { InputValue } from "@cyclone-ui/input/InputValue";
import type {
  PromptInputFile,
  PromptInputMessage
} from "@cyclone-ui/prompt-input";
import {
  PromptInput,
  useKeyboardOverlap,
  usePromptInput
} from "@cyclone-ui/prompt-input";
import { PromptMessage } from "@cyclone-ui/prompt-message";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { Tooltip } from "@cyclone-ui/tooltip";
import { Trace } from "@cyclone-ui/trace";
import { AnimatePresence } from "@tamagui/animate-presence";
import type { TamaguiElement } from "@tamagui/core";
import { isWeb, useMedia, View } from "@tamagui/core";
import type { KeyboardEvent, ReactNode, RefObject } from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Keyboard } from "react-native";
import { CompletionTextarea } from "./CompletionTextarea";
import {
  ActionButton,
  ChangeCount,
  FOOTER_PADDING,
  Prompt,
  resolveAgent,
  SettingsMenus,
  useAgentThreads
} from "./parts";
import { Appear } from "./Requests";
import type {
  AgentThread,
  AgentThreadDelivery,
  AgentThreadQueuedMessage,
  AgentThreadsAgent,
  AgentThreadsCompletionRequest,
  AgentThreadSettings
} from "./types";
import { getChangedFiles, getDevice, toFile } from "./utils";

/** Opens the Changes panel at a turn, or the branch, and at one of its files. */
type OpenChanges = (turn?: string, path?: string) => void;

/** Attaches the files of a message that came back to the composer. */
const RestoredFiles = ({
  files,
  onRestored
}: {
  files?: PromptInputFile[];
  onRestored?: () => void;
}) => {
  const { run } = useAgentThreads();
  const { add } = usePromptInput();
  const doneRef = useRef<PromptInputFile[]>(undefined);
  useEffect(() => {
    if (!files?.length || doneRef.current === files) return;
    doneRef.current = files;
    onRestored?.();
    void run(async () => {
      const results = await Promise.allSettled(files.map(toFile));
      add(
        results.flatMap(result =>
          result.status === "fulfilled" ? [result.value] : []
        )
      );
      const failed = results.find(result => result.status === "rejected");
      if (failed) throw failed.reason;
    });
  }, [add, files, onRestored, run]);

  return null;
};

/**
 * How tightly the footer is packed so its tools stay on one row: 0 is roomy,
 * and each level also does what those before it do.
 */
const FIT = {
  dropSpacing: 1,
  hideAgentIcon: 2,
  hideModeText: 3,
  combineEffort: 4,
  hideContextPercent: 5,
  truncate: 6
} as const;

/** The first level of `FIT` at which the footer fits on one row. */
const useFooterFit = (settings: AgentThreadSettings) => {
  const ref = useRef<TamaguiElement>(null);
  // A new object each time, so that starting over at 0 measures again.
  const [fit, setFit] = useState({ level: 0 });
  // ponytail: native goes by the screen's width instead of measuring, and
  // wraps rather than truncates (`Button.Text` doesn't shrink there).
  const small = useMedia()["max-md"] ?? false;

  // Tries each level before the browser paints, until the first and last
  // tools share a row.
  useLayoutEffect(() => {
    if (!isWeb || fit.level === FIT.truncate) return;
    const buttons = (ref.current as HTMLElement | null)?.querySelectorAll(
      "button"
    );
    const first = buttons?.[0]?.getBoundingClientRect();
    const last = buttons?.[buttons.length - 1]?.getBoundingClientRect();
    if (first && last && last.top >= first.bottom) {
      setFit({ level: fit.level + 1 });
    }
  }, [fit]);

  useEffect(() => {
    if (!isWeb || !ref.current) return undefined;
    // Fires at first, and when the room or the rows of the tools change.
    const observer = new ResizeObserver(() => setFit({ level: 0 }));
    observer.observe(ref.current as HTMLElement);

    return () => observer.disconnect();
    // Another model or effort has a longer or shorter name.
  }, [settings]);

  return [ref, isWeb ? fit.level : small ? FIT.hideContextPercent : 0] as const;
};

interface ComposerBodyProps {
  /** The next message's delivery, which the submit handler reads. */
  steerRef: RefObject<boolean>;
  placeholder: string;
  settings: AgentThreadSettings;
  onSettingsChange?: (settings: AgentThreadSettings) => void;
  agents: readonly AgentThreadsAgent[];
  /** Whether Ctrl+Enter adds the message to the turn in progress. */
  canSteer: boolean;
  /** The send button's tooltip. */
  sendLabel: string;
  /** Where the message goes, for its completions. */
  destination: Pick<
    AgentThreadsCompletionRequest,
    "agent" | "projectId" | "thread"
  >;
}

const ComposerBody = ({
  steerRef,
  placeholder,
  settings,
  onSettingsChange,
  agents,
  canSteer,
  sendLabel,
  destination
}: ComposerBodyProps) => {
  const { isWaiting, onTranscribe, submit } = usePromptInput();
  const { props, run } = useAgentThreads();
  const { onKeepWarm, onCompact, onHandoff } = props;
  const { thread } = destination;
  const [toolsRef, fit] = useFooterFit(settings);
  const spacing = fit >= FIT.dropSpacing ? 0 : "xl";
  const submitLabel = isWaiting ? "Stop" : sendLabel;
  const steer = async () => {
    steerRef.current = true;
    try {
      await submit();
    } catch {
      // Shown above the composer, which keeps the message.
    } finally {
      steerRef.current = false;
    }
  };

  return (
    <>
      <PromptInput.Header />
      <CompletionTextarea
        destination={destination}
        placeholder={placeholder}
        {...({
          onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => {
            if (
              canSteer &&
              event.key === "Enter" &&
              (event.metaKey || event.ctrlKey) &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              void steer();
            }
          }
        } as object)}
      />
      {/* While it is measured, and on native, the tools can wrap beside the
          buttons, which stay on their last row. */}
      <PromptInput.Footer alignItems="flex-end">
        <PromptInput.Tools
          ref={toolsRef}
          flex={1}
          {...(fit >= FIT.truncate && { flexWrap: "nowrap", gap: 0 })}>
          {/* The spacing that changes with the fit is never on a button, which
              would animate it: the footer is measured right after a change. */}
          <View marginRight={spacing}>
            <PromptInput.AddAttachments />
          </View>
          <SettingsMenus
            settings={settings}
            onChange={onSettingsChange}
            agents={agents}
            hideAgentIcon={fit >= FIT.hideAgentIcon}
            hideModeText={fit >= FIT.hideModeText}
            combineEffort={fit >= FIT.combineEffort}
            truncate={fit >= FIT.truncate}
          />
        </PromptInput.Tools>
        <View
          flexDirection="row"
          alignItems="center"
          gap={fit >= FIT.truncate ? "md" : "xl"}
          flexShrink={0}>
          {thread?.cache ? (
            <CacheStatus
              {...thread.cache}
              cost={thread.context?.cost}
              processing={thread.status === "working"}
              onKeepWarm={
                onKeepWarm
                  ? () => void run(() => onKeepWarm(thread))
                  : undefined
              }
              onCompact={
                onCompact ? () => void run(() => onCompact(thread)) : undefined
              }
              onHandoff={
                onHandoff ? () => void run(() => onHandoff(thread)) : undefined
              }
              paddingHorizontal={FOOTER_PADDING}
              hideLabel={fit >= FIT.hideContextPercent}
            />
          ) : null}
          {thread?.context ? (
            <Context {...thread.context}>
              <Context.Trigger
                paddingHorizontal={FOOTER_PADDING}
                hidePercent={fit >= FIT.hideContextPercent}
              />
              <Context.Content />
            </Context>
          ) : null}
          {isWeb && onTranscribe ? (
            <View marginRight={spacing}>
              <PromptInput.Microphone />
            </View>
          ) : null}
          <PromptInput.Submit tooltip={submitLabel} aria-label={submitLabel} />
        </View>
      </PromptInput.Footer>
    </>
  );
};

/** The message box, with the agent's settings. */
export const Composer = ({
  label,
  placeholder,
  value,
  onValueChange,
  onSend,
  settings,
  onSettingsChange,
  agents,
  projectId,
  thread,
  files,
  onFilesRestored,
  header,
  onStop,
  canSteer = false,
  sendLabel = "Send"
}: {
  label: string;
  placeholder: string;
  value: string;
  onValueChange: (value: string) => void;
  /** Resolves to whether it was sent. */
  onSend: (message: PromptInputMessage, steer: boolean) => Promise<boolean>;
  settings: AgentThreadSettings;
  onSettingsChange?: (settings: AgentThreadSettings) => void;
  agents: readonly AgentThreadsAgent[];
  projectId?: string;
  thread?: AgentThread;
  /** Files to attach, once. */
  files?: PromptInputFile[];
  onFilesRestored?: () => void;
  /** A row above the text box. */
  header?: ReactNode;
  /**
   * Stops the turn in progress. While set, the send button does so until
   * something is typed.
   */
  onStop?: () => void;
  canSteer?: boolean;
  sendLabel?: string;
}) => {
  const { onTranscribe } = useAgentThreads().props;
  const steerRef = useRef(false);

  return (
    <PromptInput
      aria-label={label}
      value={value}
      onValueChange={onValueChange}
      onTranscribe={onTranscribe}
      status={onStop ? "streaming" : "ready"}
      onStop={onStop}
      canQueue={true}
      onSubmit={async message => {
        if (!(await onSend(message, steerRef.current))) {
          // A rejected submit keeps the message in the text box.
          throw new Error("The message was not sent");
        }
      }}>
      {header}
      <RestoredFiles files={files} onRestored={onFilesRestored} />
      <ComposerBody
        destination={{ agent: settings.agent, projectId, thread }}
        steerRef={steerRef}
        placeholder={placeholder}
        canSteer={canSteer}
        sendLabel={sendLabel}
        settings={settings}
        onSettingsChange={onSettingsChange}
        agents={agents}
      />
    </PromptInput>
  );
};

/** A message's text while it is edited in its place: queued, or sent. */
export const MessageEditor = ({
  label,
  files,
  text,
  onTextChange,
  onSave,
  onClose
}: {
  /** The text box's accessible name. */
  label: string;
  /** Its attached files, which let it be saved without text. */
  files?: PromptInputFile[];
  text: string;
  onTextChange: (text: string) => void;
  /** Resolves to whether it was saved. */
  onSave: () => Promise<boolean>;
  onClose: () => void;
}) => {
  const [saving, setSaving] = useState(false);
  const canSave = !saving && (text.trim() !== "" || Boolean(files?.length));
  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    const saved = await onSave();
    setSaving(false);
    if (saved) onClose();
  };
  const rootRef = useRef<TamaguiElement>(null);
  const keyboardOverlap = useKeyboardOverlap(rootRef);

  return (
    <View
      ref={rootRef}
      width="100%"
      minWidth={0}
      gap="lg"
      paddingVertical="md"
      // Keeps the editor above the keyboard, which opens over it.
      {...(keyboardOverlap > 0 ? { marginBottom: keyboardOverlap } : {})}>
      <View
        flexDirection="row"
        borderWidth={1}
        borderColor="hairline focus-within:primary"
        borderRadius="md"
        backgroundColor="canvas">
        <InputValue
          render="textarea"
          aria-label={label}
          // eslint-disable-next-line jsx-a11y/no-autofocus -- It replaces the Edit button that was just pressed.
          autoFocus={true}
          paddingVertical="lg"
          maxHeight={160}
          value={text}
          onChange={(event: CustomEvent<string>) => onTextChange(event.detail)}
          style={{ fieldSizing: "content", resize: "none" } as object}
          {...({
            onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === "Escape") {
                event.preventDefault();
                onClose();
              } else if (isWeb && event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void save();
              }
            }
          } as object)}
        />
      </View>
      <View flexDirection="row" justifyContent="flex-end" gap="lg">
        <Button variant="quaternary" size="sm" flexGrow={0} onPress={onClose}>
          <Button.Text>Cancel</Button.Text>
        </Button>
        <Button
          variant="primary"
          size="sm"
          flexGrow={0}
          disabled={!canSave}
          onPress={() => void save()}>
          <Button.Text>Save</Button.Text>
        </Button>
      </View>
    </View>
  );
};

/** The messages that wait for the turn in progress to end, under the turns. */
export const QueuedMessages = ({ thread }: { thread: AgentThread }) => {
  const { props, run, addToDraft } = useAgentThreads();
  const { onQueuedSteer, onQueuedEdit, onQueuedRemove } = props;
  const [editing, setEditing] = useState<{
    message: AgentThreadQueuedMessage;
    text: string;
  }>();
  const { canSteer } = resolveAgent(props.agents, thread.settings.agent);
  const sent =
    editing !== undefined &&
    !thread.queue?.some(({ id }) => id === editing.message.id);
  useEffect(() => {
    if (!sent) return;
    // It left the queue while it was edited: the new text isn't lost.
    // eslint-disable-next-line react-hooks/set-state-in-effect, react/set-state-in-effect -- The app takes messages out of the queue, not this component.
    setEditing(undefined);
    if (editing.text.trim() !== editing.message.text.trim()) {
      addToDraft(thread.id, { text: editing.text });
    }
  }, [addToDraft, editing, sent, thread.id]);

  // A message that is added to the queue scrolls into view, as a new turn does.
  const groupRef = useRef<TamaguiElement>(null);
  const count = thread.queue?.length ?? 0;
  const countRef = useRef(count);
  useEffect(() => {
    if (isWeb && count > countRef.current) {
      (groupRef.current as HTMLElement | null)?.scrollIntoView({
        block: "end"
      });
    }
    countRef.current = count;
  }, [count]);

  const startEditing = (message: AgentThreadQueuedMessage) => {
    const start = () => setEditing({ message, text: message.text });
    if (isWeb || !Keyboard.isVisible()) {
      start();

      return;
    }
    // The editor makes room for the keyboard as it opens, so it has to close
    // first.
    const subscription = Keyboard.addListener("keyboardDidHide", () => {
      subscription.remove();
      start();
    });
    Keyboard.dismiss();
  };

  return thread.queue?.length ? (
    <View ref={groupRef} role="group" aria-label="Queued messages" gap="4xl">
      {thread.queue.map(message =>
        onQueuedEdit && message.id === editing?.message.id ? (
          <MessageEditor
            key={message.id}
            label="Queued message"
            files={message.files}
            text={editing.text}
            onTextChange={text => setEditing({ message, text })}
            onSave={() =>
              run(() => onQueuedEdit(thread, message, editing.text.trim()))
            }
            onClose={() => setEditing(undefined)}
          />
        ) : (
          <PromptMessage key={message.id} from="user">
            {/* As wide as the bubble, or the text under it if that is wider, so
                the text is centered under the bubble. */}
            <View alignItems="flex-end" gap="xl" maxWidth="80%" minWidth={0}>
              <Prompt
                text={
                  message.text ||
                  (message.files?.length ? "" : "Attached files")
                }
                files={message.files}
                maxWidth="100%"
              />
              {onQueuedSteer && canSteer && thread.status === "working" ? (
                <Trace.Button
                  alignSelf="center"
                  maxWidth="100%"
                  aria-label={`This message is queued. Click to steer it instead: ${message.text}`}
                  onPress={() =>
                    void run(() => onQueuedSteer(thread, message))
                  }>
                  <Trace.Line>
                    <Trace.Title
                      // Wraps on a phone, where it doesn't fit on one line.
                      numberOfLines={undefined}
                      textAlign="center"
                      color="subtle group-hover/trace:emphasis">
                      This message is queued. Click to steer it instead
                    </Trace.Title>
                  </Trace.Line>
                </Trace.Button>
              ) : (
                <BodyText size="xs" color="subtle" alignSelf="center">
                  This message is queued
                </BodyText>
              )}
            </View>
            <PromptMessage.Actions>
              {onQueuedEdit || onQueuedRemove ? (
                <PromptMessage.Action
                  tooltip="Edit"
                  label={`Edit: ${message.text}`}
                  onPress={() => {
                    if (onQueuedEdit) {
                      startEditing(message);

                      return;
                    }
                    void run(async () => {
                      await onQueuedRemove?.(thread, message);
                      addToDraft(thread.id, message);
                    });
                  }}>
                  <Edit />
                </PromptMessage.Action>
              ) : null}
              {onQueuedRemove ? (
                <PromptMessage.Action
                  tooltip="Remove"
                  label={`Remove: ${message.text}`}
                  onPress={() =>
                    void run(() => onQueuedRemove(thread, message))
                  }>
                  <Close />
                </PromptMessage.Action>
              ) : null}
            </PromptMessage.Actions>
          </PromptMessage>
        )
      )}
    </View>
  ) : null;
};

const getFileName = (path: string) => path.split(/[/\\]/).pop() ?? path;

/** How long the pointer rests on a file before its full path shows. */
const PATH_TOOLTIP_DELAY = { open: 300 };

/**
 * The files changed in the thread, in a tab on top of the message box. A file
 * opens its diff in the Changes panel.
 */
/** The files listed above the message box: none where there is no box. */
export const useChangedFiles = (thread: AgentThread) => {
  const { props } = useAgentThreads();
  const { onSend } = props;
  const device = getDevice(props, thread);

  return onSend && (!device || device.status === "online")
    ? getChangedFiles(thread)
    : [];
};

const ChangedFiles = ({
  thread,
  onOpenChanges
}: {
  thread: AgentThread;
  onOpenChanges: OpenChanges;
}) => {
  const files = useChangedFiles(thread);
  const media = useMedia();
  // A phone has little room for them above the keyboard.
  const small = media["max-md"] ?? false;
  const [choice, setChoice] = useState<boolean>();
  const open = choice ?? !small;

  return files.length > 0 ? (
    <View
      role="group"
      aria-label="Changed files"
      marginHorizontal="4xl"
      borderWidth={1}
      borderBottomWidth={0}
      borderColor="hairline"
      borderTopLeftRadius="container"
      borderTopRightRadius="container"
      backgroundColor="elevated">
      <View position="relative" justifyContent="center">
        {/* Fills the bar, under the Review button. */}
        <Trace.Button
          width="100%"
          minHeight={40}
          paddingHorizontal="3xl"
          borderRadius="container"
          aria-expanded={open}
          onPress={() => setChoice(!open)}>
          <Trace.Line>
            <Trace.Icon>{open ? <ChevronDown /> : <ChevronRight />}</Trace.Icon>
            <Trace.Title>
              {files.length === 1 ? "1 File" : `${files.length} Files`}
            </Trace.Title>
          </Trace.Line>
        </Trace.Button>
        <Button
          variant="ghost"
          size="sm"
          flexGrow={0}
          position="absolute"
          right="lg"
          aria-label="Review changes"
          // The branch, or without its changes, the latest turn.
          onPress={() => onOpenChanges()}>
          <Button.Text>Review</Button.Text>
        </Button>
      </View>
      <AnimatePresence>
        {open ? (
          <Appear key="files" paddingTop="0">
            <ScrollView size="lg" maxHeight={132}>
              <View
                gap="xs"
                paddingHorizontal="lg"
                paddingTop="xs"
                paddingBottom="lg">
                {files.map(({ change, turnId }) => {
                  const { path, additions, deletions } = change;
                  const name = getFileName(path);
                  // Two files can share a name, such as `index.ts`.
                  const shared = files.some(
                    other =>
                      other.change.path !== path &&
                      getFileName(other.change.path) === name
                  );

                  return (
                    <Tooltip
                      key={path}
                      delay={PATH_TOOLTIP_DELAY}
                      // A tap would leave it stuck open.
                      open={media.touchable ? false : undefined}
                      placement="top-start">
                      {/* The row doesn't expand anything. */}
                      <Tooltip.Trigger asChild={true} aria-expanded={undefined}>
                        <Trace.Button
                          paddingHorizontal="2xl"
                          paddingVertical="lg"
                          backgroundColor="transparent hover:elevated-hovered focus-visible:elevated-hovered"
                          aria-label={`${path}, ${additions} added, ${deletions} removed`}
                          onPress={() => onOpenChanges(turnId, path)}>
                          <Trace.Line>
                            <Trace.Icon>
                              <FileIcon fileName={path} brandColor={true} />
                            </Trace.Icon>
                            <Trace.Title color="emphasis group-hover/trace:primary">
                              {shared ? path : name}
                            </Trace.Title>
                            <ChangeCount
                              additions={additions}
                              deletions={deletions}
                            />
                          </Trace.Line>
                        </Trace.Button>
                      </Tooltip.Trigger>
                      <Tooltip.Content>
                        <View paddingVertical="md" paddingHorizontal="lg">
                          <BodyText size="sm">{path}</BodyText>
                        </View>
                      </Tooltip.Content>
                    </Tooltip>
                  );
                })}
              </View>
            </ScrollView>
          </Appear>
        ) : null}
      </AnimatePresence>
    </View>
  ) : null;
};

/** An open thread's message box. */
export const ThreadComposer = ({
  thread,
  value,
  onValueChange,
  files,
  onFilesRestored,
  onOpenChanges
}: {
  thread: AgentThread;
  value: string;
  onValueChange: (value: string) => void;
  /** Files that came back with a message, to attach once. */
  files?: PromptInputFile[];
  onFilesRestored: () => void;
  onOpenChanges: OpenChanges;
}) => {
  const { props, run } = useAgentThreads();
  const { onSend, onStop, onSettingsChange, agents } = props;
  const agent = resolveAgent(agents, thread.settings.agent);
  const working = thread.status === "working";
  const device = getDevice(props, thread);

  if (device && device.status !== "online") {
    return (
      <BodyText role="status" size="sm" color="subtle" textAlign="center">
        {device.status === "connecting"
          ? `Connecting to ${device.name}…`
          : `${device.name} is offline. Connect it to go on with this thread.`}
      </BodyText>
    );
  }
  if (!onSend) {
    // Without a message box to stop it from.
    return working && onStop ? (
      <ActionButton
        icon={<Square variant="bold" />}
        onAction={() => onStop(thread)}>
        Stop
      </ActionButton>
    ) : null;
  }

  return (
    // One item for the gap of the column it is in.
    <View flexShrink={isWeb ? 0 : 1} minHeight={0}>
      <ChangedFiles thread={thread} onOpenChanges={onOpenChanges} />
      <Composer
        // Each thread keeps its own attached files.
        key={thread.id}
        label={`Message ${agent.name}`}
        placeholder={working ? "Queue another message…" : "Ask for anything"}
        value={value}
        onValueChange={onValueChange}
        projectId={thread.projectId}
        thread={thread}
        files={files}
        onFilesRestored={onFilesRestored}
        settings={thread.settings}
        onSettingsChange={
          onSettingsChange
            ? settings => void run(() => onSettingsChange(thread, settings))
            : undefined
        }
        // A thread stays with the agent that knows its history.
        agents={agent.agent ? [agent.agent] : []}
        onStop={
          working && onStop ? () => void run(() => onStop(thread)) : undefined
        }
        canSteer={working && agent.canSteer}
        sendLabel={working ? "Queue" : "Send"}
        onSend={(message, steer) => {
          const delivery: AgentThreadDelivery = !working
            ? "start"
            : steer
              ? "steer"
              : "queue";

          return run(() => onSend(thread, message, delivery));
        }}
      />
    </View>
  );
};

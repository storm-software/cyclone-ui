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
import { Close, Edit, Square } from "@cyclone-ui/icons";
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
import { Trace } from "@cyclone-ui/trace";
import type { TamaguiElement } from "@tamagui/core";
import { isWeb, View } from "@tamagui/core";
import type { KeyboardEvent, ReactNode, RefObject } from "react";
import { useEffect, useRef, useState } from "react";
import { Keyboard } from "react-native";
import { CompletionTextarea } from "./CompletionTextarea";
import {
  ActionButton,
  Prompt,
  resolveAgent,
  SettingsMenus,
  useAgentThreads
} from "./parts";
import type {
  AgentThread,
  AgentThreadDelivery,
  AgentThreadQueuedMessage,
  AgentThreadsAgent,
  AgentThreadsCompletionRequest,
  AgentThreadSettings
} from "./types";
import { toFile } from "./utils";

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

interface ComposerBodyProps {
  /** The next message's delivery, which the submit handler reads. */
  steerRef: RefObject<boolean>;
  placeholder: string;
  /** The menus in the footer. */
  tools: ReactNode;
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
  tools,
  canSteer,
  sendLabel,
  destination
}: ComposerBodyProps) => {
  const { isWaiting, submit } = usePromptInput();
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
      <PromptInput.Footer flexWrap="wrap">
        <PromptInput.Tools flexWrap="wrap" flexShrink={1}>
          <PromptInput.AddAttachments />
          {tools}
        </PromptInput.Tools>
        <View
          flexDirection="row"
          alignItems="center"
          gap="lg"
          marginLeft="auto">
          <PromptInput.Microphone />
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
        tools={
          <SettingsMenus
            settings={settings}
            onChange={onSettingsChange}
            agents={agents}
          />
        }
      />
    </PromptInput>
  );
};

/** A queued message's text while it is edited in its place. */
const QueuedMessageEditor = ({
  message,
  text,
  onTextChange,
  onSave,
  onClose
}: {
  message: AgentThreadQueuedMessage;
  text: string;
  onTextChange: (text: string) => void;
  /** Resolves to whether it was saved. */
  onSave: () => Promise<boolean>;
  onClose: () => void;
}) => {
  const [saving, setSaving] = useState(false);
  const canSave =
    !saving && (text.trim() !== "" || Boolean(message.files?.length));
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
          aria-label="Queued message"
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
          <QueuedMessageEditor
            key={message.id}
            message={message}
            text={editing.text}
            onTextChange={text => setEditing({ message, text })}
            onSave={() =>
              run(() => onQueuedEdit(thread, message, editing.text.trim()))
            }
            onClose={() => setEditing(undefined)}
          />
        ) : (
          <PromptMessage key={message.id} from="user">
            <Prompt
              text={
                message.text || (message.files?.length ? "" : "Attached files")
              }
              files={message.files}
            />
            <View
              flexDirection="row"
              alignItems="center"
              justifyContent="space-between"
              gap="lg"
              width="100%">
              {onQueuedSteer && canSteer && thread.status === "working" ? (
                <Trace.Button
                  flexShrink={1}
                  aria-label={`This message is queued. Click to steer it instead: ${message.text}`}
                  onPress={() =>
                    void run(() => onQueuedSteer(thread, message))
                  }>
                  <Trace.Line>
                    <Trace.Title
                      // Wraps on a phone, where it doesn't fit on one line.
                      numberOfLines={undefined}
                      color="subtle group-hover/trace:emphasis">
                      This message is queued. Click to steer it instead
                    </Trace.Title>
                  </Trace.Line>
                </Trace.Button>
              ) : (
                <BodyText size="xs" color="subtle">
                  This message is queued
                </BodyText>
              )}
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
            </View>
          </PromptMessage>
        )
      )}
    </View>
  ) : null;
};

/** An open thread's message box. */
export const ThreadComposer = ({
  thread,
  value,
  onValueChange,
  files,
  onFilesRestored
}: {
  thread: AgentThread;
  value: string;
  onValueChange: (value: string) => void;
  /** Files that came back with a message, to attach once. */
  files?: PromptInputFile[];
  onFilesRestored: () => void;
}) => {
  const { props, run } = useAgentThreads();
  const { onSend, onStop, onSettingsChange, agents, projects, devices } = props;
  const agent = resolveAgent(agents, thread.settings.agent);
  const working = thread.status === "working";
  const project = projects?.find(item => item.id === thread.projectId);
  const device = devices?.find(item => item.id === project?.deviceId);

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
  );
};

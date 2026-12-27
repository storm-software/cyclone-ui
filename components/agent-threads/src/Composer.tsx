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
import { Close, Edit, List, Send, Square } from "@cyclone-ui/icons";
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
import { Queue } from "@cyclone-ui/queue";
import type { TamaguiElement } from "@tamagui/core";
import { isWeb, View } from "@tamagui/core";
import type { KeyboardEvent, ReactNode, RefObject } from "react";
import { useEffect, useRef, useState } from "react";
import { Keyboard } from "react-native";
import { CompletionTextarea } from "./CompletionTextarea";
import {
  ActionButton,
  FOOTER_PADDING,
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
  /** The buttons before the send button. */
  actions?: ReactNode;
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
  actions,
  canSteer,
  sendLabel,
  destination
}: ComposerBodyProps) => {
  const { canSend, submit } = usePromptInput();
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
          {actions}
          {canSteer ? (
            <Button
              variant="quaternary"
              size="sm"
              flexGrow={0}
              paddingHorizontal={FOOTER_PADDING}
              disabled={!canSend}
              tooltip="Add to the current turn (Ctrl+Enter)"
              onPress={() => void steer()}>
              <Button.Text>Steer</Button.Text>
            </Button>
          ) : null}
          <PromptInput.Microphone />
          <PromptInput.Submit tooltip={sendLabel} aria-label={sendLabel} />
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
  actions,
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
  actions?: ReactNode;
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
        actions={actions}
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
      flex={1}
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

/** The messages that wait for the turn in progress to end. */
const QueuedMessages = ({ thread }: { thread: AgentThread }) => {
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
    <View role="group" aria-label="Queued messages" paddingHorizontal="xl">
      <Queue>
        <Queue.Section>
          <Queue.SectionTrigger>
            <Queue.SectionLabel
              count={thread.queue.length}
              label="queued"
              icon={<List />}
            />
          </Queue.SectionTrigger>
          <Queue.SectionContent>
            <Queue.List>
              {thread.queue.map(message =>
                onQueuedEdit && message.id === editing?.message.id ? (
                  <Queue.Item key={message.id} width="100%">
                    <QueuedMessageEditor
                      message={message}
                      text={editing.text}
                      onTextChange={text => setEditing({ message, text })}
                      onSave={() =>
                        run(() =>
                          onQueuedEdit(thread, message, editing.text.trim())
                        )
                      }
                      onClose={() => setEditing(undefined)}
                    />
                  </Queue.Item>
                ) : (
                  <Queue.Item key={message.id} width="100%">
                    <Queue.ItemIndicator />
                    <Queue.ItemContent flexGrow={1}>
                      {message.text || "Attached files"}
                    </Queue.ItemContent>
                    <Queue.ItemActions>
                      {onQueuedSteer &&
                      canSteer &&
                      thread.status === "working" ? (
                        <Queue.ItemAction
                          tooltip="Steer now"
                          aria-label={`Steer now: ${message.text}`}
                          onPress={() =>
                            void run(() => onQueuedSteer(thread, message))
                          }>
                          <Send />
                        </Queue.ItemAction>
                      ) : null}
                      {onQueuedEdit || onQueuedRemove ? (
                        <Queue.ItemAction
                          tooltip="Edit"
                          aria-label={`Edit: ${message.text}`}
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
                        </Queue.ItemAction>
                      ) : null}
                      {onQueuedRemove ? (
                        <Queue.ItemAction
                          tooltip="Remove"
                          aria-label={`Remove: ${message.text}`}
                          onPress={() =>
                            void run(() => onQueuedRemove(thread, message))
                          }>
                          <Close />
                        </Queue.ItemAction>
                      ) : null}
                    </Queue.ItemActions>
                  </Queue.Item>
                )
              )}
            </Queue.List>
          </Queue.SectionContent>
        </Queue.Section>
      </Queue>
    </View>
  ) : null;
};

/** An open thread's queue and message box. */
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
  const stop =
    working && onStop ? (
      <ActionButton
        icon={<Square variant="bold" />}
        paddingHorizontal={FOOTER_PADDING}
        onAction={() => onStop(thread)}>
        Stop
      </ActionButton>
    ) : null;

  if (device && device.status !== "online") {
    return (
      <BodyText role="status" size="sm" color="subtle" textAlign="center">
        {device.status === "connecting"
          ? `Connecting to ${device.name}…`
          : `${device.name} is offline. Connect it to go on with this thread.`}
      </BodyText>
    );
  }
  if (!onSend) return stop;

  return (
    <>
      <QueuedMessages key={`${thread.id}:queue`} thread={thread} />
      <Composer
        // Each thread keeps its own attached files.
        key={thread.id}
        label={`Message ${agent.name}`}
        placeholder={
          working ? "Queue a message for the next turn" : "Ask for anything"
        }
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
        actions={stop}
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
    </>
  );
};

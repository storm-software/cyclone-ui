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
import type { PromptInputMessage } from "@cyclone-ui/prompt-input";
import { PromptInput, usePromptInput } from "@cyclone-ui/prompt-input";
import { Queue } from "@cyclone-ui/queue";
import { View } from "@tamagui/core";
import type { KeyboardEvent, ReactNode, RefObject } from "react";
import { useRef } from "react";
import {
  ActionButton,
  resolveAgent,
  SettingsMenus,
  useAgentThreads
} from "./parts";
import type {
  AgentThread,
  AgentThreadDelivery,
  AgentThreadsAgent,
  AgentThreadSettings
} from "./types";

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
}

const ComposerBody = ({
  steerRef,
  placeholder,
  tools,
  actions,
  canSteer,
  sendLabel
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
      <PromptInput.Textarea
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
      <ComposerBody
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

/** The messages that wait for the turn in progress to end. */
const QueuedMessages = ({ thread }: { thread: AgentThread }) => {
  const { props, run, addToDraft } = useAgentThreads();
  const { onQueuedSteer, onQueuedRemove } = props;
  const { canSteer } = resolveAgent(props.agents, thread.settings.agent);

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
              {thread.queue.map(message => (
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
                    {/* The composer can't take back files, so editing a
                        message with some would lose them. */}
                    {onQueuedRemove && !message.files?.length ? (
                      <Queue.ItemAction
                        tooltip="Edit"
                        aria-label={`Edit: ${message.text}`}
                        onPress={() =>
                          void run(async () => {
                            await onQueuedRemove(thread, message);
                            addToDraft(thread.id, message.text);
                          })
                        }>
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
              ))}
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
  onValueChange
}: {
  thread: AgentThread;
  value: string;
  onValueChange: (value: string) => void;
}) => {
  const { props, run } = useAgentThreads();
  const { onSend, onStop, onSettingsChange, agents, projects, devices } = props;
  const agent = resolveAgent(agents, thread.settings.agent);
  const working = thread.status === "working";
  const project = projects?.find(item => item.id === thread.projectId);
  const device = devices?.find(item => item.id === project?.deviceId);
  const stop =
    working && onStop ? (
      <ActionButton icon={<Square />} onAction={() => onStop(thread)}>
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
      <QueuedMessages thread={thread} />
      <Composer
        // Each thread keeps its own attached files.
        key={thread.id}
        label={`Message ${agent.name}`}
        placeholder={
          working ? "Queue a message for the next turn" : "Ask for anything"
        }
        value={value}
        onValueChange={onValueChange}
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

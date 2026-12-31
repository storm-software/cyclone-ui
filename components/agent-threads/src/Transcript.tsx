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
import { Chat } from "@cyclone-ui/chat";
import { Empty } from "@cyclone-ui/empty";
import {
  BackupRestore,
  Diff,
  ForkRight,
  Pencil,
  Update
} from "@cyclone-ui/icons";
import { SpinCube } from "@cyclone-ui/icons/vectors/SpinCube";
import { Modal } from "@cyclone-ui/modal";
import { PromptMessage } from "@cyclone-ui/prompt-message";
import { Trace } from "@cyclone-ui/trace";
import { isWeb, View } from "@tamagui/core";
import { useState } from "react";
import { MessageEditor, QueuedMessages } from "./Composer";
import {
  ActionButton,
  ChangeCount,
  Prompt,
  resolveAgent,
  ThemedIcon,
  THREAD_WIDTH,
  useAgentThreads
} from "./parts";
import type { AgentThread, AgentThreadTurn } from "./types";
import {
  formatDuration,
  formatTime,
  getAssistantName,
  hasChanges
} from "./utils";

/** Asks whether to rewind only the chat, or the files too. */
const RewindDialog = ({
  thread,
  turn,
  onClose
}: {
  thread: AgentThread;
  turn?: AgentThreadTurn;
  onClose: () => void;
}) => {
  const { props, addToDraft } = useAgentThreads();
  const rewind = async (files: boolean) => {
    if (!turn) return;
    // Closed first, so an error shows in the thread.
    onClose();
    await props.onRewind?.(thread, turn, { files });
    addToDraft(thread.id, { text: turn.prompt, files: turn.files });
  };

  return (
    <Modal open={Boolean(turn)} onOpenChange={open => !open && onClose()}>
      <Modal.Frame maxWidth={520}>
        <Modal.Content>
          <Modal.Header closable={true}>
            <Modal.Title>Rewind to before this message?</Modal.Title>
            <Modal.Description>
              This removes the message and everything after it, and puts it back
              in the composer. Rewinding the files also undoes every change made
              since, including yours.
            </Modal.Description>
          </Modal.Header>
        </Modal.Content>
        <Modal.Footer>
          <Modal.Footer.Actions.Secondary>
            <Button variant="quaternary" size="sm" onPress={onClose}>
              <Button.Text>Cancel</Button.Text>
            </Button>
          </Modal.Footer.Actions.Secondary>
          <Modal.Footer.Actions.Primary>
            <ActionButton onAction={() => rewind(false)}>
              Rewind chat
            </ActionButton>
            <ActionButton
              variant="primary"
              theme="danger"
              onAction={() => rewind(true)}>
              Rewind chat and files
            </ActionButton>
          </Modal.Footer.Actions.Primary>
        </Modal.Footer>
      </Modal.Frame>
    </Modal>
  );
};

// A message's actions show while it is hovered or has the keyboard focus, and
// always on touch screens. They keep their space, so nothing moves.
const HOVER_ACTIONS = {
  transition: "200ms",
  opacity: isWeb
    ? "0 group-hover/message:1 group-focus-within/message:1 touchable:1"
    : 1
} as const;

/** Who answered a turn, and when: "Claude · 3:42 PM", after the agent's icon. */
const Byline = ({
  thread,
  turn
}: {
  thread: AgentThread;
  turn: AgentThreadTurn;
}) => {
  const { props, now } = useAgentThreads();
  const settings = turn.settings ?? thread.settings;
  const { agent, name, icon } = resolveAgent(props.agents, settings.agent);
  const model = agent?.models.find(({ id }) => id === settings.model);
  // When the reply was done, or for one in progress, when it was asked for.
  const date = new Date(new Date(turn.sentAt).getTime() + (turn.duration ?? 0));

  return (
    <PromptMessage.Header gap="lg">
      <ThemedIcon size={18} color="ink">
        {icon}
      </ThemedIcon>
      <BodyText size="xs" color="emphasis" fontWeight="600" numberOfLines={1}>
        {getAssistantName(settings, model?.name) ?? name}
      </BodyText>
      <BodyText size="xs" color="subtle" aria-hidden={true}>
        ·
      </BodyText>
      <BodyText
        render="time"
        size="xs"
        color="subtle"
        fontVariant={["tabular-nums"]}
        flexShrink={0}
        {...({ dateTime: date.toISOString() } as object)}>
        {formatTime(date, now)}
      </BodyText>
    </PromptMessage.Header>
  );
};

/** The agent's work: all of it while it goes on, then under "Worked for 20s". */
const Activity = ({
  turn,
  working
}: {
  turn: AgentThreadTurn;
  working: boolean;
}) =>
  turn.activity == null ? null : working ? (
    <Trace>{turn.activity}</Trace>
  ) : (
    <Trace>
      <Trace.Collapsible>
        <Trace.Collapsible.Trigger>
          <Trace.Line>
            <Trace.Title>
              {turn.duration === undefined
                ? "Worked"
                : `Worked for ${formatDuration(turn.duration)}`}
            </Trace.Title>
          </Trace.Line>
        </Trace.Collapsible.Trigger>
        <Trace.Collapsible.Content>
          <Trace>{turn.activity}</Trace>
        </Trace.Collapsible.Content>
      </Trace.Collapsible>
    </Trace>
  );

/** Shows that the agent is at work, under what it has done so far. */
const Thinking = () => (
  <Trace.Line status="running">
    <Trace.Icon color="primary">
      <SpinCube />
    </Trace.Icon>
    <Trace.Title size="sm">Thinking...</Trace.Title>
  </Trace.Line>
);

/** The thread's turns: each message, the agent's work, its reply and changes. */
export const Transcript = ({
  thread,
  onOpenChanges
}: {
  thread: AgentThread;
  /** Opens the Changes panel at a turn. */
  onOpenChanges: (turn: string) => void;
}) => {
  const { props, run, open } = useAgentThreads();
  const { onRewind, onFork, onRetry, onEdit, onFeedback } = props;
  const [rewinding, setRewinding] = useState<AgentThreadTurn>();
  const [editing, setEditing] = useState<{ turn: string; text: string }>();
  const working = thread.status === "working";
  // The latest finished reply, whose actions always show.
  const lastResponse = thread.turns.findLastIndex(
    (turn, index) =>
      turn.response != null && !(working && index === thread.turns.length - 1)
  );

  return (
    <Chat minHeight={isWeb ? 120 : 0}>
      {thread.turns.length === 0 && !thread.queue?.length ? (
        <Chat.EmptyState>
          <Empty.Header>
            <Empty.Title>{thread.title}</Empty.Title>
            <Empty.Description>
              Send a message to start the agent.
            </Empty.Description>
          </Empty.Header>
        </Chat.EmptyState>
      ) : (
        <Chat.Content
          key={thread.id}
          width="100%"
          maxWidth={THREAD_WIDTH}
          alignSelf="center"
          gap="6xl">
          {thread.turns.map((turn, index) => {
            const last = index === thread.turns.length - 1;
            const running = working && last;
            const copyText =
              turn.responseText ??
              (typeof turn.response === "string" ? turn.response : undefined);
            const additions = turn.changes?.reduce(
              (sum, change) => sum + change.additions,
              0
            );
            const deletions = turn.changes?.reduce(
              (sum, change) => sum + change.deletions,
              0
            );

            return (
              <Chat.Item key={turn.id} scrollAnchor={true} gap="4xl">
                {onEdit && editing?.turn === turn.id ? (
                  <MessageEditor
                    label="Edit message"
                    files={turn.files}
                    text={editing.text}
                    onTextChange={text => setEditing({ turn: turn.id, text })}
                    onSave={() =>
                      run(() => onEdit(thread, turn, editing.text.trim()))
                    }
                    onClose={() => setEditing(undefined)}
                  />
                ) : (
                  <PromptMessage from="user" group="message">
                    <Prompt text={turn.prompt} files={turn.files} />
                    <PromptMessage.Actions {...HOVER_ACTIONS}>
                      <PromptMessage.Copy value={turn.prompt} />
                      {/* The files change under the agent while it works. */}
                      {onEdit && !working ? (
                        <PromptMessage.Action
                          label="Edit"
                          onPress={() =>
                            setEditing({ turn: turn.id, text: turn.prompt })
                          }>
                          <Pencil />
                        </PromptMessage.Action>
                      ) : null}
                      {onRetry && !working ? (
                        <PromptMessage.Action
                          label="Retry"
                          onPress={() => void run(() => onRetry(thread, turn))}>
                          <Update />
                        </PromptMessage.Action>
                      ) : null}
                      {onRewind && !working ? (
                        <PromptMessage.Action
                          label="Rewind to here"
                          onPress={() => setRewinding(turn)}>
                          <BackupRestore />
                        </PromptMessage.Action>
                      ) : null}
                    </PromptMessage.Actions>
                  </PromptMessage>
                )}
                {/* Hovering any part of the agent's turn shows its actions. */}
                <View group="message" gap="4xl" alignItems="stretch">
                  {running ||
                  turn.activity != null ||
                  turn.response != null ||
                  hasChanges(turn) ? (
                    <Byline thread={thread} turn={turn} />
                  ) : null}
                  <Activity turn={turn} working={running} />
                  {turn.response == null ? null : (
                    <PromptMessage>
                      <PromptMessage.Content>
                        {turn.response}
                      </PromptMessage.Content>
                      {running ||
                      !(copyText || onFeedback || onRetry || onFork) ? null : (
                        <PromptMessage.Actions
                          {...(index !== lastResponse && HOVER_ACTIONS)}>
                          {copyText ? (
                            <PromptMessage.Copy value={copyText} />
                          ) : null}
                          {onFeedback ? (
                            <PromptMessage.Feedback
                              value={turn.feedback}
                              onValueChange={feedback =>
                                void run(() =>
                                  onFeedback(thread, turn, feedback)
                                )
                              }
                            />
                          ) : null}
                          {onRetry && !working ? (
                            <PromptMessage.Action
                              label="Retry"
                              onPress={() =>
                                void run(() => onRetry(thread, turn))
                              }>
                              <Update />
                            </PromptMessage.Action>
                          ) : null}
                          {onFork ? (
                            <PromptMessage.Action
                              label="Fork from here"
                              onPress={() =>
                                void run(async () => {
                                  const id = await onFork(thread, turn);
                                  if (id) open(id);
                                })
                              }>
                              <ForkRight variant="bold" />
                            </PromptMessage.Action>
                          ) : null}
                        </PromptMessage.Actions>
                      )}
                    </PromptMessage>
                  )}
                  {hasChanges(turn) ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      flexGrow={0}
                      alignSelf="flex-start"
                      onPress={() => onOpenChanges(turn.id)}>
                      <Button.Icon>
                        <Diff />
                      </Button.Icon>
                      <Button.Text>
                        {!turn.changes
                          ? "Files changed"
                          : turn.changes.length === 1
                            ? "1 file changed"
                            : `${turn.changes.length} files changed`}
                      </Button.Text>
                      {turn.changes ? (
                        <ChangeCount
                          additions={additions ?? 0}
                          deletions={deletions ?? 0}
                        />
                      ) : null}
                    </Button>
                  ) : null}
                  {running ? <Thinking /> : null}
                </View>
              </Chat.Item>
            );
          })}
          {thread.status === "failed" ? (
            <BodyText role="status" size="sm" theme="danger" color="primary">
              The last turn failed. Send a message to try again.
            </BodyText>
          ) : null}
          <QueuedMessages thread={thread} />
        </Chat.Content>
      )}
      <Chat.ScrollButton />
      <RewindDialog
        thread={thread}
        turn={rewinding}
        onClose={() => setRewinding(undefined)}
      />
    </Chat>
  );
};

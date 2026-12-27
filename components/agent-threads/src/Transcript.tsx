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

import { Attachment } from "@cyclone-ui/attachment";
import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { Chat } from "@cyclone-ui/chat";
import { Empty } from "@cyclone-ui/empty";
import { BackupRestore, Diff, ForkRight } from "@cyclone-ui/icons";
import { Modal } from "@cyclone-ui/modal";
import { PromptMessage } from "@cyclone-ui/prompt-message";
import { Trace } from "@cyclone-ui/trace";
import { isWeb, View } from "@tamagui/core";
import { useState } from "react";
import {
  ActionButton,
  ChangeCount,
  THREAD_WIDTH,
  useAgentThreads
} from "./parts";
import type { AgentThread, AgentThreadTurn } from "./types";
import { formatDuration, hasChanges } from "./utils";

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

/** The agent's work: open while it goes on, then under "Worked for 20s". */
const Activity = ({
  turn,
  working
}: {
  turn: AgentThreadTurn;
  working: boolean;
}) =>
  turn.activity == null ? (
    working ? (
      <Trace.Line status="running">
        <Trace.Title>Working</Trace.Title>
      </Trace.Line>
    ) : null
  ) : (
    <Trace>
      <Trace.Collapsible
        // Folds once the turn ends.
        key={working ? "working" : "done"}
        defaultOpen={working}>
        <Trace.Collapsible.Trigger>
          <Trace.Line status={working ? "running" : undefined}>
            <Trace.Title>
              {working
                ? "Working"
                : turn.duration === undefined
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
  const { onRewind, onFork } = props;
  const [rewinding, setRewinding] = useState<AgentThreadTurn>();
  const working = thread.status === "working";

  return (
    <Chat minHeight={isWeb ? 120 : 0}>
      {thread.turns.length === 0 ? (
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
                <PromptMessage from="user">
                  {turn.files?.length ? (
                    <View flexDirection="row" flexWrap="wrap" gap="lg">
                      {turn.files.map(file => (
                        <Attachment
                          key={file.url}
                          uri={file.url}
                          name={file.filename ?? "Attachment"}
                          mimeType={file.mediaType}
                          unsafe={file.unsafe}
                        />
                      ))}
                    </View>
                  ) : null}
                  <PromptMessage.Content>{turn.prompt}</PromptMessage.Content>
                  <PromptMessage.Actions>
                    <PromptMessage.Copy value={turn.prompt} />
                    {/* The files change under the agent while it works. */}
                    {onRewind && !working ? (
                      <PromptMessage.Action
                        label="Rewind to here"
                        onPress={() => setRewinding(turn)}>
                        <BackupRestore />
                      </PromptMessage.Action>
                    ) : null}
                  </PromptMessage.Actions>
                </PromptMessage>
                <Activity turn={turn} working={running} />
                {turn.response == null ? null : (
                  <PromptMessage>
                    <PromptMessage.Content>
                      {turn.response}
                    </PromptMessage.Content>
                    {running || !(copyText || onFork) ? null : (
                      <PromptMessage.Actions>
                        {copyText ? (
                          <PromptMessage.Copy value={copyText} />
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
                            <ForkRight />
                          </PromptMessage.Action>
                        ) : null}
                      </PromptMessage.Actions>
                    )}
                  </PromptMessage>
                )}
                {hasChanges(turn) ? (
                  <Button
                    variant="quaternary"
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
              </Chat.Item>
            );
          })}
          {thread.status === "failed" ? (
            <BodyText role="status" size="sm" theme="danger" color="primary">
              The last turn failed. Send a message to try again.
            </BodyText>
          ) : null}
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

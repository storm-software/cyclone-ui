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
import { ActionButtons, Button } from "@cyclone-ui/button";
import {
  CodeBlock,
  CodeElement,
  CodeSpan,
  getTokenStyle,
  Pre,
  useCodeTokens
} from "@cyclone-ui/code-block";
import { ArrowUp, Close, Git } from "@cyclone-ui/icons";
import { ModelSelector } from "@cyclone-ui/model-selector";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { TextArea } from "@cyclone-ui/text-area";
import { Trace } from "@cyclone-ui/trace";
import type { TamaguiElement } from "@tamagui/core";
import { isWeb, useEvent, View } from "@tamagui/core";
import type { RefObject } from "react";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  ActionButton,
  ChangeCount,
  IconButton,
  PaneHeader,
  PaneTitle,
  useAgentThreads
} from "./parts";
import type {
  AgentThread,
  AgentThreadFileChange,
  AgentThreadTurn
} from "./types";
import { hasChanges, parsePatch } from "./utils";

const SIGNS = { hunk: " ", add: "+", remove: "-", context: " " } as const;

const LINE_CLASSES = {
  hunk: undefined,
  add: "diff add",
  remove: "diff remove",
  context: undefined
} as const;

/** A file's changed lines, highlighted, with their numbers. */
const Patch = ({ path, patch }: { path: string; patch: string }) => {
  const lines = useMemo(() => parsePatch(patch), [patch]);
  const tokens = useCodeTokens(
    lines.map(line => (line.type === "hunk" ? "" : line.text)).join("\n"),
    path.split(".").pop()
  );
  const width = String(
    Math.max(0, ...lines.map(line => line.number ?? 0))
  ).length;

  return (
    <CodeBlock
      margin={0}
      allowCopy={false}
      viewportProps={{ "aria-label": `Changes to ${path}`, tabIndex: 0 }}>
      <Pre>
        <CodeElement>
          {lines.map((line, index) => (
            // Lines are positional and never reorder.
            // eslint-disable-next-line react/no-array-index-key
            <Fragment key={index}>
              {index > 0 ? "\n" : null}
              <CodeSpan data-line="" className={LINE_CLASSES[line.type]}>
                {line.type === "hunk" ? (
                  <CodeSpan style={{ opacity: 0.6 }}>{line.text}</CodeSpan>
                ) : (
                  <>
                    <CodeSpan style={{ opacity: 0.6 }}>
                      {`${String(line.number).padStart(width)} ${SIGNS[line.type]} `}
                    </CodeSpan>
                    {tokens[index]?.map((token, tokenIndex) => (
                      // eslint-disable-next-line react/no-array-index-key
                      <CodeSpan key={tokenIndex} style={getTokenStyle(token)}>
                        {token.content}
                      </CodeSpan>
                    ))}
                  </>
                )}
              </CodeSpan>
            </Fragment>
          ))}
        </CodeElement>
      </Pre>
    </CodeBlock>
  );
};

const STATUS_LABELS = {
  added: "New",
  modified: undefined,
  deleted: "Deleted",
  renamed: "Renamed"
} as const;

/** A file to show in the panel. */
export interface ChangesTarget {
  path: string;
}

// The room above a file that is scrolled to.
const TARGET_GAP = 16;

// Longer diffs start folded, which keeps the panel quick.
const MAX_OPEN_LINES = 400;

const FileChange = ({
  change,
  target,
  scrollRef
}: {
  change: AgentThreadFileChange;
  /** Unfolds the file and scrolls to it, each time this is another object. */
  target?: ChangesTarget;
  scrollRef: RefObject<TamaguiElement | null>;
}) => {
  const { path, previousPath, status = "modified", patch } = change;
  const [open, setOpen] = useState(
    Boolean(target) || change.additions + change.deletions <= MAX_OPEN_LINES
  );
  const [lastTarget, setLastTarget] = useState(target);
  if (target !== lastTarget) {
    setLastTarget(target);
    if (target) setOpen(true);
  }
  const ref = useRef<TamaguiElement>(null);
  useEffect(() => {
    // ponytail: native only opens the panel; measure the file to scroll there.
    if (!isWeb || !target) return;
    const scroller = scrollRef.current as HTMLElement | null;
    const file = ref.current as HTMLElement | null;
    // Not `scrollIntoView`, which would scroll the page too.
    if (scroller && file) {
      scroller.scrollTop +=
        file.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top -
        TARGET_GAP;
    }
  }, [scrollRef, target]);
  const line = (
    <Trace.Line>
      <Trace.Title color="primary">{path}</Trace.Title>
      {STATUS_LABELS[status] ? (
        <Trace.Description>
          {previousPath ? `From ${previousPath}` : STATUS_LABELS[status]}
        </Trace.Description>
      ) : null}
      <ChangeCount additions={change.additions} deletions={change.deletions} />
    </Trace.Line>
  );

  return (
    <View ref={ref} minWidth={0}>
      {patch ? (
        <Trace.Collapsible open={open} onOpenChange={setOpen}>
          <Trace.Collapsible.Trigger>{line}</Trace.Collapsible.Trigger>
          <Trace.Collapsible.Content>
            {open ? <Patch path={path} patch={patch} /> : null}
          </Trace.Collapsible.Content>
        </Trace.Collapsible>
      ) : (
        line
      )}
    </View>
  );
};

/** Commit, push and pull request. */
const GitActions = ({ thread }: { thread: AgentThread }) => {
  const { onCommit, onPush, onCreatePullRequest } = useAgentThreads().props;
  const { git } = thread;
  const [message, setMessage] = useState("");

  if (!git || !(onCommit || onPush || onCreatePullRequest)) return null;

  const { pullRequest } = git;
  // The agent may still be changing the files.
  const working = thread.status === "working";

  return (
    <View
      gap="xl"
      padding="3xl"
      flexShrink={0}
      backgroundColor="elevated"
      borderTopWidth={1}
      borderTopColor="hairline">
      {onCommit && git.uncommitted ? (
        <TextArea
          size="sm"
          aria-label="Commit message"
          placeholder="Commit message"
          value={message}
          onChange={(event: CustomEvent<string>) => setMessage(event.detail)}
        />
      ) : null}
      <ActionButtons gap="xl">
        <ActionButtons.Secondary>
          {onPush ? (
            <ActionButton
              icon={<ArrowUp />}
              disabled={!git.unpushed}
              onAction={() => onPush(thread)}>
              {git.unpushed ? `Push ${git.unpushed}` : "Pushed"}
            </ActionButton>
          ) : null}
          {pullRequest ? (
            <Button
              variant="quaternary"
              size="sm"
              render="a"
              role="link"
              href={pullRequest.url}
              aria-label={`Pull request #${pullRequest.number} (opens in a new tab)`}
              target="_blank"
              rel="noreferrer">
              <Button.Text>{`Pull request #${pullRequest.number}`}</Button.Text>
            </Button>
          ) : onCreatePullRequest ? (
            <ActionButton
              disabled={git.branch === git.base}
              onAction={() => onCreatePullRequest(thread)}>
              Create PR
            </ActionButton>
          ) : null}
        </ActionButtons.Secondary>
        <ActionButtons.Primary>
          {onCommit ? (
            <ActionButton
              variant={git.uncommitted ? "primary" : "quaternary"}
              icon={<Git />}
              disabled={working || !git.uncommitted || !message.trim()}
              onAction={async () => {
                await onCommit(thread, message.trim());
                setMessage("");
              }}>
              {git.uncommitted ? "Commit" : "Committed"}
            </ActionButton>
          ) : null}
        </ActionButtons.Primary>
      </ActionButtons>
    </View>
  );
};

/** Asks for a turn's changes, and stands in for them until they are there. */
const LoadChanges = ({
  thread,
  turn
}: {
  thread: AgentThread;
  turn: AgentThreadTurn;
}) => {
  const { props, run } = useAgentThreads();
  const [failed, setFailed] = useState(false);
  const load = useEvent(async () => {
    setFailed(false);
    setFailed(!(await run(() => props.onLoadChanges?.(thread, turn))));
  });
  useEffect(() => void load(), [load]);

  return failed ? (
    <Button
      variant="quaternary"
      size="sm"
      flexGrow={0}
      alignSelf="flex-start"
      onPress={() => void load()}>
      <Button.Text>Load the changes again</Button.Text>
    </Button>
  ) : (
    <BodyText role="status" size="sm" color="subtle">
      Loading the changes…
    </BodyText>
  );
};

// Not a turn's id.
const ALL_CHANGES = "\0all";

/** The diff of the branch, or of one turn, and what to do with it. */
export const Changes = ({
  thread,
  turnId,
  target,
  onTurnChange,
  onClose
}: {
  thread: AgentThread;
  /** The turn to show. The whole branch when missing. */
  turnId?: string;
  /** The file to scroll to. */
  target?: ChangesTarget;
  onTurnChange: (turn: string | undefined) => void;
  onClose: () => void;
}) => {
  const scrollRef = useRef<TamaguiElement>(null);
  // The open turn stays, also when its changes turn out to be none.
  const turns = thread.turns.filter(
    item => hasChanges(item) || (item.changes && item.id === turnId)
  );
  const all = thread.git?.changes;
  // Without the branch's changes, it opens at the latest turn.
  const turn =
    turns.find(item => item.id === turnId) ?? (all ? undefined : turns.at(-1));
  const changes = turn ? turn.changes : all;
  const { base } = thread.git ?? {};
  const allLabel = base ? `All changes vs ${base}` : "All changes";

  return (
    <>
      <PaneHeader>
        <PaneTitle>Changes</PaneTitle>
        <IconButton label="Close changes" onPress={onClose}>
          <Close />
        </IconButton>
      </PaneHeader>
      <View paddingHorizontal="xl" paddingTop="xl" alignItems="flex-start">
        {turns.length > 0 ? (
          <ModelSelector
            size="sm"
            value={turn?.id ?? ALL_CHANGES}
            onValueChange={value =>
              onTurnChange(value === ALL_CHANGES ? undefined : value)
            }>
            <ModelSelector.Trigger label="Show">
              {turn ? `Turn ${thread.turns.indexOf(turn) + 1}` : allLabel}
            </ModelSelector.Trigger>
            <ModelSelector.Content>
              {all ? (
                <ModelSelector.Item value={ALL_CHANGES}>
                  {allLabel}
                </ModelSelector.Item>
              ) : null}
              <ModelSelector.Group heading="Turns">
                {turns.map(item => (
                  <ModelSelector.Item
                    key={item.id}
                    value={item.id}
                    description={item.prompt.slice(0, 80)}>
                    {`Turn ${thread.turns.indexOf(item) + 1}`}
                  </ModelSelector.Item>
                ))}
              </ModelSelector.Group>
            </ModelSelector.Content>
          </ModelSelector>
        ) : null}
      </View>
      <ScrollView
        ref={scrollRef as never}
        size="lg"
        flex={1}
        minHeight={0}
        role="region"
        aria-label="Changed files"
        tabIndex={0}>
        <View padding="3xl" gap="3xl">
          {changes?.length ? (
            changes.map(change => (
              <FileChange
                // Folds and opens anew for each turn.
                key={`${turn?.id ?? ""}:${change.path}`}
                change={change}
                target={target?.path === change.path ? target : undefined}
                scrollRef={scrollRef}
              />
            ))
          ) : turn && !turn.changes ? (
            <LoadChanges
              key={`${thread.id}:${turn.id}`}
              thread={thread}
              turn={turn}
            />
          ) : (
            <BodyText size="sm" color="subtle">
              No changes yet.
            </BodyText>
          )}
        </View>
      </ScrollView>
      <GitActions key={thread.id} thread={thread} />
    </>
  );
};

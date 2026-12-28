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

import type { AgentApprovalRequest } from "@cyclone-ui/agent-approval";
import { AgentApproval } from "@cyclone-ui/agent-approval";
import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { Empty } from "@cyclone-ui/empty";
import { Heading4Text } from "@cyclone-ui/heading-text";
import { Inbox, Security } from "@cyclone-ui/icons";
import { MobilePage, useMobilePage } from "@cyclone-ui/mobile-page";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { Tag } from "@cyclone-ui/tag";
import type { ViewProps } from "@tamagui/core";
import { View } from "@tamagui/core";
import { useState } from "react";

export interface AgentApprovalListProps extends Omit<ViewProps, "children"> {
  /**
   * The requests, in any order: the list shows those that wait first, then the
   * others, each from the newest to the oldest.
   */
  requests: AgentApprovalRequest[];
  /** @defaultValue "Approvals" */
  title?: string;
  /** Adds an Approve button to expanded pending requests. */
  onApprove?: (request: AgentApprovalRequest) => void;
  /** Adds a Reject button to expanded pending requests. */
  onReject?: (request: AgentApprovalRequest) => void;
  /**
   * Why a decision didn't go through, by request `id`. The message shows
   * under its request.
   */
  errors?: Record<string, string | undefined>;
}

/** How many requests that don't wait show at first. */
const SHOWN = 5;
/** How many more each press of See more shows. */
const MORE = 10;

/** The time on a request's row. */
const timeOf = ({ decidedAt, requestedAt }: AgentApprovalRequest) =>
  new Date(decidedAt ?? requestedAt).getTime();

/**
 * A queue of the changes an AI agent asks to make. The header counts the
 * requests that wait for a decision; each row shows a request's title, risk,
 * status and time. Pressing a row expands it to all of its details and the
 * tool call it would run, with Approve and Reject buttons while it waits, or
 * the decision, who made it, when and why once it is decided.
 *
 * The requests that wait come first, then the latest of the others, with a
 * See more button for older ones. The first request to wait expands by itself.
 * One that is being decided stays expanded until `requests` says it was
 * approved or rejected: then the list moves on to the next.
 *
 * The requests scroll when the list is given a height. Directly inside a
 * `MobilePage` the header is the page's: its Back button, an icon, the
 * title and the count.
 */
export const AgentApprovalList = ({
  requests,
  title = "Approvals",
  onApprove,
  onReject,
  errors,
  ...props
}: AgentApprovalListProps) => {
  const page = useMobilePage();
  // Not `toSorted`: Hermes has none.
  const sorted = [...requests].sort((a, b) => timeOf(b) - timeOf(a));
  const waiting = sorted.filter(request => request.status === "pending");
  const others = sorted.filter(request => request.status !== "pending");
  const [shown, setShown] = useState(SHOWN);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(
    () => new Set()
  );
  const [waited, setWaited] = useState(false);
  // Those whose Approve or Reject was pressed. A press can still fail, or wait
  // for a passkey, so the request stays open until its status has changed.
  const [pressed, setPressed] = useState<readonly string[]>([]);
  const decided = pressed.filter(id => {
    const status = requests.find(request => request.id === id)?.status;

    return status !== "pending" && status !== "expired" && status !== "skipped";
  });
  // One was decided, or the first one came in: open what waits now.
  if (decided.length > 0 || waited !== waiting.length > 0) {
    const open = new Set(expanded);
    for (const id of decided) open.delete(id);
    // Not while another one is being read: it would move under the finger.
    if (waiting[0] && !waiting.some(request => open.has(request.id))) {
      open.add(waiting[0].id);
    }
    setWaited(waiting.length > 0);
    setPressed(pressed.filter(id => !decided.includes(id)));
    setExpanded(open);
  }

  const toggle = (id: string) =>
    setExpanded(current => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);

      return next;
    });

  const decide = (callback?: (request: AgentApprovalRequest) => void) =>
    callback &&
    ((request: AgentApprovalRequest) => {
      setPressed(current => [...current, request.id]);
      callback(request);
    });

  const count = (
    <Tag
      role="status"
      size="sm"
      variant={waiting.length > 0 ? "outlined" : "quaternary"}
      circular={true}
      theme={waiting.length > 0 ? "warning" : undefined}>
      <Tag.Text size="xs" color={waiting.length > 0 ? "primary" : undefined}>
        {waiting.length} waiting
      </Tag.Text>
    </Tag>
  );

  return (
    <View flexDirection="column" minHeight={0} overflow="hidden" {...props}>
      {page ? (
        <MobilePage.Header>
          <MobilePage.Icon>
            <Security />
          </MobilePage.Icon>
          <MobilePage.Title>{title}</MobilePage.Title>
          <MobilePage.Actions>{count}</MobilePage.Actions>
        </MobilePage.Header>
      ) : (
        <View
          render="header"
          flexDirection="row"
          flexWrap="wrap"
          alignItems="center"
          justifyContent="space-between"
          gap="3xl"
          paddingHorizontal="4xl"
          paddingTop="4xl"
          paddingBottom="2xl">
          <Heading4Text size="md">{title}</Heading4Text>
          {count}
        </View>
      )}
      {requests.length === 0 ? (
        <Empty paddingVertical="7xl">
          <Empty.Header>
            <Empty.Media variant="icon">
              <Inbox animated={true} />
            </Empty.Media>
            <Empty.Title>No requests</Empty.Title>
            <Empty.Description>
              Changes an agent asks to make show up here for your approval.
            </Empty.Description>
          </Empty.Header>
        </Empty>
      ) : (
        <ScrollView size="lg" flexShrink={1} minHeight={0}>
          <View
            role="list"
            aria-label={title}
            paddingHorizontal="xl"
            paddingTop={page ? "xl" : undefined}
            paddingBottom="xl">
            {[...waiting, ...others.slice(0, shown)].map(request => (
              <View key={request.id} role="listitem">
                <AgentApproval
                  request={request}
                  expanded={expanded.has(request.id)}
                  onExpandedChange={() => toggle(request.id)}
                  onApprove={decide(onApprove)}
                  onReject={decide(onReject)}
                />
                {errors?.[request.id] ? (
                  <BodyText
                    role="alert"
                    size="sm"
                    theme="danger"
                    color="primary"
                    paddingHorizontal="4xl"
                    paddingBottom="2xl">
                    {errors[request.id]}
                  </BodyText>
                ) : null}
              </View>
            ))}
          </View>
          {others.length > shown ? (
            <Button
              variant="ghost"
              size="sm"
              flexGrow={0}
              alignSelf="center"
              marginBottom="xl"
              onPress={() => setShown(shown + MORE)}>
              <Button.Text>See more</Button.Text>
            </Button>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
};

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
  /** The requests, in the order to list them. */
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

/**
 * A queue of the changes an AI agent asks to make. The header counts the
 * requests that wait for a decision; each row shows a request's title, risk,
 * status and time. Pressing a row expands it to all of its details and the
 * tool call it would run, with Approve and Reject buttons while it waits, or
 * the decision, who made it, when and why once it is decided. The first
 * pending request starts expanded, and deciding one moves on to the next.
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
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => {
    const first = requests.find(request => request.status === "pending");

    return new Set(first ? [first.id] : []);
  });
  const waiting = requests.filter(request => request.status === "pending");

  const toggle = (id: string) =>
    setExpanded(current => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);

      return next;
    });

  // Collapses the decided request and opens the next one that waits.
  const decide = (callback?: (request: AgentApprovalRequest) => void) =>
    callback &&
    ((request: AgentApprovalRequest) => {
      const following = waiting.slice(waiting.indexOf(request) + 1);
      const next = following[0] ?? waiting.find(item => item !== request);
      setExpanded(current => {
        const set = new Set(current);
        set.delete(request.id);
        if (next) set.add(next.id);

        return set;
      });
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
            {requests.map(request => (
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
        </ScrollView>
      )}
    </View>
  );
};

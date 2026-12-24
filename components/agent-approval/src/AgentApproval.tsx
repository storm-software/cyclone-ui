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
import { Code, CodeBlock } from "@cyclone-ui/code-block";
import { Empty } from "@cyclone-ui/empty";
import { Heading4Text, Heading5Text } from "@cyclone-ui/heading-text";
import { useNonce } from "@cyclone-ui/helpers/nonce";
import { Cancel, ChevronRight, Confirm, Inbox } from "@cyclone-ui/icons";
import { Tag } from "@cyclone-ui/tag";
import type { ViewProps } from "@tamagui/core";
import { isWeb, Text, View } from "@tamagui/core";
import type { ReactNode } from "react";
import { useEffect, useId, useState } from "react";
import { formatApprovalDateTime, formatApprovalTime } from "./utils";

type DateInput = Date | string | number;

/**
 * `pending` waits for a decision. `approved` and `rejected` were decided by
 * a person, `auto-approved` by a policy, `skipped` were passed over without
 * running, and `expired` waited too long for a decision.
 */
export type AgentApprovalStatus =
  "pending" | "approved" | "auto-approved" | "rejected" | "skipped" | "expired";

/** How much harm the change could do if it was a mistake. */
export type AgentApprovalRisk = "low" | "medium" | "high";

/** A fact about a request, such as `{ label: "total", value: "$1,240.00" }`. */
export interface AgentApprovalDetail {
  label: string;
  value: ReactNode;
}

export interface AgentApprovalRequest {
  id: string;
  /** What the agent wants to do, such as "Refund 3 duplicate charges". */
  title: string;
  status: AgentApprovalStatus;
  /** When the agent asked. */
  requestedAt: DateInput;
  /** Shown as a badge on the row. */
  risk?: AgentApprovalRisk;
  /** The agent that asked, such as "Billing agent". */
  agent?: string;
  /** Why the agent wants to make the change. */
  description?: ReactNode;
  /** Facts about the change, such as its amount or the account it touches. */
  details?: AgentApprovalDetail[];
  /** The tool call the change runs, shown behind a Show request toggle. */
  request?: string;
  /**
   * The Shiki language that highlights `request`.
   *
   * @defaultValue "ts"
   */
  requestLanguage?: string;
  /** When it was decided, skipped or expired. Shown on the row instead of `requestedAt`. */
  decidedAt?: DateInput;
  /** Who decided: a person, or the policy that auto-approved it. */
  decidedBy?: string;
  /** Why it was decided that way, such as a rejection's reason. */
  reason?: ReactNode;
}

export interface AgentApprovalProps extends Omit<ViewProps, "children"> {
  /** The requests, in the order to list them. */
  requests: AgentApprovalRequest[];
  /** @defaultValue "Approvals" */
  title?: string;
  /** Adds an Approve button to expanded pending requests. */
  onApprove?: (request: AgentApprovalRequest) => void;
  /** Adds a Reject button to expanded pending requests. */
  onReject?: (request: AgentApprovalRequest) => void;
  /**
   * Fills the page edge to edge: drops the outer border and rounded corners,
   * for a full-screen layout.
   *
   * @defaultValue false
   */
  fullScreen?: boolean;
}

interface Tone {
  label: string;
  theme?: string;
  color: "primary" | "emphasis" | "subtle" | "on-secondary";
}

const STATUSES: Record<AgentApprovalStatus, Tone> = {
  pending: { label: "Needs approval", theme: "warning", color: "primary" },
  approved: { label: "Approved", theme: "success", color: "primary" },
  "auto-approved": { label: "Auto-approved", color: "emphasis" },
  rejected: { label: "Rejected", theme: "danger", color: "primary" },
  skipped: { label: "Skipped", color: "subtle" },
  expired: { label: "Expired", color: "subtle" }
};

const RISKS: Record<AgentApprovalRisk, Tone> = {
  low: { label: "Low risk", color: "on-secondary" },
  medium: { label: "Medium risk", theme: "warning", color: "on-secondary" },
  high: { label: "High risk", theme: "danger", color: "on-secondary" }
};

// `grid-template-rows` is what eases an auto height: a CSS `height` transition
// can't, because the open size depends on the content.
const MOTION = `
.agent-approval-card { transition: background-color 300ms ease, border-color 300ms ease, margin 300ms ease; }
.agent-approval-details { display: grid !important; grid-template-rows: 0fr; transition: grid-template-rows 300ms ease; }
.agent-approval-details[data-open="true"] { grid-template-rows: 1fr; }
.agent-approval-clip { min-height: 0 !important; overflow: hidden !important; }
@media (prefers-reduced-motion: reduce) {
  .agent-approval-card, .agent-approval-details { transition: none; }
}
`;

/** The decision line of a request that isn't pending anymore. */
const decisionText = (request: AgentApprovalRequest) => {
  const { status, decidedBy, decidedAt } = request;
  const at =
    decidedAt === undefined
      ? ""
      : ` ${formatApprovalDateTime(new Date(decidedAt))}`;
  const verb =
    status === "expired"
      ? "Expired"
      : `${STATUSES[status].label}${decidedBy ? ` by ${decidedBy}` : ""}`;

  return `${verb}${at ? ` on${at}` : ""}`;
};

/** A time that ticks each minute, so `now` labels stay current. */
const useNow = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);

    return () => clearInterval(id);
  }, []);

  return now;
};

const RiskTag = ({ risk }: { risk: AgentApprovalRisk }) => {
  const tone = RISKS[risk];

  return (
    <Tag
      theme={tone.theme}
      size="sm"
      variant="secondary"
      circular={true}
      flexShrink={0}>
      <Tag.Text size="xxs" color={tone.color}>
        {tone.label}
      </Tag.Text>
    </Tag>
  );
};

interface RowProps {
  request: AgentApprovalRequest;
  now: Date;
  expanded: boolean;
  onToggle: () => void;
  onApprove?: (request: AgentApprovalRequest) => void;
  onReject?: (request: AgentApprovalRequest) => void;
}

const Row = ({
  request,
  now,
  expanded,
  onToggle,
  onApprove,
  onReject
}: RowProps) => {
  const id = useId();
  const [showRequest, setShowRequest] = useState(false);
  const status = STATUSES[request.status];
  const pending = request.status === "pending";
  const time = new Date(request.decidedAt ?? request.requestedAt);

  return (
    <View role="listitem">
      {/* An expanded request is a card of its own. */}
      <View
        borderRadius="card"
        borderWidth={1}
        borderColor={expanded ? "hairline" : "transparent"}
        backgroundColor={expanded ? "elevated" : "transparent"}
        marginVertical={expanded ? "md" : 0}
        className="agent-approval-card">
        <View
          render="button"
          {...({ type: "button" } as object)}
          aria-expanded={expanded}
          aria-controls={`${id}-details`}
          flexDirection="row"
          alignItems="center"
          gap="xl"
          paddingHorizontal="2xl"
          paddingVertical="xl"
          borderWidth={0}
          borderRadius="card"
          cursor="pointer"
          backgroundColor={
            expanded ? "transparent" : "transparent hover:floating-hovered"
          }
          outlineStyle="solid"
          outlineColor="primary"
          outlineOffset={-2}
          outlineWidth="0px focus-visible:2px"
          onPress={onToggle}>
          <Text
            display="flex"
            color="subtle"
            rotate={expanded ? "90deg" : "0deg"}
            transition="150ms">
            <ChevronRight
              aria-hidden={true}
              size={16}
              color="currentColor"
              animated={false}
            />
          </Text>
          <BodyText
            render="time"
            {...({ dateTime: time.toISOString() } as object)}
            size="xs"
            color="subtle"
            textAlign="center"
            // The text sits in a flex box, which `textAlign` doesn't center.
            justifyContent="center"
            // Wide enough for "Yesterday".
            width="72px"
            flexShrink={0}
            display="flex max-sm:none">
            {formatApprovalTime(time, now)}
          </BodyText>
          <View flex={1} minWidth={0} alignItems="flex-start" gap="lg">
            <Heading5Text size="xs" color="emphasis" textAlign="left">
              {request.title}
            </Heading5Text>
            {/* Small screens have no room for a risk column. */}
            {request.risk ? (
              <View display="none max-sm:flex">
                <RiskTag risk={request.risk} />
              </View>
            ) : null}
          </View>
          {/* Fixed-width columns, so the risks, times and statuses line up
              from row to row. */}
          <View
            display="flex max-sm:none"
            width="120px"
            flexShrink={0}
            alignItems="center">
            {request.risk ? <RiskTag risk={request.risk} /> : null}
          </View>
          <BodyText
            theme={status.theme}
            size="sm"
            fontWeight="medium"
            color={status.color}
            textAlign="right"
            // Wide enough for "Needs approval".
            width="128px max-sm:auto"
            whiteSpace="nowrap"
            flexShrink={0}>
            {status.label}
          </BodyText>
        </View>
        {/* Stays mounted so it can ease open and closed. Collapsed, it is
            inert and hidden, which keeps it out of the tab order and away
            from screen readers. */}
        <View
          id={`${id}-details`}
          className="agent-approval-details"
          // Native has no CSS to close the details.
          {...(!isWeb && !expanded && { display: "none" })}
          data-open={expanded ? "true" : undefined}>
          <View
            className="agent-approval-clip"
            aria-hidden={!expanded}
            {...({ inert: !expanded } as object)}>
            <View gap="2xl" paddingHorizontal="2xl" paddingBottom="2xl">
              <View
                gap="xl"
                padding="2xl"
                borderRadius="md"
                backgroundColor="sunken">
                {request.description ? (
                  <BodyText size="sm" color="ink">
                    {request.description}
                  </BodyText>
                ) : null}
                {request.details?.length ? (
                  <View
                    render="dl"
                    flexDirection="row"
                    flexWrap="wrap"
                    columnGap="4xl"
                    rowGap="md"
                    margin={0}>
                    {request.details.map(detail => (
                      <View
                        key={detail.label}
                        flexDirection="row-reverse"
                        alignItems="baseline"
                        gap="lg">
                        {/* Read label first, shown after the value: "$1,240.00 total". */}
                        <BodyText render="dt" size="sm" color="subtle">
                          {detail.label}
                        </BodyText>
                        <BodyText
                          render="dd"
                          size="sm"
                          color="emphasis"
                          fontFamily="code"
                          fontWeight="normal"
                          lineHeight={1.6}
                          margin={0}>
                          {detail.value}
                        </BodyText>
                      </View>
                    ))}
                  </View>
                ) : null}
                <BodyText size="xs" color="subtle">
                  {request.agent
                    ? `Requested by ${request.agent} on `
                    : "Requested on "}
                  {formatApprovalDateTime(new Date(request.requestedAt))}
                </BodyText>
                {request.request ? (
                  <View gap="md" alignItems="flex-start">
                    <View
                      render="button"
                      {...({ type: "button" } as object)}
                      aria-expanded={showRequest}
                      aria-controls={showRequest ? `${id}-request` : undefined}
                      flexDirection="row"
                      alignItems="center"
                      gap="lg"
                      marginLeft={-4}
                      paddingVertical="xs"
                      paddingLeft="xs"
                      paddingRight="lg"
                      borderWidth={0}
                      borderRadius="sm"
                      cursor="pointer"
                      backgroundColor="transparent hover:floating-hovered"
                      outlineStyle="solid"
                      outlineColor="primary"
                      outlineWidth="0px focus-visible:2px"
                      onPress={() => setShowRequest(value => !value)}>
                      <Text
                        display="flex"
                        color="subtle"
                        rotate={showRequest ? "90deg" : "0deg"}
                        transition="150ms">
                        <ChevronRight
                          aria-hidden={true}
                          size={14}
                          color="currentColor"
                          animated={false}
                        />
                      </Text>
                      <BodyText size="sm" color="ink">
                        {showRequest ? "Hide request" : "Show request"}
                      </BodyText>
                    </View>
                    {showRequest ? (
                      <CodeBlock
                        id={`${id}-request`}
                        allowCopy={true}
                        alignSelf="stretch"
                        margin={0}>
                        <Code lang={request.requestLanguage ?? "ts"}>
                          {request.request}
                        </Code>
                      </CodeBlock>
                    ) : null}
                  </View>
                ) : null}
              </View>
              {pending ? (
                onApprove || onReject ? (
                  <View
                    flexDirection="row"
                    justifyContent="flex-end"
                    flexWrap="wrap"
                    gap="xl">
                    {onReject ? (
                      <Button
                        theme="danger"
                        variant="quaternary"
                        size="sm"
                        flexGrow={0}
                        onPress={() => onReject(request)}>
                        <Button.Icon>
                          <Cancel />
                        </Button.Icon>
                        <Button.Text>Reject</Button.Text>
                      </Button>
                    ) : null}
                    {onApprove ? (
                      <Button
                        variant="primary"
                        size="sm"
                        flexGrow={0}
                        onPress={() => onApprove(request)}>
                        <Button.Icon>
                          <Confirm />
                        </Button.Icon>
                        <Button.Text>Approve</Button.Text>
                      </Button>
                    ) : null}
                  </View>
                ) : (
                  <BodyText size="sm" color="subtle" paddingHorizontal="2xl">
                    Waiting for a decision.
                  </BodyText>
                )
              ) : (
                <View gap="lg" paddingHorizontal="2xl">
                  <BodyText size="sm" color="emphasis">
                    {decisionText(request)}
                  </BodyText>
                  {request.reason ? (
                    <BodyText size="sm" color="subtle">
                      {request.reason}
                    </BodyText>
                  ) : null}
                </View>
              )}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

/**
 * A queue of the changes an AI agent asks to make. The header counts the
 * requests that wait for a decision; each row shows a request's title, risk,
 * status and time. Pressing a row expands it to all of its details and the
 * tool call it would run, with Approve and Reject buttons while it waits, or
 * the decision, who made it, when and why once it is decided. The first
 * pending request starts expanded, and deciding one moves on to the next.
 */
export const AgentApproval = ({
  requests,
  title = "Approvals",
  onApprove,
  onReject,
  ...props
}: AgentApprovalProps) => {
  const nonce = useNonce();
  const now = useNow();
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

  return (
    <View flexDirection="column" minHeight={0} overflow="hidden" {...props}>
      {isWeb ? <style nonce={nonce}>{MOTION}</style> : null}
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
        <Tag
          role="status"
          size="sm"
          variant="outlined"
          circular={true}
          theme={waiting.length > 0 ? "warning" : undefined}>
          <Tag.Text size="xs" color={waiting.length > 0 ? "primary" : "subtle"}>
            {waiting.length} waiting
          </Tag.Text>
        </Tag>
      </View>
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
        <View
          role="list"
          aria-label={title}
          paddingHorizontal="xl"
          paddingBottom="xl">
          {requests.map(request => (
            <Row
              key={request.id}
              request={request}
              now={now}
              expanded={expanded.has(request.id)}
              onToggle={() => toggle(request.id)}
              onApprove={decide(onApprove)}
              onReject={decide(onReject)}
            />
          ))}
        </View>
      )}
    </View>
  );
};

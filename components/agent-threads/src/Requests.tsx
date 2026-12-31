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
import { AgentApproval, AgentApprovalCard } from "@cyclone-ui/agent-approval";
import { BodyText } from "@cyclone-ui/body-text";
import { useNonce } from "@cyclone-ui/helpers/nonce";
import {
  Circle,
  Confirm,
  ConfirmCircle,
  ConfirmSquare,
  Square
} from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { AnimatePresence, useIsPresent } from "@tamagui/animate-presence";
import { isWeb, View } from "@tamagui/core";
import type { ReactNode } from "react";
import { useId, useState } from "react";
import { useChangedFiles } from "./Composer";
import { ActionButton, ThemedIcon, useAgentThreads } from "./parts";
import type {
  AgentThread,
  AgentThreadPlan,
  AgentThreadQuestion
} from "./types";

// `grid-template-rows` eases an auto height, as in `AgentApproval`. It ends
// before the fade does, which removes the request.
const MOTION = `
.agent-threads-request { display: grid !important; grid-template-rows: 1fr; transition: grid-template-rows 180ms ease; }
@starting-style { .agent-threads-request { grid-template-rows: 0fr; } }
.agent-threads-request[data-closing="true"] { grid-template-rows: 0fr; }
.agent-threads-request-clip { min-height: 0 !important; overflow: hidden !important; }
@media (prefers-reduced-motion: reduce) {
  .agent-threads-request { transition: none; }
}
`;

/**
 * Opens its content's space as it fades in, and closes it as it fades out. For
 * a child of `AnimatePresence`.
 */
export const Appear = ({
  children,
  paddingTop = "xl"
}: {
  children: ReactNode;
  /** The room above, which closes with the content. */
  paddingTop?: "0" | "xl";
}) => {
  const present = useIsPresent();
  const nonce = useNonce();

  return (
    <>
      {isWeb ? <style nonce={nonce}>{MOTION}</style> : null}
      <View
        className="agent-threads-request"
        data-closing={present ? undefined : "true"}
        // It is answered once it closes.
        pointerEvents={present ? "auto" : "none"}
        {...({ inert: !present } as object)}>
        <View className="agent-threads-request-clip">
          <View
            // Naming `exit` keeps the exit timing (see `Alert`).
            transition={{ duration: "250ms", exit: "200ms ease-out" }}
            opacity="1 enter:0 exit:0"
            y="zero enter:4xl exit:4xl"
            // Not a gap, which would stay until a closed request is removed.
            paddingTop={paddingTop}>
            {children}
          </View>
        </View>
      </View>
    </>
  );
};

/** One answer to pick: a row with its name, and what it means under it. */
const Option = ({
  label,
  description,
  multiple,
  pressed,
  disabled,
  onPress
}: {
  label: string;
  description?: string;
  multiple?: boolean;
  pressed: boolean;
  disabled: boolean;
  onPress: () => void;
}) => {
  const id = useId();
  const Mark = multiple
    ? pressed
      ? ConfirmSquare
      : Square
    : pressed
      ? ConfirmCircle
      : Circle;

  return (
    <View
      render="button"
      role="button"
      {...({ type: "button" } as object)}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      aria-pressed={pressed}
      aria-label={label}
      aria-describedby={description ? id : undefined}
      flexDirection="row"
      alignItems="center"
      gap="2xl"
      paddingHorizontal="2xl"
      paddingVertical="xl"
      borderWidth={1}
      borderRadius="control"
      borderColor={pressed ? "primary" : "hairline hover:hairline-hovered"}
      // The same shape in both states: v3 can leave a hover stuck otherwise.
      backgroundColor={
        pressed ? "primary/10 hover:primary/10" : "surface hover:surface"
      }
      boxShadow="none focus-visible:ring-offset"
      outlineStyle="none"
      transition="200ms"
      cursor={disabled ? "not-allowed" : "pointer"}
      onPress={disabled ? undefined : onPress}>
      <ThemedIcon size={18} color={pressed ? "primary" : "subtle"}>
        <Mark animated={false} />
      </ThemedIcon>
      <View flex={1} minWidth={0} gap="sm" alignItems="flex-start">
        <BodyText
          size="sm"
          fontWeight="medium"
          color="emphasis"
          textAlign="left">
          {label}
        </BodyText>
        {description ? (
          <BodyText
            id={id}
            size="xs"
            color={pressed ? "ink" : "subtle"}
            textAlign="left">
            {description}
          </BodyText>
        ) : null}
      </View>
    </View>
  );
};

/** A command or an edit to allow or deny. */
const Approval = ({
  request,
  first,
  onApprove,
  onReject
}: {
  request: AgentApprovalRequest;
  /** Whether it is the first that waits, which opens it. */
  first: boolean;
  onApprove?: (request: AgentApprovalRequest) => void;
  onReject?: (request: AgentApprovalRequest) => void;
}) => {
  // Forgotten once `first` changes: a decided request folds, and the next one
  // opens.
  const [toggled, setToggled] = useState<{
    first: boolean;
    expanded: boolean;
  }>();

  return (
    <AgentApproval
      request={request}
      expanded={toggled?.first === first ? toggled.expanded : first}
      onExpandedChange={expanded => setToggled({ first, expanded })}
      onApprove={onApprove}
      onReject={onReject}
    />
  );
};

/** A question's options, and a text box for any other answer. */
const Question = ({
  thread,
  question,
  first
}: {
  thread: AgentThread;
  question: AgentThreadQuestion;
  /** Whether nothing waits before it, which opens it. */
  first: boolean;
}) => {
  const { onQuestionAnswer, onQuestionSkip } = useAgentThreads().props;
  const [expanded, setExpanded] = useState<boolean>();
  const [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState("");
  const answers = [...picked, ...(text.trim() ? [text.trim()] : [])];
  const textLabel = question.options?.length ? "Another answer" : "Your answer";

  return (
    <AgentApprovalCard
      role="group"
      aria-label={question.question}
      title={question.question}
      status="Needs answer"
      statusTheme="warning"
      expanded={expanded ?? first}
      onExpandedChange={setExpanded}
      footer={
        onQuestionAnswer || onQuestionSkip ? (
          <View
            flexDirection="row"
            flexWrap="wrap"
            justifyContent="flex-end"
            gap="xl">
            {onQuestionSkip ? (
              <ActionButton onAction={() => onQuestionSkip(thread, question)}>
                Skip
              </ActionButton>
            ) : null}
            {onQuestionAnswer ? (
              <ActionButton
                variant="primary"
                icon={<Confirm />}
                disabled={answers.length === 0}
                onAction={() => onQuestionAnswer(thread, question, answers)}>
                Answer
              </ActionButton>
            ) : null}
          </View>
        ) : null
      }>
      {question.options?.map(({ label, description }) => {
        const pressed = picked.includes(label);

        return (
          <Option
            key={label}
            label={label}
            description={description}
            multiple={question.multiple}
            pressed={pressed}
            disabled={!onQuestionAnswer}
            onPress={() =>
              setPicked(current =>
                pressed
                  ? current.filter(item => item !== label)
                  : question.multiple
                    ? [...current, label]
                    : [label]
              )
            }
          />
        );
      })}
      {onQuestionAnswer ? (
        <Input size="sm">
          <Input.TextBox>
            <Input.TextBox.Value
              aria-label={textLabel}
              placeholder={textLabel}
              value={text}
              onChange={(event: CustomEvent<string>) => setText(event.detail)}
            />
          </Input.TextBox>
        </Input>
      ) : null}
    </AgentApprovalCard>
  );
};

/** A plan's steps, to approve or deny. */
const PlanReview = ({
  thread,
  plan,
  first
}: {
  thread: AgentThread;
  plan: AgentThreadPlan;
  /** Whether nothing waits before it, which opens it. */
  first: boolean;
}) => {
  const { onPlanDecision } = useAgentThreads().props;
  const [expanded, setExpanded] = useState<boolean>();

  return (
    <AgentApprovalCard
      title={`Plan: ${plan.title}`}
      tag={
        <BodyText size="sm" color="subtle" whiteSpace="nowrap">
          {plan.steps.length === 1 ? "1 step" : `${plan.steps.length} steps`}
        </BodyText>
      }
      status="Needs review"
      statusTheme="warning"
      expanded={expanded ?? first}
      onExpandedChange={setExpanded}
      footer={
        onPlanDecision ? (
          <View
            flexDirection="row"
            flexWrap="wrap"
            alignItems="center"
            gap="xl">
            <BodyText size="xs" color="subtle" flex={1} minWidth={160}>
              Send a message to change the plan.
            </BodyText>
            <View flexDirection="row" gap="xl" marginLeft="auto">
              <ActionButton
                variant="outlined"
                onAction={() => onPlanDecision(thread, plan, false)}>
                Deny
              </ActionButton>
              <ActionButton
                variant="primary"
                onAction={() => onPlanDecision(thread, plan, true)}>
                Approve
              </ActionButton>
            </View>
          </View>
        ) : null
      }>
      {/* Not `Plan.Step`, which dims a waiting step and cuts it to one line:
          these are to be read. `ol` renders as a row unless told otherwise. */}
      <View
        render="ol"
        flexDirection="column"
        gap="lg"
        margin={0}
        padding={0}
        style={{ listStyle: "none" }}>
        {plan.steps.map((step, index) => (
          <View
            // Steps are positional, and can repeat.
            // eslint-disable-next-line react/no-array-index-key
            key={index}
            render="li"
            flexDirection="row"
            gap="xl">
            <ThemedIcon size={16} color="subtle">
              <Circle animated={false} />
            </ThemedIcon>
            <BodyText size="sm" color="ink" flex={1} minWidth={0}>
              {step}
            </BodyText>
          </View>
        ))}
      </View>
      {typeof plan.details === "string" ? (
        <BodyText size="sm" color="subtle">
          {plan.details}
        </BodyText>
      ) : (
        plan.details
      )}
    </AgentApprovalCard>
  );
};

/** What the agent waits for: approvals, questions and a plan to review. */
export const Requests = ({ thread }: { thread: AgentThread }) => {
  const { props, run } = useAgentThreads();
  const { onApprovalDecision } = props;
  const { approvals = [], questions = [], plan } = thread;
  const listed = useChangedFiles(thread).length > 0;
  const firstPending = approvals.find(request => request.status === "pending");
  const decide = onApprovalDecision
    ? (approved: boolean) => (request: (typeof approvals)[number]) =>
        void run(() => onApprovalDecision(thread, request, approved))
    : undefined;

  const waiting = approvals.length > 0 || questions.length > 0 || Boolean(plan);

  return (
    // Stays mounted, so the last request can close.
    <View
      // As wide as the changed files under them, or else the message box.
      marginHorizontal={listed ? "4xl" : 0}
      {...(waiting && { role: "group", "aria-label": "Waiting for you" })}>
      <AnimatePresence>
        {approvals.map(request => (
          <Appear key={`approval-${request.id}`}>
            <Approval
              request={request}
              first={request.id === firstPending?.id}
              onApprove={decide?.(true)}
              onReject={decide?.(false)}
            />
          </Appear>
        ))}
        {questions.map((question, index) => (
          <Appear key={`question-${question.id}`}>
            <Question
              thread={thread}
              question={question}
              first={!firstPending && index === 0}
            />
          </Appear>
        ))}
        {plan ? (
          <Appear key={`plan-${plan.id}`}>
            <PlanReview
              thread={thread}
              plan={plan}
              first={!firstPending && questions.length === 0}
            />
          </Appear>
        ) : null}
      </AnimatePresence>
    </View>
  );
};

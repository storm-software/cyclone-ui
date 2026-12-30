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

import { AgentApproval, AgentApprovalCard } from "@cyclone-ui/agent-approval";
import { BodyText } from "@cyclone-ui/body-text";
import {
  Cancel,
  Circle,
  Confirm,
  ConfirmCircle,
  ConfirmSquare,
  Square
} from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { View } from "@tamagui/core";
import { useId, useState } from "react";
import { ActionButton, ThemedIcon, useAgentThreads } from "./parts";
import type {
  AgentThread,
  AgentThreadPlan,
  AgentThreadQuestion
} from "./types";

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

/** A plan's steps, to approve or reject. */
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
                theme="danger"
                icon={<Cancel />}
                onAction={() => onPlanDecision(thread, plan, false)}>
                Reject plan
              </ActionButton>
              <ActionButton
                variant="primary"
                icon={<Confirm />}
                onAction={() => onPlanDecision(thread, plan, true)}>
                Approve plan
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
  const firstPending = approvals.find(request => request.status === "pending");
  const decide = onApprovalDecision
    ? (approved: boolean) => (request: (typeof approvals)[number]) =>
        void run(() => onApprovalDecision(thread, request, approved))
    : undefined;

  if (approvals.length === 0 && questions.length === 0 && !plan) return null;

  return (
    <View role="group" aria-label="Waiting for you" gap="xl">
      {approvals.map(request => (
        <AgentApproval
          // A decided request folds, and the next one opens.
          key={`${request.id}:${request.id === firstPending?.id}`}
          request={request}
          defaultExpanded={request.id === firstPending?.id}
          onApprove={decide?.(true)}
          onReject={decide?.(false)}
        />
      ))}
      {questions.map((question, index) => (
        <Question
          key={question.id}
          thread={thread}
          question={question}
          first={!firstPending && index === 0}
        />
      ))}
      {plan ? (
        <PlanReview
          key={plan.id}
          thread={thread}
          plan={plan}
          first={!firstPending && questions.length === 0}
        />
      ) : null}
    </View>
  );
};

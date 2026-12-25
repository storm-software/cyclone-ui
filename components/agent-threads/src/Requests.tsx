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

import { AgentApproval } from "@cyclone-ui/agent-approval";
import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { Container } from "@cyclone-ui/container";
import { InputValue } from "@cyclone-ui/input/InputValue";
import { Plan } from "@cyclone-ui/plan";
import { View } from "@tamagui/core";
import { useId, useState } from "react";
import { ActionButton, useAgentThreads } from "./parts";
import type { AgentThread, AgentThreadQuestion } from "./types";

/** A question's options, and a text box for any other answer. */
const Question = ({
  thread,
  question
}: {
  thread: AgentThread;
  question: AgentThreadQuestion;
}) => {
  const { onQuestionAnswer, onQuestionSkip } = useAgentThreads().props;
  const id = useId();
  const [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState("");
  const answers = [...picked, ...(text.trim() ? [text.trim()] : [])];

  return (
    <Container
      variant="tertiary"
      role="group"
      aria-labelledby={id}
      gap="xl"
      padding="3xl">
      <BodyText id={id} size="sm" fontWeight="medium" color="emphasis">
        {question.question}
      </BodyText>
      {question.options?.length ? (
        <View flexDirection="row" flexWrap="wrap" gap="lg">
          {question.options.map(({ label, description }) => {
            const pressed = picked.includes(label);

            return (
              <Button
                key={label}
                size="sm"
                flexGrow={0}
                variant={pressed ? "primary" : "quaternary"}
                aria-pressed={pressed}
                tooltip={description}
                disabled={!onQuestionAnswer}
                onPress={() =>
                  setPicked(current =>
                    pressed
                      ? current.filter(item => item !== label)
                      : question.multiple
                        ? [...current, label]
                        : [label]
                  )
                }>
                <Button.Text>{label}</Button.Text>
              </Button>
            );
          })}
        </View>
      ) : null}
      {onQuestionAnswer || onQuestionSkip ? (
        <View
          flexDirection="row"
          alignItems="center"
          justifyContent="flex-end"
          gap="lg">
          {onQuestionAnswer ? (
            <View
              flex={1}
              minWidth={0}
              borderWidth={1}
              borderColor="hairline focus-within:primary"
              borderRadius="md"
              backgroundColor="canvas">
              <InputValue
                aria-label={
                  question.options?.length ? "Another answer" : "Your answer"
                }
                placeholder={
                  question.options?.length ? "Another answer" : "Your answer"
                }
                placeholderTextColor="primary-disabled"
                paddingVertical="lg"
                value={text}
                onChange={(event: CustomEvent<string>) => setText(event.detail)}
              />
            </View>
          ) : null}
          {onQuestionSkip ? (
            <ActionButton onAction={() => onQuestionSkip(thread, question)}>
              Skip
            </ActionButton>
          ) : null}
          {onQuestionAnswer ? (
            <ActionButton
              variant="primary"
              disabled={answers.length === 0}
              onAction={() => onQuestionAnswer(thread, question, answers)}>
              Answer
            </ActionButton>
          ) : null}
        </View>
      ) : null}
    </Container>
  );
};

/** What the agent waits for: approvals, questions and a plan to review. */
export const Requests = ({ thread }: { thread: AgentThread }) => {
  const { props, run } = useAgentThreads();
  const { onApprovalDecision, onPlanDecision } = props;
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
      {questions.map(question => (
        <Question key={question.id} thread={thread} question={question} />
      ))}
      {plan ? (
        <Container variant="tertiary" gap="xl" padding="3xl">
          <Plan>
            <Plan.Header>
              <Plan.Title>{`Plan: ${plan.title}`}</Plan.Title>
              <Plan.Description>
                {plan.steps.length === 1
                  ? "1 step"
                  : `${plan.steps.length} steps`}
              </Plan.Description>
            </Plan.Header>
            <Plan.Content>
              {plan.steps.map((step, index) => (
                // Steps are positional, and can repeat.
                // eslint-disable-next-line react/no-array-index-key
                <Plan.Step key={index}>{step}</Plan.Step>
              ))}
              {typeof plan.details === "string" ? (
                <BodyText size="sm" color="subtle">
                  {plan.details}
                </BodyText>
              ) : (
                plan.details
              )}
            </Plan.Content>
          </Plan>
          {onPlanDecision ? (
            <View
              flexDirection="row"
              flexWrap="wrap"
              alignItems="center"
              gap="lg">
              <BodyText size="xs" color="subtle" flex={1} minWidth={160}>
                Send a message to change the plan.
              </BodyText>
              <ActionButton
                onAction={() => onPlanDecision(thread, plan, false)}>
                Reject plan
              </ActionButton>
              <ActionButton
                variant="primary"
                onAction={() => onPlanDecision(thread, plan, true)}>
                Approve plan
              </ActionButton>
            </View>
          ) : null}
        </Container>
      ) : null}
    </View>
  );
};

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
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import { HeadingSmallText } from "@cyclone-ui/heading-text";
import { Input } from "@cyclone-ui/input";
import { MarkdownPreview } from "@cyclone-ui/markdown-editor/MarkdownPreview";
import { Modal } from "@cyclone-ui/modal";
import { CodeTag } from "@cyclone-ui/openapi-docs/MethodLabel";
import { TextArea } from "@cyclone-ui/text-area";
import { View } from "@tamagui/core";
import { XStack, YStack } from "@tamagui/stacks";
import type { ReactNode } from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";

type PlaygroundResult =
  | {
      status: number;
      statusText: string;
      ok: boolean;
      time: number;
      body: string;
    }
  | { error: string; time: number };

const toText = (value: unknown) =>
  typeof value === "string" ? value : value == null ? "" : String(value);

const formatBody = (text: string) => {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
};

const GroupTitle = ({ children }: { children: ReactNode }) => (
  <HeadingSmallText marginVertical={0} fontSize="md" lineHeight="xs">
    {children}
  </HeadingSmallText>
);

const TextField = ({
  name,
  label,
  details,
  required,
  placeholder
}: {
  name: string;
  label: string;
  details?: string;
  required?: boolean;
  placeholder?: string;
}) => (
  <Field name={name} required={required}>
    <Field.Label>{label}</Field.Label>
    <Input>
      <Input.TextBox>
        <Input.TextBox.Value placeholder={placeholder} />
      </Input.TextBox>
    </Input>
    {details ? <Field.Details>{details}</Field.Details> : null}
  </Field>
);

export interface GraphQLPlaygroundProps {
  /** The initial endpoint. */
  endpoint: string;
  /** The field's name, shown as the dialog title. */
  title: string;
  /** Markdown shown under the title. */
  description?: string | null;
  /** Shows a `DEPRECATED` label under the title. */
  deprecated?: boolean;
  /** Markdown shown after the label, such as what to use instead. */
  deprecationReason?: string | null;
  /** The initial operation document. */
  query: string;
  /** The initial variables. */
  variables?: Record<string, unknown>;
}

/**
 * A "Try it" button that opens a dialog to edit the operation and its
 * variables, `POST` them to the endpoint with `fetch()` and see the response.
 */
export const GraphQLPlayground = ({
  endpoint,
  title,
  description,
  deprecated = false,
  deprecationReason,
  query,
  variables
}: GraphQLPlaygroundProps) => {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<PlaygroundResult>();
  const details = [
    description,
    deprecationReason ? `**Deprecated:** ${deprecationReason}` : undefined
  ]
    .filter(Boolean)
    .join("\n\n");
  const formName = `graphql-playground-${useId()}`;
  const initialValues = useMemo(
    () => ({
      endpoint,
      authorization: "",
      query,
      variables: variables ? JSON.stringify(variables, null, 2) : ""
    }),
    [endpoint, query, variables]
  );

  const send = async (values: Record<string, unknown>) => {
    const start = Date.now();
    let parsed: unknown;
    try {
      const text = toText(values.variables).trim();
      parsed = text ? JSON.parse(text) : undefined;
    } catch {
      setResult({ error: "The variables are not valid JSON.", time: 0 });

      return;
    }

    const authorization = toText(values.authorization);
    setSending(true);
    try {
      const response = await fetch(toText(values.endpoint), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(authorization ? { Authorization: authorization } : {})
        },
        body: JSON.stringify({
          query: toText(values.query),
          variables: parsed
        })
      });
      const text = await response.text();
      setResult({
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
        time: Date.now() - start,
        body: formatBody(text)
      });
    } catch (error) {
      setResult({
        error: `${error instanceof Error ? error.message : String(error)}. The server may be unreachable or may not allow cross-origin requests (CORS).`,
        time: Date.now() - start
      });
    } finally {
      setSending(false);
    }
  };

  // `Form` keeps its mount-time `onSubmit`, so it calls the latest `send` through a ref.
  const sendRef = useRef(send);
  useEffect(() => {
    sendRef.current = send;
  });

  return (
    <Modal open={open} onOpenChange={setOpen}>
      <Modal.Trigger asChild={true}>
        <Button variant="secondary" size="sm" flexGrow={0}>
          <Button.Text>Try it</Button.Text>
        </Button>
      </Modal.Trigger>
      <Modal.Frame maxWidth={1080}>
        <Modal.Content>
          <Modal.Header closable={true}>
            <Modal.Title>{title}</Modal.Title>
            {deprecated ? <CodeTag>DEPRECATED</CodeTag> : null}
            {details ? (
              // a div: the Markdown renders blocks, which a <p> can't hold
              <Modal.Description render="div">
                <MarkdownPreview source={details} gap="xl" />
              </Modal.Description>
            ) : null}
          </Modal.Header>
          <XStack
            flexDirection="row max-md:column"
            alignItems="flex-start max-md:stretch"
            gap="7xl max-md:6xl">
            <YStack
              flexGrow={1}
              flexShrink={1}
              flexBasis="0% max-md:auto"
              minWidth={0}>
              <Form
                name={formName}
                initialValues={initialValues}
                // keep the values, so a request can be tweaked and sent again
                resetOnSubmit={false}
                onSubmit={({ get, atoms }) =>
                  sendRef.current(get(atoms.values) as Record<string, unknown>)
                }>
                <YStack gap="5xl">
                  <TextField name="endpoint" label="Endpoint" required={true} />
                  <TextField
                    name="authorization"
                    label="Authorization"
                    details="Sent as the Authorization header, when given."
                    placeholder="Bearer <token>"
                  />
                  <Field name="query" required={true}>
                    <Field.Label>Operation</Field.Label>
                    <TextArea rows={12} fontFamily="code" fontSize="sm" />
                  </Field>
                  <Field name="variables">
                    <Field.Label>Variables</Field.Label>
                    <TextArea rows={5} fontFamily="code" fontSize="sm" />
                  </Field>
                </YStack>
              </Form>
            </YStack>
            <YStack
              flexGrow={1}
              flexShrink={1}
              flexBasis="0% max-md:auto"
              minWidth={0}
              gap="3xl"
              role="region"
              aria-label="Response"
              aria-live="polite"
              aria-busy={sending}>
              <XStack alignItems="center" flexWrap="wrap" gap="3xl">
                <GroupTitle>Response</GroupTitle>
                {result && "status" in result ? (
                  <CodeTag theme={result.ok ? "success" : "danger"}>
                    {`${result.status}${result.statusText ? ` ${result.statusText}` : ""}`}
                  </CodeTag>
                ) : null}
                {result ? (
                  <BodyText size="sm" color="subtle" paddingVertical={0}>
                    {`${result.time} ms`}
                  </BodyText>
                ) : null}
              </XStack>
              {sending ? (
                <BodyText color="subtle" paddingVertical={0}>
                  Sending…
                </BodyText>
              ) : !result ? (
                <View
                  padding="5xl"
                  borderWidth={1}
                  borderStyle="dashed"
                  borderColor="hairline"
                  borderRadius="container"
                  alignItems="center">
                  <BodyText
                    color="subtle"
                    paddingVertical={0}
                    textAlign="center">
                    Send the operation to see its response here.
                  </BodyText>
                </View>
              ) : "error" in result ? (
                <View theme="danger">
                  <BodyText color="primary" paddingVertical={0}>
                    {result.error}
                  </BodyText>
                </View>
              ) : result.body ? (
                <CodeBlock allowCopy={true} margin={0}>
                  <Code lang="json">{result.body}</Code>
                </CodeBlock>
              ) : (
                <BodyText color="subtle" paddingVertical={0}>
                  Empty body
                </BodyText>
              )}
            </YStack>
          </XStack>
        </Modal.Content>
        <Modal.Footer>
          <Modal.Footer.Actions.Secondary>
            <Button
              variant="quaternary"
              size="sm"
              onPress={() => setOpen(false)}>
              <Button.Text>Close</Button.Text>
            </Button>
          </Modal.Footer.Actions.Secondary>
          <Modal.Footer.Actions.Primary>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              disabled={sending}
              {...({ form: formName } as object)}>
              <Button.Text>{sending ? "Sending…" : "Send"}</Button.Text>
            </Button>
          </Modal.Footer.Actions.Primary>
        </Modal.Footer>
      </Modal.Frame>
    </Modal>
  );
};

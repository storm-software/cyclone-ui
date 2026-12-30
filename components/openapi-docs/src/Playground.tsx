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
import { InlineCodeText } from "@cyclone-ui/inline-code-text";
import { Input } from "@cyclone-ui/input";
import { MarkdownPreview } from "@cyclone-ui/markdown-editor/MarkdownPreview";
import { Modal } from "@cyclone-ui/modal";
import { TextArea } from "@cyclone-ui/text-area";
import { View } from "@tamagui/core";
import { XStack, YStack } from "@tamagui/stacks";
import type { ReactNode } from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CodeTag, ContentTypeTag, OpenAPIMethodLabel } from "./MethodLabel";
import type {
  OpenAPIDocument,
  OpenAPIParameter,
  OpenAPIRequestBody,
  OperationEntry
} from "./openapi";
import {
  buildRequest,
  flattenSchema,
  getAuthRequirements,
  getMediaSample,
  getSample,
  pickMediaType,
  resolve
} from "./openapi";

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
  value === undefined || value === null
    ? ""
    : typeof value === "string"
      ? value
      : JSON.stringify(value);

// Path and required parameters start with an example value, optional ones
// only with one the document gives.
const getInitialValue = (
  document: OpenAPIDocument,
  parameter: OpenAPIParameter
) => {
  const schema = flattenSchema(document, parameter.schema);

  return toText(
    parameter.example ??
      (parameter.required || parameter.in === "path"
        ? getSample(document, parameter.schema)
        : (schema?.example ?? schema?.default))
  );
};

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

const PARAMETER_GROUPS = [
  ["path", "Path"],
  ["query", "Query"],
  ["header", "Headers"],
  ["cookie", "Cookies"]
] as const;

export interface OpenAPIPlaygroundProps {
  document: OpenAPIDocument;
  entry: OperationEntry;
  /** The initial server URL. */
  serverUrl: string;
  /** The operation's title, shown as the dialog title. */
  title: string;
}

/**
 * A "Try it" button that opens a dialog to fill in the operation's server,
 * credentials, parameters and body, send it with `fetch()` and see the response.
 */
export const OpenAPIPlayground = ({
  document,
  entry,
  serverUrl,
  title
}: OpenAPIPlaygroundProps) => {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<PlaygroundResult>();
  const formName = `openapi-playground-${useId()}`;
  const auth = useMemo(
    () => getAuthRequirements(document, entry.operation)[0] ?? [],
    [document, entry]
  );
  const media = useMemo(
    () =>
      pickMediaType(
        resolve<OpenAPIRequestBody>(document, entry.operation.requestBody)
          ?.content
      ),
    [document, entry]
  );
  const initialValues = useMemo(
    () => ({
      server: serverUrl,
      ...Object.fromEntries(
        entry.parameters.map((parameter, index) => [
          `param${index}`,
          getInitialValue(document, parameter)
        ])
      ),
      ...Object.fromEntries(auth.map((_, index) => [`auth${index}`, ""])),
      body: media
        ? (() => {
            const sample = getMediaSample(document, media[1]);

            return typeof sample === "string"
              ? sample
              : sample === undefined
                ? ""
                : JSON.stringify(sample, null, 2);
          })()
        : ""
    }),
    [document, entry, auth, media, serverUrl]
  );

  const send = async (values: Record<string, unknown>) => {
    const request = buildRequest(document, entry, {
      serverUrl: toText(values.server),
      parameters: Object.fromEntries(
        entry.parameters.map((parameter, index) => [
          `${parameter.in}:${parameter.name}`,
          toText(values[`param${index}`])
        ])
      ),
      auth: Object.fromEntries(
        auth.map((item, index) => [item.key, toText(values[`auth${index}`])])
      ),
      body: media ? toText(values.body) : undefined
    });

    setSending(true);
    const start = Date.now();
    try {
      const response = await fetch(request.url, {
        method: request.method,
        headers: request.headers,
        body: request.body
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
            {entry.operation.deprecated ? (
              <CodeTag>DEPRECATED</CodeTag>
            ) : null}
            {entry.operation.description ? (
              // a div: the Markdown renders blocks, which a <p> can't hold
              <Modal.Description render="div">
                <MarkdownPreview
                  source={entry.operation.description}
                  gap="xl"
                />
              </Modal.Description>
            ) : null}
            <XStack alignItems="center" gap="2xl" minWidth={0} marginTop="lg">
              {/* same tag-to-path spacing as the endpoint bar */}
              <OpenAPIMethodLabel marginRight="lg">
                {entry.method}
              </OpenAPIMethodLabel>
              <InlineCodeText
                size="sm"
                color="emphasis"
                // drops the cap height 1px, to line up with the tag's text
                paddingTop="md"
                paddingBottom={0}
                paddingHorizontal={0}
                borderWidth={0}
                backgroundColor="transparent"
                numberOfLines={1}>
                {entry.path}
              </InlineCodeText>
            </XStack>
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
                  <TextField name="server" label="Server" required={true} />
                  {auth.length > 0 ? (
                    <YStack gap="3xl">
                      <GroupTitle>Authorization</GroupTitle>
                      {auth.map((item, index) => (
                        <TextField
                          key={item.key}
                          name={`auth${index}`}
                          label={item.name}
                          details={`${item.location} · ${item.key}`}
                          placeholder={item.value}
                        />
                      ))}
                    </YStack>
                  ) : null}
                  {PARAMETER_GROUPS.map(([location, label]) => {
                    const items = entry.parameters.flatMap(
                      (parameter, index) =>
                        parameter.in === location ? [{ parameter, index }] : []
                    );
                    if (items.length === 0) {
                      return null;
                    }

                    return (
                      <YStack key={location} gap="3xl">
                        <GroupTitle>{label}</GroupTitle>
                        {items.map(({ parameter, index }) => (
                          <TextField
                            key={parameter.name}
                            name={`param${index}`}
                            label={parameter.name}
                            details={parameter.description}
                            required={
                              parameter.required ?? parameter.in === "path"
                            }
                          />
                        ))}
                      </YStack>
                    );
                  })}
                  {media ? (
                    <YStack gap="3xl">
                      <XStack alignItems="center" gap="3xl">
                        <GroupTitle>Body</GroupTitle>
                        <ContentTypeTag>{media[0]}</ContentTypeTag>
                      </XStack>
                      <Field name="body">
                        <Field.Label>Request body</Field.Label>
                        <TextArea rows={12} fontFamily="code" fontSize="sm" />
                      </Field>
                    </YStack>
                  ) : null}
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
                    Send the request to see its response here.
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

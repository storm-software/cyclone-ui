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
import {
  Code,
  CodeBlock,
  CodeBlockTab,
  CodeBlockTabs,
  CodeBlockTabsList,
  CodeBlockTabsTrigger
} from "@cyclone-ui/code-block";
import {
  HeadingLargeText,
  HeadingMediumText,
  HeadingTitleText
} from "@cyclone-ui/heading-text";
import { InlineCodeText } from "@cyclone-ui/inline-code-text";
import { Link } from "@cyclone-ui/link";
import { MarkdownPreview } from "@cyclone-ui/markdown-editor/MarkdownPreview";
import {
  CodeTag,
  ContentTypeTag,
  DataColorTag
} from "@cyclone-ui/openapi-docs/MethodLabel";
import {
  ApiDocsColumns,
  apiSectionId,
  DocsHeading,
  DownloadSpecButton,
  getSchemaRefName,
  OpenAPIEndpoint,
  OpenAPIPanel,
  OpenAPISchemaFields,
  OpenAPISection,
  OpenAPITypeLinksContext,
  useTypeLink
} from "@cyclone-ui/openapi-docs/OpenAPIDocs";
import { TypeTable } from "@cyclone-ui/type-table";
import { styled, View, withStaticProperties } from "@tamagui/core";
import { XStack, YStack } from "@tamagui/stacks";
import type { GetProps } from "@tamagui/web";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import type {
  AsyncAPIAuthRequirement,
  AsyncAPIDocument,
  AsyncAPIMessage,
  AsyncAPIOperationEntry,
  AsyncAPISchema
} from "./asyncapi";
import {
  asSchemaRoot,
  canConnect,
  getAuthRequirements,
  getChannelUrl,
  getCodeSamples,
  getMessageSample,
  getOperations,
  getOperationTitle,
  getParameters,
  getServerUrl,
  groupOperationsByTag,
  resolveRef
} from "./asyncapi";
import { AsyncAPIPlayground } from "./Playground";

const Markdown = ({ source }: { source?: string }) =>
  source ? <MarkdownPreview source={source} gap="xl" /> : null;

const Muted = ({ children }: { children: ReactNode }) => (
  <BodyText color="subtle" paddingVertical={0}>
    {children}
  </BodyText>
);

const AsideTitle = styled(BodyText, {
  name: "AsyncAPIAsideTitle",
  size: "sm",
  fontWeight: "medium",
  color: "emphasis",
  paddingVertical: 0
});

const formatSample = (value: unknown) =>
  typeof value === "string" ? value : JSON.stringify(value, null, 2);

const AuthRow = ({ auth }: { auth: AsyncAPIAuthRequirement }) => (
  <YStack gap="md" paddingHorizontal="3xl" paddingVertical="2xl">
    <XStack alignItems="center" flexWrap="wrap" gap="xl">
      <DataColorTag>{auth.location}</DataColorTag>
      <InlineCodeText
        size="sm"
        color="subtle"
        fontWeight="600"
        paddingTop="md"
        paddingBottom={0}
        borderWidth={0}
        backgroundColor="transparent">
        {auth.name}
      </InlineCodeText>
      {auth.value ? (
        <InlineCodeText
          size="xs"
          color="subtle"
          paddingTop="xs"
          paddingBottom={0}
          borderWidth={0}
          backgroundColor="transparent">
          {auth.value}
        </InlineCodeText>
      ) : null}
    </XStack>
    <Markdown source={auth.scheme.description} />
  </YStack>
);

export interface AsyncAPIMessageViewProps {
  document: AsyncAPIDocument;
  /** The message's key, such as `PlanetCreated`. */
  messageId: string;
  message: AsyncAPIMessage;
  id: string;
}

/** A message's title, description, payload fields and header fields. */
export const AsyncAPIMessageView = ({
  document,
  messageId,
  message,
  id
}: AsyncAPIMessageViewProps) => {
  const root = asSchemaRoot(document);
  const link = useTypeLink(messageId);

  return (
    <YStack
      render="section"
      aria-labelledby={`${id}-title`}
      gap="4xl"
      paddingHorizontal="3xl"
      paddingVertical="2xl">
      <YStack gap="md">
        <XStack alignItems="center" flexWrap="wrap" gap="xl">
          <BodyText
            id={`${id}-title`}
            color="emphasis"
            fontWeight="medium"
            paddingTop="xs"
            paddingBottom={0}>
            {message.title ?? message.name ?? messageId}
          </BodyText>
          {/* documented under another operation: link there */}
          {link && link !== `#${id}-title` ? (
            <Link
              href={link}
              textDecorationLine="none"
              aria-label={`${messageId} message`}>
              <DataColorTag>{messageId}</DataColorTag>
            </Link>
          ) : (
            <DataColorTag>{messageId}</DataColorTag>
          )}
          {message.contentType ? (
            <ContentTypeTag>{message.contentType}</ContentTypeTag>
          ) : null}
        </XStack>
        {message.summary ? <Muted>{message.summary}</Muted> : null}
        <Markdown source={message.description} />
      </YStack>
      {message.payload ? (
        <YStack gap="xl">
          <AsideTitle>Payload</AsideTitle>
          <OpenAPISchemaFields
            document={root}
            schema={message.payload}
            id={`${id}-payload`}
            mode="response"
          />
        </YStack>
      ) : null}
      {message.headers ? (
        <YStack gap="xl">
          <AsideTitle>Headers</AsideTitle>
          <OpenAPISchemaFields
            document={root}
            schema={message.headers}
            id={`${id}-headers`}
            mode="response"
            label="Header"
          />
        </YStack>
      ) : null}
    </YStack>
  );
};

export interface AsyncAPIOperationProps extends Omit<
  GetProps<typeof XStack>,
  "id"
> {
  /** A parsed AsyncAPI 3.x document. Only internal `$ref`s are followed. */
  document: AsyncAPIDocument;
  /** The operation's key in `operations`. */
  operationId: string;
  /** Show a "Try it" button that connects over WebSocket or Server-Sent Events. @defaultValue true */
  playground?: boolean;
}

const OperationView = ({
  document,
  entry,
  playground = true,
  ...props
}: Omit<AsyncAPIOperationProps, "operationId"> & {
  entry: AsyncAPIOperationEntry;
}) => {
  const { id, operation, channel, messages, servers } = entry;
  const server = servers[0]?.server;
  const title = getOperationTitle(entry);
  const root = asSchemaRoot(document);
  const auth = getAuthRequirements(document, entry);
  const parameters = getParameters(document, channel);
  const wsQuery = resolveRef<AsyncAPISchema>(
    document,
    channel.bindings?.ws?.query
  );
  const wsHeaders = resolveRef<AsyncAPISchema>(
    document,
    channel.bindings?.ws?.headers
  );
  const samples = useMemo(
    () => getCodeSamples(document, entry),
    [document, entry]
  );
  const [messageId, setMessageId] = useState(messages[0]?.id ?? "");

  return (
    <XStack
      render="article"
      id={id}
      aria-labelledby={`${id}-title`}
      flexDirection="row max-lg:column"
      alignItems="flex-start max-lg:stretch"
      gap="7xl max-lg:5xl"
      {...props}>
      {/* flex-basis 0 collapses the column once it stacks */}
      <YStack
        flexGrow={1}
        flexShrink={1}
        flexBasis="0% max-lg:auto"
        minWidth={0}
        gap="5xl">
        <YStack gap="4xl">
          <YStack gap="md">
            <DocsHeading id={`${id}-title`}>
              <HeadingMediumText id={`${id}-title`} marginVertical={0}>
                {title}
              </HeadingMediumText>
            </DocsHeading>
            {operation.title && operation.summary ? (
              <Muted>{operation.summary}</Muted>
            ) : null}
            <Markdown source={operation.description ?? channel.description} />
          </YStack>
          {/* the servers stay close to the endpoint they serve */}
          <YStack gap="2xl">
            <OpenAPIEndpoint
              method={operation.action}
              path={channel.address ?? ""}
              serverUrl={server ? getServerUrl(server) : ""}>
              {playground && canConnect(server) ? (
                <AsyncAPIPlayground
                  protocol={server!.protocol}
                  url={getChannelUrl(document, entry)}
                  title={title}
                  description={
                    (operation.title ? operation.summary : undefined) ??
                    operation.description ??
                    channel.description
                  }
                  message={
                    messages[0]
                      ? formatSample(
                          getMessageSample(document, messages[0].message)
                        )
                      : ""
                  }
                />
              ) : null}
            </OpenAPIEndpoint>
            {servers.map(item => (
              <XStack
                key={item.id}
                alignItems="center"
                flexWrap="wrap"
                gap="2xl">
                <AsideTitle>{item.server.title ?? item.id}</AsideTitle>
                <InlineCodeText
                  size="sm"
                  color="subtle"
                  borderWidth={0}
                  backgroundColor="transparent">
                  {getServerUrl(item.server)}
                </InlineCodeText>
              </XStack>
            ))}
          </YStack>
        </YStack>

        {auth.length > 0 ? (
          <OpenAPISection id={`${id}-authorization`} title="Authorization">
            <OpenAPIPanel>
              {auth.map((item, index) => (
                <View
                  key={item.key}
                  borderTopWidth={index > 0 ? 1 : 0}
                  borderColor="hairline">
                  <AuthRow auth={item} />
                </View>
              ))}
            </OpenAPIPanel>
          </OpenAPISection>
        ) : null}

        {parameters.length > 0 ? (
          <OpenAPISection id={`${id}-parameters`} title="Address Parameters">
            <TypeTable
              id={`${id}-parameters-table`}
              label="Parameter"
              type={Object.fromEntries(
                parameters.map(({ name, parameter }) => [
                  name,
                  {
                    type: parameter.enum
                      ? parameter.enum
                          .map(value => JSON.stringify(value))
                          .join(" | ")
                      : "string",
                    typeDescription: parameter.location
                      ? `location: ${parameter.location}`
                      : undefined,
                    description: parameter.description,
                    default: parameter.default,
                    required: true
                  }
                ])
              )}
            />
          </OpenAPISection>
        ) : null}

        {wsQuery ? (
          <OpenAPISection id={`${id}-query`} title="Query Parameters">
            <OpenAPISchemaFields
              document={root}
              schema={wsQuery}
              id={`${id}-query-table`}
              mode="request"
              label="Parameter"
            />
          </OpenAPISection>
        ) : null}

        {wsHeaders ? (
          <OpenAPISection id={`${id}-headers`} title="Header Parameters">
            <OpenAPISchemaFields
              document={root}
              schema={wsHeaders}
              id={`${id}-headers-table`}
              mode="request"
              label="Header"
            />
          </OpenAPISection>
        ) : null}

        {messages.length > 0 ? (
          <OpenAPISection id={`${id}-messages`} title="Messages">
            <OpenAPIPanel>
              {messages.map((item, index) => (
                <View
                  key={item.id}
                  borderTopWidth={index > 0 ? 1 : 0}
                  borderColor="hairline">
                  <AsyncAPIMessageView
                    document={document}
                    messageId={item.id}
                    message={item.message}
                    id={`${id}-message-${item.id}`}
                  />
                </View>
              ))}
            </OpenAPIPanel>
          </OpenAPISection>
        ) : null}
      </YStack>

      <YStack
        render="aside"
        aria-label="Examples"
        width="400px max-lg:100%"
        flexShrink={0}
        gap="4xl"
        position="sticky max-lg:relative"
        top="4xl max-lg:auto">
        {samples.length > 0 ? (
          <YStack gap="2xl">
            <AsideTitle>Code Sample</AsideTitle>
            {samples.map(sample => (
              <CodeBlock key={sample.id} allowCopy={true} margin={0}>
                <Code lang={sample.language}>{sample.code}</Code>
              </CodeBlock>
            ))}
          </YStack>
        ) : null}

        {messages.length > 0 ? (
          <YStack gap="2xl">
            <AsideTitle>
              {operation.action === "send"
                ? "Example Message"
                : "Example Received Message"}
            </AsideTitle>
            <CodeBlockTabs
              value={messageId}
              onValueChange={setMessageId}
              margin={0}>
              <CodeBlockTabsList aria-label="Message">
                {messages.map(item => (
                  <CodeBlockTabsTrigger
                    key={item.id}
                    value={item.id}
                    borderTopLeftRadius="tab"
                    borderTopRightRadius="tab">
                    {item.message.name ?? item.id}
                  </CodeBlockTabsTrigger>
                ))}
              </CodeBlockTabsList>
              {messages.map(item => {
                const sample = getMessageSample(document, item.message);

                return (
                  <CodeBlockTab key={item.id} value={item.id}>
                    {sample === undefined ? (
                      <View paddingHorizontal="3xl" paddingVertical="2xl">
                        <Muted>No payload</Muted>
                      </View>
                    ) : (
                      <CodeBlock allowCopy={true}>
                        <Code lang="json">{formatSample(sample)}</Code>
                      </CodeBlock>
                    )}
                  </CodeBlockTab>
                );
              })}
            </CodeBlockTabs>
          </YStack>
        ) : null}
      </YStack>
    </XStack>
  );
};

/**
 * One operation of an AsyncAPI document: its action, channel address,
 * servers, authorization, parameters and messages, with a code sample and
 * example messages beside them.
 */
export const AsyncAPIOperation = ({
  document,
  operationId,
  ...props
}: AsyncAPIOperationProps) => {
  const entry = useMemo(
    () => getOperations(document).find(item => item.id === operationId),
    [document, operationId]
  );

  return entry ? (
    <OperationView document={document} entry={entry} {...props} />
  ) : null;
};

// Each message, and each schema a message payload refers to, links to the
// first operation showing it.
const getTypeLinks = (
  document: AsyncAPIDocument,
  operations: AsyncAPIOperationEntry[]
) => {
  const root = asSchemaRoot(document);
  const links = new Map<string, string>();
  for (const { id, messages } of operations) {
    for (const item of messages) {
      const anchor = `#${id}-message-${item.id}-title`;
      for (const name of [
        item.id,
        getSchemaRefName(root, item.message.payload)
      ]) {
        if (name && !links.has(name)) {
          links.set(name, anchor);
        }
      }
    }
  }

  return links;
};

const AsyncAPIDocsFrame = styled(YStack, {
  name: "AsyncAPIDocs",
  width: "100%",
  gap: "9xl"
});

export interface AsyncAPIDocsProps extends GetProps<typeof AsyncAPIDocsFrame> {
  /** A parsed AsyncAPI 3.x document. Only internal `$ref`s are followed. */
  document: AsyncAPIDocument;
  /** Hide the document's title, version and description. */
  hideInfo?: boolean;
  /** Show a "Try it" button on WebSocket and Server-Sent Events operations. @defaultValue true */
  playground?: boolean;
  /** Pin a table of contents of the tags and operations to the right. */
  tableOfContents?: boolean;
}

const AsyncAPIDocsImpl = ({
  document,
  hideInfo = false,
  playground = true,
  tableOfContents = false,
  ...props
}: AsyncAPIDocsProps) => {
  const groups = useMemo(() => groupOperationsByTag(document), [document]);
  const links = useMemo(
    () =>
      getTypeLinks(
        document,
        groups.flatMap(group => group.operations)
      ),
    [document, groups]
  );
  const contents = useMemo(
    () =>
      tableOfContents
        ? groups.flatMap(group => [
            ...(group.tag
              ? [
                  {
                    title: group.tag,
                    url: `#${apiSectionId(group.tag)}`,
                    depth: 2
                  }
                ]
              : []),
            ...group.operations.map(entry => ({
              title: getOperationTitle(entry),
              url: `#${entry.id}`,
              depth: group.tag ? 3 : 2
            }))
          ])
        : undefined,
    [groups, tableOfContents]
  );

  return (
    <OpenAPITypeLinksContext.Provider value={links}>
      <ApiDocsColumns items={contents}>
        <AsyncAPIDocsFrame {...props}>
          {hideInfo ? null : (
            <YStack render="header" gap="md">
              <XStack
                width="100%"
                flexDirection="row max-md:column"
                alignItems="center max-md:flex-start"
                gap="3xl">
                <XStack
                  alignItems="center"
                  flexGrow={1}
                  flexShrink={1}
                  flexBasis="0px max-md:auto"
                  minWidth={0}
                  maxWidth="100%"
                  flexWrap="wrap"
                  gap="3xl">
                  <DocsHeading id="api-title">
                    <HeadingTitleText id="api-title" marginVertical={0}>
                      {document.info.title}
                    </HeadingTitleText>
                  </DocsHeading>
                  <CodeTag theme="brand">{`v${document.info.version}`}</CodeTag>
                </XStack>
                <DownloadSpecButton
                  spec={document}
                  name={document.info.title}
                  label="Download AsyncAPI specification"
                />
              </XStack>
              <Markdown source={document.info.description} />
            </YStack>
          )}
          {groups.map(group => (
            <YStack
              key={group.tag ?? ""}
              render="section"
              aria-label={group.tag ?? "Operations"}
              gap="7xl">
              {group.tag ? (
                <YStack gap="md">
                  <DocsHeading id={apiSectionId(group.tag)}>
                    <HeadingLargeText
                      id={apiSectionId(group.tag)}
                      marginVertical={0}>
                      {group.tag}
                    </HeadingLargeText>
                  </DocsHeading>
                  <Markdown source={group.description} />
                </YStack>
              ) : null}
              {group.operations.map((entry, index) => (
                <YStack
                  key={entry.id}
                  paddingTop={index > 0 ? "7xl" : 0}
                  borderTopWidth={index > 0 ? 1 : 0}
                  borderColor="hairline">
                  <OperationView
                    document={document}
                    entry={entry}
                    playground={playground}
                  />
                </YStack>
              ))}
            </YStack>
          ))}
        </AsyncAPIDocsFrame>
      </ApiDocsColumns>
    </OpenAPITypeLinksContext.Provider>
  );
};

export const AsyncAPIDocs = withStaticProperties(AsyncAPIDocsImpl, {
  Operation: AsyncAPIOperation,
  Message: AsyncAPIMessageView,
  Playground: AsyncAPIPlayground
});

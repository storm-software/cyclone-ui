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
import { CopyButton } from "@cyclone-ui/copy-button";
import {
  HeadingLargeText,
  HeadingMediumText,
  HeadingTitleText
} from "@cyclone-ui/heading-text";
import { InlineCodeText } from "@cyclone-ui/inline-code-text";
import { MarkdownPreview } from "@cyclone-ui/markdown-editor/MarkdownPreview";
import { CodeTag, DataColorTag } from "@cyclone-ui/openapi-docs/MethodLabel";
import {
  ApiDocsColumns,
  DocsHeading,
  DownloadSpecButton,
  OpenAPIPanel,
  OpenAPISchemaFields,
  OpenAPISection
} from "@cyclone-ui/openapi-docs/OpenAPIDocs";
import type { ThemeName } from "@tamagui/core";
import { styled, withStaticProperties } from "@tamagui/core";
import { XStack, YStack } from "@tamagui/stacks";
import type { GetProps } from "@tamagui/web";
import type { ReactNode } from "react";
import { useId, useMemo, useState } from "react";
import type {
  MCPBearerAuth,
  MCPServerDocument,
  MCPTool,
  MCPToolHint
} from "./mcp";
import {
  asSchemaRoot,
  getClientConfigs,
  getToolCallSample,
  getToolHints,
  getToolId,
  getToolResultSample,
  getToolTitle,
  hasArguments
} from "./mcp";

const Markdown = ({ source }: { source?: string }) =>
  source ? <MarkdownPreview source={source} gap="xl" /> : null;

const Muted = ({ children }: { children: ReactNode }) => (
  <BodyText color="subtle" paddingVertical={0}>
    {children}
  </BodyText>
);

const AsideTitle = styled(BodyText, {
  name: "ModelContextProtocolAsideTitle",
  size: "sm",
  fontWeight: "medium",
  color: "emphasis",
  paddingVertical: 0
});

const PanelTitle = styled(BodyText, {
  name: "ModelContextProtocolPanelTitle",
  fontWeight: "medium",
  color: "emphasis",
  paddingVertical: 0
});

const HINT_THEMES: Record<MCPToolHint, ThemeName> = {
  "read-only": "success",
  destructive: "danger",
  idempotent: "info",
  "open world": "warning"
};

const formatJson = (value: unknown) => JSON.stringify(value, null, 2);

const SECRET_MASK = "•".repeat(32);

interface CopyFieldProps {
  label: string;
  value: string;
  /** Mask the value on screen. It still copies in full. */
  secret?: boolean;
}

/** A labelled, read-only value with a copy button. */
const CopyField = ({ label, value, secret = false }: CopyFieldProps) => {
  const id = useId();

  return (
    <YStack gap="xl">
      <AsideTitle id={id}>{label}</AsideTitle>
      <OpenAPIPanel
        role="group"
        aria-labelledby={id}
        flexDirection="row"
        alignItems="center"
        gap="2xl"
        minHeight={42}
        paddingLeft="2xl"
        paddingRight="lg"
        paddingVertical="lg">
        <XStack
          flex={1}
          minWidth={0}
          overflowX="auto"
          overflowY="hidden"
          style={{ scrollbarWidth: "none" }}>
          <InlineCodeText
            size="sm"
            color="emphasis"
            paddingHorizontal={0}
            paddingTop="md"
            paddingBottom={0}
            borderWidth={0}
            backgroundColor="transparent"
            whiteSpace="nowrap"
            aria-label={secret ? `${label} (hidden)` : undefined}>
            {secret ? SECRET_MASK : value}
          </InlineCodeText>
        </XStack>
        <CopyButton
          value={value}
          aria-label={`Copy ${label}`}
          variant="ghost"
          size="sm"
        />
      </OpenAPIPanel>
    </YStack>
  );
};

/** Client configurations as tabs, each with where it goes. */
const ClientConfigs = ({
  document,
  bearer
}: {
  document: MCPServerDocument;
  bearer?: MCPBearerAuth;
}) => {
  const configs = useMemo(
    () => getClientConfigs(document, bearer),
    [document, bearer]
  );
  const [selected, setSelected] = useState(configs[0]!.id);
  const config = configs.find(item => item.id === selected) ?? configs[0]!;

  return (
    <YStack gap="xl">
      <Markdown source={config.description} />
      <CodeBlockTabs value={selected} onValueChange={setSelected} margin={0}>
        <CodeBlockTabsList aria-label="MCP client">
          {configs.map(item => (
            <CodeBlockTabsTrigger
              key={item.id}
              value={item.id}
              borderTopLeftRadius="tab"
              borderTopRightRadius="tab">
              {item.label}
            </CodeBlockTabsTrigger>
          ))}
        </CodeBlockTabsList>
        {configs.map(item => (
          <CodeBlockTab key={item.id} value={item.id}>
            <CodeBlock allowCopy={true}>
              <Code lang={item.language}>{item.code}</Code>
            </CodeBlock>
          </CodeBlockTab>
        ))}
      </CodeBlockTabs>
    </YStack>
  );
};

const AuthPanel = ({
  id,
  title,
  label,
  description,
  children
}: {
  id: string;
  title: string;
  label?: ReactNode;
  description: string;
  children: ReactNode;
}) => (
  <OpenAPIPanel
    render="section"
    aria-labelledby={id}
    paddingHorizontal="3xl"
    paddingVertical="2xl"
    gap="3xl">
    <YStack gap="md">
      <XStack alignItems="center" flexWrap="wrap" gap="xl">
        <PanelTitle id={id}>{title}</PanelTitle>
        {label}
      </XStack>
      <Markdown source={description} />
    </YStack>
    {children}
  </OpenAPIPanel>
);

export interface ModelContextProtocolConnectionProps {
  document: MCPServerDocument;
  /** Shown at the end of the OAuth 2.0 panel, such as buttons to regenerate the secret or turn OAuth off. */
  oauthActions?: ReactNode;
  /** Shown at the end of the Bearer Token panel, such as a link to create an API key. */
  bearerActions?: ReactNode;
}

/**
 * How to connect an MCP client: the server URL, OAuth 2.0 client credentials,
 * and bearer token setup with ready-to-copy client configurations.
 */
export const ModelContextProtocolConnection = ({
  document,
  oauthActions,
  bearerActions
}: ModelContextProtocolConnectionProps) => {
  const { oauth, bearer } = document.auth ?? {};

  return (
    <OpenAPISection
      id="connect-title"
      title="Connect"
      description={
        <Muted>Add this server to any MCP client over Streamable HTTP.</Muted>
      }>
      <CopyField label="Server URL" value={document.url} />

      {oauth ? (
        <AuthPanel
          id="connect-oauth"
          title="OAuth 2.0"
          label={bearer ? <CodeTag theme="success">recommended</CodeTag> : null}
          description={
            oauth.description ??
            "Clients such as Claude Desktop, Claude Code, and Cursor sign in with your account when they first connect. No keys to manage."
          }>
          {oauth.clientId ? (
            <CopyField label="Client ID" value={oauth.clientId} />
          ) : null}
          {oauth.clientSecret ? (
            <CopyField
              label="Client Secret"
              value={oauth.clientSecret}
              secret={true}
            />
          ) : null}
          {bearer ? null : <ClientConfigs document={document} />}
          {oauthActions}
        </AuthPanel>
      ) : null}

      {bearer ? (
        <AuthPanel
          id="connect-bearer"
          title="Bearer Token"
          description={
            bearer.description ??
            "Works with any MCP client that supports custom headers. Replace the token placeholder with your key."
          }>
          <ClientConfigs document={document} bearer={bearer} />
          {bearerActions}
        </AuthPanel>
      ) : null}

      {oauth || bearer ? null : <ClientConfigs document={document} />}
    </OpenAPISection>
  );
};

export interface ModelContextProtocolToolProps extends Omit<
  GetProps<typeof XStack>,
  "id"
> {
  /** The tool, as listed by `tools/list`. */
  tool: MCPTool;
}

/**
 * One tool of an MCP server: its name, behavior hints, description, and
 * input and output schemas, with an example call and result beside them.
 */
export const ModelContextProtocolTool = ({
  tool,
  ...props
}: ModelContextProtocolToolProps) => {
  const id = getToolId(tool);
  const title = getToolTitle(tool);
  const hints = getToolHints(tool);
  const call = useMemo(() => getToolCallSample(tool), [tool]);
  const result = useMemo(() => getToolResultSample(tool), [tool]);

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
        <YStack gap="md">
          <XStack alignItems="center" flexWrap="wrap" gap="xl">
            <DocsHeading id={`${id}-title`}>
              <HeadingMediumText id={`${id}-title`} marginVertical={0}>
                {title}
              </HeadingMediumText>
            </DocsHeading>
            <DataColorTag>{tool.name}</DataColorTag>
            {hints.map(hint => (
              <CodeTag key={hint} theme={HINT_THEMES[hint]}>
                {hint}
              </CodeTag>
            ))}
          </XStack>
          <Markdown source={tool.description} />
        </YStack>

        <OpenAPISection id={`${id}-input`} title="Arguments">
          {hasArguments(tool) ? (
            <OpenAPISchemaFields
              document={asSchemaRoot(tool.inputSchema)}
              schema={tool.inputSchema}
              id={`${id}-input-table`}
              mode="request"
              label="Argument"
            />
          ) : (
            <Muted>This tool takes no arguments.</Muted>
          )}
        </OpenAPISection>

        {tool.outputSchema ? (
          <OpenAPISection id={`${id}-output`} title="Structured Output">
            <OpenAPISchemaFields
              document={asSchemaRoot(tool.outputSchema)}
              schema={tool.outputSchema}
              id={`${id}-output-table`}
              mode="response"
            />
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
        <YStack gap="2xl">
          <AsideTitle>Example Call</AsideTitle>
          <CodeBlock allowCopy={true} margin={0}>
            <Code lang="json">{formatJson(call)}</Code>
          </CodeBlock>
        </YStack>
        {result ? (
          <YStack gap="2xl">
            <AsideTitle>Example Result</AsideTitle>
            <CodeBlock allowCopy={true} margin={0}>
              <Code lang="json">{formatJson(result)}</Code>
            </CodeBlock>
          </YStack>
        ) : null}
      </YStack>
    </XStack>
  );
};

const ModelContextProtocolDocsFrame = styled(YStack, {
  name: "ModelContextProtocolDocs",
  width: "100%",
  gap: "9xl"
});

export interface ModelContextProtocolDocsProps
  extends
    GetProps<typeof ModelContextProtocolDocsFrame>,
    Omit<ModelContextProtocolConnectionProps, "document"> {
  /** The server: its info, URL, authorization, and `tools/list` result. */
  document: MCPServerDocument;
  /** Hide the server's title, version, and instructions. */
  hideInfo?: boolean;
  /** Hide the Connect section. */
  hideConnection?: boolean;
  /** Pin a table of contents of Connect, Tools, and each tool to the right. */
  tableOfContents?: boolean;
}

const ModelContextProtocolDocsImpl = ({
  document,
  hideInfo = false,
  hideConnection = false,
  tableOfContents = false,
  oauthActions,
  bearerActions,
  ...props
}: ModelContextProtocolDocsProps) => {
  const contents = useMemo(
    () =>
      tableOfContents
        ? [
            ...(hideConnection
              ? []
              : [{ title: "Connect", url: "#connect-title", depth: 2 }]),
            { title: "Tools", url: "#tools-title", depth: 2 },
            ...document.tools.map(tool => ({
              title: getToolTitle(tool),
              url: `#${getToolId(tool)}`,
              depth: 3
            }))
          ]
        : undefined,
    [document.tools, hideConnection, tableOfContents]
  );

  return (
    <ApiDocsColumns items={contents}>
      <ModelContextProtocolDocsFrame {...props}>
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
                    {document.serverInfo.title ?? document.serverInfo.name}
                  </HeadingTitleText>
                </DocsHeading>
                <CodeTag theme="brand">
                  {`v${document.serverInfo.version}`}
                </CodeTag>
              </XStack>
              <DownloadSpecButton
                spec={document}
                name={document.serverInfo.title ?? document.serverInfo.name}
                label="Download MCP server specification"
              />
            </XStack>
            <Markdown source={document.instructions} />
          </YStack>
        )}
        {hideConnection ? null : (
          <ModelContextProtocolConnection
            document={document}
            oauthActions={oauthActions}
            bearerActions={bearerActions}
          />
        )}
        <YStack render="section" aria-labelledby="tools-title" gap="7xl">
          <YStack gap="md">
            <DocsHeading id="tools-title">
              <HeadingLargeText id="tools-title" marginVertical={0}>
                Tools
              </HeadingLargeText>
            </DocsHeading>
            <Muted>
              {document.tools.length === 1
                ? "1 tool is available."
                : `${document.tools.length} tools are available.`}
            </Muted>
          </YStack>
          {document.tools.map((tool, index) => (
            <YStack
              key={tool.name}
              paddingTop={index > 0 ? "7xl" : 0}
              borderTopWidth={index > 0 ? 1 : 0}
              borderColor="hairline">
              <ModelContextProtocolTool tool={tool} />
            </YStack>
          ))}
        </YStack>
      </ModelContextProtocolDocsFrame>
    </ApiDocsColumns>
  );
};

export const ModelContextProtocolDocs = withStaticProperties(
  ModelContextProtocolDocsImpl,
  {
    Tool: ModelContextProtocolTool,
    Connection: ModelContextProtocolConnection
  }
);

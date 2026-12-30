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

import { Anchor } from "@cyclone-ui/anchor";
import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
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
  HeadingSmallText,
  HeadingTitleText
} from "@cyclone-ui/heading-text";
import { Download } from "@cyclone-ui/icons";
import { InlineCodeText } from "@cyclone-ui/inline-code-text";
import { MarkdownPreview } from "@cyclone-ui/markdown-editor/MarkdownPreview";
import type { TableOfContentsItem } from "@cyclone-ui/table-of-contents";
import { TableOfContents } from "@cyclone-ui/table-of-contents";
import { ToggleText } from "@cyclone-ui/toggle";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import type { TypeNode } from "@cyclone-ui/type-table";
import { TypeTable } from "@cyclone-ui/type-table";
import {
  isWeb,
  styled,
  useMedia,
  View,
  withStaticProperties
} from "@tamagui/core";
import { XStack, YStack } from "@tamagui/stacks";
import type { GetProps } from "@tamagui/web";
import type { ReactNode } from "react";
import { createContext, Fragment, useContext, useMemo, useState } from "react";
import {
  CodeTag,
  ContentTypeTag,
  DataColorTag,
  OpenAPIMethodLabel
} from "./MethodLabel";
import { OpenAPIPlayground } from "./Playground";
import type {
  AuthRequirement,
  HttpMethod,
  OpenAPIDocument,
  OpenAPIReference,
  OpenAPIRequestBody,
  OpenAPIResponse,
  OpenAPISchema,
  OperationEntry
} from "./openapi";
import {
  canFetch,
  flattenSchema,
  getAuthRequirements,
  getCodeSamples,
  getConstraints,
  getExampleRequest,
  getMediaSample,
  getOperations,
  getReferenceName,
  getTypeLabel,
  groupOperationsByTag,
  pickMediaType,
  resolve
} from "./openapi";

/**
 * Where each named type is documented on the page, as `#anchor`s keyed by
 * type name. The docs components fill it, so type references link there.
 */
export const OpenAPITypeLinksContext = createContext<
  ReadonlyMap<string, string>
>(new Map());

/** The `#anchor` where a named type is documented, if the page has one. */
export const useTypeLink = (name: string | null | undefined) => {
  const links = useContext(OpenAPITypeLinksContext);

  return name ? links.get(name) : undefined;
};

/** The schema name a value refers to, directly or as an array's items. */
export const getSchemaRefName = (
  document: OpenAPIDocument,
  raw: OpenAPISchema | OpenAPIReference | undefined
) =>
  getReferenceName(raw) ??
  getReferenceName(resolve<OpenAPISchema>(document, raw)?.items);

/** A bordered, rounded panel. */
export const OpenAPIPanel = styled(View, {
  name: "OpenAPIPanel",
  width: "100%",
  borderWidth: 1,
  borderColor: "hairline",
  borderRadius: "container",
  backgroundColor: "surface"
});

const RouteText = styled(InlineCodeText, {
  name: "OpenAPIRoute",
  size: "sm",
  paddingHorizontal: 0,
  // drops the cap height 1px, to line up with the method label's text
  paddingTop: "md",
  paddingBottom: 0,
  borderWidth: 0,
  backgroundColor: "transparent",
  color: "emphasis",
  // after `size`, which writes a heavy weight and a line box shorter than the glyphs
  fontWeight: "400",
  lineHeight: "24px",
  whiteSpace: "nowrap"
});

export interface OpenAPIEndpointProps extends Omit<
  GetProps<typeof OpenAPIPanel>,
  "children"
> {
  method: string;
  /** The path template, such as `/planets/{planetId}`. */
  path: string;
  /** Prefixed to the path in the copied URL. */
  serverUrl?: string;
  /** Strike the path through. */
  deprecated?: boolean;
  /** Actions after the copy button, such as the playground's "Try it" button. */
  children?: ReactNode;
}

/** The method and path of an operation, with its `{parameters}` highlighted and a copy button. */
export const OpenAPIEndpoint = ({
  method,
  path,
  serverUrl = "",
  deprecated = false,
  children,
  ...props
}: OpenAPIEndpointProps) => (
  <OpenAPIPanel
    flexDirection="row"
    alignItems="center"
    gap="2xl"
    minHeight={42}
    paddingLeft="2xl"
    paddingRight="lg"
    paddingVertical="lg"
    {...props}>
    <OpenAPIMethodLabel marginRight="md">{method}</OpenAPIMethodLabel>
    <XStack
      flex={1}
      minWidth={0}
      alignItems="center"
      overflowX="auto"
      overflowY="hidden"
      style={{ scrollbarWidth: "none" }}>
      {/* variables (`{id}`) and the slashes between segments */}
      {path.split(/(\{[^}]*\}|\/)/).map((part, index) =>
        part === "" ? null : index % 2 === 0 ? (
          <RouteText
            // eslint-disable-next-line react/no-array-index-key
            key={index}
            textDecorationLine={deprecated ? "line-through" : "none"}>
            {part}
          </RouteText>
        ) : part === "/" ? (
          // eslint-disable-next-line react/no-array-index-key
          <RouteText key={index} color="subtle">
            /
          </RouteText>
        ) : (
          <RouteText
            // eslint-disable-next-line react/no-array-index-key
            key={index}
            paddingHorizontal="xs"
            borderRadius="sm"
            textDecorationLine={deprecated ? "line-through" : "none"}>
            {part}
          </RouteText>
        )
      )}
    </XStack>
    <CopyButton
      value={`${serverUrl.replace(/\/$/, "")}${path}`}
      aria-label="Copy URL"
      variant="ghost"
      size="sm"
    />
    {children}
  </OpenAPIPanel>
);

const SectionTitle = styled(HeadingSmallText, {
  name: "OpenAPISectionTitle",
  marginVertical: 0
});

/** A heading with a permalink to its `id`. */
export const DocsHeading = ({
  id,
  children
}: {
  id: string;
  children: ReactNode;
}) => {
  // A phone's margin is too narrow for the link beside the heading's start.
  const narrow = useMedia()["max-md"] ?? false;

  return (
    <Anchor
      href={`#${id}`}
      permalinkLabel="Link to this section"
      direction={narrow ? "right" : "left"}>
      {children}
    </Anchor>
  );
};

/** A titled `<section>` with an optional label next to the title and actions at the end. */
export const OpenAPISection = ({
  id,
  title,
  label,
  actions,
  description,
  children
}: {
  id: string;
  title: ReactNode;
  /** Shown right after the title, such as a media type tag. */
  label?: ReactNode;
  /** Shown under the title, closer to it than the content is. */
  description?: ReactNode;
  /** Pushed to the end of the title row. */
  actions?: ReactNode;
  children: ReactNode;
}) => (
  <YStack render="section" aria-labelledby={id} gap="4xl">
    <YStack gap="md">
      <XStack alignItems="center" flexWrap="wrap" gap="3xl" minHeight={32}>
        <DocsHeading id={id}>
          <SectionTitle id={id}>{title}</SectionTitle>
        </DocsHeading>
        {label}
        {actions ? (
          <XStack alignItems="center" marginLeft="auto">
            {actions}
          </XStack>
        ) : null}
      </XStack>
      {description}
    </YStack>
    {children}
  </YStack>
);

const Markdown = ({ source }: { source?: string }) =>
  source ? <MarkdownPreview source={source} gap="xl" /> : null;

const Muted = ({ children }: { children: ReactNode }) => (
  <BodyText color="subtle" paddingVertical={0}>
    {children}
  </BodyText>
);

type SchemaMode = "request" | "response";

const formatDefault = (value: unknown) =>
  value === undefined ? undefined : JSON.stringify(value);

// The object whose fields a schema shows: itself, or an array's items.
const getFieldsSchema = (
  document: OpenAPIDocument,
  raw: OpenAPISchema | OpenAPIReference | undefined
) => {
  const schema = flattenSchema(document, raw);
  const target =
    schema?.items && !schema.properties
      ? { raw: schema.items, schema: flattenSchema(document, schema.items) }
      : { raw, schema };

  return target.schema?.properties ? target : undefined;
};

const NO_REFS: ReadonlySet<string> = new Set();

export interface OpenAPISchemaFieldsProps {
  document: OpenAPIDocument;
  schema: OpenAPISchema | OpenAPIReference | undefined;
  id: string;
  mode: SchemaMode;
  /** The heading of the name column. @defaultValue "Field" */
  label?: string;
  /** `$ref`s already expanded above, so recursive schemas stop. */
  seen?: ReadonlySet<string>;
}

/** An object schema's fields as a `TypeTable`, nesting the fields of object properties. */
export const OpenAPISchemaFields = ({
  document,
  schema: raw,
  id,
  mode,
  label = "Field",
  seen = NO_REFS
}: OpenAPISchemaFieldsProps) => {
  const fields = getFieldsSchema(document, raw);
  const links = useContext(OpenAPITypeLinksContext);

  if (!fields?.schema?.properties) {
    const schema = resolve<OpenAPISchema>(document, raw);

    return (
      <OpenAPIPanel paddingHorizontal="3xl" paddingVertical="2xl" gap="md">
        <BodyText color="subtle" fontWeight="medium" paddingVertical={0}>
          {getTypeLabel(document, raw)}
        </BodyText>
        {schema?.description ? <Muted>{schema.description}</Muted> : null}
      </OpenAPIPanel>
    );
  }

  const ref = (fields.raw as OpenAPIReference | undefined)?.$ref;
  const nextSeen = ref ? new Set([...seen, ref]) : seen;
  const required = new Set(fields.schema.required ?? []);
  const type: Record<string, TypeNode> = {};

  for (const [name, rawProperty] of Object.entries(fields.schema.properties)) {
    const property = flattenSchema(document, rawProperty);
    // request bodies never send read-only fields, responses never return write-only ones
    if (
      (mode === "request" && property?.readOnly) ||
      (mode === "response" && property?.writeOnly)
    ) {
      continue;
    }

    const nested = getFieldsSchema(document, rawProperty);
    const nestedRef = (nested?.raw as OpenAPIReference | undefined)?.$ref;
    const constraints = getConstraints(property);

    type[name] = {
      type: getTypeLabel(document, rawProperty, 1),
      typeDescriptionLink: links.get(
        getSchemaRefName(document, rawProperty) ?? ""
      ),
      typeDescription:
        constraints.length > 0 ? constraints.join(" · ") : undefined,
      description: property?.description,
      default: formatDefault(property?.default),
      required: required.has(name),
      deprecated: property?.deprecated,
      children:
        nested && !(nestedRef && nextSeen.has(nestedRef)) ? (
          <OpenAPISchemaFields
            document={document}
            schema={rawProperty}
            id={`${id}-${name}-fields`}
            mode={mode}
            seen={nextSeen}
          />
        ) : undefined
    };
  }

  return (
    <YStack gap="lg">
      {fields.raw !== raw ? (
        <Muted>{`Array of ${getTypeLabel(document, fields.raw, 1)}`}</Muted>
      ) : null}
      <TypeTable id={id} label={label} type={type} />
    </YStack>
  );
};

const PARAMETER_SECTIONS = [
  ["path", "Path Parameters"],
  ["query", "Query Parameters"],
  ["header", "Header Parameters"],
  ["cookie", "Cookie Parameters"]
] as const;

const AuthRow = ({ auth }: { auth: AuthRequirement }) => (
  <YStack gap="xl" paddingHorizontal="3xl" paddingVertical="2xl">
    <XStack alignItems="center" flexWrap="wrap" gap="xl">
      <DataColorTag>{auth.location}</DataColorTag>
      <InlineCodeText
        size="sm"
        color="emphasis"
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
    <Markdown source={auth.scheme?.description} />
    {auth.scopes.length > 0 ? (
      <Muted>{`Scopes: ${auth.scopes.join(", ")}`}</Muted>
    ) : null}
  </YStack>
);

const MediaTypeLabel = ({ children }: { children?: string }) =>
  children ? <ContentTypeTag>{children}</ContentTypeTag> : null;

const AsideTitle = styled(BodyText, {
  name: "OpenAPIAsideTitle",
  size: "sm",
  fontWeight: "medium",
  color: "emphasis",
  paddingVertical: 0
});

const formatSample = (value: unknown) =>
  typeof value === "string" ? value : JSON.stringify(value, null, 2);

export interface OpenAPIOperationProps extends Omit<
  GetProps<typeof XStack>,
  "children"
> {
  /** The OpenAPI 3.x document, already parsed. Only internal `$ref`s are followed. */
  document: OpenAPIDocument;
  /** The path template, as written under `paths`. */
  path: string;
  method: HttpMethod;
  /** Overrides the first `servers` URL used in the examples. */
  serverUrl?: string;
  /** Show the "Try it" button that sends requests from the browser. @defaultValue true */
  playground?: boolean;
}

const OperationView = ({
  document,
  entry,
  serverUrl,
  playground = true,
  ...props
}: Omit<OpenAPIOperationProps, "path" | "method"> & {
  entry: OperationEntry;
}) => {
  const { id, operation, path, method, parameters } = entry;
  const server = serverUrl ?? document.servers?.[0]?.url ?? "";
  const title =
    operation.summary ??
    operation.operationId ??
    `${method.toUpperCase()} ${path}`;
  const auth = getAuthRequirements(document, operation);
  const body = resolve<OpenAPIRequestBody>(document, operation.requestBody);
  const bodyMedia = pickMediaType(body?.content);
  const responses = Object.entries(operation.responses ?? {}).map(
    ([status, raw]) => {
      const response = resolve<OpenAPIResponse>(document, raw) ?? {};

      return { status, response, media: pickMediaType(response.content) };
    }
  );
  const samples = useMemo(
    () => getCodeSamples(getExampleRequest(document, entry, server)),
    [document, entry, server]
  );
  const [language, setLanguage] = useState(samples[0]!.id);
  const [status, setStatus] = useState(responses[0]?.status ?? "");
  const selected = responses.find(item => item.status === status);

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
            <XStack alignItems="center" flexWrap="wrap" gap="3xl">
              <DocsHeading id={`${id}-title`}>
                <HeadingMediumText id={`${id}-title`} marginVertical={0}>
                  {title}
                </HeadingMediumText>
              </DocsHeading>
              {operation.deprecated ? (
                <CodeTag>DEPRECATED</CodeTag>
              ) : null}
            </XStack>
            <Markdown source={operation.description} />
          </YStack>
          <OpenAPIEndpoint
            method={method}
            path={path}
            serverUrl={server}
            deprecated={operation.deprecated}>
            {playground && canFetch(method) ? (
              <OpenAPIPlayground
                document={document}
                entry={entry}
                serverUrl={server}
                title={title}
              />
            ) : null}
          </OpenAPIEndpoint>
        </YStack>

        {auth.length > 0 ? (
          <OpenAPISection id={`${id}-authorization`} title="Authorization">
            {auth.map((requirement, index) => (
              <Fragment key={index}>
                {index > 0 ? <Muted>or</Muted> : null}
                <OpenAPIPanel>
                  {requirement.map((item, itemIndex) => (
                    <View
                      key={item.key}
                      borderTopWidth={itemIndex > 0 ? 1 : 0}
                      borderColor="hairline">
                      <AuthRow auth={item} />
                    </View>
                  ))}
                </OpenAPIPanel>
              </Fragment>
            ))}
          </OpenAPISection>
        ) : null}

        {PARAMETER_SECTIONS.map(([location, label]) => {
          const items = parameters.filter(item => item.in === location);
          if (items.length === 0) {
            return null;
          }

          return (
            <OpenAPISection
              key={location}
              id={`${id}-${location}`}
              title={label}>
              <TypeTable
                id={`${id}-${location}-parameters`}
                label="Parameter"
                type={Object.fromEntries(
                  items.map(item => {
                    const schema = flattenSchema(document, item.schema);
                    const constraints = getConstraints(schema);

                    return [
                      item.name,
                      {
                        type: getTypeLabel(document, item.schema, 1),
                        typeDescription:
                          constraints.length > 0
                            ? constraints.join(" · ")
                            : undefined,
                        description: item.description ?? schema?.description,
                        default: formatDefault(schema?.default),
                        required: item.required ?? location === "path",
                        deprecated: item.deprecated ?? schema?.deprecated
                      } satisfies TypeNode
                    ];
                  })
                )}
              />
            </OpenAPISection>
          );
        })}

        {body ? (
          <OpenAPISection
            id={`${id}-request-body`}
            title="Request Body"
            label={<MediaTypeLabel>{bodyMedia?.[0]}</MediaTypeLabel>}
            description={<Markdown source={body.description} />}>
            {bodyMedia?.[1].schema ? (
              <OpenAPISchemaFields
                document={document}
                schema={bodyMedia[1].schema}
                id={`${id}-body`}
                mode="request"
              />
            ) : null}
          </OpenAPISection>
        ) : null}

        {selected ? (
          <OpenAPISection
            id={`${id}-response-body`}
            title="Response Body"
            label={<MediaTypeLabel>{selected.media?.[0]}</MediaTypeLabel>}
            actions={
              <ToggleGroup
                aria-label="Response status"
                size="sm"
                allowEmpty={false}
                value={status}
                onValueChange={next => setStatus(String(next))}>
                {responses.map(item => (
                  <ToggleGroup.Item key={item.status} value={item.status}>
                    {(pressed: boolean) => (
                      <ToggleText textSize="sm" active={pressed}>
                        {item.status}
                      </ToggleText>
                    )}
                  </ToggleGroup.Item>
                ))}
              </ToggleGroup>
            }
            description={<Markdown source={selected.response.description} />}>
            {selected.media?.[1].schema ? (
              <OpenAPISchemaFields
                document={document}
                schema={selected.media[1].schema}
                id={`${id}-response-${selected.status}`}
                mode="response"
              />
            ) : null}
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
          <AsideTitle>Example Request</AsideTitle>
          <CodeBlockTabs
            value={language}
            onValueChange={setLanguage}
            margin={0}>
            <CodeBlockTabsList aria-label="Language">
              {samples.map(sample => (
                <CodeBlockTabsTrigger
                  key={sample.id}
                  value={sample.id}
                  borderTopLeftRadius="tab"
                  borderTopRightRadius="tab">
                  {sample.label}
                </CodeBlockTabsTrigger>
              ))}
            </CodeBlockTabsList>
            {samples.map(sample => (
              <CodeBlockTab key={sample.id} value={sample.id}>
                <CodeBlock allowCopy={true}>
                  <Code lang={sample.language}>{sample.code}</Code>
                </CodeBlock>
              </CodeBlockTab>
            ))}
          </CodeBlockTabs>
        </YStack>

        {responses.length > 0 ? (
          <YStack gap="2xl">
            <AsideTitle>Example Response</AsideTitle>
            <CodeBlockTabs value={status} onValueChange={setStatus} margin={0}>
              <CodeBlockTabsList aria-label="Response status">
                {responses.map(item => (
                  <CodeBlockTabsTrigger
                    key={item.status}
                    value={item.status}
                    borderTopLeftRadius="tab"
                    borderTopRightRadius="tab">
                    {item.status}
                  </CodeBlockTabsTrigger>
                ))}
              </CodeBlockTabsList>
              {responses.map(item => {
                const sample = item.media
                  ? getMediaSample(document, item.media[1])
                  : undefined;

                return (
                  <CodeBlockTab key={item.status} value={item.status}>
                    {sample === undefined ? (
                      <View paddingHorizontal="3xl" paddingVertical="2xl">
                        <Muted>No content</Muted>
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
 * One operation of an OpenAPI document: endpoint, authorization, parameters,
 * request and response schemas, with example requests and responses beside them.
 */
export const OpenAPIOperation = ({
  document,
  path,
  method,
  ...props
}: OpenAPIOperationProps) => {
  const entry = useMemo(
    () =>
      getOperations(document).find(
        item => item.path === path && item.method === method
      ),
    [document, path, method]
  );

  return entry ? (
    <OperationView document={document} entry={entry} {...props} />
  ) : null;
};

// Each schema links to the first (default) response or request body showing it.
const getTypeLinks = (
  document: OpenAPIDocument,
  operations: OperationEntry[]
) => {
  const links = new Map<string, string>();
  const add = (
    raw: OpenAPISchema | OpenAPIReference | undefined,
    anchor: string
  ) => {
    const name = getSchemaRefName(document, raw);
    if (name && !links.has(name)) {
      links.set(name, anchor);
    }
  };

  // responses first: request bodies leave out read-only fields
  for (const { id, operation } of operations) {
    const response = resolve<OpenAPIResponse>(
      document,
      Object.values(operation.responses ?? {})[0]
    );
    add(pickMediaType(response?.content)?.[1].schema, `#${id}-response-body`);
  }
  for (const { id, operation } of operations) {
    const body = resolve<OpenAPIRequestBody>(document, operation.requestBody);
    add(pickMediaType(body?.content)?.[1].schema, `#${id}-request-body`);
  }

  return links;
};

/** Anchor id for a tag heading, shared with the table of contents. */
export const apiSectionId = (name: string) =>
  `tag-${
    name
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "section"
  }`;

/**
 * Pins a table of contents to the right of an API reference. It follows the
 * page as it scrolls. Below the `lg` breakpoint a button in the bottom right
 * corner opens it instead.
 */
export const ApiDocsColumns = ({
  items,
  children
}: {
  items?: readonly TableOfContentsItem[];
  children: ReactNode;
}) => {
  if (!items?.length) {
    return children;
  }

  return (
    <XStack
      width="100%"
      alignItems="flex-start max-lg:stretch"
      flexDirection="row-reverse max-lg:column"
      gap="7xl max-lg:5xl">
      {/* Native has no fixed position, so its contents stay stacked. */}
      {isWeb ? (
        <TableOfContents
          items={items}
          floating={true}
          display="none max-lg:flex"
        />
      ) : null}
      <View
        display={isWeb ? "flex max-lg:none" : "flex"}
        alignSelf="flex-start max-lg:stretch"
        position="sticky max-lg:relative"
        top="4xl max-lg:auto"
        flexShrink={0}
        width="280px max-lg:100%"
        overflowY="auto"
        style={{
          maxHeight: "calc(100vh - 48px)",
          scrollbarWidth: "none"
        }}>
        <TableOfContents items={items} minWidth={0} maxWidth="100%" />
      </View>
      {/* A stacked column takes its content's height; native would collapse a
          `flex: 1` one. */}
      <YStack
        flexGrow={1}
        flexShrink={1}
        flexBasis="0% max-lg:auto"
        minWidth={0}
        width="100%">
        {children}
      </YStack>
    </XStack>
  );
};

/** Saves `spec` as a JSON file named after `name`. */
const downloadSpecFile = (name: string, spec: unknown) => {
  if (typeof document === "undefined") {
    return;
  }

  const filename = `${
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "specification"
  }.json`;
  const url = URL.createObjectURL(
    new Blob([`${JSON.stringify(spec, null, 2)}\n`], {
      type: "application/json"
    })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

/** A ghost icon button that downloads the document rendered beside it. */
export const DownloadSpecButton = ({
  spec,
  name,
  label
}: {
  spec: unknown;
  /** Document title, used as the downloaded file name. */
  name: string;
  label: string;
}) => (
  <Button
    variant="quaternary"
    size="sm"
    flexGrow={0}
    tooltip={label}
    aria-label={label}
    onPress={() => downloadSpecFile(name, spec)}>
    <Button.Icon>
      <Download />
    </Button.Icon>
    <Button.Text>Download</Button.Text>
  </Button>
);

const OpenAPIDocsFrame = styled(YStack, {
  name: "OpenAPIDocs",
  width: "100%",
  gap: "9xl"
});

export interface OpenAPIDocsProps extends Omit<
  GetProps<typeof OpenAPIDocsFrame>,
  "children"
> {
  /** The OpenAPI 3.x document, already parsed. Only internal `$ref`s are followed. */
  document: OpenAPIDocument;
  /** Overrides the first `servers` URL used in the examples. */
  serverUrl?: string;
  /** Hide the document's title, version and description. */
  hideInfo?: boolean;
  /** Show the "Try it" button that sends requests from the browser. @defaultValue true */
  playground?: boolean;
  /** Pin a table of contents of the tags and operations to the right. */
  tableOfContents?: boolean;
}

const OpenAPIDocsImpl = ({
  document,
  serverUrl,
  hideInfo = false,
  playground = true,
  tableOfContents = false,
  ...props
}: OpenAPIDocsProps) => {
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
              title:
                entry.operation.summary ??
                entry.operation.operationId ??
                `${entry.method.toUpperCase()} ${entry.path}`,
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
        <OpenAPIDocsFrame {...props}>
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
                  label="Download OpenAPI specification"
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
                    serverUrl={serverUrl}
                    playground={playground}
                  />
                </YStack>
              ))}
            </YStack>
          ))}
        </OpenAPIDocsFrame>
      </ApiDocsColumns>
    </OpenAPITypeLinksContext.Provider>
  );
};

export const OpenAPIDocs = withStaticProperties(OpenAPIDocsImpl, {
  Operation: OpenAPIOperation,
  Endpoint: OpenAPIEndpoint,
  MethodLabel: OpenAPIMethodLabel,
  Playground: OpenAPIPlayground
});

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
import { Link } from "@cyclone-ui/link";
import { MarkdownPreview } from "@cyclone-ui/markdown-editor/MarkdownPreview";
import { CodeTag, DataColorTag } from "@cyclone-ui/openapi-docs/MethodLabel";
import {
  ApiDocsColumns,
  DocsHeading,
  DownloadSpecButton,
  OpenAPIPanel,
  OpenAPISection,
  OpenAPITypeLinksContext,
  useTypeLink
} from "@cyclone-ui/openapi-docs/OpenAPIDocs";
import type { TypeNode } from "@cyclone-ui/type-table";
import { TypeTable } from "@cyclone-ui/type-table";
import type { ThemeName } from "@tamagui/core";
import { styled, withStaticProperties } from "@tamagui/core";
import { XStack, YStack } from "@tamagui/stacks";
import type { GetProps } from "@tamagui/web";
import type { ReactNode } from "react";
import { useContext, useMemo, useState } from "react";
import type {
  GraphQLInputValue,
  GraphQLIntrospection,
  GraphQLOperationEntry,
  GraphQLOperationKind,
  GraphQLTypeRef
} from "./graphql";
import {
  getCodeSamples,
  getExample,
  getNamedTypeRef,
  getOperations,
  getSignature,
  getType,
  isCompositeKind,
  isRequiredInput,
  printTypeRef
} from "./graphql";
import { GraphQLPlayground } from "./Playground";

// Reads are green, writes are blue, streams are violet.
const KIND_THEMES: Record<GraphQLOperationKind, ThemeName> = {
  query: "success",
  mutation: "info",
  subscription: "discovery"
};

const KIND_TITLES: Record<GraphQLOperationKind, string> = {
  query: "Queries",
  mutation: "Mutations",
  subscription: "Subscriptions"
};

/** An operation kind (`query`, `mutation` or `subscription`), upper-cased and tinted. */
export const GraphQLKindLabel = ({
  kind,
  ...props
}: Omit<GetProps<typeof CodeTag>, "children"> & {
  kind: GraphQLOperationKind;
}) => (
  <CodeTag theme={KIND_THEMES[kind]} {...props}>
    {kind.toUpperCase()}
  </CodeTag>
);

const Markdown = ({ source }: { source?: string | null }) =>
  source ? <MarkdownPreview source={source} gap="xl" /> : null;

const Muted = ({ children }: { children: ReactNode }) => (
  <BodyText color="subtle" paddingVertical={0}>
    {children}
  </BodyText>
);

const AsideTitle = styled(BodyText, {
  name: "GraphQLAsideTitle",
  size: "sm",
  fontWeight: "medium",
  color: "emphasis",
  paddingVertical: 0
});

const withDeprecation = (
  description: string | null | undefined,
  reason: string | null | undefined
) =>
  [description, reason ? `Deprecated: ${reason}` : undefined]
    .filter(Boolean)
    .join(" ") || undefined;

export interface GraphQLSignatureProps extends GetProps<typeof OpenAPIPanel> {
  kind: GraphQLOperationKind;
  /** The signature, such as `customer(id: ID!): Customer`. */
  signature: string;
  deprecated?: boolean;
  /** Actions after the copy button, such as the playground's "Try it" button. */
  children?: ReactNode;
}

/** The kind and signature of a root field, with a copy button. */
export const GraphQLSignature = ({
  kind,
  signature,
  deprecated = false,
  children,
  ...props
}: GraphQLSignatureProps) => (
  <OpenAPIPanel
    flexDirection="row"
    alignItems="center"
    gap="2xl"
    minHeight={42}
    paddingLeft="2xl"
    paddingRight="lg"
    paddingVertical="lg"
    {...props}>
    <GraphQLKindLabel kind={kind} marginRight="2xl" />
    <XStack
      flex={1}
      minWidth={0}
      alignItems="center"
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
        fontWeight="400"
        lineHeight="24px"
        whiteSpace="nowrap"
        textDecorationLine={deprecated ? "line-through" : "none"}>
        {signature}
      </InlineCodeText>
    </XStack>
    <CopyButton
      value={signature}
      aria-label="Copy signature"
      variant="ghost"
      size="sm"
    />
    {children}
  </OpenAPIPanel>
);

const inputNode = (
  value: GraphQLInputValue,
  links: ReadonlyMap<string, string>
): TypeNode => ({
  type: printTypeRef(value.type),
  typeDescriptionLink: links.get(getNamedTypeRef(value.type).name ?? ""),
  description: withDeprecation(value.description, value.deprecationReason),
  default: value.defaultValue ?? undefined,
  required: isRequiredInput(value),
  deprecated: value.isDeprecated
});

const NO_TYPES: ReadonlySet<string> = new Set();

export interface GraphQLTypeFieldsProps {
  introspection: GraphQLIntrospection;
  /** The type to show, under any list and non-null wrappers. */
  type: GraphQLTypeRef;
  id: string;
  /** Types already expanded above, so recursive types stop. */
  seen?: ReadonlySet<string>;
  /** Leave out the type's description above the table, when the caller shows it. */
  hideDescription?: boolean;
}

/**
 * A type's fields (or input fields, enum values or union members) as a
 * `TypeTable`, nesting the fields of object, interface, union and input types.
 */
export const GraphQLTypeFields = ({
  introspection,
  type: ref,
  id,
  seen = NO_TYPES,
  hideDescription = false
}: GraphQLTypeFieldsProps) => {
  const type = getType(introspection, getNamedTypeRef(ref).name);
  const links = useContext(OpenAPITypeLinksContext);
  if (!type) {
    return null;
  }

  const nextSeen = new Set([...seen, type.name]);
  const nested = (child: GraphQLTypeRef, childId: string) => {
    const name = getNamedTypeRef(child).name;

    return name &&
      !nextSeen.has(name) &&
      isCompositeKind(getType(introspection, name)?.kind) ? (
      <GraphQLTypeFields
        introspection={introspection}
        type={child}
        id={childId}
        seen={nextSeen}
      />
    ) : undefined;
  };

  let label = "Field";
  let rows: Record<string, TypeNode> = {};
  if (type.kind === "ENUM") {
    label = "Value";
    rows = Object.fromEntries(
      (type.enumValues ?? []).map(value => [
        value.name,
        {
          type: type.name,
          description: withDeprecation(
            value.description,
            value.deprecationReason
          ),
          deprecated: value.isDeprecated,
          // values and members are never optional; skip the `?` marker
          required: true
        }
      ])
    );
  } else if (type.kind === "UNION") {
    label = "Member";
    rows = Object.fromEntries(
      (type.possibleTypes ?? []).map(member => [
        member.name ?? "",
        {
          type: "Object",
          required: true,
          description:
            getType(introspection, member.name)?.description ?? undefined,
          children: nested(member, `${id}-${member.name}`)
        }
      ])
    );
  } else if (type.kind === "INPUT_OBJECT") {
    rows = Object.fromEntries(
      (type.inputFields ?? []).map(value => [
        value.name,
        {
          ...inputNode(value, links),
          children: nested(value.type, `${id}-${value.name}`)
        }
      ])
    );
  } else {
    rows = Object.fromEntries(
      (type.fields ?? []).map(field => [
        field.name,
        {
          type: printTypeRef(field.type),
          typeDescriptionLink: links.get(
            getNamedTypeRef(field.type).name ?? ""
          ),
          description: withDeprecation(
            field.description,
            field.deprecationReason
          ),
          required: field.type.kind === "NON_NULL",
          deprecated: field.isDeprecated,
          parameters:
            field.args.length > 0
              ? field.args.map(arg => ({
                  name: arg.name,
                  type: printTypeRef(arg.type),
                  description: arg.description ?? ""
                }))
              : undefined,
          children: nested(field.type, `${id}-${field.name}`)
        }
      ])
    );
  }

  return Object.keys(rows).length > 0 ? (
    <YStack gap="4xl">
      {type.description && !hideDescription ? (
        <Muted>{type.description}</Muted>
      ) : null}
      <TypeTable id={id} label={label} type={rows} />
    </YStack>
  ) : (
    <OpenAPIPanel paddingHorizontal="3xl" paddingVertical="2xl" gap="md">
      <BodyText color="emphasis" fontWeight="600" paddingVertical={0}>
        {type.name}
      </BodyText>
      {type.description ? <Muted>{type.description}</Muted> : null}
    </OpenAPIPanel>
  );
};

export interface GraphQLOperationProps extends Omit<
  GetProps<typeof XStack>,
  "id"
> {
  /** The `data` of an introspection query. */
  introspection: GraphQLIntrospection;
  /** The operation kind of the root field. */
  kind: GraphQLOperationKind;
  /** The root field's name, such as `customer`. */
  name: string;
  /** The GraphQL endpoint, for the cURL and JavaScript samples and the playground. */
  endpoint?: string;
  /** Show a "Try it" button that sends queries and mutations to `endpoint`. @defaultValue true */
  playground?: boolean;
  /** How many object levels the example selection goes. @defaultValue 2 */
  depth?: number;
}

const OperationView = ({
  introspection,
  entry,
  endpoint,
  playground = true,
  depth = 2,
  ...props
}: Omit<GraphQLOperationProps, "kind" | "name"> & {
  entry: GraphQLOperationEntry;
}) => {
  const { id, kind, field } = entry;
  const example = useMemo(
    () => getExample(introspection, entry, depth),
    [introspection, entry, depth]
  );
  const samples = useMemo(
    () => getCodeSamples(example, endpoint),
    [example, endpoint]
  );
  const [language, setLanguage] = useState(samples[0]!.id);
  const returnType = getType(introspection, getNamedTypeRef(field.type).name);
  const links = useContext(OpenAPITypeLinksContext);
  const returnLink = useTypeLink(returnType?.name);
  const returnTag = (
    <DataColorTag colorKey={returnType?.name ?? ""}>
      {printTypeRef(field.type)}
    </DataColorTag>
  );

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
                  {field.name}
                </HeadingMediumText>
              </DocsHeading>
              {field.isDeprecated ? (
                <CodeTag>DEPRECATED</CodeTag>
              ) : null}
            </XStack>
            <Markdown source={field.description} />
            {field.deprecationReason ? (
              <Markdown source={`**Deprecated:** ${field.deprecationReason}`} />
            ) : null}
          </YStack>
          <GraphQLSignature
            kind={kind}
            signature={getSignature(field)}
            deprecated={field.isDeprecated}>
            {/* ponytail: subscriptions need a WebSocket transport (graphql-ws); not in the playground */}
            {playground && endpoint && kind !== "subscription" ? (
              <GraphQLPlayground
                endpoint={endpoint}
                title={field.name}
                description={field.description}
                deprecated={field.isDeprecated}
                deprecationReason={field.deprecationReason}
                query={example.query}
                variables={example.variables}
              />
            ) : null}
          </GraphQLSignature>
        </YStack>

        {field.args.length > 0 ? (
          <OpenAPISection id={`${id}-arguments`} title="Arguments">
            <TypeTable
              id={`${id}-arguments-table`}
              label="Argument"
              type={Object.fromEntries(
                field.args.map(arg => [
                  arg.name,
                  {
                    ...inputNode(arg, links),
                    children: isCompositeKind(
                      getType(introspection, getNamedTypeRef(arg.type).name)
                        ?.kind
                    ) ? (
                      <GraphQLTypeFields
                        introspection={introspection}
                        type={arg.type}
                        id={`${id}-argument-${arg.name}`}
                      />
                    ) : undefined
                  }
                ])
              )}
            />
          </OpenAPISection>
        ) : null}

        <OpenAPISection
          id={`${id}-returns`}
          title="Returns"
          label={
            // documented under another operation: link there
            returnLink && returnLink !== `#${id}-returns` ? (
              <Link
                href={returnLink}
                textDecorationLine="none"
                aria-label={`${returnType?.name} type`}>
                {returnTag}
              </Link>
            ) : (
              returnTag
            )
          }
          description={
            returnType?.description ? (
              <Muted>{returnType.description}</Muted>
            ) : null
          }>
          <GraphQLTypeFields
            introspection={introspection}
            type={field.type}
            id={`${id}-returns-table`}
            hideDescription={true}
          />
        </OpenAPISection>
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
        <YStack gap="2xl">
          <AsideTitle>Example Response</AsideTitle>
          <CodeBlock allowCopy={true} margin={0}>
            <Code lang="json">{JSON.stringify(example.response, null, 2)}</Code>
          </CodeBlock>
        </YStack>
      </YStack>
    </XStack>
  );
};

/**
 * One root field of a GraphQL schema: its signature, arguments and return
 * type, with an example operation, variables and response beside them.
 */
export const GraphQLOperation = ({
  introspection,
  kind,
  name,
  ...props
}: GraphQLOperationProps) => {
  const entry = useMemo(
    () =>
      getOperations(introspection).find(
        item => item.kind === kind && item.field.name === name
      ),
    [introspection, kind, name]
  );

  return entry ? (
    <OperationView introspection={introspection} entry={entry} {...props} />
  ) : null;
};

// Each type links to the first operation showing its fields: output types
// under Returns, input types under Arguments.
const getTypeLinks = (
  introspection: GraphQLIntrospection,
  operations: GraphQLOperationEntry[]
) => {
  const links = new Map<string, string>();
  const add = (ref: GraphQLTypeRef, anchor: string) => {
    const name = getNamedTypeRef(ref).name;
    // scalars have no fields to show
    if (
      name &&
      !links.has(name) &&
      getType(introspection, name)?.kind !== "SCALAR"
    ) {
      links.set(name, anchor);
    }
  };

  for (const { id, field } of operations) {
    add(field.type, `#${id}-returns`);
  }
  for (const { id, field } of operations) {
    for (const arg of field.args) {
      add(arg.type, `#${id}-arguments`);
    }
  }

  return links;
};

const GraphQLDocsFrame = styled(YStack, {
  name: "GraphQLDocs",
  width: "100%",
  gap: "9xl"
});

export interface GraphQLDocsProps extends GetProps<typeof GraphQLDocsFrame> {
  /** The `data` of an introspection query. */
  introspection: GraphQLIntrospection;
  /** The reference's title. @defaultValue "GraphQL API" */
  title?: string;
  /** Markdown shown under the title. Defaults to the schema's description. */
  description?: string;
  /** The GraphQL endpoint, for the cURL and JavaScript samples and the playground. */
  endpoint?: string;
  /** Hide the title and description. */
  hideInfo?: boolean;
  /** Show a "Try it" button on queries and mutations when there is an `endpoint`. @defaultValue true */
  playground?: boolean;
  /** Pin a table of contents of the operation kinds and fields to the right. */
  tableOfContents?: boolean;
}

const GraphQLDocsImpl = ({
  introspection,
  title = "GraphQL API",
  description,
  endpoint,
  hideInfo = false,
  playground = true,
  tableOfContents = false,
  ...props
}: GraphQLDocsProps) => {
  const operations = useMemo(
    () => getOperations(introspection),
    [introspection]
  );
  const links = useMemo(
    () => getTypeLinks(introspection, operations),
    [introspection, operations]
  );
  const contents = useMemo(
    () =>
      tableOfContents
        ? (["query", "mutation", "subscription"] as const).flatMap(kind => {
            const items = operations.filter(item => item.kind === kind);
            if (items.length === 0) {
              return [];
            }

            return [
              { title: KIND_TITLES[kind], url: `#${kind}`, depth: 2 },
              ...items.map(entry => ({
                title: entry.field.name,
                url: `#${entry.id}`,
                depth: 3
              }))
            ];
          })
        : undefined,
    [operations, tableOfContents]
  );

  return (
    <OpenAPITypeLinksContext.Provider value={links}>
      <ApiDocsColumns items={contents}>
        <GraphQLDocsFrame {...props}>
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
                      {title}
                    </HeadingTitleText>
                  </DocsHeading>
                  {endpoint ? (
                    <CodeTag theme="brand">{endpoint}</CodeTag>
                  ) : null}
                </XStack>
                <DownloadSpecButton
                  spec={introspection}
                  name={title}
                  label="Download GraphQL schema"
                />
              </XStack>
              <Markdown
                source={description ?? introspection.__schema.description}
              />
            </YStack>
          )}
          {(["query", "mutation", "subscription"] as const).map(kind => {
            const items = operations.filter(item => item.kind === kind);
            if (items.length === 0) {
              return null;
            }

            return (
              <YStack
                key={kind}
                render="section"
                aria-label={KIND_TITLES[kind]}
                gap="7xl">
                <DocsHeading id={kind}>
                  <HeadingLargeText id={kind} marginVertical={0}>
                    {KIND_TITLES[kind]}
                  </HeadingLargeText>
                </DocsHeading>
                {items.map((entry, index) => (
                  <YStack
                    key={entry.id}
                    paddingTop={index > 0 ? "7xl" : 0}
                    borderTopWidth={index > 0 ? 1 : 0}
                    borderColor="hairline">
                    <OperationView
                      introspection={introspection}
                      entry={entry}
                      endpoint={endpoint}
                      playground={playground}
                    />
                  </YStack>
                ))}
              </YStack>
            );
          })}
        </GraphQLDocsFrame>
      </ApiDocsColumns>
    </OpenAPITypeLinksContext.Provider>
  );
};

export const GraphQLDocs = withStaticProperties(GraphQLDocsImpl, {
  Operation: GraphQLOperation,
  Signature: GraphQLSignature,
  KindLabel: GraphQLKindLabel,
  TypeFields: GraphQLTypeFields,
  Playground: GraphQLPlayground
});

---
title: GraphQL Docs
description: Reference for the GraphQL Docs component, an API reference generated from a GraphQL introspection result with signatures, argument and return types, example operations and example responses.
documentType: reference
tags: [component, docs, graphql, introspection, api, reference, documentation]
component:
  name: graphql-docs
  package: "@cyclone-ui/graphql-docs"
  stories:
    - title: Docs/GraphQLDocs
      file: components/graphql-docs/src/GraphQLDocs.stories.tsx
---

# GraphQL Docs

`GraphQLDocs` turns a GraphQL schema's introspection result into an API reference, laid out like the [Fumadocs GraphQL](https://www.fumadocs.dev/docs/integrations/graphql) pages and the [OpenAPI Docs](./openapi-docs.md) component. Each root field has a main column with its signature, arguments and return type, and a sticky column beside it with an example operation, its variables and an example response. `GraphQLOperation` renders a single root field. A "Try it" playground sends queries and mutations from the browser.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add graphql-docs
pnpm install
```

- **Files:** `GraphQLDocs.tsx`, `Playground.tsx` and `graphql.ts`. The CLI writes them to `<path>/graphql-docs/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [OpenAPI Docs](./openapi-docs.md), [Body Text](./body-text.md), [Code Block](./code-block.md), Copy Button, [Heading Text](./heading-text.md), [Inline Code Text](./inline-code-text.md), [Markdown Editor](./markdown-editor.md), [Type Table](./type-table.md), [Button](./button.md), [Field](./field.md), [Form](./form.md), [Input](./input.md), [Modal](./modal.md), [Text Area](./text-area.md) and the components they copy.
- **Adds to `package.json`:** `@tamagui/core`, `@tamagui/stacks` and `@tamagui/web`.

## Import

```tsx
import { GraphQLDocs, GraphQLOperation } from "@cyclone-ui/graphql-docs";
```

## Usage

Pass the `data` of a standard introspection query, such as the result of `introspectionFromSchema(schema)` from the `graphql` package, or of an introspection query sent to a server:

```tsx
import { data as introspection } from "./introspection.json";

<GraphQLDocs introspection={introspection} endpoint="https://api.example.com/graphql" />;
```

Render one root field by its kind and name:

```tsx
<GraphQLOperation introspection={introspection} kind="query" name="customer" />
```

The helpers that build the page are exported too, for custom layouts:

```tsx
import { getCodeSamples, getExample, getOperations } from "@cyclone-ui/graphql-docs";

const [entry] = getOperations(introspection);
const samples = getCodeSamples(getExample(introspection, entry, 2), endpoint);
```

## Anatomy

- **Header.** The title (default "GraphQL API"), the endpoint and a Markdown description (hidden with `hideInfo`).
- **Sections.** Queries, Mutations and Subscriptions, in that order. Empty sections are left out.
- **Operation.** The field name as a heading, a `DEPRECATED` label and the deprecation reason, the Markdown description, and the signature bar: the `QUERY`, `MUTATION` or `SUBSCRIPTION` label, the signature (such as `orders(status: OrderStatus, first: Int = 10): [Order!]!`) and a copy button.
- **Playground.** The "Try it" button in the signature bar opens a dialog with fields for the endpoint, an `Authorization` header, the operation and its JSON variables. **Send** `POST`s them with `fetch()`. The response panel shows the status, the time it took and the pretty-printed body.
- **Arguments.** A `TypeTable` of the field's arguments with their types and defaults. Input object arguments expand to show their input fields.
- **Returns.** The return type and its fields in a `TypeTable`. Object, interface, union and input fields expand to show a nested table. Enum types list their values and unions list their member types.
- **Examples.** Operation and Variables tabs, plus cURL and JavaScript tabs when there is an `endpoint`, and an example response that matches the selection.

## Examples

| Stories | What they show |
| --- | --- |
| `Base` | The whole sample schema. The play function checks the three sections and a signature with a default value. |
| `Operation` | One mutation with an input object argument. The play function checks the argument and the Variables tab. |
| `Union` | A query that returns a union, without an endpoint, so there is no playground and no cURL sample. |
| `Deprecated` | A deprecated mutation and its deprecation reason. |
| `Playground` | Opens "Try it", fills in a token and sends against a stubbed `fetch`. The play function checks the response panel and the URL, headers and body that were sent. |

## Props

### `GraphQLDocs`

Also accepts the props of a Tamagui `YStack`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `introspection` | `GraphQLIntrospection` | — | The `data` of an introspection query. |
| `title` | `string` | `"GraphQL API"` | The reference's title. |
| `description` | `string` | the schema's description | Markdown shown under the title. |
| `endpoint` | `string` | — | The GraphQL endpoint, for the cURL and JavaScript samples and the playground. |
| `hideInfo` | `boolean` | `false` | Hide the title and description. |
| `playground` | `boolean` | `true` | Show the "Try it" button on queries and mutations when there is an `endpoint`. |

### `GraphQLOperation`

Also accepts the props of a Tamagui `XStack`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `introspection` | `GraphQLIntrospection` | — | The `data` of an introspection query. |
| `kind` | `"query" \| "mutation" \| "subscription"` | — | The operation kind of the root field. |
| `name` | `string` | — | The root field's name, such as `customer`. |
| `endpoint` | `string` | — | The GraphQL endpoint, for the cURL and JavaScript samples and the playground. |
| `playground` | `boolean` | `true` | Show a "Try it" button that sends queries and mutations to `endpoint`. |
| `depth` | `number` | `2` | How many object levels the example selection goes. |

`GraphQLSignature` (`kind`, `signature`, `deprecated`, and `children` for extra actions), `GraphQLKindLabel`, `GraphQLTypeFields` (`introspection`, `type`, `id`) and `GraphQLPlayground` (`endpoint`, `title`, `description`, `deprecated`, `deprecationReason`, `query`, `variables`) are exported for custom layouts.

## Behavior

- **No `graphql` dependency.** The helpers read the plain introspection JSON. To document an SDL file, build the introspection with `graphql` first.
- **Examples.** Required arguments become variables with placeholder values by type (enums take their first value). The selection skips fields that have required arguments, adds `__typename` to unions and interfaces, and stops at `depth` object levels and at the first repeat of a recursive type.
- **Subscriptions.** Subscriptions are documented but have no playground: they need a WebSocket transport such as `graphql-ws`.
- **Playground requests.** Requests go straight from the browser, so the endpoint must allow cross-origin requests (CORS) from the docs site. The `Authorization` value is sent exactly as typed, for example `Bearer <token>`. The values stay after sending, so an operation can be changed and sent again.
- **Layout.** Below the `lg` breakpoint the examples stack under the operation.
- **Markdown.** Schema and field descriptions and deprecation reasons are rendered as Markdown. Argument and nested field descriptions are plain text.

## Related

- [OpenAPI Docs](./openapi-docs.md)
- [AsyncAPI Docs](./asyncapi-docs.md)
- [Type Table](./type-table.md)
- [Code Block](./code-block.md)

## Source

- [`components/graphql-docs/src/GraphQLDocs.tsx`](../../../components/graphql-docs/src/GraphQLDocs.tsx)
- [`components/graphql-docs/src/Playground.tsx`](../../../components/graphql-docs/src/Playground.tsx)
- [`components/graphql-docs/src/graphql.ts`](../../../components/graphql-docs/src/graphql.ts)
- [`components/graphql-docs/src/GraphQLDocs.stories.tsx`](../../../components/graphql-docs/src/GraphQLDocs.stories.tsx) (title: `Docs/GraphQLDocs`)

---
title: OpenAPI Docs
description: Reference for the OpenAPI Docs component, an API reference generated from an OpenAPI 3.x document with schemas, example requests and example responses.
documentType: reference
tags: [component, docs, openapi, swagger, api, reference, documentation]
component:
  name: openapi-docs
  package: "@cyclone-ui/openapi-docs"
  stories:
    - title: Docs/OpenAPIDocs
      file: components/openapi-docs/src/OpenAPIDocs.stories.tsx
---

# OpenAPI Docs

`OpenAPIDocs` turns an OpenAPI 3.x document into an API reference, laid out like the [Fumadocs OpenAPI](https://www.fumadocs.dev/docs/next/integrations/openapi) pages. Each operation has a main column with its endpoint, authorization, parameters, and request and response schemas, and a sticky column beside it with example requests and responses. `OpenAPIOperation` renders a single operation, for one page per endpoint. A "Try it" playground sends real requests from the browser.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add openapi-docs
pnpm install
```

- **Files:** `OpenAPIDocs.tsx`, `Playground.tsx`, `MethodLabel.tsx` and `openapi.ts`. The CLI writes them to `<path>/openapi-docs/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Code Block](./code-block.md), Copy Button, [Heading Text](./heading-text.md), [Inline Code Text](./inline-code-text.md), [Markdown Editor](./markdown-editor.md), [Toggle](./toggle.md), [Toggle Group](./toggle-group.md), [Type Table](./type-table.md), [Button](./button.md), [Field](./field.md), [Form](./form.md), [Input](./input.md), [Modal](./modal.md), [Text Area](./text-area.md) and the components they copy.
- **Adds to `package.json`:** `@tamagui/core`, `@tamagui/stacks` and `@tamagui/web`.

## Import

```tsx
import { OpenAPIDocs, OpenAPIOperation } from "@cyclone-ui/openapi-docs";
```

## Usage

Pass the parsed document:

```tsx
import document from "./openapi.json";

<OpenAPIDocs document={document} />;
```

Render one operation by its path template and method:

```tsx
<OpenAPIOperation document={document} path="/projects/{projectId}" method="get" />
```

The helpers that build the page are exported too, for custom layouts:

```tsx
import { getCodeSamples, getExampleRequest, getOperations } from "@cyclone-ui/openapi-docs";

const [entry] = getOperations(document);
const samples = getCodeSamples(getExampleRequest(document, entry));
```

## Anatomy

- **Header.** The document title, version and Markdown description (hidden with `hideInfo`).
- **Tag sections.** Operations grouped by their first tag, in the order of the document's `tags`.
- **Operation.** The summary as a heading, a `DEPRECATED` label, the Markdown description and the endpoint bar: the method label, the path with its `{parameters}` highlighted, and a copy button for the full URL.
- **Playground.** The "Try it" button in the endpoint bar opens a dialog with the title, a `DEPRECATED` label, the description, and fields for the server, credentials, parameters (path and required ones start with example values) and the JSON body. **Send** runs the request with `fetch()`. The response panel shows the status, the time it took and the body, pretty-printed when it is JSON. The values stay after sending, so a request can be changed and sent again.
- **Authorization.** One row per security scheme: where the credential goes, its name and a placeholder value. Alternative requirements are separated by "or".
- **Parameters.** A `TypeTable` per location (path, query, header and cookie). Path-level and operation-level parameters are merged.
- **Request Body** and **Response Body.** The media type and the schema's fields in a `TypeTable`. Object fields expand to show a nested table. The response status toggle picks the response.
- **Examples.** cURL, JavaScript and Python tabs for the example request, and an example response per status, kept in step with the response status toggle.

## Examples

| Stories | What they show |
| --- | --- |
| `Base` | The whole sample document. The play function checks the merged path and header parameters and the example URL. |
| `Operation` | One `POST` operation. The play function checks that read-only fields are left out of the request body, switches the response status and the code language. |
| `Deprecated` | A deprecated `DELETE` with two alternative security schemes. |
| `Playground` | Opens "Try it", fills in a token and sends against a stubbed `fetch`. The play function checks the response panel and the URL, headers and body that were sent. |

## Props

### `OpenAPIDocs`

Also accepts the props of a Tamagui `YStack`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `document` | `OpenAPIDocument` | — | The OpenAPI 3.x document, already parsed. |
| `serverUrl` | `string` | first `servers` URL | The base URL of the example requests. |
| `hideInfo` | `boolean` | `false` | Hide the document's title, version and description. |
| `playground` | `boolean` | `true` | Show the "Try it" playground button on each operation. |

### `OpenAPIOperation`

Also accepts the props of a Tamagui `XStack`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `document` | `OpenAPIDocument` | — | The OpenAPI 3.x document, already parsed. |
| `path` | `string` | — | The path template, as written under `paths`. |
| `method` | `HttpMethod` | — | The lower-case HTTP method. |
| `serverUrl` | `string` | first `servers` URL | The base URL of the example requests. |
| `playground` | `boolean` | `true` | Show the "Try it" playground button. |

`OpenAPIEndpoint` (`method`, `path`, `serverUrl`, `deprecated`, and `children` for extra actions), `OpenAPIMethodLabel` and `OpenAPIPlayground` (`document`, `entry`, `serverUrl`, `title`) are exported for custom layouts, also as `OpenAPIDocs.Endpoint`, `OpenAPIDocs.MethodLabel` and `OpenAPIDocs.Playground`. `buildRequest` turns playground values into the request it sends.

## Behavior

- **References.** Internal `#/…` references are followed. External references are not: bundle the document first (for example with `@redocly/cli bundle`).
- **Examples.** Values come from `example`, `examples`, `const`, `default` or the first `enum` value, then from typed placeholders by `format` (such as a date-time or UUID). Recursive schemas stop at the first repeat. Only required query, header and cookie parameters are added to example requests.
- **Read-only and write-only.** Request bodies leave out `readOnly` fields, and responses leave out `writeOnly` fields.
- **Media types.** The JSON media type is shown when there is one, otherwise the first.
- **Layout.** Below the `lg` breakpoint the examples stack under the operation.
- **Playground requests.** Requests go straight from the browser, so the API must allow cross-origin requests (CORS) from the docs site. A failed request shows the error and that hint. Browsers do not send a `Cookie` header set by `fetch()`, so cookie parameters only reach same-site APIs through the browser's own cookies. The credential is sent exactly as typed (for example `Bearer <token>`, as the placeholder shows), and only the first security requirement gets fields. The button is hidden for methods `fetch()` cannot send, such as `TRACE`.
- **Markdown.** Document, operation, response and security scheme descriptions are rendered as Markdown. Field and parameter descriptions are plain text.

## Related

- [Type Table](./type-table.md)
- [Code Block](./code-block.md)
- [Docs Page](./docs-page.md)

## Source

- [`components/openapi-docs/src/OpenAPIDocs.tsx`](../../../components/openapi-docs/src/OpenAPIDocs.tsx)
- [`components/openapi-docs/src/Playground.tsx`](../../../components/openapi-docs/src/Playground.tsx)
- [`components/openapi-docs/src/openapi.ts`](../../../components/openapi-docs/src/openapi.ts)
- [`components/openapi-docs/src/OpenAPIDocs.stories.tsx`](../../../components/openapi-docs/src/OpenAPIDocs.stories.tsx) (title: `Docs/OpenAPIDocs`)

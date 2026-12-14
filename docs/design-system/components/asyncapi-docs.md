---
title: AsyncAPI Docs
description: Reference for the AsyncAPI Docs component, an API reference generated from an AsyncAPI 3.x document with channels, servers, message schemas, code samples and example messages.
documentType: reference
tags: [component, docs, asyncapi, websocket, events, api, reference, documentation]
component:
  name: asyncapi-docs
  package: "@cyclone-ui/asyncapi-docs"
  stories:
    - title: Docs/AsyncAPIDocs
      file: components/asyncapi-docs/src/AsyncAPIDocs.stories.tsx
---

# AsyncAPI Docs

`AsyncAPIDocs` turns an AsyncAPI 3.x document into an API reference for an event-driven API, laid out like the [Fumadocs AsyncAPI](https://www.fumadocs.dev/docs/integrations/asyncapi) pages and the [OpenAPI Docs](./openapi-docs.md) component. Each operation has a main column with its action, channel, servers, authorization, parameters and messages, and a sticky column beside it with a code sample and example messages. `AsyncAPIOperation` renders a single operation. A "Try it" playground connects to WebSocket and Server-Sent Events channels from the browser.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add asyncapi-docs
pnpm install
```

- **Files:** `AsyncAPIDocs.tsx`, `Playground.tsx` and `asyncapi.ts`. The CLI writes them to `<path>/asyncapi-docs/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [OpenAPI Docs](./openapi-docs.md), [Body Text](./body-text.md), [Code Block](./code-block.md), [Heading Text](./heading-text.md), [Inline Code Text](./inline-code-text.md), [Markdown Editor](./markdown-editor.md), [Type Table](./type-table.md), [Button](./button.md), [Field](./field.md), [Form](./form.md), [Input](./input.md), [Modal](./modal.md), [Text Area](./text-area.md) and the components they copy.
- **Adds to `package.json`:** `@tamagui/core`, `@tamagui/stacks` and `@tamagui/web`.

## Import

```tsx
import { AsyncAPIDocs, AsyncAPIOperation } from "@cyclone-ui/asyncapi-docs";
```

## Usage

Pass the parsed document:

```tsx
import document from "./asyncapi.json";

<AsyncAPIDocs document={document} />;
```

Render one operation by its key in `operations`:

```tsx
<AsyncAPIOperation document={document} operationId="receiveBuildStatus" />
```

The helpers that build the page are exported too, for custom layouts:

```tsx
import { getChannelUrl, getCodeSamples, getOperations } from "@cyclone-ui/asyncapi-docs";

const [entry] = getOperations(document);
const url = getChannelUrl(document, entry);
const samples = getCodeSamples(document, entry);
```

## Anatomy

- **Header.** The document title, version and Markdown description (hidden with `hideInfo`).
- **Tag sections.** Operations grouped by their first tag, in the order of the document's `info.tags`.
- **Operation.** The title (`title`, `summary` or the operation key) as a heading, the summary, the Markdown description, and the channel bar: the `SEND` or `RECEIVE` label, the channel address with its `{parameters}` highlighted, and a copy button for the full URL. Each of the channel's servers is listed under it with its URL.
- **Playground.** The "Try it" button in the channel bar opens a dialog with the channel URL. **Connect** opens a `WebSocket` (`ws`, `wss`) or an `EventSource` (`http`, `https`, `sse`). Over WebSocket, a message field starts with the example message and **Send** sends it. The events log lists what was sent and received, with connection changes and errors.
- **Authorization.** One row per security scheme: where the credential goes, its name and a placeholder value.
- **Address Parameters**, **Query Parameters** and **Header Parameters.** `TypeTable`s of the channel's address parameters and of its WebSocket binding's `query` and `headers` schemas.
- **Messages.** One panel per message: its title, description, and payload and header fields in a `TypeTable`. Object fields expand to show a nested table.
- **Examples.** A JavaScript code sample that connects to the channel and sends or listens, and an example message per message, picked with tabs.

## Examples

| Stories | What they show |
| --- | --- |
| `Base` | The whole sample document. The play function checks the tag sections, a `RECEIVE` operation and its WebSocket query parameters. |
| `Operation` | One operation with authorization and two messages. The play function switches the example message tab. |
| `ServerSentEvents` | An operation on an `https` server, with an `EventSource` code sample. |
| `Playground` | Opens "Try it", connects and sends against a stubbed `WebSocket`. The play function checks the URL, the event log and the message that was sent. |

## Props

### `AsyncAPIDocs`

Also accepts the props of a Tamagui `YStack`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `document` | `AsyncAPIDocument` | — | The AsyncAPI 3.x document, already parsed. |
| `hideInfo` | `boolean` | `false` | Hide the document's title, version and description. |
| `playground` | `boolean` | `true` | Show the "Try it" button on WebSocket and Server-Sent Events operations. |

### `AsyncAPIOperation`

Also accepts the props of a Tamagui `XStack`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `document` | `AsyncAPIDocument` | — | The AsyncAPI 3.x document, already parsed. |
| `operationId` | `string` | — | The operation's key in `operations`. |
| `playground` | `boolean` | `true` | Show a "Try it" button that connects over WebSocket or Server-Sent Events. |

`AsyncAPIMessageView` (`document`, `messageId`, `message`, `id`) and `AsyncAPIPlayground` (`protocol`, `url`, `title`, `message`) are exported for custom layouts, also as `AsyncAPIDocs.Message` and `AsyncAPIDocs.Playground`.

## Behavior

- **Versions.** Only AsyncAPI 3.x documents are supported. Convert 2.x documents first (for example with `@asyncapi/converter`).
- **References.** Internal `#/…` references are followed. External references are not: bundle the document first.
- **Messages and servers.** An operation without `messages` shows every message of its channel, and a channel without `servers` uses every server of the document. The first server sets the URL of the code sample and the playground.
- **Examples.** Example messages come from the message's `examples`, otherwise they are generated from the payload schema with the OpenAPI Docs helpers. Required WebSocket query parameters are added to the channel URL from their examples.
- **Code samples.** Only WebSocket and HTTP (Server-Sent Events) servers get a code sample and a playground. Other protocols, such as MQTT, Kafka or AMQP, are documented without them.
- **Playground connections.** Connections go straight from the browser. Browsers cannot set headers on `WebSocket` or `EventSource`, so credentials have to go in the URL (for example a query parameter) or in cookies. `EventSource` is receive-only.
- **Layout.** Below the `lg` breakpoint the examples stack under the operation.
- **Markdown.** Document, tag, operation and message descriptions are rendered as Markdown. Field and parameter descriptions are plain text.

## Related

- [OpenAPI Docs](./openapi-docs.md)
- [GraphQL Docs](./graphql-docs.md)
- [Type Table](./type-table.md)
- [Code Block](./code-block.md)

## Source

- [`components/asyncapi-docs/src/AsyncAPIDocs.tsx`](../../../components/asyncapi-docs/src/AsyncAPIDocs.tsx)
- [`components/asyncapi-docs/src/Playground.tsx`](../../../components/asyncapi-docs/src/Playground.tsx)
- [`components/asyncapi-docs/src/asyncapi.ts`](../../../components/asyncapi-docs/src/asyncapi.ts)
- [`components/asyncapi-docs/src/AsyncAPIDocs.stories.tsx`](../../../components/asyncapi-docs/src/AsyncAPIDocs.stories.tsx) (title: `Docs/AsyncAPIDocs`)

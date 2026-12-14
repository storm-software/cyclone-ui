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

/*
 * A small, dependency-free reading of AsyncAPI 3.x documents: operations with
 * their channel, messages, servers and security, example messages and code
 * samples. Message payloads are JSON Schema, read with the OpenAPI helpers.
 */

import type {
  OpenAPIDocument,
  OpenAPIReference,
  OpenAPISchema
} from "@cyclone-ui/openapi-docs/openapi";
import { getSample, resolve } from "@cyclone-ui/openapi-docs/openapi";

export type AsyncAPIReference = OpenAPIReference;
export type AsyncAPISchema = OpenAPISchema;

type Ref<T> = T | AsyncAPIReference;

export interface AsyncAPISecurityScheme {
  /** Such as `http`, `httpApiKey`, `apiKey`, `userPassword` or `oauth2`. */
  type: string;
  /** The description of the security scheme. */
  description?: string;
  /** The header, query or cookie name of an `httpApiKey`. */
  name?: string;
  /** The location of the credential, such as `header`, `query` or `cookie`. */
  in?: "user" | "password" | "query" | "header" | "cookie";
  /** The HTTP authorization scheme of `http`, such as `bearer`. */
  scheme?: string;
  /** The format of the bearer token, such as `JWT`. */
  bearerFormat?: string;
}

export interface AsyncAPIServer {
  /** The host of the server. */
  host: string;
  /** Such as `wss`, `ws`, `https`, `mqtt` or `kafka`. */
  protocol: string;
  /** The protocol version of the server. */
  protocolVersion?: string;
  /** The pathname of the server. */
  pathname?: string;
  /** The title of the server. */
  title?: string;
  /** The summary of the server. */
  summary?: string;
  /** The description of the server. */
  description?: string;
  /** The security schemes of the server. */
  security?: Ref<AsyncAPISecurityScheme>[];
}

export interface AsyncAPIParameter {
  /** The description of the parameter. */
  description?: string;
  /** The enum values of the parameter. */
  enum?: string[];
  /** The default value of the parameter. */
  default?: string;
  /** The examples of the parameter. */
  examples?: string[];
  /** The location of the parameter. */
  location?: string;
}

export interface AsyncAPIMessageExample {
  /** The name of the example. */
  name?: string;
  /** The summary of the example. */
  summary?: string;
  /** The headers of the example. */
  headers?: Record<string, unknown>;
  /** The payload of the example. */
  payload?: unknown;
}

export interface AsyncAPIMessage {
  /** The name of the message. */
  name?: string;
  /** The title of the message. */
  title?: string;
  /** The summary of the message. */
  summary?: string;
  /** The description of the message. */
  description?: string;
  /** The content type of the message. */
  contentType?: string;
  /** The payload of the message. */
  payload?: Ref<AsyncAPISchema>;
  /** The headers of the message. */
  headers?: Ref<AsyncAPISchema>;
  /** The examples of the message. */
  examples?: AsyncAPIMessageExample[];
}

export interface AsyncAPIChannel {
  /** The address, such as `/planets/{planetId}/events`. `null` when unknown. */
  address?: string | null;
  /** The title of the channel. */
  title?: string;
  /** The summary of the channel. */
  summary?: string;
  /** The description of the channel. */
  description?: string;
  /** The messages of the channel. */
  messages?: Record<string, Ref<AsyncAPIMessage>>;
  /** The parameters of the channel. */
  parameters?: Record<string, Ref<AsyncAPIParameter>>;
  /** The servers of the channel. */
  servers?: AsyncAPIReference[];
  /** The bindings of the channel. */
  bindings?: {
    /** WebSocket handshake query and headers, as object schemas. */
    ws?: { query?: Ref<AsyncAPISchema>; headers?: Ref<AsyncAPISchema> };
  };
}

export interface AsyncAPITag {
  /** The name of the tag. */
  name: string;
  /** The description of the tag. */
  description?: string;
}

export interface AsyncAPIOperationObject {
  /** The action of the operation. */
  action: "send" | "receive";
  /** The channel of the operation. */
  channel: AsyncAPIReference;
  /** The title of the operation. */
  title?: string;
  /** The summary of the operation. */
  summary?: string;
  /** The description of the operation. */
  description?: string;
  /** The messages of the operation. */
  messages?: AsyncAPIReference[];
  /** The security of the operation. */
  security?: Ref<AsyncAPISecurityScheme>[];
  /** The tags of the operation. */
  tags?: AsyncAPITag[];
  /** The bindings of the operation. */
  bindings?: {
    /** WebSocket handshake query and headers, as object schemas. */
    ws?: { query?: Ref<AsyncAPISchema>; headers?: Ref<AsyncAPISchema> };
  };
}

export interface AsyncAPIDocument {
  /** The AsyncAPI version. */
  asyncapi: string;
  /** The info of the document. */
  info: {
    /** The title of the document. */
    title: string;
    /** The version of the document. */
    version: string;
    /** The description of the document. */
    description?: string;
    /** The tags of the document. */
    tags?: AsyncAPITag[];
  };
  /** The default content type of the document. */
  defaultContentType?: string;
  /** The servers of the document. */
  servers?: Record<string, Ref<AsyncAPIServer>>;
  /** The channels of the document. */
  channels?: Record<string, Ref<AsyncAPIChannel>>;
  /** The operations of the document. */
  operations?: Record<string, Ref<AsyncAPIOperationObject>>;
  /** The components of the document. */
  components?: Record<string, Record<string, unknown> | undefined>;
}

/** The JSON Schema helpers of `@cyclone-ui/openapi-docs` only use the document to follow `$ref`s. */
export const asSchemaRoot = (document: AsyncAPIDocument) =>
  document as unknown as OpenAPIDocument;

/** Follows internal (`#/…`) references until a value is reached. */
export const resolveRef = <T>(
  document: AsyncAPIDocument,
  value: Ref<T> | undefined
) => resolve<T>(asSchemaRoot(document), value);

const lastSegment = (ref: string) =>
  ref.split("/").pop()!.replaceAll("~1", "/").replaceAll("~0", "~");

export interface AsyncAPIOperationEntry {
  /** The operation's key in `operations`. */
  id: string;
  /** The operation of the entry. */
  operation: AsyncAPIOperationObject;
  /** The channel of the operation. */
  channel: AsyncAPIChannel;
  /** The operation's messages, or every message of its channel. */
  messages: { id: string; message: AsyncAPIMessage }[];
  /** The operation's servers, or every server of the document. */
  servers: { id: string; server: AsyncAPIServer }[];
}

/** Every operation in the document, in document order. Every operation in the document, in document order. */
export function getOperations(
  document: AsyncAPIDocument
): AsyncAPIOperationEntry[] {
  return Object.entries(document.operations ?? {}).flatMap(([id, raw]) => {
    const operation = resolveRef<AsyncAPIOperationObject>(document, raw);
    const channel = operation
      ? resolveRef<AsyncAPIChannel>(document, operation.channel)
      : undefined;
    if (!operation || !channel) {
      return [];
    }

    const messages = (
      operation.messages?.length
        ? operation.messages.map(ref => [lastSegment(ref.$ref), ref] as const)
        : Object.entries(channel.messages ?? {})
    ).flatMap(([key, value]) => {
      const message = resolveRef<AsyncAPIMessage>(document, value);

      return message ? [{ id: key, message }] : [];
    });

    const servers = (
      channel.servers?.length
        ? channel.servers.map(ref => [lastSegment(ref.$ref), ref] as const)
        : Object.entries(document.servers ?? {})
    ).flatMap(([key, value]) => {
      const server = resolveRef<AsyncAPIServer>(document, value);

      return server ? [{ id: key, server }] : [];
    });

    return [{ id, operation, channel, messages, servers }];
  });
}

/** Operations grouped by their first tag, in the order of the document's tags. */
export function groupOperationsByTag(
  document: AsyncAPIDocument,
  operations = getOperations(document)
): {
  tag?: string;
  description?: string;
  operations: AsyncAPIOperationEntry[];
}[] {
  const groups = new Map<string | undefined, AsyncAPIOperationEntry[]>();
  for (const tag of document.info.tags ?? []) {
    groups.set(tag.name, []);
  }
  for (const entry of operations) {
    const tag = entry.operation.tags?.[0]?.name;
    groups.set(tag, [...(groups.get(tag) ?? []), entry]);
  }

  const descriptions = new Map(
    [
      ...(document.info.tags ?? []),
      ...operations.flatMap(entry => entry.operation.tags ?? [])
    ].map(tag => [tag.name, tag.description] as const)
  );

  return [...groups]
    .filter(([, items]) => items.length > 0)
    .map(([tag, items]) => ({
      tag,
      description: tag ? descriptions.get(tag) : undefined,
      operations: items
    }));
}

/** The server's URL, such as `wss://events.example.com/v1`. */
export const getServerUrl = (server: AsyncAPIServer) =>
  `${server.protocol}://${server.host.replace(/\/$/, "")}${server.pathname ?? ""}`;

/** The channel's parameters with references resolved. */
export const getParameters = (
  document: AsyncAPIDocument,
  channel: AsyncAPIChannel
) =>
  Object.entries(channel.parameters ?? {}).flatMap(([name, raw]) => {
    const parameter = resolveRef<AsyncAPIParameter>(document, raw);

    return parameter ? [{ name, parameter }] : [];
  });

/** The display title of an operation: `title`, `summary`, or its key. */
export const getOperationTitle = (entry: AsyncAPIOperationEntry) =>
  entry.operation.title ?? entry.operation.summary ?? entry.id;

export interface AsyncAPIAuthRequirement {
  /** The scheme's key in `components.securitySchemes`, when it is a reference. */
  key: string;
  scheme: AsyncAPISecurityScheme;
  /** Where the credential goes, such as `header` or `query`. */
  location: string;
  /** The header, query or user name, such as `Authorization`. */
  name: string;
  /** A placeholder for the value, such as `Bearer <token>`. */
  value?: string;
}

/** The operation's security schemes, or else the first server's. */
export function getAuthRequirements(
  document: AsyncAPIDocument,
  entry: AsyncAPIOperationEntry
): AsyncAPIAuthRequirement[] {
  const list = entry.operation.security ?? entry.servers[0]?.server.security;

  return (list ?? []).flatMap((raw, index) => {
    const scheme = resolveRef<AsyncAPISecurityScheme>(document, raw);
    if (!scheme) {
      return [];
    }

    const key =
      raw && "$ref" in raw ? lastSegment(raw.$ref) : `${scheme.type}${index}`;
    if (scheme.type === "http" || scheme.type === "httpBearer") {
      const bearer = (scheme.scheme ?? "bearer").toLowerCase() === "bearer";

      return [
        {
          key,
          scheme,
          location: "header",
          name: "Authorization",
          value: bearer
            ? `Bearer <${scheme.bearerFormat ?? "token"}>`
            : `Basic <credentials>`
        }
      ];
    }
    if (scheme.type === "httpApiKey") {
      return [
        {
          key,
          scheme,
          location: scheme.in ?? "header",
          name: scheme.name ?? key,
          value: "<api-key>"
        }
      ];
    }

    return [{ key, scheme, location: scheme.type, name: key }];
  });
}

/** The message's first example payload, or one built from its schema. */
export function getMessageSample(
  document: AsyncAPIDocument,
  message: AsyncAPIMessage
): unknown {
  const example = message.examples?.find(item => item.payload !== undefined);

  return example
    ? example.payload
    : getSample(asSchemaRoot(document), message.payload);
}

const isWebSocket = (protocol: string) => /^wss?$/i.test(protocol);
const isHttp = (protocol: string) => /^(?:https?|sse)$/i.test(protocol);

/** Whether the playground can connect to the server: WebSocket or Server-Sent Events. */
export const canConnect = (server: AsyncAPIServer | undefined) =>
  !!server && (isWebSocket(server.protocol) || isHttp(server.protocol));

/** The address with its required WebSocket query parameters filled in from examples. */
export function getChannelUrl(
  document: AsyncAPIDocument,
  entry: AsyncAPIOperationEntry,
  server = entry.servers[0]?.server
): string {
  const address = entry.channel.address ?? "";
  const base = server ? getServerUrl(server).replace(/\/$/, "") : "";
  const query = resolveRef<AsyncAPISchema>(
    document,
    entry.channel.bindings?.ws?.query
  );
  const params = new URLSearchParams();
  for (const name of query?.required ?? []) {
    const value = getSample(asSchemaRoot(document), query?.properties?.[name]);
    params.set(name, typeof value === "string" ? value : JSON.stringify(value));
  }
  const search = params.toString();

  return `${base}${address}${search ? `?${search}` : ""}`;
}

export interface AsyncAPICodeSample {
  id: string;
  label: string;
  /** The language of the code, for syntax highlighting. */
  language: string;
  code: string;
}

/**
 * A JavaScript sample that connects to the channel with `WebSocket` (`ws`,
 * `wss`) or `EventSource` (`http`, `https`, `sse`), and sends or receives a
 * message. Other protocols have no sample.
 */
export function getCodeSamples(
  document: AsyncAPIDocument,
  entry: AsyncAPIOperationEntry,
  server = entry.servers[0]?.server
): AsyncAPICodeSample[] {
  if (!server) {
    return [];
  }

  const url = JSON.stringify(getChannelUrl(document, entry, server));
  const message = entry.messages[0]?.message;
  const payload = message ? getMessageSample(document, message) : undefined;
  const body =
    payload === undefined
      ? '""'
      : typeof payload === "string"
        ? JSON.stringify(payload)
        : `JSON.stringify(${JSON.stringify(payload, null, 2).replaceAll("\n", "\n  ")})`;

  if (isWebSocket(server.protocol)) {
    return [
      {
        id: "javascript",
        label: "JavaScript",
        language: "js",
        code:
          entry.operation.action === "send"
            ? `const socket = new WebSocket(${url});\n\nsocket.addEventListener("open", () => {\n  socket.send(${body});\n});`
            : `const socket = new WebSocket(${url});\n\nsocket.addEventListener("message", event => {\n  console.log(JSON.parse(event.data));\n});`
      }
    ];
  }
  if (isHttp(server.protocol)) {
    return [
      {
        id: "javascript",
        label: "JavaScript",
        language: "js",
        code:
          entry.operation.action === "send"
            ? `await fetch(${url}, {\n  method: "POST",\n  headers: { "Content-Type": ${JSON.stringify(message?.contentType ?? document.defaultContentType ?? "application/json")} },\n  body: ${body}\n});`
            : `const source = new EventSource(${url});\n\nsource.addEventListener("message", event => {\n  console.log(JSON.parse(event.data));\n});`
      }
    ];
  }

  return [];
}

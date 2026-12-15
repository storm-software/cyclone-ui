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

/**
 * A small, dependency-free reading of a Model Context Protocol server: the
 * tools its `tools/list` returns, how clients connect to it, and examples.
 * Tool schemas are JSON Schema, read with the OpenAPI helpers.
 */

import type {
  OpenAPIDocument,
  OpenAPIReference,
  OpenAPISchema
} from "@cyclone-ui/openapi-docs/openapi";
import { getSample } from "@cyclone-ui/openapi-docs/openapi";

/** A JSON Schema. Local `$ref`s, such as `#/$defs/Deployment`, resolve against the tool's schema. */
export interface MCPSchema extends OpenAPISchema {
  $schema?: string;
  $defs?: Record<string, OpenAPISchema | OpenAPIReference>;
  definitions?: Record<string, OpenAPISchema | OpenAPIReference>;
}

/** Hints about a tool's behavior. Clients must not rely on them for safety. */
export interface MCPToolAnnotations {
  title?: string;
  /** The tool does not modify its environment. @defaultValue false */
  readOnlyHint?: boolean;
  /** The tool may perform destructive updates. @defaultValue true */
  destructiveHint?: boolean;
  /** Calling the tool again with the same arguments has no further effect. @defaultValue false */
  idempotentHint?: boolean;
  /** The tool interacts with an open world of external entities. @defaultValue true */
  openWorldHint?: boolean;
}

/** A tool, as listed by the server's `tools/list`. */
export interface MCPTool {
  name: string;
  title?: string;
  /** Markdown. */
  description?: string;
  /** A JSON Schema object for the tool's arguments. `$ref`s resolve against it. */
  inputSchema: MCPSchema;
  /** A JSON Schema object for the tool's `structuredContent`. `$ref`s resolve against it. */
  outputSchema?: MCPSchema;
  annotations?: MCPToolAnnotations;
}

/** The server's name and version, as returned by `initialize`. */
export interface MCPImplementation {
  name: string;
  title?: string;
  version: string;
}

export interface MCPOAuthClient {
  /** Markdown shown under the OAuth 2.0 heading. */
  description?: string;
  /** A pre-registered client ID, for clients that ask for one. */
  clientId?: string;
  /** The client secret. It is masked, but can be copied. */
  clientSecret?: string;
}

export interface MCPBearerAuth {
  /** Markdown shown under the Bearer Token heading, such as where to create a key. */
  description?: string;
  /** @defaultValue "Authorization" */
  header?: string;
  /** Prefixed to the token in the header value. Empty for none. @defaultValue "Bearer" */
  scheme?: string;
  /** The token shown in the configuration samples. @defaultValue "<token>" */
  placeholder?: string;
}

export interface MCPServerDocument {
  serverInfo: MCPImplementation;
  /** Markdown, such as the `instructions` the server returns from `initialize`. */
  instructions?: string;
  /** The server's Streamable HTTP endpoint. */
  url: string;
  /** How clients authorize. Without it, clients connect without credentials. */
  auth?: {
    oauth?: MCPOAuthClient;
    bearer?: MCPBearerAuth;
  };
  /** The result of `tools/list`. */
  tools: MCPTool[];
}

/** The JSON Schema helpers of `@cyclone-ui/openapi-docs` only use the root to follow `$ref`s. */
export const asSchemaRoot = (schema: MCPSchema | undefined) =>
  (schema ?? {}) as unknown as OpenAPIDocument;

export const getToolTitle = (tool: MCPTool) =>
  tool.title ?? tool.annotations?.title ?? tool.name;

/** The anchor id of a tool, safe for `id` attributes and URL fragments. */
export const getToolId = (tool: MCPTool) =>
  `tool-${tool.name.replace(/[^\w-]+/g, "-")}`;

export type MCPToolHint =
  | "read-only"
  | "destructive"
  | "idempotent"
  | "open world";

/**
 * The hints a tool states. Only hints set to `true` are listed, as unset hints
 * fall back to cautious defaults that say little about the tool.
 */
export function getToolHints(tool: MCPTool): MCPToolHint[] {
  const annotations = tool.annotations ?? {};
  const hints: MCPToolHint[] = [];
  if (annotations.readOnlyHint) {
    hints.push("read-only");
  } else if (annotations.destructiveHint) {
    // destructiveHint is only meaningful for tools that write
    hints.push("destructive");
  }
  if (annotations.idempotentHint && !annotations.readOnlyHint) {
    hints.push("idempotent");
  }
  if (annotations.openWorldHint) {
    hints.push("open world");
  }

  return hints;
}

/** Whether the tool takes arguments. */
export const hasArguments = (tool: MCPTool) =>
  Object.keys(tool.inputSchema.properties ?? {}).length > 0;

/** An example `tools/call` JSON-RPC request. */
export const getToolCallSample = (tool: MCPTool) => ({
  jsonrpc: "2.0",
  id: 1,
  method: "tools/call",
  params: {
    name: tool.name,
    arguments: hasArguments(tool)
      ? getSample(asSchemaRoot(tool.inputSchema), tool.inputSchema)
      : {}
  }
});

/**
 * An example `tools/call` JSON-RPC result, when the tool declares an output
 * schema. Structured content is mirrored as text, as the protocol recommends.
 */
export function getToolResultSample(tool: MCPTool) {
  if (!tool.outputSchema) {
    return undefined;
  }
  const structuredContent = getSample(
    asSchemaRoot(tool.outputSchema),
    tool.outputSchema
  );

  return {
    jsonrpc: "2.0",
    id: 1,
    result: {
      content: [{ type: "text", text: JSON.stringify(structuredContent) }],
      structuredContent
    }
  };
}

/** The key a client config names the server by, such as `launchpad`. */
export const getServerKey = (document: MCPServerDocument) =>
  document.serverInfo.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "server";

/** The bearer header, such as `["Authorization", "Bearer <token>"]`. */
export function getBearerHeader(bearer: MCPBearerAuth): [string, string] {
  const scheme = bearer.scheme ?? "Bearer";
  const token = bearer.placeholder ?? "<token>";

  return [bearer.header ?? "Authorization", scheme ? `${scheme} ${token}` : token];
}

export interface MCPClientConfig {
  id: string;
  /** The tab label. */
  label: string;
  /** Where the configuration goes. */
  description: string;
  language: "json" | "bash";
  code: string;
}

const shellQuote = (value: string) =>
  /^[\w@%+=:,./-]+$/.test(value) ? value : `'${value.replaceAll("'", `'\\''`)}'`;

/**
 * Ready-to-copy client configurations. With `bearer` they send the token
 * header; without it the client signs in with OAuth, or connects openly.
 */
export function getClientConfigs(
  document: MCPServerDocument,
  bearer?: MCPBearerAuth
): MCPClientConfig[] {
  const key = getServerKey(document);
  const header = bearer ? getBearerHeader(bearer) : undefined;
  const headers = header ? { headers: { [header[0]]: header[1] } } : {};
  const server = { type: "http", url: document.url, ...headers };

  return [
    {
      id: "json",
      label: "JSON",
      description:
        "Add to `mcpServers` in your client's configuration, such as Claude Desktop's `claude_desktop_config.json` or Cursor's `mcp.json`.",
      language: "json",
      code: JSON.stringify({ mcpServers: { [key]: server } }, null, 2)
    },
    {
      id: "claude-code",
      label: "Claude Code",
      description: "Run in your terminal.",
      language: "bash",
      code: [
        `claude mcp add --transport http ${shellQuote(key)} ${shellQuote(document.url)}`,
        ...(header
          ? [`--header ${shellQuote(`${header[0]}: ${header[1]}`)}`]
          : [])
      ].join(" \\\n  ")
    },
    {
      id: "vscode",
      label: "VS Code",
      description: "Add to `.vscode/mcp.json` in your workspace.",
      language: "json",
      code: JSON.stringify({ servers: { [key]: server } }, null, 2)
    }
  ];
}

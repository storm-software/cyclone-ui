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

import { describe, expect, it } from "vitest";
import { exampleDocument as doc } from "./example";
import {
  getBearerHeader,
  getClientConfigs,
  getServerKey,
  getToolCallSample,
  getToolHints,
  getToolId,
  getToolResultSample,
  getToolTitle
} from "./mcp";

const tool = (name: string) => doc.tools.find(item => item.name === name)!;

describe("mcp", () => {
  it("titles tools by title, annotation title, then name", () => {
    expect(getToolTitle(tool("get_deployment"))).toBe("Get Deployment");
    expect(
      getToolTitle({
        name: "ping",
        annotations: { title: "Ping" },
        inputSchema: { type: "object" }
      })
    ).toBe("Ping");
    expect(getToolTitle({ name: "ping", inputSchema: {} })).toBe("ping");
    expect(getToolId({ name: "a.b c", inputSchema: {} })).toBe("tool-a-b-c");
  });

  it("lists only the hints a tool sets", () => {
    expect(getToolHints(tool("whoami"))).toEqual(["read-only"]);
    expect(getToolHints(tool("create_deployment"))).toEqual(["open world"]);
    expect(getToolHints(tool("rollback_deployment"))).toEqual([
      "destructive",
      "idempotent"
    ]);
    // destructive and idempotent say nothing about read-only tools
    expect(
      getToolHints({
        name: "x",
        inputSchema: {},
        annotations: {
          readOnlyHint: true,
          destructiveHint: true,
          idempotentHint: true
        }
      })
    ).toEqual(["read-only"]);
  });

  it("samples a tools/call request from the input schema", () => {
    expect(getToolCallSample(tool("create_deployment"))).toEqual({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name: "create_deployment",
        arguments: {
          projectId: "prj_launchpad-web",
          branch: "main",
          target: "preview"
        }
      }
    });
    expect(getToolCallSample(tool("whoami")).params.arguments).toEqual({});
  });

  it("samples a result from the output schema, following $defs", () => {
    expect(getToolResultSample(tool("whoami"))).toBeUndefined();
    const result = getToolResultSample(tool("get_deployment"))!.result;
    expect(result.structuredContent).toMatchObject({
      deployment: { id: "dpl_8f2a91", state: "queued" }
    });
    expect(JSON.parse(result.content[0]!.text)).toEqual(
      result.structuredContent
    );
  });

  it("builds client configs with and without a bearer token", () => {
    expect(getServerKey(doc)).toBe("launchpad");
    expect(getBearerHeader(doc.auth!.bearer!)).toEqual([
      "Authorization",
      "Bearer lp_yourkey"
    ]);
    expect(getBearerHeader({ header: "X-Api-Key", scheme: "" })).toEqual([
      "X-Api-Key",
      "<token>"
    ]);

    const [json, claude, vscode] = getClientConfigs(doc, doc.auth!.bearer);
    expect(JSON.parse(json!.code)).toEqual({
      mcpServers: {
        launchpad: {
          type: "http",
          url: "https://mcp.launchpad.dev",
          headers: { Authorization: "Bearer lp_yourkey" }
        }
      }
    });
    expect(claude!.code).toBe(
      "claude mcp add --transport http launchpad https://mcp.launchpad.dev \\\n  --header 'Authorization: Bearer lp_yourkey'"
    );
    expect(Object.keys(JSON.parse(vscode!.code).servers)).toEqual([
      "launchpad"
    ]);

    const [open] = getClientConfigs(doc);
    expect(JSON.parse(open!.code).mcpServers.launchpad).toEqual({
      type: "http",
      url: "https://mcp.launchpad.dev"
    });
  });
});

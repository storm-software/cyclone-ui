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

import type { MCPServerDocument } from "./mcp";

/** A small MCP server for a deployment platform, used by the stories and tests. */
export const exampleDocument: MCPServerDocument = {
  serverInfo: {
    name: "launchpad",
    title: "Launchpad MCP Server",
    version: "1.4.0"
  },
  instructions:
    "Manage Launchpad projects and deployments from your AI assistant. Tools act with the permissions of the signed-in account or API key: read keys can only call **read-only** tools.",
  url: "https://mcp.launchpad.dev",
  auth: {
    oauth: {
      clientId: "mcp_client_6c41f0a2d9e8b7c3",
      clientSecret: "mcp_secret_2f9d7a1c4b8e6f3a0d5c9b7e1a4f8c2d"
    },
    bearer: {
      description:
        "Works with any MCP client that supports custom headers.\n\n1. Create an API key in **Settings → API** with `read` or `all` permissions.\n2. Add it to your MCP client's configuration:",
      placeholder: "lp_yourkey"
    }
  },
  tools: [
    {
      name: "whoami",
      title: "Who Am I",
      description: "The account and team the connection acts as.",
      inputSchema: { type: "object" },
      annotations: { readOnlyHint: true }
    },
    {
      name: "list_projects",
      title: "List Projects",
      description: "Lists the projects of the current team, newest first.",
      inputSchema: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Only projects whose name contains this text."
          },
          limit: {
            type: "integer",
            description: "The most projects to return.",
            minimum: 1,
            maximum: 100,
            default: 20
          }
        }
      },
      annotations: { readOnlyHint: true }
    },
    {
      name: "get_deployment",
      title: "Get Deployment",
      description: "A deployment's state, commit, and URL.",
      inputSchema: {
        type: "object",
        properties: {
          deploymentId: {
            type: "string",
            description: "The deployment's ID.",
            example: "dpl_8f2a91"
          }
        },
        required: ["deploymentId"]
      },
      outputSchema: {
        type: "object",
        properties: {
          deployment: { $ref: "#/$defs/Deployment" }
        },
        required: ["deployment"],
        $defs: {
          Deployment: {
            type: "object",
            properties: {
              id: { type: "string", example: "dpl_8f2a91" },
              state: {
                type: "string",
                enum: ["queued", "building", "ready", "error", "canceled"]
              },
              url: {
                type: "string",
                format: "uri",
                example: "https://web-8f2a91.launchpad.app"
              },
              commit: {
                type: "string",
                description: "The Git commit SHA.",
                example: "4b825dc"
              }
            },
            required: ["id", "state"]
          }
        }
      },
      annotations: { readOnlyHint: true, openWorldHint: false }
    },
    {
      name: "create_deployment",
      title: "Create Deployment",
      description:
        "Builds and deploys a branch of a project. Production deployments go live when the build finishes.",
      inputSchema: {
        type: "object",
        properties: {
          projectId: { type: "string", example: "prj_launchpad-web" },
          branch: { type: "string", default: "main" },
          target: {
            type: "string",
            enum: ["preview", "production"],
            default: "preview"
          }
        },
        required: ["projectId"]
      },
      annotations: { destructiveHint: false, openWorldHint: true }
    },
    {
      name: "rollback_deployment",
      title: "Roll Back Deployment",
      description:
        "Points production back at an earlier deployment. The current deployment stays available at its own URL.",
      inputSchema: {
        type: "object",
        properties: {
          projectId: { type: "string", example: "prj_launchpad-web" },
          deploymentId: {
            type: "string",
            description: "The deployment to roll back to.",
            example: "dpl_8f2a91"
          }
        },
        required: ["projectId", "deploymentId"]
      },
      annotations: { destructiveHint: true, idempotentHint: true }
    }
  ]
};

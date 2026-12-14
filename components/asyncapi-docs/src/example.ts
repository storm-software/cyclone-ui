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

import type { AsyncAPIDocument } from "./asyncapi";

/** Real-time events of a deployment platform, as an AsyncAPI 3 document. */
export const exampleDocument: AsyncAPIDocument = {
  asyncapi: "3.0.0",
  info: {
    title: "Launchpad Events",
    version: "1.0.0",
    description:
      "Real-time events of Launchpad projects and deployments.\n\nConnect over **WebSocket** for project events and log streaming, or with **Server-Sent Events** for build status.",
    tags: [
      { name: "Projects", description: "Changes to projects and their deployments." },
      { name: "Logs", description: "Live output of running deployments." },
      { name: "Builds", description: "Build progress, streamed over HTTP." }
    ]
  },
  defaultContentType: "application/json",
  servers: {
    realtime: {
      host: "events.launchpad.dev",
      protocol: "wss",
      pathname: "/v1",
      title: "Realtime",
      description: "WebSocket endpoint for project events and logs.",
      security: [{ $ref: "#/components/securitySchemes/bearerAuth" }]
    },
    stream: {
      host: "stream.launchpad.dev",
      protocol: "https",
      title: "Stream",
      description: "Server-Sent Events endpoint for build status."
    }
  },
  channels: {
    projectEvents: {
      address: "/projects/{projectId}/events",
      title: "Project events",
      description: "Every change to a project and its deployments.",
      servers: [{ $ref: "#/servers/realtime" }],
      parameters: {
        projectId: { $ref: "#/components/parameters/projectId" }
      },
      bindings: {
        ws: {
          query: {
            type: "object",
            required: ["since"],
            properties: {
              since: {
                type: "string",
                format: "date-time",
                description: "Replay events after this time.",
                example: "2024-05-01T00:00:00Z"
              },
              types: {
                type: "array",
                items: { type: "string" },
                description: "Only events of these types."
              }
            }
          }
        }
      },
      messages: {
        DeploymentCreated: { $ref: "#/components/messages/DeploymentCreated" },
        DeploymentStateChanged: {
          $ref: "#/components/messages/DeploymentStateChanged"
        }
      }
    },
    deploymentLogs: {
      address: "/deployments/{deploymentId}/logs",
      title: "Deployment logs",
      servers: [{ $ref: "#/servers/realtime" }],
      parameters: {
        deploymentId: {
          description: "The ID of the deployment.",
          examples: ["dpl_7f2c"]
        }
      },
      messages: {
        FollowLogs: { $ref: "#/components/messages/FollowLogs" },
        LogLine: { $ref: "#/components/messages/LogLine" }
      }
    },
    buildStatus: {
      address: "/builds/{buildId}/status",
      servers: [{ $ref: "#/servers/stream" }],
      parameters: {
        buildId: { description: "The ID of the build." }
      },
      messages: {
        BuildStatus: { $ref: "#/components/messages/BuildStatus" }
      }
    }
  },
  operations: {
    receiveProjectEvents: {
      action: "receive",
      channel: { $ref: "#/channels/projectEvents" },
      title: "Receive Project Events",
      summary: "Get notified when deployments are created or change state.",
      tags: [{ name: "Projects" }],
      messages: [
        { $ref: "#/channels/projectEvents/messages/DeploymentCreated" },
        { $ref: "#/channels/projectEvents/messages/DeploymentStateChanged" }
      ]
    },
    followLogs: {
      action: "send",
      channel: { $ref: "#/channels/deploymentLogs" },
      title: "Follow Logs",
      summary: "Start streaming a deployment's log lines.",
      tags: [{ name: "Logs" }],
      messages: [{ $ref: "#/channels/deploymentLogs/messages/FollowLogs" }]
    },
    receiveLogLines: {
      action: "receive",
      channel: { $ref: "#/channels/deploymentLogs" },
      title: "Receive Log Lines",
      summary: "Log lines of the deployment, as they are written.",
      tags: [{ name: "Logs" }],
      messages: [{ $ref: "#/channels/deploymentLogs/messages/LogLine" }]
    },
    receiveBuildStatus: {
      action: "receive",
      channel: { $ref: "#/channels/buildStatus" },
      title: "Receive Build Status",
      summary: "Progress of a build, until it finishes.",
      description:
        "The stream closes after a `succeeded` or `failed` status. Reconnect with the `Last-Event-ID` header to resume.",
      tags: [{ name: "Builds" }]
    }
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "A personal or team access token."
      }
    },
    parameters: {
      projectId: {
        description: "The ID of the project.",
        examples: ["prj_3k9z"]
      }
    },
    schemas: {
      DeploymentState: {
        type: "string",
        enum: ["queued", "building", "ready", "error", "canceled"],
        description: "Where the deployment is in its lifecycle."
      },
      Deployment: {
        type: "object",
        required: ["id", "state"],
        properties: {
          id: { type: "string", example: "dpl_7f2c" },
          state: { $ref: "#/components/schemas/DeploymentState" },
          ref: { type: "string", description: "The git ref.", example: "main" },
          url: { type: "string", format: "uri" }
        }
      }
    },
    messages: {
      DeploymentCreated: {
        name: "DeploymentCreated",
        title: "Deployment created",
        summary: "A new deployment was queued.",
        payload: {
          type: "object",
          required: ["type", "deployment"],
          properties: {
            type: { type: "string", const: "deployment.created" },
            deployment: { $ref: "#/components/schemas/Deployment" },
            createdAt: { type: "string", format: "date-time" }
          }
        }
      },
      DeploymentStateChanged: {
        name: "DeploymentStateChanged",
        title: "Deployment state changed",
        summary: "A deployment moved to another state.",
        payload: {
          type: "object",
          required: ["type", "deploymentId", "state"],
          properties: {
            type: { type: "string", const: "deployment.state_changed" },
            deploymentId: { type: "string" },
            state: { $ref: "#/components/schemas/DeploymentState" },
            previousState: { $ref: "#/components/schemas/DeploymentState" }
          }
        },
        examples: [
          {
            name: "Ready",
            payload: {
              type: "deployment.state_changed",
              deploymentId: "dpl_7f2c",
              state: "ready",
              previousState: "building"
            }
          }
        ]
      },
      FollowLogs: {
        name: "FollowLogs",
        title: "Follow logs",
        summary: "Ask the server to stream log lines.",
        payload: {
          type: "object",
          required: ["action"],
          properties: {
            action: { type: "string", const: "follow" },
            since: {
              type: "integer",
              minimum: 0,
              description: "Start at this line number.",
              default: 0
            },
            level: {
              type: "string",
              enum: ["debug", "info", "warn", "error"],
              description: "The lowest level to stream.",
              default: "info"
            }
          }
        }
      },
      LogLine: {
        name: "LogLine",
        title: "Log line",
        payload: {
          type: "object",
          required: ["line", "level", "message"],
          properties: {
            line: { type: "integer", minimum: 1 },
            level: { type: "string", enum: ["debug", "info", "warn", "error"] },
            message: { type: "string", example: "Compiled successfully" },
            timestamp: { type: "string", format: "date-time" }
          }
        }
      },
      BuildStatus: {
        name: "BuildStatus",
        title: "Build status",
        contentType: "application/json",
        headers: {
          type: "object",
          properties: {
            "Last-Event-ID": {
              type: "string",
              description: "The ID of this event, to resume from."
            }
          }
        },
        payload: {
          type: "object",
          required: ["status"],
          properties: {
            status: {
              type: "string",
              enum: ["pending", "running", "succeeded", "failed"]
            },
            progress: { type: "number", minimum: 0, maximum: 1 },
            step: { type: "string", example: "Installing dependencies" }
          }
        }
      }
    }
  }
};

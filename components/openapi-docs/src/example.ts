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

import type { OpenAPIDocument } from "./openapi";

/** A small sample document used by the stories and tests. */
export const exampleDocument: OpenAPIDocument = {
  openapi: "3.1.0",
  info: {
    title: "Launchpad API",
    version: "1.4.0",
    description:
      "Create **projects**, ship **deployments** and roll them back. Every request is authenticated with a bearer token from the dashboard."
  },
  servers: [{ url: "https://api.launchpad.dev/v1" }],
  security: [{ bearerAuth: [] }],
  tags: [
    {
      name: "Projects",
      description: "A project groups deployments of one repository."
    },
    {
      name: "Deployments",
      description:
        "A deployment is one build of a project, served at its own URL."
    }
  ],
  paths: {
    "/projects": {
      get: {
        operationId: "listProjects",
        summary: "List projects",
        description:
          "Returns the projects of the authenticated team, newest first.",
        tags: ["Projects"],
        parameters: [
          { $ref: "#/components/parameters/Limit" },
          {
            name: "cursor",
            in: "query",
            description: "The `nextCursor` of the previous page.",
            schema: { type: "string" }
          }
        ],
        responses: {
          "200": {
            description: "A page of projects.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["items"],
                  properties: {
                    items: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Project" }
                    },
                    nextCursor: {
                      type: ["string", "null"],
                      description: "Pass as `cursor` to read the next page."
                    }
                  }
                }
              }
            }
          },
          "401": { $ref: "#/components/responses/Unauthorized" }
        }
      },
      post: {
        operationId: "createProject",
        summary: "Create a project",
        tags: ["Projects"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Project" },
              example: {
                name: "marketing-site",
                repository: { provider: "github", slug: "acme/marketing-site" },
                framework: "nextjs"
              }
            }
          }
        },
        responses: {
          "201": {
            description: "The created project.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Project" }
              }
            }
          },
          "401": { $ref: "#/components/responses/Unauthorized" },
          "409": {
            description: "A project with this name already exists.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" }
              }
            }
          }
        }
      }
    },
    "/projects/{projectId}/deployments": {
      parameters: [{ $ref: "#/components/parameters/ProjectId" }],
      post: {
        operationId: "createDeployment",
        summary: "Create a deployment",
        description:
          "Builds the given commit and serves it at a new URL. Production deployments also move the project's domains.",
        tags: ["Deployments"],
        parameters: [
          {
            name: "Idempotency-Key",
            in: "header",
            required: true,
            description:
              "Retries with the same key return the first deployment.",
            schema: { type: "string", format: "uuid" }
          }
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["ref"],
                properties: {
                  ref: {
                    type: "string",
                    description: "A branch, tag or commit SHA.",
                    example: "main"
                  },
                  target: {
                    type: "string",
                    enum: ["preview", "production"],
                    default: "preview",
                    description: "Where the deployment is served."
                  },
                  env: {
                    type: "object",
                    description: "Build-time environment variables.",
                    additionalProperties: { type: "string" }
                  }
                }
              }
            }
          }
        },
        responses: {
          "201": {
            description: "The deployment was queued.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Deployment" }
              }
            }
          },
          "404": { $ref: "#/components/responses/NotFound" }
        }
      }
    },
    "/deployments/{deploymentId}": {
      parameters: [
        {
          name: "deploymentId",
          in: "path",
          required: true,
          description: "The deployment's id.",
          schema: { type: "string", example: "dpl_8f2k1" }
        }
      ],
      get: {
        operationId: "getDeployment",
        summary: "Get a deployment",
        tags: ["Deployments"],
        responses: {
          "200": {
            description: "The deployment.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Deployment" }
              }
            }
          },
          "404": { $ref: "#/components/responses/NotFound" }
        }
      },
      delete: {
        operationId: "deleteDeployment",
        summary: "Delete a deployment",
        description:
          "Use `POST /deployments/{deploymentId}/cancel` instead; deleted deployments cannot be restored.",
        tags: ["Deployments"],
        deprecated: true,
        security: [{ apiKey: [] }, { oauth: ["deployments:write"] }],
        responses: {
          "204": { description: "The deployment was deleted." },
          "404": { $ref: "#/components/responses/NotFound" }
        }
      }
    }
  },
  components: {
    parameters: {
      ProjectId: {
        name: "projectId",
        in: "path",
        required: true,
        description: "The project's id or name.",
        schema: { type: "string", example: "prj_3k9z" }
      },
      Limit: {
        name: "limit",
        in: "query",
        description: "How many items to return.",
        schema: { type: "integer", minimum: 1, maximum: 100, default: 20 }
      }
    },
    responses: {
      Unauthorized: {
        description: "The token is missing or expired.",
        content: {
          "application/json": { schema: { $ref: "#/components/schemas/Error" } }
        }
      },
      NotFound: {
        description: "No resource has this id.",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/Error" },
            example: {
              code: "not_found",
              message: "Deployment dpl_8f2k1 was not found."
            }
          }
        }
      }
    },
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "A token created under **Settings → Tokens**."
      },
      apiKey: { type: "apiKey", in: "header", name: "X-API-Key" },
      oauth: {
        type: "oauth2",
        description: "OAuth 2.0 with the `deployments:write` scope."
      }
    },
    schemas: {
      Project: {
        type: "object",
        required: ["name", "repository"],
        properties: {
          id: { type: "string", readOnly: true, example: "prj_3k9z" },
          name: {
            type: "string",
            minLength: 1,
            maxLength: 100,
            description: "A unique, URL-safe name."
          },
          repository: {
            type: "object",
            description: "The Git repository deployments are built from.",
            required: ["provider", "slug"],
            properties: {
              provider: {
                type: "string",
                enum: ["github", "gitlab", "bitbucket"]
              },
              slug: {
                type: "string",
                description: "`owner/name`.",
                example: "acme/marketing-site"
              }
            }
          },
          framework: {
            type: "string",
            enum: ["nextjs", "vite", "astro", "static"],
            description: "The build preset."
          },
          createdAt: { type: "string", format: "date-time", readOnly: true }
        }
      },
      Deployment: {
        type: "object",
        properties: {
          id: { type: "string", example: "dpl_8f2k1" },
          url: {
            type: "string",
            format: "uri",
            example: "https://marketing-site-8f2k1.launchpad.app"
          },
          state: {
            type: "string",
            enum: ["queued", "building", "ready", "error", "canceled"]
          },
          target: { type: "string", enum: ["preview", "production"] },
          project: { $ref: "#/components/schemas/Project" },
          createdAt: { type: "string", format: "date-time" }
        }
      },
      Error: {
        type: "object",
        required: ["code", "message"],
        properties: {
          code: { type: "string", example: "unauthorized" },
          message: {
            type: "string",
            example: "The token is missing or expired."
          }
        }
      }
    }
  }
};

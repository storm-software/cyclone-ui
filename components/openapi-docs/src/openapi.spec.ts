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
  buildRequest,
  canFetch,
  DATA_COLORS,
  getAuthRequirements,
  getCodeSamples,
  getContentTypeColor,
  getExampleRequest,
  getOperations,
  getSample,
  getTypeLabel,
  groupOperationsByTag
} from "./openapi";

describe("openapi", () => {
  const operations = getOperations(doc);
  const byId = (id: string) => operations.find(item => item.id === id)!;

  it("lists operations with merged, resolved parameters", () => {
    expect(operations.map(item => item.id)).toEqual([
      "listprojects",
      "createproject",
      "createdeployment",
      "getdeployment",
      "deletedeployment"
    ]);
    expect(
      byId("createdeployment").parameters.map(p => `${p.in}:${p.name}`)
    ).toEqual(["path:projectId", "header:Idempotency-Key"]);
  });

  it("groups by tag in document order", () => {
    expect(
      groupOperationsByTag(doc).map(g => [g.tag, g.operations.length])
    ).toEqual([
      ["Projects", 2],
      ["Deployments", 3]
    ]);
  });

  it("labels types", () => {
    const list = doc.paths!["/projects"]!.get!.responses!["200"] as any;
    const page = list.content["application/json"].schema;
    expect(getTypeLabel(doc, page.properties.items, 1)).toBe("array<Project>");
    expect(getTypeLabel(doc, page.properties.nextCursor, 1)).toBe(
      "string | null"
    );
    expect(getTypeLabel(doc, { enum: ["a", 1] })).toBe('"a" | 1');
  });

  it("builds samples and stops on recursive refs", () => {
    expect(getSample(doc, { $ref: "#/components/schemas/Error" })).toEqual({
      code: "unauthorized",
      message: "The token is missing or expired."
    });
    const recursive = {
      ...doc,
      components: {
        schemas: {
          Node: {
            type: "object",
            properties: {
              name: { type: "string" },
              child: { $ref: "#/components/schemas/Node" }
            }
          }
        }
      }
    };
    expect(getSample(recursive, { $ref: "#/components/schemas/Node" })).toEqual(
      { name: "string" }
    );
  });

  it("reads security schemes", () => {
    const [bearer] = getAuthRequirements(doc, byId("listprojects").operation);
    expect(bearer![0]).toMatchObject({
      location: "header",
      name: "Authorization",
      value: "Bearer <JWT>"
    });
    const alternatives = getAuthRequirements(
      doc,
      byId("deletedeployment").operation
    );
    expect(alternatives.map(a => a[0]!.name)).toEqual([
      "X-API-Key",
      "Authorization"
    ]);
  });

  it("generates example requests and code", () => {
    const request = getExampleRequest(doc, byId("createdeployment"));
    expect(request.url).toBe(
      "https://api.launchpad.dev/v1/projects/prj_3k9z/deployments"
    );
    expect(request.headers).toMatchObject({
      "Idempotency-Key": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
      "Content-Type": "application/json"
    });
    expect(request.body).toEqual({ ref: "main", target: "preview", env: {} });

    const [curl, js, python] = getCodeSamples(request);
    expect(curl!.code).toContain(
      `curl -X POST 'https://api.launchpad.dev/v1/projects/prj_3k9z/deployments'`
    );
    expect(js!.code).toContain('method: "POST"');
    expect(python!.code).toContain('"target": "preview"');

    const list = getExampleRequest(doc, byId("listprojects"));
    // optional query parameters are left out
    expect(list.url).toBe("https://api.launchpad.dev/v1/projects");
    expect(
      getCodeSamples({ ...list, body: { ok: true, none: null } })[2]!.code
    ).toContain('"ok": True');
  });

  it("builds playground requests from form values", () => {
    const request = buildRequest(doc, byId("createdeployment"), {
      serverUrl: "https://api.example.com/",
      parameters: { "path:projectId": "a b", "header:Idempotency-Key": "k1" },
      auth: { bearerAuth: "Bearer t0k" },
      body: '{"ref":"main"}'
    });
    expect(request).toEqual({
      method: "POST",
      url: "https://api.example.com/projects/a%20b/deployments",
      headers: {
        "Idempotency-Key": "k1",
        Authorization: "Bearer t0k",
        "Content-Type": "application/json"
      },
      body: '{"ref":"main"}'
    });

    const list = buildRequest(doc, byId("listprojects"), {
      serverUrl: "https://api.example.com",
      parameters: { "query:limit": "5", "query:cursor": "" },
      auth: {},
      body: "  "
    });
    expect(list.url).toBe("https://api.example.com/projects?limit=5");
    expect(list.headers).toEqual({});
    expect(list.body).toBeUndefined();
    expect(canFetch("trace")).toBe(false);
  });

  it("colors a content type by its value", () => {
    const color = getContentTypeColor("application/json");
    expect(DATA_COLORS).toContain(color);
    expect(getContentTypeColor("Application/JSON; charset=utf-8")).toBe(color);
    const types = [
      "application/json",
      "text/plain",
      "multipart/form-data",
      "application/xml",
      "text/event-stream",
      "application/octet-stream"
    ];
    expect(new Set(types.map(getContentTypeColor)).size).toBeGreaterThan(1);
  });
});

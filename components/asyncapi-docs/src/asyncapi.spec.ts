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
import {
  canConnect,
  getAuthRequirements,
  getChannelUrl,
  getCodeSamples,
  getMessageSample,
  getOperations,
  groupOperationsByTag
} from "./asyncapi";
import { exampleDocument as doc } from "./example";

describe("asyncapi", () => {
  const operations = getOperations(doc);
  const byId = (id: string) => operations.find(item => item.id === id)!;

  it("lists operations with their channel, messages and servers", () => {
    expect(operations.map(item => item.id)).toEqual([
      "receiveProjectEvents",
      "followLogs",
      "receiveLogLines",
      "receiveBuildStatus"
    ]);
    expect(byId("receiveProjectEvents").messages.map(item => item.id)).toEqual(
      ["DeploymentCreated", "DeploymentStateChanged"]
    );
    // no operation messages: every message of the channel
    expect(byId("receiveBuildStatus").messages.map(item => item.id)).toEqual([
      "BuildStatus"
    ]);
    expect(byId("receiveBuildStatus").servers.map(item => item.id)).toEqual([
      "stream"
    ]);
  });

  it("groups operations by tag", () => {
    expect(
      groupOperationsByTag(doc).map(group => [
        group.tag,
        group.operations.length
      ])
    ).toEqual([
      ["Projects", 1],
      ["Logs", 2],
      ["Builds", 1]
    ]);
  });

  it("builds channel URLs with required query parameters", () => {
    expect(getChannelUrl(doc, byId("receiveProjectEvents"))).toBe(
      "wss://events.launchpad.dev/v1/projects/{projectId}/events?since=2024-05-01T00%3A00%3A00Z"
    );
    expect(getChannelUrl(doc, byId("receiveBuildStatus"))).toBe(
      "https://stream.launchpad.dev/builds/{buildId}/status"
    );
  });

  it("reads security from the server", () => {
    expect(getAuthRequirements(doc, byId("followLogs"))).toMatchObject([
      {
        key: "bearerAuth",
        location: "header",
        name: "Authorization",
        value: "Bearer <JWT>"
      }
    ]);
    expect(getAuthRequirements(doc, byId("receiveBuildStatus"))).toEqual([]);
  });

  it("samples messages from examples or schemas", () => {
    const [created, changed] = byId("receiveProjectEvents").messages;

    expect(getMessageSample(doc, changed!.message)).toMatchObject({
      state: "ready"
    });
    expect(getMessageSample(doc, created!.message)).toEqual({
      type: "deployment.created",
      deployment: {
        id: "dpl_7f2c",
        state: "queued",
        ref: "main",
        url: "https://example.com"
      },
      createdAt: "2024-01-01T00:00:00Z"
    });
  });

  it("writes WebSocket and EventSource samples", () => {
    const [send] = getCodeSamples(doc, byId("followLogs"));
    expect(send!.code).toContain("new WebSocket(");
    expect(send!.code).toContain("socket.send(JSON.stringify(");

    const [stream] = getCodeSamples(doc, byId("receiveBuildStatus"));
    expect(stream!.code).toContain("new EventSource(");

    expect(canConnect({ host: "broker", protocol: "kafka" })).toBe(false);
    expect(
      getCodeSamples(doc, byId("followLogs"), {
        host: "broker",
        protocol: "kafka"
      })
    ).toEqual([]);
  });
});

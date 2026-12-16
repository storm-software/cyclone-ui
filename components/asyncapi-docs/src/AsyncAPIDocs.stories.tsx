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

import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { AsyncAPIDocs, AsyncAPIOperation } from "./AsyncAPIDocs";
import { exampleDocument } from "./example";

const meta: Meta<typeof AsyncAPIDocs> = {
  title: "Docs/AsyncAPIDocs",
  component: AsyncAPIDocs,
  tags: ["autodocs"],
  args: {
    document: exampleDocument
  },
  decorators: [
    Story => (
      <View width="100%" maxWidth={1200} marginHorizontal="auto" padding="5xl">
        <Story />
      </View>
    )
  ],
  parameters: {
    layout: "fullscreen"
  }
};

export default meta;

type Story = StoryObj<typeof meta>;

export const WithTableOfContents: Story = {
  args: { tableOfContents: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole("navigation", { name: "Table of contents" });

    await expect(
      within(nav).getByRole("link", { name: "Projects" })
    ).toHaveAttribute("href", "#tag-projects");
    await expect(
      within(nav).getByRole("link", { name: "Receive Project Events" })
    ).toHaveAttribute("href", "#receiveProjectEvents");
    await expect(
      canvas.getByRole("article", { name: "Receive Project Events" })
    ).toHaveAttribute("id", "receiveProjectEvents");
    const bounds = (element: HTMLElement): { left: number; right: number } =>
      (
        element as {
          getBoundingClientRect: () => { left: number; right: number };
        }
      ).getBoundingClientRect();

    await expect(
      bounds(canvas.getByRole("article", { name: "Receive Project Events" }))
        .right
    ).toBeLessThan(bounds(nav).left);
  }
};

export const Base: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("heading", { name: "Launchpad Events" })
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Download AsyncAPI specification" })
    ).toBeVisible();
    for (const name of ["Projects", "Logs", "Builds"]) {
      await expect(canvas.getByRole("region", { name })).toBeVisible();
    }
    const article = canvas.getByRole("article", {
      name: "Receive Project Events"
    });
    await expect(article).toHaveTextContent("RECEIVE");
    await expect(
      within(article).getByRole("region", { name: "Query Parameters" })
    ).toBeVisible();
  }
};

export const Operation: StoryObj<typeof AsyncAPIOperation> = {
  render: () => (
    <AsyncAPIOperation
      document={exampleDocument}
      operationId="receiveProjectEvents"
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const article = canvas.getByRole("article", {
      name: "Receive Project Events"
    });

    await expect(
      within(article).getByRole("region", { name: "Authorization" })
    ).toHaveTextContent("Bearer <JWT>");
    await expect(
      within(article).getByRole("region", { name: "Deployment created" })
    ).toBeVisible();

    await userEvent.click(
      canvas.getByRole("tab", { name: "DeploymentStateChanged" })
    );
    await expect(article).toHaveTextContent('"previousState": "building"');
  }
};

export const ServerSentEvents: StoryObj<typeof AsyncAPIOperation> = {
  render: () => (
    <AsyncAPIOperation
      document={exampleDocument}
      operationId="receiveBuildStatus"
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const article = canvas.getByRole("article", {
      name: "Receive Build Status"
    });

    await expect(article).toHaveTextContent("new EventSource(");
    await expect(
      within(article).getByRole("region", { name: "Build status" })
    ).toHaveTextContent("Last-Event-ID");
  }
};

// Echoes every sent message back, after opening on the next tick.
class EchoSocket extends EventTarget {
  static instances: EchoSocket[] = [];
  readonly url: string;
  sent: string[] = [];

  constructor(url: string) {
    super();
    this.url = url;
    EchoSocket.instances.push(this);
    setTimeout(() => this.dispatchEvent(new Event("open")), 0);
  }

  send(data: string) {
    this.sent.push(data);
    setTimeout(
      () =>
        this.dispatchEvent(
          new MessageEvent("message", { data: JSON.stringify({ echo: true }) })
        ),
      0
    );
  }

  close() {
    this.dispatchEvent(new CloseEvent("close", { code: 1000 }));
  }
}

export const Playground: StoryObj<typeof AsyncAPIOperation> = {
  render: () => (
    <AsyncAPIOperation document={exampleDocument} operationId="followLogs" />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const original = globalThis.WebSocket;
    EchoSocket.instances = [];
    globalThis.WebSocket = EchoSocket as unknown as typeof WebSocket;

    try {
      await userEvent.click(canvas.getByRole("button", { name: "Try it" }));
      const dialog = await screen.findByRole("dialog");
      const scoped = within(dialog);

      await expect(scoped.getByRole("textbox", { name: "URL" })).toHaveValue(
        "wss://events.launchpad.dev/v1/deployments/{deploymentId}/logs"
      );
      await userEvent.click(scoped.getByRole("button", { name: "Connect" }));
      const events = scoped.getByRole("log", { name: "Events" });
      await waitFor(() => expect(events).toHaveTextContent("Connected"));

      await userEvent.click(scoped.getByRole("button", { name: "Send" }));
      await waitFor(() => expect(events).toHaveTextContent('"echo": true'));
      await expect(JSON.parse(EchoSocket.instances[0]!.sent[0]!)).toEqual({
        action: "follow",
        since: 0,
        level: "info"
      });
    } finally {
      globalThis.WebSocket = original;
    }
  }
};

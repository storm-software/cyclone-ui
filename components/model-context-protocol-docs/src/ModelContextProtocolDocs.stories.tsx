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
import { expect, userEvent, within } from "storybook/test";
import { exampleDocument } from "./example";
import {
  ModelContextProtocolConnection,
  ModelContextProtocolDocs,
  ModelContextProtocolTool
} from "./ModelContextProtocolDocs";

const meta: Meta<typeof ModelContextProtocolDocs> = {
  title: "Docs/ModelContextProtocolDocs",
  component: ModelContextProtocolDocs,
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
      within(nav).getByRole("link", { name: "Connect" })
    ).toHaveAttribute("href", "#connect-title");
    await expect(
      within(nav).getByRole("link", { name: "Get Deployment" })
    ).toHaveAttribute("href", "#tool-get_deployment");
    await expect(
      canvas.getByRole("article", { name: "Get Deployment" })
    ).toHaveAttribute("id", "tool-get_deployment");
    const bounds = (element: HTMLElement): { left: number; right: number } =>
      (
        element as {
          getBoundingClientRect: () => { left: number; right: number };
        }
      ).getBoundingClientRect();

    await expect(
      bounds(canvas.getByRole("article", { name: "Get Deployment" })).right
    ).toBeLessThan(bounds(nav).left);
  }
};

export const Base: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("heading", { name: "Launchpad MCP Server" })
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", {
        name: "Download MCP server specification"
      })
    ).toBeVisible();
    await expect(canvas.getByRole("region", { name: "Connect" })).toBeVisible();
    await expect(
      canvas.getByRole("region", { name: "Tools" })
    ).toHaveTextContent("5 tools are available.");
    for (const name of [
      "Who Am I",
      "List Projects",
      "Get Deployment",
      "Create Deployment",
      "Roll Back Deployment"
    ]) {
      await expect(canvas.getByRole("article", { name })).toBeVisible();
    }
  }
};

export const Connection: StoryObj<typeof ModelContextProtocolConnection> = {
  render: () => <ModelContextProtocolConnection document={exampleDocument} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const oauth = canvas.getByRole("region", { name: "OAuth 2.0" });

    await expect(oauth).toHaveTextContent("recommended");
    await expect(oauth).toHaveTextContent("mcp_client_6c41f0a2d9e8b7c3");
    // the secret is masked on screen
    await expect(oauth).not.toHaveTextContent("mcp_secret_");

    const bearer = canvas.getByRole("region", { name: "Bearer Token" });
    await expect(bearer).toHaveTextContent(
      '"Authorization": "Bearer lp_yourkey"'
    );
    await userEvent.click(
      within(bearer).getByRole("tab", { name: "Claude Code" })
    );
    await expect(bearer).toHaveTextContent(
      "claude mcp add --transport http launchpad"
    );
  }
};

export const OpenServer: StoryObj<typeof ModelContextProtocolConnection> = {
  render: () => (
    <ModelContextProtocolConnection
      document={{ ...exampleDocument, auth: undefined }}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.queryByRole("region", { name: "OAuth 2.0" })
    ).toBeNull();
    await expect(canvasElement).not.toHaveTextContent("Authorization");
  }
};

export const Tool: StoryObj<typeof ModelContextProtocolTool> = {
  render: () => (
    <ModelContextProtocolTool
      tool={exampleDocument.tools.find(item => item.name === "get_deployment")!}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const article = canvas.getByRole("article", { name: "Get Deployment" });

    await expect(article).toHaveTextContent("read-only");
    await expect(
      within(article).getByRole("region", { name: "Arguments" })
    ).toHaveTextContent("deploymentId");
    await expect(
      within(article).getByRole("region", { name: "Structured Output" })
    ).toHaveTextContent("deployment");
    await expect(article).toHaveTextContent('"method": "tools/call"');
    await expect(article).toHaveTextContent('"structuredContent"');
  }
};

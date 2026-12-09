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

import { Workflow } from "@cyclone-ui/workflow";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import type { Edge, Node } from "@xyflow/react";
import { useEdgesState, useNodesState } from "@xyflow/react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { WorkflowDevTools } from "./WorkflowDevTools";

const NODES: Node[] = [
  {
    id: "lead",
    type: "input",
    position: { x: 0, y: 0 },
    data: { label: "New lead" }
  },
  { id: "draft", position: { x: 0, y: 220 }, data: { label: "Draft email" } }
];

const EDGES: Edge[] = [{ id: "a", source: "lead", target: "draft" }];

const Canvas = () => {
  const [nodes, , onNodesChange] = useNodesState(NODES);
  const [edges, , onEdgesChange] = useEdgesState(EDGES);

  return (
    <View width="100%" height={560}>
      <Workflow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView={true}
        fitViewOptions={{ padding: 160, maxZoom: 1 }}>
        <Workflow.Background />
        <WorkflowDevTools />
      </Workflow>
    </View>
  );
};

const meta: Meta = {
  title: "Workflow/WorkflowDevTools",
  component: WorkflowDevTools,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  render: () => <Canvas />
};

export default meta;

type Story = StoryObj;

export const Base: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole("button", { name: "Viewport Logger" })
    );
    await expect(await canvas.findByText(/^x: .*, zoom: \d+\.\d\d$/)).toBeVisible();

    await userEvent.click(
      canvas.getByRole("button", { name: "Node Inspector" })
    );
    await expect(await canvas.findByText("id: draft")).toBeVisible();

    await userEvent.click(
      canvas.getByRole("button", { name: "Change Logger" })
    );
    await expect(await canvas.findByText("No changes triggered")).toBeVisible();

    // Selecting a node logs the change, and the node still selects.
    await userEvent.click(canvas.getByText("Draft email"));
    await waitFor(async () =>
      expect(canvas.getAllByText("select")[0]).toBeVisible()
    );
    await expect(
      canvasElement.querySelector(".react-flow__node.selected")
    ).toHaveTextContent("Draft email");
  }
};

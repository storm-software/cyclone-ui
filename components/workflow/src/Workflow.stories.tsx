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
import type { Edge, Node } from "@xyflow/react";
import { useEdgesState, useNodesState } from "@xyflow/react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Workflow, WORKFLOW_CLASS_NAME } from "./Workflow";

const NODES: Node[] = [
  {
    id: "start",
    type: "input",
    position: { x: 150, y: 0 },
    data: { label: "New lead" }
  },
  { id: "draft", position: { x: 0, y: 120 }, data: { label: "Draft email" } },
  {
    id: "lookup",
    position: { x: 300, y: 120 },
    data: { label: "Look up account" }
  },
  {
    id: "send",
    type: "output",
    position: { x: 150, y: 240 },
    data: { label: "Send email" }
  }
];

const EDGES: Edge[] = [
  { id: "start-draft", source: "start", target: "draft" },
  { id: "start-lookup", source: "start", target: "lookup", animated: true },
  { id: "draft-send", source: "draft", target: "send" },
  { id: "lookup-send", source: "lookup", target: "send", label: "account" }
];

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
        fitViewOptions={{ padding: 80 }}>
        <Workflow.Background />
        <Workflow.Controls />
        <Workflow.MiniMap />
      </Workflow>
    </View>
  );
};

const meta = {
  title: "Workflow/Workflow",
  component: Workflow,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  render: () => <Canvas />
} satisfies Meta<typeof Workflow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Base: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const flow = canvasElement.querySelector(".react-flow")!;
    const viewport = canvasElement.querySelector<HTMLElement>(
      ".react-flow__viewport"
    )!;

    await expect(flow).toHaveClass(WORKFLOW_CLASS_NAME);
    await expect(await canvas.findByText("Look up account")).toBeVisible();

    const before = viewport.style.transform;
    await userEvent.click(canvas.getByRole("button", { name: /zoom in/i }));
    await waitFor(async () =>
      expect(viewport.style.transform).not.toBe(before)
    );
  }
};

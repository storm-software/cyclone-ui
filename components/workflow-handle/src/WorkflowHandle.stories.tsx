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

import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { Plus } from "@cyclone-ui/icons";
import { Workflow } from "@cyclone-ui/workflow";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import type { Edge, Node, NodeProps, NodeTypes } from "@xyflow/react";
import {
  Position,
  useEdgesState,
  useNodeId,
  useNodesState,
  useReactFlow
} from "@xyflow/react";
import type { ReactNode } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { WorkflowHandle } from "./WorkflowHandle";

// A plain card; see WorkflowNode for the full node.
const Card = ({
  title,
  width,
  children
}: {
  title: string;
  width: number;
  children: ReactNode;
}) => (
  <View
    width={width}
    gap="2xl"
    paddingVertical="2xl"
    borderRadius="card"
    borderWidth={1}
    borderColor="hairline"
    backgroundColor="surface">
    <BodyText
      size="sm"
      fontWeight="medium"
      color="emphasis"
      paddingHorizontal="3xl">
      {title}
    </BodyText>
    {children}
  </View>
);

const LabeledNode = () => (
  <Card title="Write email" width={240}>
    <View flexDirection="row" justifyContent="space-between">
      <View gap="xl">
        <WorkflowHandle.Labeled
          type="target"
          position={Position.Left}
          id="prompt"
          title="Prompt"
        />
        <WorkflowHandle.Labeled
          type="target"
          position={Position.Left}
          id="context"
          title="Context"
        />
      </View>
      <WorkflowHandle.Labeled
        type="source"
        position={Position.Right}
        id="email"
        title="Email"
      />
    </View>
  </Card>
);

const AddStepNode = ({ data }: NodeProps<Node<{ label: string }>>) => {
  const id = useNodeId();
  const { addNodes, addEdges, getNode } = useReactFlow();

  const addStep = () => {
    const node = getNode(id!)!;
    const next = `${id}-next`;
    addNodes({
      id: next,
      position: { x: node.position.x, y: node.position.y + 180 },
      data: { label: "New step" }
    });
    addEdges({ id: `${id}-${next}`, source: id!, target: next });
  };

  return (
    <Card title={data.label} width={200}>
      <WorkflowHandle.Button type="source" position={Position.Bottom}>
        <Button
          variant="floating"
          circular={true}
          tight={true}
          size="6xl"
          padding="lg"
          aria-label="Add a step"
          onPress={addStep}>
          <Button.Icon>
            <Plus size="2xl" />
          </Button.Icon>
        </Button>
      </WorkflowHandle.Button>
    </Card>
  );
};

const NODE_TYPES: NodeTypes = { labeled: LabeledNode, addStep: AddStepNode };

const Canvas = ({
  nodes: initialNodes,
  edges: initialEdges = []
}: {
  nodes: Node[];
  edges?: Edge[];
}) => {
  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  return (
    <View width="100%" height={520}>
      <Workflow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView={true}
        fitViewOptions={{ padding: 120, maxZoom: 1 }}>
        <Workflow.Background />
      </Workflow>
    </View>
  );
};

const meta: Meta = {
  title: "Workflow/WorkflowHandle",
  component: WorkflowHandle,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  render: () => (
    <Canvas
      nodes={[
        { id: "prompt", position: { x: 0, y: 0 }, data: { label: "Prompt" } },
        {
          id: "context",
          position: { x: 0, y: 120 },
          data: { label: "CRM notes" }
        },
        { id: "write", type: "labeled", position: { x: 260, y: 30 }, data: {} }
      ]}
      edges={[
        { id: "a", source: "prompt", target: "write", targetHandle: "prompt" },
        { id: "b", source: "context", target: "write", targetHandle: "context" }
      ]}
    />
  )
};

export default meta;

type Story = StoryObj;

export const Labeled: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const prompt = await canvas.findByText("Prompt", { selector: "span" });
    const handle = prompt.parentElement!.querySelector(".react-flow__handle")!;
    const node = prompt.closest(".react-flow__node")!.getBoundingClientRect();
    const dot = handle.getBoundingClientRect();

    // The handle sits on the node's left edge, beside its label.
    await expect(handle).toHaveAttribute("data-handleid", "prompt");
    await expect(Math.abs(dot.left + dot.width / 2 - node.left)).toBeLessThan(
      2
    );
    await expect(
      canvasElement.querySelectorAll(".react-flow__edge")
    ).toHaveLength(2);
  }
};

export const WithButton: Story = {
  render: () => (
    <Canvas
      nodes={[
        {
          id: "step",
          type: "addStep",
          position: { x: 0, y: 0 },
          data: { label: "Draft email" }
        }
      ]}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole("button", { name: "Add a step" })
    );
    await waitFor(async () =>
      expect(canvas.getByText("New step")).toBeVisible()
    );
  }
};

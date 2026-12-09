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

import { Button } from "@cyclone-ui/button";
import { Close } from "@cyclone-ui/icons";
import { Workflow } from "@cyclone-ui/workflow";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import type { Edge, EdgeProps, EdgeTypes, Node } from "@xyflow/react";
import { useEdgesState, useNodesState, useReactFlow } from "@xyflow/react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import {
  WorkflowAnimatedSvgEdge,
  WorkflowButtonEdge,
  WorkflowDataEdge
} from "./WorkflowEdge";

const RemovableEdge = (props: EdgeProps) => {
  const { setEdges } = useReactFlow();

  return (
    <WorkflowButtonEdge {...props}>
      <Button
        variant="floating"
        circular={true}
        tight={true}
        size="2xl"
        padding="md"
        aria-label="Remove connection"
        onPress={() =>
          setEdges(edges => edges.filter(edge => edge.id !== props.id))
        }>
        <Button.Icon>
          <Close size="xl" />
        </Button.Icon>
      </Button>
    </WorkflowButtonEdge>
  );
};

const EDGE_TYPES: EdgeTypes = {
  button: RemovableEdge,
  data: WorkflowDataEdge,
  animatedSvg: WorkflowAnimatedSvgEdge
};

const NODES: Node[] = [
  {
    id: "source",
    type: "input",
    position: { x: 0, y: 0 },
    data: { label: "Classify lead", score: "hot · 0.92" }
  },
  {
    id: "target",
    type: "output",
    position: { x: 0, y: 200 },
    data: { label: "Route to sales" }
  },
  {
    id: "side",
    type: "output",
    position: { x: 260, y: 200 },
    data: { label: "Archive" }
  }
];

const Canvas = ({ edges: initialEdges }: { edges: Edge[] }) => {
  const [nodes, , onNodesChange] = useNodesState(NODES);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  return (
    <View width="100%" height={480}>
      <Workflow
        nodes={nodes}
        edges={edges}
        edgeTypes={EDGE_TYPES}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView={true}
        fitViewOptions={{ padding: 100, maxZoom: 1.5 }}>
        <Workflow.Background />
      </Workflow>
    </View>
  );
};

const meta: Meta = {
  title: "Workflow/WorkflowEdge",
  component: WorkflowButtonEdge,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" }
};

export default meta;

type Story = StoryObj;

export const ButtonEdge: Story = {
  render: () => (
    <Canvas
      edges={[
        { id: "route", type: "button", source: "source", target: "target" },
        { id: "archive", type: "button", source: "source", target: "side" }
      ]}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const buttons = await canvas.findAllByRole("button", {
      name: "Remove connection"
    });

    await expect(buttons).toHaveLength(2);
    await userEvent.click(buttons[0]!);
    await waitFor(async () =>
      expect(canvasElement.querySelectorAll(".react-flow__edge")).toHaveLength(
        1
      )
    );
  }
};

export const DataEdge: Story = {
  render: () => (
    <Canvas
      edges={[
        {
          id: "route",
          type: "data",
          source: "source",
          target: "target",
          data: { key: "score", path: "smoothstep" }
        }
      ]}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText("hot · 0.92")).toBeVisible();
  }
};

export const AnimatedSvgEdge: Story = {
  render: () => (
    <Canvas
      edges={[
        {
          id: "route",
          type: "animatedSvg",
          source: "source",
          target: "target",
          data: { duration: 2, shape: "circle", path: "smoothstep" }
        },
        {
          id: "archive",
          type: "animatedSvg",
          source: "source",
          target: "side",
          data: { duration: 3, shape: "package", direction: "alternate" }
        }
      ]}
    />
  ),
  play: async ({ canvasElement }) => {
    await waitFor(async () =>
      expect(canvasElement.querySelectorAll("animateMotion")).toHaveLength(2)
    );
  }
};

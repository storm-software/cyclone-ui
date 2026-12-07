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

import { Brain, Email, Flask, Search } from "@cyclone-ui/icons";
import { Workflow } from "@cyclone-ui/workflow";
import { WorkflowNode } from "@cyclone-ui/workflow-node";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import type { Node, NodeProps, NodeTypes, PanelPosition } from "@xyflow/react";
import { useNodesState } from "@xyflow/react";
import type { ReactNode } from "react";
import { expect, within } from "storybook/test";
import type {
  WorkflowGroupNodeColor,
  WorkflowGroupNodeVariant
} from "./WorkflowGroupNode";
import {
  WORKFLOW_GROUP_NODE_CLASS_NAME,
  WorkflowGroupNode
} from "./WorkflowGroupNode";

interface GroupData extends Record<string, unknown> {
  label: string;
  icon?: ReactNode;
  theme?: string;
  color?: WorkflowGroupNodeColor;
  variant?: WorkflowGroupNodeVariant;
  position?: PanelPosition;
}

// Not `group`: React Flow styles its built-in `group` node type.
const NODE_TYPES: NodeTypes = {
  labeledGroup: ({ data }: NodeProps<Node<GroupData>>) => (
    <WorkflowGroupNode
      label={data.label}
      icon={data.icon}
      theme={data.theme}
      color={data.color}
      variant={data.variant}
      position={data.position}
    />
  ),
  step: ({ data }: NodeProps<Node<{ label: string }>>) => (
    <WorkflowNode width={200}>
      <WorkflowNode.Header>
        <WorkflowNode.Header.Heading>{data.label}</WorkflowNode.Header.Heading>
      </WorkflowNode.Header>
    </WorkflowNode>
  )
};

/** A 300×200 group at `x`, `y` with one step inside it. */
const group = (
  id: string,
  x: number,
  y: number,
  data: GroupData,
  step = "Draft email"
): Node[] => [
  {
    id,
    type: "labeledGroup",
    position: { x, y },
    style: { width: 300, height: 200 },
    data
  },
  {
    id: `${id}-step`,
    type: "step",
    parentId: id,
    extent: "parent",
    position: { x: 50, y: 80 },
    data: { label: step }
  }
];

const Canvas = ({ nodes: initialNodes }: { nodes: Node[] }) => {
  const [nodes, , onNodesChange] = useNodesState(initialNodes);

  return (
    <View width="100%" height={560}>
      <Workflow
        nodes={nodes}
        edges={[]}
        nodeTypes={NODE_TYPES}
        onNodesChange={onNodesChange}
        fitView={true}
        fitViewOptions={{ padding: 40, maxZoom: 1 }}>
        <Workflow.Background />
      </Workflow>
    </View>
  );
};

const meta: Meta = {
  title: "Workflow/WorkflowGroupNode",
  component: WorkflowGroupNode,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" }
};

export default meta;

type Story = StoryObj;

const getFrame = (label: HTMLElement) =>
  label.closest<HTMLElement>(`.${WORKFLOW_GROUP_NODE_CLASS_NAME}`)!;

export const Base: Story = {
  render: () => (
    <Canvas
      nodes={group("follow-up", 0, 0, { label: "Follow-up" }, "Send email")}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const label = await canvas.findByText("Follow-up");
    const group = label.closest(".react-flow__node")!;
    const step = canvas.getByText("Send email").closest(".react-flow__node")!;

    // The label sits in the group's top-left corner, and the step inside it.
    await expect(
      label.getBoundingClientRect().left - group.getBoundingClientRect().left
    ).toBeLessThan(16);
    await expect(
      step.getBoundingClientRect().top > group.getBoundingClientRect().top
    ).toBe(true);
  }
};

export const Themes: Story = {
  render: () => (
    <Canvas
      nodes={[
        ...group("research", 0, 0, {
          label: "Research",
          icon: <Search />,
          theme: "info"
        }),
        ...group("agents", 340, 0, {
          label: "AI agents",
          icon: <Brain />,
          theme: "discovery"
        }),
        ...group("review", 0, 240, {
          label: "Review",
          icon: <Flask />,
          theme: "warning"
        }),
        ...group("deliver", 340, 240, {
          label: "Deliver",
          icon: <Email />,
          theme: "success"
        })
      ]}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const research = await canvas.findByText("Research");
    const deliver = canvas.getByText("Deliver");
    const view = canvasElement.ownerDocument.defaultView!;

    // Each label shows its icon, and each theme colors its group differently.
    await expect(research.parentElement!.querySelector("svg")).not.toBeNull();
    await expect(
      view.getComputedStyle(getFrame(research)).borderTopColor
    ).not.toBe(view.getComputedStyle(getFrame(deliver)).borderTopColor);
  }
};

export const Variants: Story = {
  render: () => (
    <Canvas
      nodes={[
        ...group("secondary", 0, 0, { label: "Secondary", icon: <Search /> }),
        ...group("primary", 340, 0, {
          label: "Primary",
          icon: <Search />,
          variant: "primary"
        }),
        ...group("info-secondary", 0, 240, {
          label: "Info secondary",
          theme: "info"
        }),
        ...group("info-primary", 340, 240, {
          label: "Info primary",
          theme: "info",
          variant: "primary"
        })
      ]}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const view = canvasElement.ownerDocument.defaultView!;
    const border = (label: string) =>
      view.getComputedStyle(getFrame(canvas.getByText(label))).borderTopColor;

    await canvas.findByText("Primary");
    await expect(border("Primary")).not.toBe(border("Secondary"));
    await expect(border("Info primary")).not.toBe(border("Info secondary"));
  }
};

const DATA_COLORS = [
  ["Inbound", "data-blue-emphasis"],
  ["Scoring", "data-purple-emphasis"],
  ["Outreach", "data-orange-emphasis"],
  ["Closed", "data-green-emphasis"]
] as const;

export const DataColors: Story = {
  render: () => (
    <Canvas
      nodes={DATA_COLORS.flatMap(([label, color], index) =>
        group(label, (index % 2) * 340, Math.floor(index / 2) * 240, {
          label,
          color,
          icon: <Search />
        })
      )}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const view = canvasElement.ownerDocument.defaultView!;

    for (const [label] of DATA_COLORS) {
      const text = await canvas.findByText(label);
      const chip = text.parentElement!;
      const frame = getFrame(text);
      const textColor = view.getComputedStyle(text).color;

      // The border and the label share the data color, and the label's text
      // is black or white.
      await expect(view.getComputedStyle(frame).borderTopColor).toBe(
        view.getComputedStyle(chip).backgroundColor
      );
      await expect([
        "rgb(0, 0, 0)",
        "rgb(255, 255, 255)",
        "oklch(0 0 0)",
        "oklch(1 0 0)"
      ]).toContain(textColor);
    }
  }
};

export const Positions: Story = {
  render: () => (
    <Canvas
      nodes={[
        ...group("a", 0, 0, { label: "Top right", position: "top-right" }),
        ...group("b", 340, 0, { label: "Top center", position: "top-center" }),
        ...group("c", 0, 240, {
          label: "Bottom left",
          position: "bottom-left",
          color: "data-pink-emphasis"
        }),
        ...group("d", 340, 240, {
          label: "Bottom right",
          position: "bottom-right",
          theme: "info"
        })
      ]}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const label = await canvas.findByText("Bottom right");
    const group = label.closest(".react-flow__node")!.getBoundingClientRect();
    const box = label.getBoundingClientRect();

    await expect(group.right - box.right).toBeLessThan(24);
    await expect(group.bottom - box.bottom).toBeLessThan(24);
  }
};

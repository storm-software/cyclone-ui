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

import { Database } from "@cyclone-ui/icons";
import { Workflow } from "@cyclone-ui/workflow";
import { WorkflowLabeledHandle } from "@cyclone-ui/workflow-handle";
import { WorkflowNode } from "@cyclone-ui/workflow-node";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import type { Edge, Node, NodeProps, NodeTypes } from "@xyflow/react";
import { Position, useEdgesState, useNodesState } from "@xyflow/react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import {
  WorkflowDatabaseSchemaNode,
  WorkflowPlaceholderNode
} from "./WorkflowNodes";

interface TableData extends Record<string, unknown> {
  label: string;
  schema: { title: string; type: string }[];
}

const TableNode = ({ data }: NodeProps<Node<TableData>>) => (
  <WorkflowDatabaseSchemaNode>
    <WorkflowDatabaseSchemaNode.Header>
      <WorkflowNode.Header.Icon>
        <Database />
      </WorkflowNode.Header.Icon>
      <WorkflowNode.Header.Heading
        fontFamily="code"
        fontSize="xs"
        lineHeight={1.6}
        fontWeight="medium">
        {data.label}
      </WorkflowNode.Header.Heading>
    </WorkflowDatabaseSchemaNode.Header>
    <WorkflowDatabaseSchemaNode.Body>
      {data.schema.map(column => (
        <WorkflowDatabaseSchemaNode.Row key={column.title}>
          <WorkflowDatabaseSchemaNode.Cell>
            <WorkflowLabeledHandle
              type="target"
              position={Position.Left}
              id={column.title}
              title={column.title}
            />
          </WorkflowDatabaseSchemaNode.Cell>
          <WorkflowDatabaseSchemaNode.Cell>
            <WorkflowLabeledHandle
              type="source"
              position={Position.Right}
              id={column.title}
              title={column.type}
            />
          </WorkflowDatabaseSchemaNode.Cell>
        </WorkflowDatabaseSchemaNode.Row>
      ))}
    </WorkflowDatabaseSchemaNode.Body>
  </WorkflowDatabaseSchemaNode>
);

const StepNode = ({ data }: NodeProps<Node<{ label: string }>>) => (
  <WorkflowNode width={220}>
    <WorkflowNode.Header>
      <WorkflowNode.Header.Heading>{data.label}</WorkflowNode.Header.Heading>
    </WorkflowNode.Header>
    {/* Hidden handles: these stories don't connect by hand. */}
  </WorkflowNode>
);

const NODE_TYPES: NodeTypes = {
  table: TableNode,
  step: StepNode,
  placeholder: ({ data }: NodeProps<Node<{ label: string }>>) => (
    <WorkflowPlaceholderNode>{data.label}</WorkflowPlaceholderNode>
  )
};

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
        fitViewOptions={{ padding: 80, maxZoom: 1.25 }}>
        <Workflow.Background />
      </Workflow>
    </View>
  );
};

const meta: Meta = {
  title: "Workflow/WorkflowNodes",
  component: WorkflowDatabaseSchemaNode,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" }
};

export default meta;

type Story = StoryObj;

export const DatabaseSchema: Story = {
  render: () => (
    <Canvas
      nodes={[
        {
          id: "users",
          type: "table",
          position: { x: 0, y: 0 },
          data: {
            label: "users",
            schema: [
              { title: "id", type: "uuid" },
              { title: "name", type: "varchar" },
              { title: "email", type: "varchar" }
            ]
          }
        },
        {
          id: "posts",
          type: "table",
          position: { x: 380, y: 40 },
          data: {
            label: "posts",
            schema: [
              { title: "id", type: "uuid" },
              { title: "author_id", type: "uuid" },
              { title: "title", type: "varchar" },
              { title: "published_at", type: "timestamp" }
            ]
          }
        }
      ]}
      edges={[
        {
          id: "author",
          source: "users",
          sourceHandle: "id",
          target: "posts",
          targetHandle: "author_id"
        }
      ]}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const tables = await canvas.findAllByRole("table");
    await expect(tables).toHaveLength(2);
    await expect(within(tables[1]!).getAllByRole("row")).toHaveLength(4);
    await expect(canvas.getByText("published_at")).toBeVisible();
    await expect(
      canvasElement.querySelectorAll(".react-flow__edge")
    ).toHaveLength(1);
  }
};

export const Placeholder: Story = {
  render: () => (
    <Canvas
      nodes={[
        {
          id: "draft",
          type: "step",
          position: { x: 0, y: 0 },
          data: { label: "Draft email" }
        },
        {
          id: "next",
          type: "placeholder",
          position: { x: 30, y: 160 },
          data: { label: "Add a step" }
        }
      ]}
      edges={[
        { id: "draft-next", source: "draft", target: "next", animated: true }
      ]}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole("button", { name: "Add a step" })
    );
    await waitFor(async () => expect(canvas.getByText("Node")).toBeVisible());
    await expect(canvas.queryByText("Add a step")).not.toBeInTheDocument();
  }
};

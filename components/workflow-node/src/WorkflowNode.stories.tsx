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

import {
  Anthropic,
  ArchiveStack,
  AudioLines,
  ClipboardList,
  Clock,
  ConfirmCircle,
  Pencil,
  Sparkles,
  Trash,
  Webhook
} from "@cyclone-ui/icons";
import { Workflow } from "@cyclone-ui/workflow";
import { WorkflowHandle } from "@cyclone-ui/workflow-handle";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import type { Edge, Node, NodeProps, NodeTypes } from "@xyflow/react";
import { Position, useEdgesState, useNodesState } from "@xyflow/react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type { WorkflowNodeAction, WorkflowNodeStatus } from "./WorkflowNode";
import { WorkflowNode, WorkflowNodeTooltip } from "./WorkflowNode";

const ACTIONS: WorkflowNodeAction[] = [
  { value: "rename", label: "Rename", icon: <Pencil /> },
  { value: "duplicate", label: "Duplicate", icon: <ClipboardList /> },
  { value: "delete", label: "Delete", icon: <Trash />, theme: "danger" }
];

interface StepData extends Record<string, unknown> {
  onAction?: (value: string) => void;
  status?: WorkflowNodeStatus;
  statusVariant?: "border" | "overlay";
  version?: string;
}

const TriggerNode = ({ data }: NodeProps<Node<StepData>>) => (
  <WorkflowNode
    status={data.status}
    statusVariant={data.statusVariant}
    description="Starts when a lead submits the contact form on your site.">
    <WorkflowNode.Tag theme="discovery" icon={<Webhook />}>
      Trigger
    </WorkflowNode.Tag>
    <WorkflowNode.Header>
      <WorkflowNode.Header.Icon>
        <Webhook />
      </WorkflowNode.Header.Icon>
      <WorkflowNode.Header.Heading>New lead</WorkflowNode.Header.Heading>
      <WorkflowNode.Header.Actions actions={ACTIONS} onAction={data.onAction} />
    </WorkflowNode.Header>
    <WorkflowHandle type="source" position={Position.Right} />
  </WorkflowNode>
);

const LlmNode = ({ data }: NodeProps<Node<StepData>>) => (
  <WorkflowNode
    status={data.status}
    statusVariant={data.statusVariant}
    description="Generates a personalized follow-up email summarizing the last conversation.">
    <WorkflowNode.Tag theme="info" icon={<Sparkles />}>
      LLM
    </WorkflowNode.Tag>
    <WorkflowNode.Header>
      <WorkflowNode.Header.Icon>
        <Anthropic />
      </WorkflowNode.Header.Icon>
      <WorkflowNode.Header.Heading>Anthropic</WorkflowNode.Header.Heading>
      {data.version ? (
        <WorkflowNode.Header.Tag>{data.version}</WorkflowNode.Header.Tag>
      ) : null}
      <WorkflowNode.Header.Actions actions={ACTIONS} onAction={data.onAction} />
    </WorkflowNode.Header>
    <WorkflowNode.Body>
      <WorkflowNode.Body.Header>Prompt</WorkflowNode.Body.Header>
      <WorkflowNode.Body.Content>
        Write a personalized email that recaps the last conversation, offers a
        relevant case study, and includes a calendar link for booking a call,
        all in a friendly but professional tone.
      </WorkflowNode.Body.Content>
    </WorkflowNode.Body>
    <WorkflowNode.Chip icon={<ArchiveStack />}>claude-opus-4</WorkflowNode.Chip>
    <WorkflowNode.Footer>
      <WorkflowNode.Footer.Item>382 Tokens</WorkflowNode.Footer.Item>
      <WorkflowNode.Footer.Item icon={<Clock />}>
        0.0 sec
      </WorkflowNode.Footer.Item>
    </WorkflowNode.Footer>
    <WorkflowHandle type="target" position={Position.Left} />
    <WorkflowHandle type="source" position={Position.Right} />
  </WorkflowNode>
);

const OutputNode = ({ data }: NodeProps<Node<StepData>>) => (
  <WorkflowNode status={data.status} statusVariant={data.statusVariant}>
    <WorkflowNode.Tag theme="success" icon={<ConfirmCircle />}>
      Output
    </WorkflowNode.Tag>
    <WorkflowNode.Header>
      <WorkflowNode.Header.Icon>
        <AudioLines />
      </WorkflowNode.Header.Icon>
      <WorkflowNode.Header.Heading>Audio Output</WorkflowNode.Header.Heading>
      <WorkflowNode.Header.Actions actions={ACTIONS} onAction={data.onAction} />
    </WorkflowNode.Header>
    <WorkflowNode.Chip icon={<ArchiveStack />}>
      eleven_multilingual_v2
    </WorkflowNode.Chip>
    <WorkflowNode.Footer>
      <WorkflowNode.Footer.Item icon={<Clock />}>
        0.0 sec
      </WorkflowNode.Footer.Item>
    </WorkflowNode.Footer>
    <WorkflowHandle type="target" position={Position.Left} />
  </WorkflowNode>
);

const NODE_TYPES: NodeTypes = {
  trigger: TriggerNode,
  llm: LlmNode,
  // Not `output`: React Flow styles its built-in `input`, `output`,
  // `default` and `group` node types.
  audio: OutputNode
};

const Canvas = ({
  nodes: initialNodes,
  edges: initialEdges,
  height = 560
}: {
  nodes: Node<StepData>[];
  edges: Edge[];
  height?: number;
}) => {
  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  return (
    <View width="100%" height={height}>
      <Workflow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView={true}
        fitViewOptions={{ padding: 40 }}>
        <Workflow.Background />
      </Workflow>
    </View>
  );
};

const PIPELINE_EDGES: Edge[] = [
  { id: "trigger-llm", source: "trigger", target: "llm" },
  { id: "llm-output", source: "llm", target: "output" }
];

const pipeline = (data: StepData = {}): Node<StepData>[] => [
  { id: "trigger", type: "trigger", position: { x: 0, y: 40 }, data },
  { id: "llm", type: "llm", position: { x: 400, y: 0 }, data },
  { id: "output", type: "audio", position: { x: 800, y: 40 }, data }
];

const meta = {
  title: "Workflow/WorkflowNode",
  component: WorkflowNode,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: {
    onAction: fn()
  },
  render: ({ onAction }: { onAction?: (value: string) => void }) => (
    <Canvas nodes={pipeline({ onAction })} edges={PIPELINE_EDGES} />
  )
} satisfies Meta<any>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Base: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    const heading = await canvas.findByRole("heading", { name: "Anthropic" });
    // The description follows the header.
    await expect(
      heading.closest("header")?.nextElementSibling
    ).toHaveTextContent("Generates a personalized follow-up email");
    await expect(canvas.getByText("LLM")).toBeVisible();
    await expect(canvas.getByText("claude-opus-4")).toBeVisible();

    const actions = canvas.getAllByRole("button", { name: "Node actions" });
    await expect(actions).toHaveLength(3);
    await userEvent.click(actions[1]!);
    await userEvent.click(
      await page.findByRole("button", { name: "Duplicate" })
    );
    await waitFor(async () =>
      expect(args.onAction).toHaveBeenCalledWith("duplicate")
    );
  }
};

export const HeaderTag: Story = {
  render: () => (
    <Canvas
      nodes={[
        {
          id: "llm",
          type: "llm",
          position: { x: 0, y: 0 },
          data: { version: "Beta" }
        }
      ]}
      edges={[]}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tag = await canvas.findByText("Beta");
    const actions = canvas.getByRole("button", { name: "Node actions" });

    // The tag sits just before the actions button.
    await expect(
      tag.getBoundingClientRect().right <= actions.getBoundingClientRect().left
    ).toBe(true);
  }
};

export const Status: Story = {
  render: () => (
    <Canvas
      height={640}
      nodes={[
        {
          id: "a",
          type: "trigger",
          position: { x: 0, y: 0 },
          data: { status: "loading" }
        },
        {
          id: "b",
          type: "trigger",
          position: { x: 400, y: 0 },
          data: { status: "loading", statusVariant: "overlay" }
        },
        {
          id: "c",
          type: "trigger",
          position: { x: 0, y: 220 },
          data: { status: "success" }
        },
        {
          id: "d",
          type: "trigger",
          position: { x: 400, y: 220 },
          data: { status: "error" }
        }
      ]}
      edges={[]}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const headings = await canvas.findAllByRole("heading", {
      name: "New lead"
    });
    const busy = headings.filter(heading =>
      heading.closest("[aria-busy=true]")
    );

    await expect(busy).toHaveLength(2);
  }
};

const AppendixNode = () => (
  <WorkflowNode description="Generates a personalized follow-up email.">
    <WorkflowNode.Header>
      <WorkflowNode.Header.Icon>
        <Anthropic />
      </WorkflowNode.Header.Icon>
      <WorkflowNode.Header.Heading>Anthropic</WorkflowNode.Header.Heading>
    </WorkflowNode.Header>
    <WorkflowNode.Appendix position="bottom">
      <WorkflowNode.Footer>
        <WorkflowNode.Footer.Item>382 Tokens</WorkflowNode.Footer.Item>
        <WorkflowNode.Footer.Item icon={<Clock />}>
          1.4 sec
        </WorkflowNode.Footer.Item>
      </WorkflowNode.Footer>
    </WorkflowNode.Appendix>
  </WorkflowNode>
);

const TooltipNode = () => (
  <WorkflowNodeTooltip>
    <WorkflowNodeTooltip.Content position={Position.Top}>
      Runs on every new lead
    </WorkflowNodeTooltip.Content>
    <WorkflowNodeTooltip.Trigger>
      <WorkflowNode>
        <WorkflowNode.Header>
          <WorkflowNode.Header.Icon>
            <Webhook />
          </WorkflowNode.Header.Icon>
          <WorkflowNode.Header.Heading>New lead</WorkflowNode.Header.Heading>
        </WorkflowNode.Header>
      </WorkflowNode>
    </WorkflowNodeTooltip.Trigger>
  </WorkflowNodeTooltip>
);

const EXTRA_NODE_TYPES: NodeTypes = {
  appendix: AppendixNode,
  tooltip: TooltipNode
};

const ExtrasCanvas = ({ nodes }: { nodes: Node[] }) => {
  const [state, , onNodesChange] = useNodesState(nodes);

  return (
    <View width="100%" height={480}>
      <Workflow
        nodes={state}
        edges={[]}
        nodeTypes={EXTRA_NODE_TYPES}
        onNodesChange={onNodesChange}
        fitView={true}
        fitViewOptions={{ padding: 80 }}>
        <Workflow.Background />
      </Workflow>
    </View>
  );
};

export const Appendix: Story = {
  render: () => (
    <ExtrasCanvas
      nodes={[
        { id: "a", type: "appendix", position: { x: 0, y: 0 }, data: {} }
      ]}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const heading = await canvas.findByRole("heading", { name: "Anthropic" });
    const tokens = canvas.getByText("382 Tokens");

    // The appendix hangs below the node.
    await expect(
      tokens.getBoundingClientRect().top >
        heading.closest(".cyclone-workflow-node")!.getBoundingClientRect()
          .bottom
    ).toBe(true);
  }
};

export const Tooltip: Story = {
  render: () => (
    <ExtrasCanvas
      nodes={[{ id: "a", type: "tooltip", position: { x: 0, y: 0 }, data: {} }]}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await userEvent.hover(
      await canvas.findByRole("heading", { name: "New lead" })
    );
    await waitFor(async () =>
      expect(page.getByRole("tooltip")).toHaveTextContent(
        "Runs on every new lead"
      )
    );
    await userEvent.unhover(canvas.getByRole("heading", { name: "New lead" }));
    await waitFor(async () =>
      expect(page.queryByRole("tooltip")).not.toBeInTheDocument()
    );
  }
};

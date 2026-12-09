---
title: Workflow Nodes
description: Reference for the ready-made React Flow nodes built on WorkflowNode, a database schema node and a placeholder node.
documentType: reference
tags: [component, workflow, react-flow, node, database]
component:
  name: workflow-nodes
  package: "@cyclone-ui/workflow-nodes"
  stories:
    - title: Workflow/WorkflowNodes
      file: components/workflow-nodes/src/WorkflowNodes.stories.tsx
---

# Workflow Nodes

Two ready-made nodes for a [Workflow](./workflow.md) canvas, built on [Workflow Node](./workflow-node.md):

- `WorkflowDatabaseSchemaNode` draws a database table, one row per column, with handles to connect columns.
- `WorkflowPlaceholderNode` is a dashed stand-in for a step that doesn't exist yet. Pressing it turns it into a node.
They are the Cyclone UI versions of React Flow UI's Database Schema and Placeholder nodes. The Labeled Group node is [Workflow Group Node](./workflow-group-node.md). Web only.

## Installation

```bash
pnpm exec cyclone-ui add workflow-nodes
pnpm install
```

- **File:** `WorkflowNodes.tsx`. The CLI writes it to `<path>/workflow-nodes/`.
- **Also copies:** [Body Text](./body-text.md) and [Workflow Node](./workflow-node.md), with the components it copies. Use it with [Workflow Handle](./workflow-handle.md) for the schema node's column handles.
- **Adds to `package.json`:** `@tamagui/core` and `@xyflow/react`.

## Import

```tsx
import {
  WorkflowDatabaseSchemaNode,
  WorkflowPlaceholderNode
} from "@cyclone-ui/workflow-nodes";
```

## Usage

```tsx
import { WorkflowLabeledHandle } from "@cyclone-ui/workflow-handle";
import { Position } from "@xyflow/react";

const TableNode = ({ data }) => (
  <WorkflowDatabaseSchemaNode>
    <WorkflowDatabaseSchemaNode.Header>{data.label}</WorkflowDatabaseSchemaNode.Header>
    <WorkflowDatabaseSchemaNode.Body>
      {data.schema.map(column => (
        <WorkflowDatabaseSchemaNode.Row key={column.title}>
          <WorkflowDatabaseSchemaNode.Cell>
            <WorkflowLabeledHandle type="target" position={Position.Left} id={column.title} title={column.title} />
          </WorkflowDatabaseSchemaNode.Cell>
          <WorkflowDatabaseSchemaNode.Cell>
            <WorkflowLabeledHandle type="source" position={Position.Right} id={column.title} title={column.type} />
          </WorkflowDatabaseSchemaNode.Cell>
        </WorkflowDatabaseSchemaNode.Row>
      ))}
    </WorkflowDatabaseSchemaNode.Body>
  </WorkflowDatabaseSchemaNode>
);

const nodeTypes = {
  table: TableNode,
  placeholder: ({ data }) => <WorkflowPlaceholderNode>{data.label}</WorkflowPlaceholderNode>
};
```

## Anatomy

| Part | Renders | Purpose |
| ---- | ------- | ------- |
| `WorkflowDatabaseSchemaNode` | A `WorkflowNode` with no padding, at least 220 px wide | The table. |
| `WorkflowDatabaseSchemaNode.Header` | A `View` with `render="header"` | The table's name. A string is set like a `WorkflowNode.Header.Heading`. |
| `WorkflowDatabaseSchemaNode.Body` | A [`WorkflowNode.Body`](./workflow-node.md) with `horizontalMargin={0}` around a `WorkflowNode.Body.Content` with `role="table"` | The rows, on a full-width `elevated` band with top and bottom borders. Spanning the node, the rows put their handles on the node's edges. Props and the ref go to the `Body.Content`. |
| `WorkflowDatabaseSchemaNode.Row` | A `View` with `role="row"` | A column of the table. It turns `floating-hovered` under the pointer, a step above the body's own hovered and active surfaces. |
| `WorkflowDatabaseSchemaNode.Cell` | A `View` with `role="cell"` | A string is set in the code font, `xxs`, `subtle`, and like the node's heading, icon, and handle labels takes `subtle-active` while the node is selected, focused, or pressed. A cell that holds a `WorkflowLabeledHandle` puts the handle on the node's edge. |
| `WorkflowPlaceholderNode` | A `button`, 160 px wide | A dashed `hairline` border that turns `subtle` on hover. A string label is `subtle` text that takes `subtle-active` while pressed, focused, or selected. It holds hidden handles at the top and bottom so edges can reach it. |

## Examples

The examples are the stories in [`WorkflowNodes.stories.tsx`](../../../components/workflow-nodes/src/WorkflowNodes.stories.tsx).

| Story | What it shows |
| ----- | ------------- |
| `DatabaseSchema` | `users` and `posts` tables with a foreign key from `posts.author_id` to `users.id`. |
| `Placeholder` | A "Add a step" placeholder under a step. The play presses it and it becomes a node. |

## Props

`WorkflowDatabaseSchemaNode` accepts the [WorkflowNode](./workflow-node.md#props) props. Its parts accept the props of a Tamagui `View`.

`WorkflowPlaceholderNode` accepts the props of a Tamagui `View`, plus:

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `onPress` | `(nodeId: string) => void` | Turns the node into a `default` node labeled "Node" and stops the animation of the edges into it | Called with the node's id when it is pressed, in place of the default. |

## Accessibility

- The schema node is a `table` of `row`s and `cell`s, so screen readers announce its columns.
- The placeholder is a native `button` with `type="button"`, reachable with `Tab` and pressed with `Enter` or `Space`.

## Related

- [Workflow Node](./workflow-node.md)
- [Workflow Handle](./workflow-handle.md)
- [Workflow Group Node](./workflow-group-node.md)

## Source

- [`components/workflow-nodes/src/WorkflowNodes.tsx`](../../../components/workflow-nodes/src/WorkflowNodes.tsx)
- [`components/workflow-nodes/src/WorkflowNodes.stories.tsx`](../../../components/workflow-nodes/src/WorkflowNodes.stories.tsx) (title: `Workflow/WorkflowNodes`)

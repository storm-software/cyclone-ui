---
title: Workflow Group Node
description: Reference for the WorkflowGroupNode component, a React Flow group node for a sub-flow, with a labeled corner, an optional icon, and colors from a theme or a data color.
documentType: reference
tags: [component, workflow, react-flow, node, group]
component:
  name: workflow-group-node
  package: "@cyclone-ui/workflow-group-node"
  stories:
    - title: Workflow/WorkflowGroupNode
      file: components/workflow-group-node/src/WorkflowGroupNode.stories.tsx
---

# Workflow Group Node

`WorkflowGroupNode` is a group node for a [Workflow](./workflow.md) canvas: a tinted area with a border that holds a sub-flow, with a label (and an optional icon) in a corner or along an edge. Color a group with a `theme`, such as `info` or `success`, and a `variant` (its `primary` or `secondary` color), or with a `color`, such as a `data-*-emphasis` data color, to tell groups apart. A group takes its color's `-hovered` variant under the pointer and its `-active` variant while selected, focused, or pressed.

It is the Cyclone UI version of React Flow UI's Labeled Group Node. Web only.

## Installation

```bash
pnpm exec cyclone-ui add workflow-group-node
pnpm install
```

- **File:** `WorkflowGroupNode.tsx`. The CLI writes it to `<path>/workflow-group-node/`.
- **Also copies:** [Heading Text](./heading-text.md).
- **Adds to `package.json`:** `@tamagui/core`, `@tamagui/helpers-tamagui`, and `@xyflow/react`.

## Import

```tsx
import { WorkflowGroupNode } from "@cyclone-ui/workflow-group-node";
```

## Usage

```tsx
import { Search } from "@cyclone-ui/icons";
import { WorkflowGroupNode } from "@cyclone-ui/workflow-group-node";
import type { Node, NodeProps } from "@xyflow/react";

const GroupNode = ({ data }: NodeProps<Node<{ label: string; color?: string }>>) => (
  <WorkflowGroupNode label={data.label} icon={<Search />} color={data.color} />
);

const nodes: Node[] = [
  {
    id: "research",
    type: "labeledGroup",
    position: { x: 0, y: 0 },
    style: { width: 300, height: 200 },
    data: { label: "Research", color: "data-blue-emphasis" }
  },
  {
    id: "search",
    parentId: "research",
    extent: "parent",
    position: { x: 50, y: 80 },
    data: { label: "Search the web" }
  }
];

<Workflow nodeTypes={{ labeledGroup: GroupNode }} nodes={nodes} edges={[]} />;
```

The group fills its node: set `style: { width, height }` on the group's node, and `parentId` (and `extent: "parent"`) on the nodes inside it. Don't name the node type `group`: React Flow styles its built-in `group` type.

## Anatomy

| Part | Renders | Purpose |
| ---- | ------- | ------- |
| `WorkflowGroupNode` | A `View` with the `cyclone-workflow-group-node` class that fills the node | A 2 px border and a 10% tint of the group's color, with the `card` radius. |
| `WorkflowGroupNode.Label` | A `View` in a React Flow `Panel` at `position` | A chip in the group's color holding the icon (16 px) and the label as a [Heading Text](./heading-text.md) (`HeadingExtraSmallText`). The text and icon are black or white, whichever reads on the chip. The chip overlaps the group's border, so the corner it shares with the group follows the group's outer radius with no seam; the corners that face into the group are rounded `md`. |

The group's color is its `theme`'s `primary` or `secondary` (see `variant`), or its `color`. A `color` that is a theme key or color token resolves to its CSS variable, so it follows light and dark mode; any other string is used as a CSS color.

Under the pointer, the border, tint, and label take the color's `-hovered` variant, and while React Flow selects or focuses the group, or it is pressed (outside its label's links and buttons, and its handles), its `-active` variant: `primary-hovered` / `primary-active` or `secondary-hovered` / `secondary-active`, a color's own `<key>-hovered` / `<key>-active` theme keys when it has them, and otherwise the color mixed an eighth (hovered) or a quarter (active) of the way toward `emphasis`. In the dark base theme, `primary-active` is the same white as `primary`, so a selected `primary` group looks like a resting one there.

## Examples

The examples are the stories in [`WorkflowGroupNode.stories.tsx`](../../../components/workflow-group-node/src/WorkflowGroupNode.stories.tsx).

| Story | What it shows |
| ----- | ------------- |
| `Base` | A group in the default colors with a step inside it. |
| `Themes` | `info`, `discovery`, `warning`, and `success` groups with icons. |
| `Variants` | `secondary` and `primary` groups in the base and `info` themes. |
| `DataColors` | Groups in the blue, purple, orange, and green `data-*-emphasis` colors. The play checks the border and label share the color and the text is black or white. |
| `Positions` | Labels at the top right, top center, bottom left, and bottom right. |

## Props

`WorkflowGroupNode` accepts the props of a Tamagui `View` (including `theme`), plus:

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `label` | `ReactNode` | — | The group's name. A string is set as a heading. With no label, the group has no chip. |
| `icon` | `ReactNode` | — | An icon before the label. |
| `position` | `PanelPosition` | `"top-left"` | The corner or edge the label sits in. |
| `variant` | `"primary" \| "secondary"` | `"secondary"` | Which of the theme's colors draws the group. |
| `color` | `ColorTokens \| ThemeTokens \| string` | — | The border, tint, and label color in place of the `variant`'s, such as `data-pink-emphasis` or `#e5484d`. |

`WorkflowGroupNode.Label` (also exported as `WorkflowGroupNodeLabel`) takes `position`, `icon`, and `color` too. It reads the group's `color` by default.

The package also exports `WORKFLOW_GROUP_NODE_CLASS_NAME` and the `WorkflowGroupNodeColor`, `WorkflowGroupNodeVariant`, `WorkflowGroupNodeProps`, and `WorkflowGroupNodeLabelProps` types.

## Accessibility

- The label is a heading, so screen reader users can find groups by heading.
- The icon is hidden from assistive tech; the label names the group.
- The label text is black or white by the chip's lightness, so it reads on any theme or data color.

## Related

- [Workflow](./workflow.md)
- [Workflow Node](./workflow-node.md)
- [Workflow Nodes](./workflow-nodes.md)

## Source

- [`components/workflow-group-node/src/WorkflowGroupNode.tsx`](../../../components/workflow-group-node/src/WorkflowGroupNode.tsx)
- [`components/workflow-group-node/src/WorkflowGroupNode.stories.tsx`](../../../components/workflow-group-node/src/WorkflowGroupNode.stories.tsx) (title: `Workflow/WorkflowGroupNode`)

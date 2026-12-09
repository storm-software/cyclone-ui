---
title: Workflow
description: Reference for the Workflow component, a React Flow canvas in the active Cyclone theme for building workflow editors.
documentType: reference
tags: [component, workflow, react-flow, canvas, diagram]
component:
  name: workflow
  package: "@cyclone-ui/workflow"
  stories:
    - title: Workflow/Workflow
      file: components/workflow/src/Workflow.stories.tsx
---

# Workflow

`Workflow` is a [React Flow](https://reactflow.dev) canvas in the active Cyclone theme. Use it for workflow builders, pipelines, and other node-based editors. It takes every `ReactFlow` prop, so nodes, edges, and their change handlers work as in React Flow.

The other workflow packages build on it: [Workflow Node](./workflow-node.md) for the node card, [Workflow Handle](./workflow-handle.md) for connection points, [Workflow Edge](./workflow-edge.md) for custom edges, [Workflow Nodes](./workflow-nodes.md) and [Workflow Group Node](./workflow-group-node.md) for ready-made nodes, [Workflow Controls](./workflow-controls.md) for search and zoom, and [Workflow DevTools](./workflow-devtools.md) for debugging. Together they are the Cyclone UI version of the [React Flow UI](https://reactflow.dev/ui) components.

The canvas is web only.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add workflow
pnpm install
```

- **File:** `Workflow.tsx`. The CLI writes it to `<path>/workflow/`. `path` comes from `components.json` and defaults to `components`.
- **Adds to `package.json`:** `@tamagui/core` and `@xyflow/react`.

The component imports `@xyflow/react/style.css`. Your bundler needs to handle CSS imports, as Vite and Next.js do.

## Import

```tsx
import { Workflow } from "@cyclone-ui/workflow";
```

## Usage

```tsx
import { Workflow } from "@cyclone-ui/workflow";
import type { Edge, Node } from "@xyflow/react";
import { useEdgesState, useNodesState } from "@xyflow/react";
import { View } from "@tamagui/core";

const initialNodes: Node[] = [
  { id: "lead", type: "input", position: { x: 0, y: 0 }, data: { label: "New lead" } },
  { id: "send", type: "output", position: { x: 0, y: 120 }, data: { label: "Send email" } }
];
const initialEdges: Edge[] = [{ id: "lead-send", source: "lead", target: "send" }];

export const Editor = () => {
  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  return (
    <View height={600}>
      <Workflow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView={true}>
        <Workflow.Background />
        <Workflow.Controls />
        <Workflow.MiniMap />
      </Workflow>
    </View>
  );
};
```

The canvas fills its parent, so give the parent a height.

## Anatomy

| Part | Renders | Purpose |
| ---- | ------- | ------- |
| `Workflow` | React Flow's `ReactFlow`, a `div.react-flow` with the `cyclone-workflow` class | The canvas. It sets React Flow's `forceColorMode` from the Tamagui theme and adds a `<style>` that points React Flow's `--xy-*` variables at Cyclone tokens. |
| `Workflow.Background` | React Flow's `Background` | A dot grid, 20 px apart, in the `hairline` color. Takes every `Background` prop, such as `variant`. |
| `Workflow.Controls` | React Flow's `Controls` | Zoom, fit view, and lock buttons on an `elevated` surface. |
| `Workflow.MiniMap` | React Flow's `MiniMap` | An overview of the workflow on an `elevated` surface. |
| `Workflow.Panel` | React Flow's `Panel` | A box pinned to a corner or edge of the canvas, for your own controls. |

## Examples

The examples are the stories in [`Workflow.stories.tsx`](../../../components/workflow/src/Workflow.stories.tsx).

| Story | What it shows |
| ----- | ------------- |
| `Base` | React Flow's built-in nodes and edges, an animated edge, an edge label, the controls, and the minimap. The play zooms in with the controls. |

## Props

`Workflow` accepts every [`ReactFlow` prop](https://reactflow.dev/api-reference/react-flow). It changes these defaults:

| Prop | Default | Description |
| ---- | ------- | ----------- |
| `defaultEdgeOptions` | `{ type: "smoothstep", markerEnd: { type: MarkerType.Arrow, color: "context-stroke" } }` | Merged with the options you pass. The arrow takes its edge's color. |
| `forceColorMode` | `"light"` or `"dark"`, from the Tamagui theme name | React Flow 13 reads the color mode from a `dark` class or `data-theme` attribute, which Tamagui themes don't set. |

The package also exports `WorkflowBackground`, `WorkflowControls`, `WorkflowMiniMap`, `WorkflowPanel`, `WorkflowProvider` (React Flow's `ReactFlowProvider`), `WORKFLOW_CLASS_NAME`, `WORKFLOW_EDGE_HOVERED_ATTRIBUTE`, and the `WorkflowProps`, `WorkflowBackgroundProps`, `WorkflowControlsProps`, and `WorkflowMiniMapProps` types.

## Theming

React Flow reads every color from a CSS variable (see [Theming](https://reactflow.dev/learn/customization/theming)). `Workflow` sets them on its canvas:

| Variable | Token |
| -------- | ----- |
| `--xy-background-color` | `canvas` |
| `--xy-background-pattern-*-color` | `hairline` |
| `--xy-edge-stroke`, `--xy-handle-background-color` | `hairline` |
| `--xy-edge-stroke-selected`, `--xy-connectionline-stroke` | `subtle` |
| `--xy-node-background-color`, `--xy-node-color`, `--xy-node-border` | `surface`, `ink`, `border` |
| `--xy-selection-*` | `link` |
| `--xy-controls-button-*`, `--xy-minimap-background-color`, `--xy-edge-label-background-color` | `elevated`, `ink`, `hairline` |

Override any of them on the canvas with `style`, such as `style={{ "--xy-edge-stroke": "var(--primary)" }}`.

Edges take `hairline-hovered` under the pointer and `hairline-active` (`--xy-edge-stroke-selected`) while selected or focused; built-in edge labels take `elevated-hovered` and `elevated-active` with them. An edge with the `data-workflow-edge-hovered` attribute (`WORKFLOW_EDGE_HOVERED_ATTRIBUTE`) shows hovered too: the [Workflow Edge](./workflow-edge.md) edges set it while the pointer is over their label.

React Flow draws an edge marker that has no `color` in a fixed grey, as an inline style that the variables can't reach. The default `markerEnd` sets `color: "context-stroke"`, the stroke of the edge that uses the marker, so each arrow follows its edge's resting, hovered, and selected color. Browsers without `context-stroke` drop it and draw the arrow in `--xy-edge-stroke`. If you pass your own `markerEnd` or `markerStart`, give it a `color` too.

React Flow 13 puts its stylesheet in an `xyflow` cascade layer. Tamagui's `reset.css` unsets every `button` outside any layer, which would also unset React Flow's control buttons, so `Workflow` restates those rules on its canvas.

## Related

- [Workflow Node](./workflow-node.md)
- [Workflow Edge](./workflow-edge.md)
- [Workflow Controls](./workflow-controls.md)

## Source

- [`components/workflow/src/Workflow.tsx`](../../../components/workflow/src/Workflow.tsx)
- [`components/workflow/src/Workflow.stories.tsx`](../../../components/workflow/src/Workflow.stories.tsx) (title: `Workflow/Workflow`)

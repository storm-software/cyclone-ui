---
title: Workflow Edge
description: Reference for the custom React Flow edges, an edge with a button, an edge that shows a value from its source node, and an animated SVG edge.
documentType: reference
tags: [component, workflow, react-flow, edge, animation]
component:
  name: workflow-edge
  package: "@cyclone-ui/workflow-edge"
  stories:
    - title: Workflow/WorkflowEdge
      file: components/workflow-edge/src/WorkflowEdge.stories.tsx
---

# Workflow Edge

Custom edges for a [Workflow](./workflow.md) canvas:

- `WorkflowButtonEdge` puts a button, or any content, at the edge's midpoint, such as a button that removes the connection.
- `WorkflowDataEdge` shows a value from its source node's `data` and follows it as the node changes.
- `WorkflowAnimatedSvgEdge` moves a dot or a package along the edge, such as data flowing while a workflow runs.

They are the Cyclone UI versions of React Flow UI's Edge with Button, Edge with Node Data, and Animated SVG Edge. Web only.

## Installation

```bash
pnpm exec cyclone-ui add workflow-edge
pnpm install
```

- **File:** `WorkflowEdge.tsx`. The CLI writes it to `<path>/workflow-edge/`.
- **Also copies:** [Body Text](./body-text.md).
- **Adds to `package.json`:** `@tamagui/core` and `@xyflow/react`.

## Import

```tsx
import {
  WorkflowAnimatedSvgEdge,
  WorkflowButtonEdge,
  WorkflowDataEdge
} from "@cyclone-ui/workflow-edge";
```

## Usage

Register the edges as edge types. `WorkflowButtonEdge` needs a wrapper that passes the edge's props and the button:

```tsx
import { useReactFlow } from "@xyflow/react";
import type { EdgeProps } from "@xyflow/react";

const RemovableEdge = (props: EdgeProps) => {
  const { setEdges } = useReactFlow();

  return (
    <WorkflowButtonEdge {...props}>
      <Button
        variant="floating"
        circular={true}
        aria-label="Remove connection"
        onPress={() => setEdges(edges => edges.filter(edge => edge.id !== props.id))}>
        <Button.Icon>
          <Close />
        </Button.Icon>
      </Button>
    </WorkflowButtonEdge>
  );
};

const edgeTypes = {
  button: RemovableEdge,
  data: WorkflowDataEdge,
  animatedSvg: WorkflowAnimatedSvgEdge
};

const edges = [
  { id: "a", type: "button", source: "lead", target: "route" },
  { id: "b", type: "data", source: "classify", target: "route", data: { key: "score" } },
  { id: "c", type: "animatedSvg", source: "route", target: "send", data: { shape: "package" } }
];

<Workflow nodes={nodes} edges={edges} edgeTypes={edgeTypes} />;
```

## Anatomy

| Part | Renders | Purpose |
| ---- | ------- | ------- |
| Path | React Flow's `BaseEdge` | The edge in the canvas's `--xy-edge-stroke` color, with the edge's markers and style. |
| Label | A `View` in React Flow's `EdgeLabelRenderer`, centered on the edge's midpoint | `WorkflowButtonEdge`'s children, or `WorkflowDataEdge`'s value in `xxs` code text on a bordered `elevated` box. It has the `nodrag` and `nopan` classes. React Flow lifts an edge above the labels' layer while it, or a node it connects, is selected (`elevateEdgesOnSelect`), and when it connects nodes inside a group. The label computes the same `zIndex` (as `getElevatedEdgeZIndex` in `@xyflow/system` does) and goes one higher, so the line never crosses it. |
| Shape | An SVG `circle` or `g` with `animateMotion` | `WorkflowAnimatedSvgEdge`'s shape: a 4 px `primary` dot, or a package outlined in `primary` on `elevated`. |

## States

On a [Workflow](./workflow.md) canvas, an edge's line and arrow take `hairline-hovered` under the pointer and `hairline-active` while the edge is selected or focused. `WorkflowDataEdge`'s label follows its edge: `elevated-hovered` / `hairline-hovered` while the edge or the label is hovered, and `elevated-active` / `hairline-active` with `emphasis-active` text while the edge is selected or focused (the text doesn't change on hover). `WorkflowAnimatedSvgEdge`'s shape takes `primary-active` (and the package's fill `elevated-active`) while the edge is selected or focused. Hovering a `WorkflowDataEdge` or `WorkflowButtonEdge` label also shows its line hovered.

## Examples

The examples are the stories in [`WorkflowEdge.stories.tsx`](../../../components/workflow-edge/src/WorkflowEdge.stories.tsx).

| Story | What it shows |
| ----- | ------------- |
| `ButtonEdge` | Two edges with remove buttons. The play removes one. |
| `DataEdge` | A smoothstep edge labeled with the source node's `score`. |
| `AnimatedSvgEdge` | A dot moving forward along one edge and a package moving back and forth along another. |

## Props

Each edge accepts React Flow's [`EdgeProps`](https://reactflow.dev/api-reference/types/edge-props). `WorkflowButtonEdge` also takes `children`. The others read the edge's `data`:

`WorkflowDataEdge` (`data` type `WorkflowDataEdge`):

| Field | Type | Default | Description |
| ----- | ---- | ------- | ----------- |
| `key` | `keyof NodeType["data"]` | — | The key of the source node's `data` to show. With no key, the edge shows no label. Objects are shown as JSON. |
| `path` | `"bezier" \| "smoothstep" \| "step" \| "straight"` | `"bezier"` | The path algorithm. |

`WorkflowAnimatedSvgEdge` (`data` type `WorkflowAnimatedSvgEdge`):

| Field | Type | Default | Description |
| ----- | ---- | ------- | ----------- |
| `duration` | `number` | `2` | Seconds the shape takes from one end to the other. |
| `direction` | `"forward" \| "reverse" \| "alternate" \| "alternate-reverse"` | `"forward"` | Which way the shape moves. A round trip takes twice as long, so the speed stays the same. |
| `path` | `"bezier" \| "smoothstep" \| "step" \| "straight"` | `"bezier"` | The path algorithm. |
| `repeat` | `number \| "indefinite"` | `"indefinite"` | How many times the shape runs. |
| `shape` | `"circle" \| "package"` | `"circle"` | The shape. |

`getWorkflowEdgePath({ type, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition })` returns React Flow's `[path, labelX, labelY, offsetX, offsetY]` for one of the four path algorithms, for your own edges.

## Accessibility

- Give buttons on edges an accessible label that names the connection, such as "Remove connection from New lead to Send email".
- The moving shapes are decorative. SVG `animateMotion` ignores `prefers-reduced-motion`, so offer a way to stop them (such as only animating edges while a run is in progress).

## Related

- [Workflow](./workflow.md)
- [Workflow Node](./workflow-node.md)

## Source

- [`components/workflow-edge/src/WorkflowEdge.tsx`](../../../components/workflow-edge/src/WorkflowEdge.tsx)
- [`components/workflow-edge/src/WorkflowEdge.stories.tsx`](../../../components/workflow-edge/src/WorkflowEdge.stories.tsx) (title: `Workflow/WorkflowEdge`)

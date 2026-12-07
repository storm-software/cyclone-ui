---
title: Workflow DevTools
description: Reference for WorkflowDevTools, a node inspector, change logger, and viewport logger for debugging a workflow canvas.
documentType: reference
tags: [component, workflow, react-flow, debugging]
component:
  name: workflow-devtools
  package: "@cyclone-ui/workflow-devtools"
  stories:
    - title: Workflow/WorkflowDevTools
      file: components/workflow-devtools/src/WorkflowDevTools.stories.tsx
---

# Workflow DevTools

`WorkflowDevTools` adds three debugging tools to a [Workflow](./workflow.md) canvas, each turned on from a [Toggle Group](./toggle-group.md):

- The node inspector prints each node's id, type, selection, position, size, and data under it.
- The change logger lists the latest node changes in the bottom-right corner.
- The viewport logger shows the pan offset and zoom in the bottom-left corner.

It is the Cyclone UI version of React Flow UI's DevTools. Use it while building a workflow editor, not in production. Web only.

## Installation

```bash
pnpm exec cyclone-ui add workflow-devtools
pnpm install
```

- **File:** `WorkflowDevTools.tsx`. The CLI writes it to `<path>/workflow-devtools/`.
- **Also copies:** [Body Text](./body-text.md) and [Toggle Group](./toggle-group.md), with the components they copy.
- **Adds to `package.json`:** `@tamagui/core` and `@xyflow/react`.

## Import

```tsx
import { WorkflowDevTools } from "@cyclone-ui/workflow-devtools";
```

## Usage

```tsx
<Workflow nodes={nodes} edges={edges} onNodesChange={onNodesChange}>
  {import.meta.env.DEV ? <WorkflowDevTools position="top-left" /> : null}
</Workflow>
```

## Anatomy

| Part | Renders | Purpose |
| ---- | ------- | ------- |
| `WorkflowDevTools` | A `Panel` with a `multiple` [Toggle Group](./toggle-group.md) | Node Inspector, Change Logger, and Viewport Logger toggles on an `elevated` bar. |
| `WorkflowNodeInspector` | A `ViewportPortal` | Each measured node's details in `xxs` code text under it, moving and zooming with the canvas. |
| `WorkflowChangeLogger` | A `View` | The latest node changes, newest first: the node id and the change (position, dimensions, select, remove, or the added node). |
| `WorkflowViewportLogger` | A code text `span` | `x`, `y`, and `zoom` of the viewport. |

## Examples

The examples are the stories in [`WorkflowDevTools.stories.tsx`](../../../components/workflow-devtools/src/WorkflowDevTools.stories.tsx).

| Story | What it shows |
| ----- | ------------- |
| `Base` | The play turns on all three tools and selects a node, which the change logger records. |

## Props

| Component | Prop | Type | Default | Description |
| --------- | ---- | ---- | ------- | ----------- |
| `WorkflowDevTools` | `position` | `PanelPosition` | `"top-left"` | Where the toggles sit. |
| `WorkflowChangeLogger` | `limit` | `number` | `20` | How many changes to keep. |

## Behavior

The change logger wraps the canvas's `onNodesChange` handler in React Flow's store, so your handler still receives every change. When it unmounts, it puts your handler back. (React Flow UI's DevTools replace the handler instead, which stops a controlled canvas from updating while the logger is on.)

## Related

- [Workflow](./workflow.md)
- [Toggle Group](./toggle-group.md)

## Source

- [`components/workflow-devtools/src/WorkflowDevTools.tsx`](../../../components/workflow-devtools/src/WorkflowDevTools.tsx)
- [`components/workflow-devtools/src/WorkflowDevTools.stories.tsx`](../../../components/workflow-devtools/src/WorkflowDevTools.stories.tsx) (title: `Workflow/WorkflowDevTools`)

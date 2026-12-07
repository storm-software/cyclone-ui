---
title: Workflow Handle
description: Reference for the WorkflowHandle component, a React Flow connection point in the Cyclone theme, with labeled and button variants.
documentType: reference
tags: [component, workflow, react-flow, handle]
component:
  name: workflow-handle
  package: "@cyclone-ui/workflow-handle"
  stories:
    - title: Workflow/WorkflowHandle
      file: components/workflow-handle/src/WorkflowHandle.stories.tsx
---

# Workflow Handle

`WorkflowHandle` is a connection point on a workflow node: drag from one handle to another to connect two nodes. It is a React Flow `Handle` in the [Workflow](./workflow.md) canvas's colors, with two variants: `WorkflowHandle.Labeled` puts a label beside the handle, and `WorkflowHandle.Button` draws a short line out of it to a button.

It is the Cyclone UI version of React Flow UI's Base Handle, Labeled Handle, and Button Handle. Web only.

## Installation

```bash
pnpm exec cyclone-ui add workflow-handle
pnpm install
```

- **File:** `WorkflowHandle.tsx`. The CLI writes it to `<path>/workflow-handle/`.
- **Also copies:** [Body Text](./body-text.md).
- **Adds to `package.json`:** `@tamagui/core` and `@xyflow/react`.

## Import

```tsx
import { WorkflowHandle } from "@cyclone-ui/workflow-handle";
```

## Usage

```tsx
import { Position } from "@xyflow/react";

// A plain handle on each side.
<WorkflowHandle type="target" position={Position.Left} />
<WorkflowHandle type="source" position={Position.Right} />

// A handle per input, labeled inside the node.
<WorkflowHandle.Labeled type="target" position={Position.Left} id="prompt" title="Prompt" />

// A handle with an "add a step" button below the node.
<WorkflowHandle.Button type="source" position={Position.Bottom}>
  <Button variant="floating" circular={true} aria-label="Add a step" onPress={addStep}>
    <Button.Icon>
      <Plus />
    </Button.Icon>
  </Button>
</WorkflowHandle.Button>
```

Give each handle of a node its own `id` when the node has more than one handle of a type, and use it as the edge's `sourceHandle` or `targetHandle`.

## Anatomy

| Part | Renders | Purpose |
| ---- | ------- | ------- |
| `WorkflowHandle` | React Flow's `Handle` | A 10 px dot with a 1.5 px border, in the canvas's `--xy-handle-*` colors (`hairline` on `canvas`). |
| `WorkflowHandle.Labeled` | A `View` with the handle and a [Body Text](./body-text.md) `span` | The label (`xxs`, `ink`) follows the handle inward from the node's `position` edge. Inside a [Workflow Node](./workflow-node.md), it takes `ink-active` while the node is selected, focused, or pressed. |
| `WorkflowHandle.Button` | The handle with an absolutely positioned line and button | A 32 px `hairline` line runs out of the handle, away from the node, to the `children`. The button's wrapper has the `nodrag` and `nopan` classes. |

## Examples

The examples are the stories in [`WorkflowHandle.stories.tsx`](../../../components/workflow-handle/src/WorkflowHandle.stories.tsx).

| Story | What it shows |
| ----- | ------------- |
| `Labeled` | A node with Prompt and Context inputs and an Email output, with two nodes connected to its inputs. |
| `WithButton` | A node with a + button under it. The play presses it to add the next step. |

## Props

`WorkflowHandle` accepts every React Flow [`Handle` prop](https://reactflow.dev/api-reference/components/handle), such as `type`, `position`, `id`, and `isConnectable`.

`WorkflowHandle.Labeled` accepts the `Handle` props and the props of a Tamagui `View` (for the row), plus:

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `title` | `string` | — | The label beside the handle. |
| `handleProps` | `object` | — | Other props for the handle itself, such as `style`. |

`WorkflowHandle.Button` accepts the `Handle` props, plus:

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `showButton` | `boolean` | `true` | Show the line and button. |
| `children` | `ReactNode` | — | The button. |

The package also exports `WorkflowLabeledHandle` and `WorkflowButtonHandle` as flat names.

## Related

- [Workflow Node](./workflow-node.md)
- [Workflow Nodes](./workflow-nodes.md)

## Source

- [`components/workflow-handle/src/WorkflowHandle.tsx`](../../../components/workflow-handle/src/WorkflowHandle.tsx)
- [`components/workflow-handle/src/WorkflowHandle.stories.tsx`](../../../components/workflow-handle/src/WorkflowHandle.stories.tsx) (title: `Workflow/WorkflowHandle`)

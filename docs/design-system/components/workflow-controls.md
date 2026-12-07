---
title: Workflow Controls
description: Reference for the workflow canvas controls, a node search box, a zoom slider, and a zoom select.
documentType: reference
tags: [component, workflow, react-flow, zoom, search]
component:
  name: workflow-controls
  package: "@cyclone-ui/workflow-controls"
  stories:
    - title: Workflow/WorkflowControls
      file: components/workflow-controls/src/WorkflowControls.stories.tsx
---

# Workflow Controls

Controls for a [Workflow](./workflow.md) canvas, each in a React Flow `Panel`:

- `WorkflowNodeSearch` finds nodes by label. Choosing a result selects the node and moves the view to it.
- `WorkflowZoomSlider` has zoom buttons, a slider, the zoom level, and fit view.
- `WorkflowZoomSelect` is a menu of zoom levels.

They are the Cyclone UI versions of React Flow UI's Node Search, Zoom Slider, and Zoom Select. Put them inside a `Workflow`. Web only.

## Installation

```bash
pnpm exec cyclone-ui add workflow-controls
pnpm install
```

- **File:** `WorkflowControls.tsx`. The CLI writes it to `<path>/workflow-controls/`.
- **Also copies:** [Body Text](./body-text.md), [Button](./button.md), [Context Menu](./context-menu.md), [Icons](../icons/index.md), [Search Input](./search-input.md), [Select](./select.md), and [Slider](./slider.md), with the components they copy.
- **Adds to `package.json`:** `@tamagui/core` and `@xyflow/react`.

## Import

```tsx
import {
  WorkflowNodeSearch,
  WorkflowZoomSelect,
  WorkflowZoomSlider
} from "@cyclone-ui/workflow-controls";
```

## Usage

```tsx
<Workflow nodes={nodes} edges={edges} onNodesChange={onNodesChange}>
  <WorkflowNodeSearch position="top-left" />
  <WorkflowZoomSlider position="bottom-left" />
</Workflow>
```

## Anatomy

| Part | Renders | Purpose |
| ---- | ------- | ------- |
| `WorkflowNodeSearch` | A `Panel` with a 280 px [Search Input](./search-input.md) | Suggests the nodes whose `data.label` contains the typed text, with the typed words highlighted. |
| `WorkflowZoomSlider` | A `Panel` with a bordered `elevated` bar | Zoom out and in ghost [Buttons](./button.md), a 120 px [Slider](./slider.md) from `minZoom` to `maxZoom`, the zoom percentage (press it for 100%), and fit view. Vertical, zoom in sits on top. |
| `WorkflowZoomSelect` | A `Panel` with a 140 px [Select](./select.md) | "Best fit", then every 50% from `minZoom` to `maxZoom`. |

## Examples

The examples are the stories in [`WorkflowControls.stories.tsx`](../../../components/workflow-controls/src/WorkflowControls.stories.tsx).

| Story | What it shows |
| ----- | ------------- |
| `NodeSearch` | Typing "draft" suggests "Draft email" and "Review draft". The play chooses the second with the arrow keys and `Enter`, which selects that node. |
| `ZoomSlider` | The play zooms in to 120%, then back to 100% with the zoom level button. |
| `ZoomSliderVertical` | The vertical slider in the top-right corner. |
| `ZoomSelect` | The play picks 50%. |

## Props

Each control accepts React Flow's [`Panel` props](https://reactflow.dev/api-reference/components/panel) except `children`, such as `position` and `style`.

`WorkflowNodeSearch`:

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `onSearch` | `(query: string) => Node[]` | Nodes whose `data.label` contains the text, ignoring case | Returns the nodes that match. |
| `onSelectNode` | `(node: Node) => void` | Selects the node and fits the view to it | Called with the chosen node. |
| `placeholder` | `string` | `"Search nodes..."` | The search box's placeholder. |
| `position` | `PanelPosition` | `"top-left"` | |

`WorkflowZoomSlider`:

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | The bar's direction. |
| `position` | `PanelPosition` | `"bottom-left"` | |

`WorkflowZoomSelect` takes `position` (default `"bottom-left"`).

## Accessibility

- The search box is a `combobox` named "Search nodes". The arrow keys move through the results and `Enter` chooses one.
- The zoom buttons are named "Zoom out", "Zoom in", "Reset zoom to 100%", and "Fit view". The slider is named "Zoom" and announces the level as a percentage.
- The zoom select is a button named by its value.

## Related

- [Workflow](./workflow.md)
- [Search Input](./search-input.md)
- [Slider](./slider.md)

## Source

- [`components/workflow-controls/src/WorkflowControls.tsx`](../../../components/workflow-controls/src/WorkflowControls.tsx)
- [`components/workflow-controls/src/WorkflowControls.stories.tsx`](../../../components/workflow-controls/src/WorkflowControls.stories.tsx) (title: `Workflow/WorkflowControls`)

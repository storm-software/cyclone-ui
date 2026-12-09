---
title: Workflow Node
description: Reference for the WorkflowNode component, a card for React Flow custom nodes with a kind tab, header, description, body panel, chips, footer stats, run status ring, appendix, and tooltip.
documentType: reference
tags: [component, workflow, react-flow, node, ai]
component:
  name: workflow-node
  package: "@cyclone-ui/workflow-node"
  stories:
    - title: Workflow/WorkflowNode
      file: components/workflow-node/src/WorkflowNode.stories.tsx
---

# Workflow Node

`WorkflowNode` is a card for a step in a workflow builder. Render it from a React Flow custom node on a [Workflow](./workflow.md) canvas. A tab on its top edge names the node's kind, such as "LLM" or "Output". Under it, a header names the step and holds its actions, then come a description, an inset panel for the main setting (such as a prompt), chips for other settings (such as a model), and a footer of run statistics.

It is the Cyclone UI version of React Flow UI's Base Node, Node Status Indicator, Node Appendix, and Node Tooltip. Web only.

## Installation

```bash
pnpm exec cyclone-ui add workflow-node
pnpm install
```

- **File:** `WorkflowNode.tsx`. The CLI writes it to `<path>/workflow-node/`.
- **Also copies:** [Body Text](./body-text.md), [Button](./button.md), [Context Menu](./context-menu.md), [Eyebrow Text](./eyebrow-text.md), [Heading Text](./heading-text.md), and [Icons](../icons/index.md).
- **Adds to `package.json`:** `@tamagui/core`, `@tamagui/helpers-tamagui`, and `@xyflow/react`.

## Import

```tsx
import { WorkflowNode, WorkflowNodeTooltip } from "@cyclone-ui/workflow-node";
```

## Usage

```tsx
import { Anthropic, ArchiveStack, Clock, Sparkles, Trash } from "@cyclone-ui/icons";
import { WorkflowHandle } from "@cyclone-ui/workflow-handle";
import { WorkflowNode } from "@cyclone-ui/workflow-node";
import type { Node, NodeProps } from "@xyflow/react";
import { Position } from "@xyflow/react";

const LlmNode = ({ data }: NodeProps<Node<{ running: boolean }>>) => (
  <WorkflowNode
    status={data.running ? "loading" : "initial"}
    description="Generates a personalized follow-up email summarizing the last conversation.">
    <WorkflowNode.Tag theme="info" icon={<Sparkles />}>
      LLM
    </WorkflowNode.Tag>
    <WorkflowNode.Header>
      <WorkflowNode.Header.Icon>
        <Anthropic />
      </WorkflowNode.Header.Icon>
      <WorkflowNode.Header.Heading>Anthropic</WorkflowNode.Header.Heading>
      <WorkflowNode.Header.Tag>Beta</WorkflowNode.Header.Tag>
      <WorkflowNode.Header.Actions
        actions={[{ value: "delete", label: "Delete", icon: <Trash />, theme: "danger" }]}
        onAction={value => console.log(value)}
      />
    </WorkflowNode.Header>
    <WorkflowNode.Body>
      <WorkflowNode.Body.Header>Prompt</WorkflowNode.Body.Header>
      <WorkflowNode.Body.Content>
        Write a personalized email that recaps the last conversation…
      </WorkflowNode.Body.Content>
    </WorkflowNode.Body>
    <WorkflowNode.Chip icon={<ArchiveStack />}>claude-opus-4</WorkflowNode.Chip>
    <WorkflowNode.Footer>
      <WorkflowNode.Footer.Item>382 Tokens</WorkflowNode.Footer.Item>
      <WorkflowNode.Footer.Item icon={<Clock />}>0.0 sec</WorkflowNode.Footer.Item>
    </WorkflowNode.Footer>
    <WorkflowHandle type="target" position={Position.Left} />
    <WorkflowHandle type="source" position={Position.Right} />
  </WorkflowNode>
);

<Workflow nodeTypes={{ llm: LlmNode }} nodes={nodes} edges={edges} />;
```

Don't name your node types `input`, `output`, `default`, or `group`: React Flow styles its built-in types with those names.

## Anatomy

```
WorkflowNode                       ← description prop, status ring
├─ WorkflowNode.Tag                ← tab on the top edge
├─ WorkflowNode.Header
│  ├─ WorkflowNode.Header.Icon
│  ├─ WorkflowNode.Header.Heading
│  ├─ WorkflowNode.Header.Tag      ← optional
│  └─ WorkflowNode.Header.Actions  ← dots menu
├─ (description)
├─ WorkflowNode.Body
│  ├─ WorkflowNode.Body.Header
│  └─ WorkflowNode.Body.Content
├─ WorkflowNode.Chip
├─ WorkflowNode.Footer
│  └─ WorkflowNode.Footer.Item
└─ WorkflowNode.Appendix           ← outside the node
```

| Part | Renders | Purpose |
| ---- | ------- | ------- |
| `WorkflowNode` | A Tamagui `View`, 320 px wide, `3xl` (13 px) padding and gap | The card. A `surface` fill with a `hairline` border and `card` radius; the fill and border take `surface-hovered` and `hairline-hovered` under the pointer, and `surface-active` and `hairline-active` while the node is selected, focused, or pressed (a selected node also gets a large shadow). Pressing a button, link, or handle inside the node doesn't count. It renders the `description` after the header. |
| `WorkflowNode.Tag` | A `View` behind the card's top-left corner | The node's kind, in `xxs` medium text and an optional 14 px icon, in its `theme`'s `primary` color on a 20% `primary` tint. Pass a theme such as `info`, `success`, `discovery`, or `warning`. |
| `WorkflowNode.Header` | A `View` with `render="header"` | The top row. |
| `WorkflowNode.Header.Icon` | A `span` | A 20 px icon in the `primary` color, such as the provider's logo. Hidden from assistive tech. |
| `WorkflowNode.Header.Heading` | A [Heading Text](./heading-text.md) (`HeadingExtraSmallText`, an `h5`) | The step's name in `primary`. It fills the row and can't be selected, so dragging the node never selects text. |
| `WorkflowNode.Header.Tag` | A bordered `surface` `View` with the `tag` radius | A label before the actions, such as a version or "Beta", in `xxs` medium text. |
| `WorkflowNode.Header.Actions` | A ghost circular [Button](./button.md) and a [Context Menu](./context-menu.md) | A vertical dots button that opens the menu of `actions`. It has the `nodrag` and `nopan` classes, so pressing it doesn't drag the node. |
| (description) | A [Body Text](./body-text.md), `xs` in `ink` | The `description` prop. A non-string description renders in a `View`. |
| `WorkflowNode.Body` | A `View` on `elevated` with a `hairline` border and `lg` radius | An inset panel for the main setting. With `horizontalMargin={0}`, a full-width band with top and bottom borders only. |
| `WorkflowNode.Body.Header` | A `View` with an [Eyebrow Text](./eyebrow-text.md) | The panel's label in small capitals, such as "PROMPT", on a bordered `surface` pill. |
| `WorkflowNode.Body.Content` | A `View` | The panel's content. A string is set in `xs` `subtle` text. |
| `WorkflowNode.Chip` | A bordered `View` on `elevated` | A setting's value with an optional 16 px icon, such as the model. |
| `WorkflowNode.Footer` | A `View` with `render="footer"` | A wrapping row of statistics. |
| `WorkflowNode.Footer.Item` | A `View` | A statistic in `xs` `subtle` text with an optional 14 px icon, such as tokens or a duration. |
| `WorkflowNode.Appendix` | An absolutely positioned bordered `View` | A card as wide as the node on its `position` side (`top`, `bottom`, `left`, or `right`), for extra details such as a run's output. |
| `WorkflowNodeTooltip` | A React context | Wrap the node in `WorkflowNodeTooltip.Trigger` and put a `WorkflowNodeTooltip.Content` (React Flow's `NodeToolbar`, `role="tooltip"`) beside it. The tooltip shows while the pointer is over the trigger or focus is inside it, and keeps its size as the canvas zooms. |

Every part is also a flat named export, such as `WorkflowNodeHeaderActions` and `WorkflowNodeBodyContent`, for React Server Components.

## States

The node follows React Flow's interaction states. Under the pointer, its surface and border take `surface-hovered` and `hairline-hovered`. While React Flow selects or focuses it, or it is pressed (outside its buttons, links, and handles), they take `surface-active` and `hairline-active`, and a selected node gets a large shadow.

The surfaces inside the node follow the same states:

- `WorkflowNode.Body` and `WorkflowNode.Chip` (`elevated`)
- `WorkflowNode.Body.Header` (`floating`)
- `WorkflowNode.Header.Tag` (`surface`)

Each switches to its color's `-hovered` and `-active` variant, with `hairline-hovered` and `hairline-active` borders. The `WorkflowNode.Tag` tab's tint follows `primary-hovered` and `primary-active`.

Its text and icons don't change on hover. While the node is selected, focused, or pressed, each switches to its color's `-active` variant: the tab's label and icon, `Header.Icon`, and `Header.Heading` (`primary`); the description, `Header.Tag` text, and `Chip` icon (`ink`); the `Body.Header` label and `Chip` text (`emphasis`); and `Body.Content` text and `Footer.Item`s (`subtle`). The `-active` text colors are white in dark mode and black in light mode, so text stays readable on the `-active` surfaces.

To make your own surface inside a node follow these states, give it the class `${WORKFLOW_NODE_PART_CLASS_NAME}-elevated`, `-floating`, or `-surface`; for text or an icon that should take its `-active` color, `${WORKFLOW_NODE_TEXT_CLASS_NAME}-ink`, `-subtle`, `-emphasis`, or `-primary`, matching its resting color (`WORKFLOW_NODE_PART_CLASS_NAME` and `WORKFLOW_NODE_TEXT_CLASS_NAME` are exported).

## Examples

The examples are the stories in [`WorkflowNode.stories.tsx`](../../../components/workflow-node/src/WorkflowNode.stories.tsx).

| Story | What it shows |
| ----- | ------------- |
| `Base` | A trigger, an LLM node, and an audio output node connected on a canvas, with Trigger, LLM, and Output tabs. The play opens a node's actions menu and picks Duplicate. |
| `HeaderTag` | The LLM node with a "Beta" header tag before its actions button. |
| `Status` | The `loading` ring, the `loading` overlay, and the `success` and `error` rings. |
| `Appendix` | A run's statistics in an appendix under the node. |
| `Tooltip` | A tooltip above a node while the pointer is over it. |

## Props

### WorkflowNode

Accepts all props of a Tamagui `View`, plus:

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `description` | `ReactNode` | — | What the node does, after the header. |
| `status` | `"initial" \| "loading" \| "success" \| "error"` | `"initial"` | The run state, drawn as a 2 px ring around the node: a spinning `info` arc while `loading`, then a `success` or `danger` ring. A loading node sets `aria-busy`. |
| `statusVariant` | `"border" \| "overlay"` | `"border"` | How a `loading` node shows its state: the spinning ring, or a spinner over a blurred node. |

### WorkflowNode.Tag, WorkflowNode.Chip, WorkflowNode.Footer.Item

Accept all props of a Tamagui `View`, plus `icon` (`ReactNode`): an icon before the label.

### WorkflowNode.Header.Tag

Accepts all props of a Tamagui `View`. A string or number child is set in `xxs` medium text.

### WorkflowNode.Header.Actions

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `actions` | `WorkflowNodeAction[]` | — | The menu's items: `{ value, label, icon?, theme?, disabled? }`. Nothing renders when there are none. |
| `onAction` | `(value: string) => void` | — | Called with the chosen item's `value`. |
| `label` | `string` | `"Node actions"` | The button's accessible label. |

### WorkflowNode.Body

Accepts all props of a Tamagui `View`, plus:

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `horizontalMargin` | `SpaceTokens \| number` | the node's horizontal padding | The space between the body and the node's sides. `0` makes the body span the node's full width, with no side padding, side borders, or rounded corners (top and bottom borders stay), such as for a list whose rows reach the node's edges. Any other value insets the body that far from the sides. |

`WorkflowNode` exposes its horizontal padding (`paddingHorizontal`, else `padding`, else `3xl`) as a CSS variable, which the body measures from, so `horizontalMargin` works whatever the node's padding.

### WorkflowNode.Appendix

Accepts all props of a Tamagui `View`, plus `position` (`"top" \| "bottom" \| "left" \| "right"`, default `"top"`).

### WorkflowNodeTooltip.Content

Accepts all React Flow [`NodeToolbar` props](https://reactflow.dev/api-reference/components/node-toolbar) except `isVisible`, such as `position` and `offset`.

## Accessibility

- The heading is a heading element (`h5`), so screen reader users can move between nodes by heading.
- The actions button is named "Node actions" by default. Pass a `label` that names the node, such as "Anthropic actions", when a canvas has several nodes.
- Icons in the tab, header, chips, and footer are hidden from assistive tech; the text next to them names them.
- A `loading` node sets `aria-busy`. The status ring's color is not the only cue when the footer or the app also reports the result.

## Related

- [Workflow](./workflow.md)
- [Workflow Handle](./workflow-handle.md)
- [Workflow Nodes](./workflow-nodes.md)

## Source

- [`components/workflow-node/src/WorkflowNode.tsx`](../../../components/workflow-node/src/WorkflowNode.tsx)
- [`components/workflow-node/src/WorkflowNode.stories.tsx`](../../../components/workflow-node/src/WorkflowNode.stories.tsx) (title: `Workflow/WorkflowNode`)

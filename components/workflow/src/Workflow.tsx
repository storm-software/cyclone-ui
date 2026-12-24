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

"use client";

import "@xyflow/react/style.css";

import { useNonce } from "@cyclone-ui/helpers/nonce";
import { isWeb, Text, useThemeName, withStaticProperties } from "@tamagui/core";
import type {
  BackgroundProps,
  ControlProps,
  DefaultEdgeOptions,
  Edge,
  MiniMapProps,
  Node,
  ReactFlowProps
} from "@xyflow/react";
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  MiniMap,
  Panel,
  ReactFlow,
  ReactFlowProvider
} from "@xyflow/react";

/** The class name of a `Workflow` canvas's `.react-flow` element. */
export const WORKFLOW_CLASS_NAME = "cyclone-workflow";

/**
 * Set on an edge's `.react-flow__edge` element to show it hovered, such as
 * while the pointer is over its label (which sits outside the edge's SVG).
 */
export const WORKFLOW_EDGE_HOVERED_ATTRIBUTE = "data-workflow-edge-hovered";

// React Flow reads every color from `--xy-*` variables (see
// https://reactflow.dev/learn/customization/theming); these point them at the
// active Cyclone theme, so the canvas follows light, dark and themed scopes.
const WORKFLOW_THEME_CSS = `
.react-flow.${WORKFLOW_CLASS_NAME} {
  --xy-background-color: var(--canvas);
  --xy-background-pattern-dots-color: var(--hairline);
  --xy-background-pattern-lines-color: var(--hairline);
  --xy-background-pattern-cross-color: var(--hairline);
  --xy-edge-stroke: var(--hairline);
  --xy-edge-stroke-width: 1.5;
  --xy-edge-stroke-selected: var(--hairline-active);
  --xy-connectionline-stroke: var(--subtle);
  --xy-connectionline-stroke-width: 1.5;
  --xy-node-color: var(--ink);
  --xy-node-border: 1px solid var(--border);
  --xy-node-background-color: var(--surface);
  --xy-node-group-background-color: color-mix(in oklab, var(--surface) 40%, transparent);
  --xy-node-boxshadow-hover: 0 0 0 1px var(--hairline);
  --xy-node-boxshadow-selected: 0 0 0 1px var(--subtle);
  --xy-node-border-radius: var(--t-radius-md);
  --xy-handle-background-color: var(--hairline);
  --xy-handle-border-color: var(--canvas);
  --xy-selection-background-color: color-mix(in oklab, var(--link) 8%, transparent);
  --xy-selection-border: 1px dashed var(--link);
  --xy-minimap-background-color: var(--elevated);
  --xy-minimap-mask-background-color: color-mix(in oklab, var(--canvas) 60%, transparent);
  --xy-minimap-mask-stroke-color: var(--border);
  --xy-minimap-node-background-color: var(--hairline);
  --xy-controls-button-background-color: var(--elevated);
  --xy-controls-button-background-color-hover: var(--elevated-hovered);
  --xy-controls-button-color: var(--ink);
  --xy-controls-button-color-hover: var(--emphasis);
  --xy-controls-button-border-color: var(--hairline);
  --xy-controls-box-shadow: var(--t-shadow-md);
  --xy-edge-label-background-color: var(--elevated);
  --xy-edge-label-color: var(--ink);
  --xy-attribution-background-color: color-mix(in oklab, var(--canvas) 60%, transparent);
  --xy-resize-background-color: var(--link);
}
/* Edges take the \`-hovered\` colors under the pointer and the \`-active\`
   colors while selected or focused. These are unlayered, so they restate
   React Flow's (layered) selected rule after the hover rule. Arrows draw in
   \`context-stroke\`, so they follow. */
.react-flow.${WORKFLOW_CLASS_NAME} .react-flow__edge-path {
  transition: stroke 200ms;
}
.react-flow.${WORKFLOW_CLASS_NAME} .react-flow__edge-textbg {
  transition: fill 200ms;
}
.react-flow.${WORKFLOW_CLASS_NAME} .react-flow__edge:is(:hover, [${WORKFLOW_EDGE_HOVERED_ATTRIBUTE}]) .react-flow__edge-path {
  stroke: var(--hairline-hovered);
}
.react-flow.${WORKFLOW_CLASS_NAME} .react-flow__edge:is(:hover, [${WORKFLOW_EDGE_HOVERED_ATTRIBUTE}]) .react-flow__edge-textbg {
  fill: var(--elevated-hovered);
}
.react-flow.${WORKFLOW_CLASS_NAME} .react-flow__edge:is(.selected, :focus) .react-flow__edge-path {
  stroke: var(--xy-edge-stroke-selected);
}
.react-flow.${WORKFLOW_CLASS_NAME} .react-flow__edge:is(.selected, :focus) .react-flow__edge-textbg {
  fill: var(--elevated-active);
}
.react-flow.${WORKFLOW_CLASS_NAME} .react-flow__controls,
.react-flow.${WORKFLOW_CLASS_NAME} .react-flow__minimap {
  border: 1px solid var(--border);
  border-radius: var(--t-radius-md);
  overflow: hidden;
}
/* Tamagui's \`reset.css\` unsets every \`button\` outside any cascade layer, which
   beats React Flow's \`@layer xyflow\` rules; these restore its control buttons. */
.react-flow.${WORKFLOW_CLASS_NAME} .react-flow__controls-button {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 28px;
  height: 28px;
  padding: 6px;
  border: none;
  border-bottom: 1px solid var(--xy-controls-button-border-color);
  background: var(--xy-controls-button-background-color);
  color: var(--xy-controls-button-color);
  cursor: pointer;
  user-select: none;
  transition: background-color 200ms, color 200ms;
}
.react-flow.${WORKFLOW_CLASS_NAME} .react-flow__controls-button:hover {
  background: var(--xy-controls-button-background-color-hover);
  color: var(--xy-controls-button-color-hover);
}
.react-flow.${WORKFLOW_CLASS_NAME} .react-flow__controls-button:focus-visible {
  outline: 2px solid var(--link);
  outline-offset: -2px;
}
.react-flow.${WORKFLOW_CLASS_NAME} .react-flow__controls-button:disabled {
  pointer-events: none;
}
.react-flow.${WORKFLOW_CLASS_NAME} .react-flow__controls-button:disabled svg {
  fill-opacity: 0.4;
}
.react-flow.${WORKFLOW_CLASS_NAME} .react-flow__controls-button svg {
  width: 100%;
  max-width: 12px;
  max-height: 12px;
  fill: currentColor;
}
.react-flow.${WORKFLOW_CLASS_NAME} .react-flow__controls.horizontal .react-flow__controls-button {
  border-bottom: none;
  border-right: 1px solid var(--xy-controls-button-border-color);
}
.react-flow.${WORKFLOW_CLASS_NAME} .react-flow__controls-button:last-child {
  border-bottom: none;
  border-right: none;
}
.react-flow.${WORKFLOW_CLASS_NAME} .react-flow__attribution a {
  color: var(--subtle);
}
`;

const DEFAULT_EDGE_OPTIONS: DefaultEdgeOptions = {
  type: "smoothstep",
  markerEnd: {
    type: MarkerType.Arrow,
    width: 16,
    height: 16,
    // With no color, React Flow draws markers in a fixed grey (inline, so the
    // theme's `--xy-edge-stroke` can't reach them). `context-stroke` is the
    // stroke of the edge using the marker, so the arrow follows its edge's
    // hovered and selected colors. Browsers without it drop the value and
    // fall back to React Flow's `--xy-edge-stroke` rule.
    color: "context-stroke"
  }
};

export type WorkflowProps<
  NodeType extends Node = Node,
  EdgeType extends Edge = Edge
> = ReactFlowProps<NodeType, EdgeType>;

/**
 * A React Flow canvas in the active Cyclone theme. Takes every `ReactFlow`
 * prop; edges default to rounded `smoothstep` paths that end in an arrow.
 * Put the workflow nodes, edges and controls inside, and give it (or its
 * parent) a height.
 */
const WorkflowRoot = <
  NodeType extends Node = Node,
  EdgeType extends Edge = Edge
>({
  className,
  defaultEdgeOptions,
  ...props
}: WorkflowProps<NodeType, EdgeType>) => {
  const nonce = useNonce();
  const themeName = useThemeName();

  if (!isWeb) {
    // React Flow draws browser elements, which would crash a native app.
    return <Text color="subtle">Workflows only show on the web.</Text>;
  }

  return (
    <>
      <ReactFlow<NodeType, EdgeType>
        // React Flow follows a `dark` / `light` class or `data-theme` above
        // it; Tamagui themes set neither.
        forceColorMode={themeName.startsWith("light") ? "light" : "dark"}
        {...props}
        className={
          className
            ? `${WORKFLOW_CLASS_NAME} ${className}`
            : WORKFLOW_CLASS_NAME
        }
        defaultEdgeOptions={{ ...DEFAULT_EDGE_OPTIONS, ...defaultEdgeOptions }}
      />
      <style
        nonce={nonce}
        href="cyclone-workflow-theme"
        precedence="cyclone-ui">
        {WORKFLOW_THEME_CSS}
      </style>
    </>
  );
};

export type WorkflowBackgroundProps = BackgroundProps;

/**
 * The canvas background: a dot grid by default, in the theme's `hairline`
 * color.
 */
const WorkflowBackground = (props: WorkflowBackgroundProps) => (
  <Background variant={BackgroundVariant.Dots} gap={20} size={1.5} {...props} />
);

export type WorkflowControlsProps = ControlProps;

/** React Flow's zoom, fit view and lock buttons, in the theme's colors. */
const WorkflowControls = (props: WorkflowControlsProps) => (
  <Controls {...props} />
);

export type WorkflowMiniMapProps<NodeType extends Node = Node> =
  MiniMapProps<NodeType>;

/** An overview of the whole workflow, in the theme's colors. */
const WorkflowMiniMap = <NodeType extends Node = Node>(
  props: WorkflowMiniMapProps<NodeType>
) => <MiniMap<NodeType> {...props} />;

export const Workflow = withStaticProperties(WorkflowRoot, {
  Background: WorkflowBackground,
  Controls: WorkflowControls,
  MiniMap: WorkflowMiniMap,
  Panel
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`Workflow.Background` is undefined on the server).
 */
export {
  WorkflowBackground,
  WorkflowControls,
  WorkflowMiniMap,
  Panel as WorkflowPanel,
  ReactFlowProvider as WorkflowProvider
};

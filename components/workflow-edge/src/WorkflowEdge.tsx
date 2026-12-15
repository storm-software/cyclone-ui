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

import { BodyText } from "@cyclone-ui/body-text";
import { View } from "@tamagui/core";
import type { Edge, EdgeProps, Node, Position } from "@xyflow/react";
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  getSmoothStepPath,
  getStraightPath,
  useEdgesStore,
  useNodesStore,
  useOptionsStore,
  useShallow
} from "@xyflow/react";
import type { ReactElement, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";

/** One of React Flow's built-in edge path algorithms. */
export type WorkflowEdgePathType =
  "bezier" | "smoothstep" | "step" | "straight";

export interface WorkflowEdgePathOptions {
  type: WorkflowEdgePathType;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  sourcePosition: Position;
  targetPosition: Position;
}

/**
 * An edge's SVG path, label position and label offset, as
 * `[path, labelX, labelY, offsetX, offsetY]`, for one of React Flow's
 * built-in path algorithms.
 */
export const getWorkflowEdgePath = ({
  type,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition
}: WorkflowEdgePathOptions) => {
  switch (type) {
    case "smoothstep":
    case "step":
      return getSmoothStepPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
        ...(type === "step" && { borderRadius: 0 })
      });
    case "straight":
      return getStraightPath({ sourceX, sourceY, targetX, targetY });
    case "bezier":
      return getBezierPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition
      });
  }
};

// The `zIndex` React Flow gives an edge, as `getElevatedEdgeZIndex` in
// `@xyflow/system` computes it: with `elevateEdgesOnSelect`, a selected edge
// and the edges of a selected node are lifted (by 1000, or the node's own
// `zIndex`), as are the edges of nodes inside a group. A lifted edge draws
// above the labels' layer, so its label goes one higher.
const useEdgeZIndex = (id: string, source: string, target: string) => {
  const [elevateOnSelect, zIndexMode] = useOptionsStore(
    useShallow(state => [state.elevateEdgesOnSelect, state.zIndexMode] as const)
  );
  const edge = useEdgesStore(
    useShallow(state => {
      const item = state.edgeLookup.get(id);

      return [item?.zIndex ?? 0, Boolean(item?.selected)] as const;
    })
  );
  const nodesZIndex = useNodesStore(state => {
    const getNodeZIndex = (nodeId: string) => {
      const node = state.nodeLookup.get(nodeId);

      return node && (node.parentId || (elevateOnSelect && node.selected))
        ? node.internals.z
        : 0;
    };

    return Math.max(getNodeZIndex(source), getNodeZIndex(target));
  });
  const [zIndex, selected] = edge;
  if (zIndexMode === "manual") {
    return zIndex;
  }

  return (elevateOnSelect && selected ? zIndex + 1000 : zIndex) + nodesZIndex;
};

// Matches `WORKFLOW_EDGE_HOVERED_ATTRIBUTE` in `@cyclone-ui/workflow`, whose
// canvas shows an edge with it as hovered.
const EDGE_HOVERED_ATTRIBUTE = "data-workflow-edge-hovered";

// Whether the pointer is over the edge or its label, and whether the edge has
// focus. React Flow renders the edge's `.react-flow__edge` element around the
// edge component, which finds it from an empty `<g>` (`anchorRef`).
const useEdgeInteraction = () => {
  const anchorRef = useRef<SVGGElement>(null);
  const [edgeHovered, setEdgeHovered] = useState(false);
  const [labelHovered, setLabelHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const edge = anchorRef.current?.closest(".react-flow__edge");
    if (!edge) {
      return;
    }

    const listeners: [string, () => void][] = [
      ["pointerenter", () => setEdgeHovered(true)],
      ["pointerleave", () => setEdgeHovered(false)],
      ["focus", () => setFocused(true)],
      ["blur", () => setFocused(false)]
    ];
    for (const [type, listener] of listeners) {
      edge.addEventListener(type, listener);
    }

    return () => {
      for (const [type, listener] of listeners) {
        edge.removeEventListener(type, listener);
      }
    };
  }, []);

  // The label sits outside the edge's SVG, so hovering it marks the edge for
  // the canvas to show its line hovered too.
  useEffect(() => {
    anchorRef.current
      ?.closest(".react-flow__edge")
      ?.toggleAttribute(EDGE_HOVERED_ATTRIBUTE, labelHovered);
  }, [labelHovered]);

  return {
    anchorRef,
    hovered: edgeHovered || labelHovered,
    focused,
    setLabelHovered
  };
};

// Centers content on an edge's label point, above the edge however React Flow
// lifts it. React Flow ignores drags and pans that start on `nodrag` /
// `nopan`.
const EdgeLabel = ({
  id,
  source,
  target,
  x,
  y,
  children,
  onHoverChange
}: {
  id: string;
  source: string;
  target: string;
  x: number;
  y: number;
  children: ReactNode;
  onHoverChange?: (hovered: boolean) => void;
}) => {
  const edgeZIndex = useEdgeZIndex(id, source, target);

  return (
    <EdgeLabelRenderer>
      <View
        className="nodrag nopan"
        position="absolute"
        pointerEvents="auto"
        onMouseEnter={() => onHoverChange?.(true)}
        onMouseLeave={() => onHoverChange?.(false)}
        style={{
          transform: `translate(-50%, -50%) translate(${x}px, ${y}px)`,
          zIndex: edgeZIndex > 0 ? edgeZIndex + 1 : undefined
        }}>
        {children}
      </View>
    </EdgeLabelRenderer>
  );
};

export type WorkflowButtonEdgeProps = EdgeProps & {
  /** The button at the edge's midpoint, such as a `Button` that removes it. */
  children?: ReactNode;
  /**
   * Called when the pointer moves onto or off the edge or its button, such as
   * to restyle the edge and its button together.
   */
  onHoverChange?: (hovered: boolean) => void;
};

/**
 * A bezier edge with a button (or any content) at its midpoint. Wrap it in a
 * custom edge component that passes the edge's props and the button.
 */
export const WorkflowButtonEdge = ({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  markerEnd,
  markerStart,
  interactionWidth,
  children,
  onHoverChange
}: WorkflowButtonEdgeProps) => {
  const { anchorRef, hovered, setLabelHovered } = useEdgeInteraction();
  const onHoverChangeRef = useRef(onHoverChange);
  onHoverChangeRef.current = onHoverChange;

  useEffect(() => {
    onHoverChangeRef.current?.(hovered);
  }, [hovered]);
  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition
  });

  return (
    <>
      <BaseEdge
        path={path}
        style={style}
        markerEnd={markerEnd}
        markerStart={markerStart}
        interactionWidth={interactionWidth}
      />
      <g ref={anchorRef} />
      <EdgeLabel
        id={id}
        source={source}
        target={target}
        x={labelX}
        y={labelY}
        onHoverChange={setLabelHovered}>
        {children}
      </EdgeLabel>
    </>
  );
};

export type WorkflowDataEdge<NodeType extends Node = Node> = Edge<{
  /**
   * The key of the source node's `data` to show on the edge. With no key,
   * the edge shows no label.
   */
  key?: keyof NodeType["data"];
  /**
   * The path algorithm.
   *
   * @defaultValue "bezier"
   */
  path?: WorkflowEdgePathType;
}>;

// A value from a node's data as label text.
const formatValue = (value: unknown) =>
  typeof value === "string" || typeof value === "number"
    ? String(value)
    : typeof value === "object" && value !== null
      ? JSON.stringify(value)
      : "";

/**
 * An edge that shows a value from its source node's `data`, named by the
 * edge's `data.key`, and follows it as the node changes. Register it as an
 * edge type, such as `edgeTypes={{ data: WorkflowDataEdge }}`.
 */
export const WorkflowDataEdge = ({
  id,
  data,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  markerEnd,
  markerStart,
  interactionWidth,
  selected
}: EdgeProps<WorkflowDataEdge>) => {
  const { anchorRef, hovered, focused, setLabelHovered } = useEdgeInteraction();
  // The label's surface follows the edge: `-hovered` under the pointer and
  // `-active` while the edge is selected or focused.
  const state = selected || focused ? "active" : hovered ? "hovered" : null;
  const key = data?.key;
  const value = useNodesStore(state =>
    key ? state.nodeLookup.get(source)?.data[key] : undefined
  );
  const [path, labelX, labelY] = getWorkflowEdgePath({
    type: data?.path ?? "bezier",
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition
  });

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        style={style}
        markerEnd={markerEnd}
        markerStart={markerStart}
        interactionWidth={interactionWidth}
      />
      <g ref={anchorRef} />
      {key ? (
        <EdgeLabel
          id={id}
          source={source}
          target={target}
          x={labelX}
          y={labelY}
          onHoverChange={setLabelHovered}>
          <View
            paddingHorizontal="lg"
            paddingVertical="xs"
            borderRadius="sm"
            borderWidth={1}
            borderColor={state ? `hairline-${state}` : "hairline"}
            backgroundColor={state ? `elevated-${state}` : "elevated"}
            transition="200ms">
            {/* The code font's own weight and leading don't suit a label. */}
            <BodyText
              render="span"
              fontFamily="code"
              fontSize="xxs"
              lineHeight={1.6}
              fontWeight="normal"
              color={state === "active" ? "emphasis-active" : "emphasis"}>
              {formatValue(value)}
            </BodyText>
          </View>
        </EdgeLabel>
      ) : null}
    </>
  );
};

interface AnimateMotionProps {
  path: string;
  dur: string;
  keyTimes: string;
  keyPoints: string;
  repeatCount: number | "indefinite";
  calcMode: "linear";
}

// The edge's state as a token suffix: `-active` or none.
type EdgeStateSuffix = "" | "-active";

const SHAPE_TRANSITION = { transition: "fill 200ms, stroke 200ms" };

const WORKFLOW_EDGE_SHAPES = {
  circle: (motion: AnimateMotionProps, state: EdgeStateSuffix) => (
    <circle r="4" fill={`var(--primary${state})`} style={SHAPE_TRANSITION}>
      <animateMotion {...motion} />
    </circle>
  ),
  package: (motion: AnimateMotionProps, state: EdgeStateSuffix) => (
    <g
      fill={`var(--elevated${state})`}
      stroke={`var(--primary${state})`}
      strokeWidth="1.5"
      strokeLinejoin="round"
      transform="translate(-10, -10)"
      style={SHAPE_TRANSITION}>
      <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" />
      <path d="M12 22V12" />
      <path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7" />
      <path d="m7.5 4.27 9 5.15" />
      <animateMotion {...motion} />
    </g>
  )
} satisfies Record<
  string,
  (motion: AnimateMotionProps, state: EdgeStateSuffix) => ReactElement
>;

/** A shape `WorkflowAnimatedSvgEdge` moves along its path. */
export type WorkflowEdgeShape = keyof typeof WORKFLOW_EDGE_SHAPES;

/**
 * Which way the shape moves: from the source to the target (`forward`), the
 * other way (`reverse`), or there and back.
 */
export type WorkflowEdgeDirection =
  "forward" | "reverse" | "alternate" | "alternate-reverse";

export type WorkflowAnimatedSvgEdge = Edge<{
  /**
   * Seconds the shape takes to move from one end to the other.
   *
   * @defaultValue 2
   */
  duration?: number;
  /** @defaultValue "forward" */
  direction?: WorkflowEdgeDirection;
  /** @defaultValue "bezier" */
  path?: WorkflowEdgePathType;
  /**
   * How many times the shape runs, or `"indefinite"`.
   *
   * @defaultValue "indefinite"
   */
  repeat?: number | "indefinite";
  /**
   * The shape: a `primary` dot or a package.
   *
   * @defaultValue "circle"
   */
  shape?: WorkflowEdgeShape;
}>;

const KEY_POINTS: Record<WorkflowEdgeDirection, [string, string]> = {
  forward: ["0;1", "0;1"],
  reverse: ["0;1", "1;0"],
  alternate: ["0;0.5;1", "0;1;0"],
  "alternate-reverse": ["0;0.5;1", "1;0;1"]
};

/**
 * An edge with a shape that moves along it, such as data flowing between
 * steps while a workflow runs. Register it as an edge type, such as
 * `edgeTypes={{ animatedSvg: WorkflowAnimatedSvgEdge }}`.
 */
export const WorkflowAnimatedSvgEdge = ({
  id,
  data,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  markerEnd,
  markerStart,
  interactionWidth,
  selected
}: EdgeProps<WorkflowAnimatedSvgEdge>) => {
  const { anchorRef, focused } = useEdgeInteraction();
  // The shape, an icon on the edge, takes `-active` while the edge is selected
  // or focused (not on hover).
  const state = selected || focused ? "-active" : ("" as const);
  const {
    duration = 2,
    direction = "forward",
    path: type = "bezier",
    repeat = "indefinite",
    shape = "circle"
  } = data ?? {};
  const [path] = getWorkflowEdgePath({
    type,
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition
  });
  const [keyTimes, keyPoints] = KEY_POINTS[direction];

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        style={style}
        markerEnd={markerEnd}
        markerStart={markerStart}
        interactionWidth={interactionWidth}
      />
      <g ref={anchorRef} />
      {WORKFLOW_EDGE_SHAPES[shape](
        {
          path,
          // A round trip takes twice as long, so the shape keeps its speed.
          dur: `${direction.startsWith("alternate") ? duration * 2 : duration}s`,
          keyTimes,
          keyPoints,
          repeatCount: repeat,
          // The default `paced` mode ignores `keyPoints`.
          calcMode: "linear"
        },
        state
      )}
    </>
  );
};

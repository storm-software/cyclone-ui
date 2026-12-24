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
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import { styled, View } from "@tamagui/core";
import type {
  NodeChange,
  OnNodesChange,
  PanelPosition,
  XYPosition
} from "@xyflow/react";
import {
  Panel,
  useNodes,
  useReactFlow,
  useReactFlowStoreApi,
  useViewportStore,
  ViewportPortal
} from "@xyflow/react";
import { useEffect, useState } from "react";

// Small code-font lines for the tools' readouts. The `code` font's own
// leading is tight, so `lineHeight` is set as a multiple of the font size (as
// RunLog does), and its weight is reset.
const DevToolsText = styled(BodyText, {
  name: "WorkflowDevToolsText",
  render: "span",
  fontFamily: "code",
  fontSize: "xxs",
  lineHeight: 1.6,
  fontWeight: "normal",
  color: "subtle",
  whiteSpace: "pre-wrap"
});

const DevToolsSurface = styled(View, {
  name: "WorkflowDevToolsSurface",
  padding: "lg",
  borderRadius: "md",
  borderWidth: 1,
  borderColor: "border",
  backgroundColor: "elevated",
  boxShadow: "color-shadow-resting-raised" as any
});

/** The viewport's pan offset and zoom, as text. */
export const WorkflowViewportLogger = () => {
  const viewport = useViewportStore(
    ({ transform: [x, y, zoom] }) =>
      `x: ${x.toFixed(2)}, y: ${y.toFixed(2)}, zoom: ${zoom.toFixed(2)}`
  );

  return <DevToolsText>{viewport}</DevToolsText>;
};

const describeChange = (change: NodeChange) => {
  if (change.type === "add") {
    return JSON.stringify(change.item, null, 2);
  }
  if (change.type === "dimensions") {
    return `dimensions: ${change.dimensions?.width} × ${change.dimensions?.height}`;
  }
  if (change.type === "position" && change.position) {
    return `position: ${change.position.x.toFixed(1)}, ${change.position.y.toFixed(1)}`;
  }
  if (change.type === "select") {
    return change.selected ? "select" : "unselect";
  }

  return change.type;
};

export interface WorkflowChangeLoggerProps {
  /**
   * How many of the latest node changes to keep.
   *
   * @defaultValue 20
   */
  limit?: number;
}

/**
 * The latest node changes (adds, moves, resizes, selections and removals),
 * newest first. It wraps the canvas's `onNodesChange`, so the app still
 * receives every change.
 */
export const WorkflowChangeLogger = ({
  limit = 20
}: WorkflowChangeLoggerProps) => {
  const [changes, setChanges] = useState<NodeChange[]>([]);
  const store = useReactFlowStoreApi();

  useEffect(() => {
    const { optionsStore } = store;
    let original = optionsStore.getState().onNodesChange;
    const logged: OnNodesChange = changeset => {
      const next = changeset.toArray();
      setChanges(previous => [...next.reverse(), ...previous].slice(0, limit));
      original?.(changeset);
    };

    optionsStore.setState({ onNodesChange: logged });
    // React Flow writes a new `onNodesChange` prop into the store; wrap that
    // one instead.
    const unsubscribe = optionsStore.subscribe(state => {
      if (state.onNodesChange !== logged) {
        original = state.onNodesChange;
        optionsStore.setState({ onNodesChange: logged });
      }
    });

    return () => {
      unsubscribe();
      optionsStore.setState({ onNodesChange: original });
    };
  }, [limit, store]);

  if (changes.length === 0) {
    return <DevToolsText>No changes triggered</DevToolsText>;
  }

  return (
    <View gap="xl">
      {changes.map((change, index) => (
        // The log has no ids; the newest change is first.
        // eslint-disable-next-line react/no-array-index-key
        <View key={index}>
          <DevToolsText>
            node id: {"id" in change ? change.id : "-"}
          </DevToolsText>
          <DevToolsText>{describeChange(change)}</DevToolsText>
        </View>
      ))}
    </View>
  );
};

interface NodeInfoProps {
  id: string;
  type: string;
  selected: boolean;
  position: XYPosition;
  absolute: XYPosition;
  width: number;
  height: number;
  data: object;
}

const NodeInfo = ({
  id,
  type,
  selected,
  position,
  absolute,
  width,
  height,
  data
}: NodeInfoProps) => (
  <View
    position="absolute"
    width={width * 2}
    paddingTop="lg"
    style={{
      transform: `translate(${absolute.x}px, ${absolute.y + height}px)`
    }}>
    <DevToolsText>id: {id}</DevToolsText>
    <DevToolsText>type: {type}</DevToolsText>
    <DevToolsText>
      selected: {selected ? "Selected" : "Not selected"}
    </DevToolsText>
    <DevToolsText>
      position: {position.x.toFixed(1)}, {position.y.toFixed(1)}
    </DevToolsText>
    <DevToolsText>
      dimensions: {width} × {height}
    </DevToolsText>
    <DevToolsText>data: {JSON.stringify(data, null, 2)}</DevToolsText>
  </View>
);

/** Each node's id, type, selection, position, size and data, under it. */
export const WorkflowNodeInspector = () => {
  const { getInternalNode } = useReactFlow();
  const nodes = useNodes();

  return (
    <ViewportPortal>
      {nodes.map(node => {
        const internal = getInternalNode(node.id);
        const width = node.measured?.width ?? 0;
        const height = node.measured?.height ?? 0;
        if (!internal || !width || !height) {
          return null;
        }

        return (
          <NodeInfo
            key={node.id}
            id={node.id}
            type={node.type ?? "default"}
            selected={Boolean(node.selected)}
            position={node.position}
            absolute={internal.internals.positionAbsolute}
            width={width}
            height={height}
            data={node.data}
          />
        );
      })}
    </ViewportPortal>
  );
};

const TOOLS = [
  { value: "node-inspector", label: "Node Inspector" },
  { value: "change-logger", label: "Change Logger" },
  { value: "viewport-logger", label: "Viewport Logger" }
] as const;

export interface WorkflowDevToolsProps {
  /**
   * Where the tool toggles sit on the canvas.
   *
   * @defaultValue "top-left"
   */
  position?: PanelPosition;
}

/**
 * Debugging tools for a workflow canvas, each turned on with a toggle: the
 * node inspector (`WorkflowNodeInspector`), the change logger
 * (`WorkflowChangeLogger`, bottom right) and the viewport logger
 * (`WorkflowViewportLogger`, bottom left).
 */
export const WorkflowDevTools = ({
  position = "top-left"
}: WorkflowDevToolsProps) => {
  const [active, setActive] = useState<string[]>([]);

  return (
    <>
      {/* The panel's 15px margins. The toggles scroll on narrow canvases. */}
      <Panel position={position} style={{ maxWidth: "calc(100% - 30px)" }}>
        <DevToolsSurface padding="md" style={{ overflowX: "auto" }}>
          <ToggleGroup
            aria-label="Developer tools"
            size="sm"
            multiple={true}
            value={active}
            onValueChange={next => setActive((next as string[] | null) ?? [])}>
            {TOOLS.map(tool => (
              <ToggleGroup.Item key={tool.value} value={tool.value}>
                {tool.label}
              </ToggleGroup.Item>
            ))}
          </ToggleGroup>
        </DevToolsSurface>
      </Panel>
      {active.includes("change-logger") ? (
        <Panel
          position="bottom-right"
          style={{ maxHeight: "50%", marginTop: 80 }}>
          <DevToolsSurface maxHeight="100%" overflow="scroll" padding="2xl">
            <WorkflowChangeLogger />
          </DevToolsSurface>
        </Panel>
      ) : null}
      {active.includes("node-inspector") ? <WorkflowNodeInspector /> : null}
      {active.includes("viewport-logger") ? (
        <Panel position="bottom-left">
          <WorkflowViewportLogger />
        </Panel>
      ) : null}
    </>
  );
};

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
import type { GetProps } from "@tamagui/core";
import { View, withStaticProperties } from "@tamagui/core";
import type { HandleProps } from "@xyflow/react";
import { Handle, Position, useNodeConnections } from "@xyflow/react";
import type { ComponentProps, ReactNode } from "react";
import { useState } from "react";

export type WorkflowHandleProps = ComponentProps<typeof Handle>;

/**
 * A node's connection point: a 10px dot on the node's edge with a `hairline`
 * border, filled in the theme's `hairline` variants: `-hovered` (and 15px)
 * under the pointer, `-active` while an edge uses the handle and `-inactive`
 * otherwise. Takes every React Flow `Handle` prop.
 */
const WorkflowHandleRoot = ({
  style,
  onPointerOver,
  onPointerOut,
  ...props
}: WorkflowHandleProps) => {
  const [hovered, setHovered] = useState(false);
  const connected =
    useNodeConnections({
      handleType: props.type,
      handleId: props.id ?? undefined
    }).length > 0;
  const state = hovered ? "-hovered" : connected ? "" : "-inactive";

  return (
    <Handle
      {...props}
      // Only the dot itself, not children such as a `WorkflowHandle.Button`.
      onPointerOver={event => {
        setHovered(event.target === event.currentTarget);
        onPointerOver?.(event);
      }}
      onPointerOut={event => {
        setHovered(false);
        onPointerOut?.(event);
      }}
      // Grows in size rather than `scale`, which would scale the children too.
      // React Flow's `translate(±50%, ±50%)` keeps it centered on the edge.
      style={{
        width: hovered ? 15 : 10,
        height: hovered ? 15 : 10,
        borderWidth: 1,
        backgroundColor: `var(--subtle${state})`,
        borderColor: "var(--hairline)",
        transition: "background-color 200ms, width 200ms, height 200ms",
        ...style
      }}
    />
  );
};

const LABEL_DIRECTIONS = {
  [Position.Top]: "column",
  [Position.Right]: "row-reverse",
  [Position.Bottom]: "column-reverse",
  [Position.Left]: "row"
} as const;

export type WorkflowLabeledHandleProps = HandleProps &
  Omit<GetProps<typeof View>, "id" | "position"> & {
    /** The label beside the handle, such as a field's name. */
    title: string;
    /** Props of the handle itself. */
    handleProps?: Omit<WorkflowHandleProps, keyof HandleProps>;
  };

/**
 * A handle with a label beside it, inside the node: the label follows the
 * handle on the node's `position` edge, such as a column of a database
 * schema node.
 */
const WorkflowLabeledHandle = ({
  title,
  position,
  type,
  id,
  isConnectable,
  isConnectableStart,
  isConnectableEnd,
  isValidConnection,
  onConnect,
  handleProps,
  ...props
}: WorkflowLabeledHandleProps) => (
  <View
    position="relative"
    alignItems="center"
    flexDirection={LABEL_DIRECTIONS[position]}
    {...props}>
    <WorkflowHandleRoot
      {...handleProps}
      position={position}
      type={type}
      id={id}
      isConnectable={isConnectable}
      isConnectableStart={isConnectableStart}
      isConnectableEnd={isConnectableEnd}
      isValidConnection={isValidConnection}
      onConnect={onConnect}
    />
    <BodyText
      render="span"
      size="xxs"
      color="ink"
      // `${WORKFLOW_NODE_TEXT_CLASS_NAME}-ink` from `@cyclone-ui/workflow-node`:
      // inside a `WorkflowNode`, the label takes `ink-active` while it is active.
      className="cyclone-workflow-node-text-ink"
      paddingHorizontal="2xl">
      {title}
    </BodyText>
  </View>
);

export type WorkflowButtonHandleProps = WorkflowHandleProps & {
  /**
   * Show the button at the end of a short line out of the handle.
   *
   * @defaultValue true
   */
  showButton?: boolean;
  /** The button, such as a `Button` that adds the next node. */
  children?: ReactNode;
};

// The line and button run out of the handle, away from the node.
const BUTTON_LAYOUTS = {
  [Position.Top]: {
    bottom: "100%",
    left: "50%",
    x: "-50%",
    flexDirection: "column-reverse"
  },
  [Position.Right]: {
    left: "100%",
    top: "50%",
    y: "-50%",
    flexDirection: "row"
  },
  [Position.Bottom]: {
    top: "100%",
    left: "50%",
    x: "-50%",
    flexDirection: "column"
  },
  [Position.Left]: {
    right: "100%",
    top: "50%",
    y: "-50%",
    flexDirection: "row-reverse"
  }
} as const;

/**
 * A handle with a button at the end of a short line out of it, such as a
 * "+" that adds the next node. Dragging or pressing the button doesn't drag
 * the node or pan the canvas.
 */
const WorkflowButtonHandle = ({
  showButton = true,
  position = Position.Bottom,
  children,
  ...props
}: WorkflowButtonHandleProps) => {
  const vertical = position === Position.Top || position === Position.Bottom;

  return (
    <WorkflowHandleRoot position={position} {...props}>
      {showButton ? (
        <View
          position="absolute"
          alignItems="center"
          pointerEvents="none"
          {...BUTTON_LAYOUTS[position]}>
          <View
            backgroundColor="hairline"
            width={vertical ? 1 : 32}
            height={vertical ? 32 : 1}
          />
          <View className="nodrag nopan" pointerEvents="auto">
            {children}
          </View>
        </View>
      ) : null}
    </WorkflowHandleRoot>
  );
};

export const WorkflowHandle = withStaticProperties(WorkflowHandleRoot, {
  Labeled: WorkflowLabeledHandle,
  Button: WorkflowButtonHandle
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`WorkflowHandle.Labeled` is undefined on the server).
 */
export { WorkflowButtonHandle, WorkflowLabeledHandle };

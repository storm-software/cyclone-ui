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
import { useNonce } from "@cyclone-ui/helpers/nonce";
import type {
  WorkflowNodeBodyContentProps,
  WorkflowNodeProps
} from "@cyclone-ui/workflow-node";
import {
  WORKFLOW_NODE_TEXT_CLASS_NAME,
  WorkflowNode
} from "@cyclone-ui/workflow-node";
import type { GetProps, TamaguiElement } from "@tamagui/core";
import { styled, View, withStaticProperties } from "@tamagui/core";
import { Handle, Position, useNodeId, useReactFlow } from "@xyflow/react";
import { forwardRef } from "react";

/**
 * A database table as a node: a `WorkflowDatabaseSchemaNode.Header` with the
 * table's name over a `WorkflowDatabaseSchemaNode.Body` of rows, one per
 * column. Put `WorkflowLabeledHandle`s in the rows' cells to connect columns,
 * such as a foreign key to the key it references.
 */
const WorkflowDatabaseSchemaNodeRoot = forwardRef<
  TamaguiElement,
  WorkflowNodeProps
>((props, forwardedRef) => (
  <WorkflowNode
    ref={forwardedRef}
    width="auto"
    minWidth={220}
    padding={0}
    // Below the body, so its square corners clear the node's rounded ones.
    paddingBottom="2xl"
    gap={0}
    {...props}
  />
));

WorkflowDatabaseSchemaNodeRoot.displayName = "WorkflowDatabaseSchemaNode";

const WorkflowDatabaseSchemaNodeHeaderFrame = styled(View, {
  name: "WorkflowDatabaseSchemaNodeHeader",
  render: "header",
  flexDirection: "row",
  alignItems: "center",
  gap: "xl",
  paddingHorizontal: "3xl",
  paddingVertical: "2xl"
});

export type WorkflowDatabaseSchemaNodeHeaderProps = GetProps<
  typeof WorkflowDatabaseSchemaNodeHeaderFrame
>;

/** The table's name. Text is set as a `WorkflowNode.Header.Heading`. */
const WorkflowDatabaseSchemaNodeHeader = forwardRef<
  TamaguiElement,
  WorkflowDatabaseSchemaNodeHeaderProps
>(({ children, ...props }, forwardedRef) => (
  <WorkflowDatabaseSchemaNodeHeaderFrame ref={forwardedRef} {...props}>
    {typeof children === "string" ? (
      <WorkflowNode.Header.Heading
        fontFamily="code"
        fontSize="xs"
        lineHeight={1.6}
        fontWeight="medium">
        {children}
      </WorkflowNode.Header.Heading>
    ) : (
      children
    )}
  </WorkflowDatabaseSchemaNodeHeaderFrame>
));

WorkflowDatabaseSchemaNodeHeader.displayName =
  "WorkflowDatabaseSchemaNode.Header";

export type WorkflowDatabaseSchemaNodeBodyProps = WorkflowNodeBodyContentProps;

/**
 * The table's columns, one `WorkflowDatabaseSchemaNode.Row` each: a
 * `WorkflowNode.Body.Content` in a `WorkflowNode.Body` as wide as the node
 * (`horizontalMargin={0}`), so the rows' handles sit on the node's edges.
 */
const WorkflowDatabaseSchemaNodeBody = forwardRef<
  TamaguiElement,
  WorkflowDatabaseSchemaNodeBodyProps
>((props, forwardedRef) => (
  <WorkflowNode.Body horizontalMargin={0} paddingVertical="lg">
    <WorkflowNode.Body.Content
      ref={forwardedRef}
      role="table"
      gap={0}
      {...props}
    />
  </WorkflowNode.Body>
));

WorkflowDatabaseSchemaNodeBody.displayName = "WorkflowDatabaseSchemaNode.Body";

/** A column: its name and type, in `WorkflowDatabaseSchemaNode.Cell`s. */
const WorkflowDatabaseSchemaNodeRow = styled(View, {
  name: "WorkflowDatabaseSchemaNodeRow",
  role: "row",
  position: "relative",
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "4xl",
  paddingVertical: "md",
  // A step above the body's own hovered and active surfaces.
  backgroundColor: "transparent hover:floating-hovered"
});

export type WorkflowDatabaseSchemaNodeRowProps = GetProps<
  typeof WorkflowDatabaseSchemaNodeRow
>;

const WorkflowDatabaseSchemaNodeCellFrame = styled(View, {
  name: "WorkflowDatabaseSchemaNodeCell",
  role: "cell",
  flexDirection: "row",
  alignItems: "center"
});

export type WorkflowDatabaseSchemaNodeCellProps = GetProps<
  typeof WorkflowDatabaseSchemaNodeCellFrame
>;

/**
 * A cell of a row. Text is set in the code font; a cell that holds a
 * `WorkflowLabeledHandle` sits on the node's edge, so its handle does too.
 */
const WorkflowDatabaseSchemaNodeCell = forwardRef<
  TamaguiElement,
  WorkflowDatabaseSchemaNodeCellProps
>(({ children, ...props }, forwardedRef) => (
  <WorkflowDatabaseSchemaNodeCellFrame ref={forwardedRef} {...props}>
    {typeof children === "string" ? (
      // The code font's own weight and leading don't suit a column.
      <BodyText
        render="span"
        fontFamily="code"
        fontSize="xxs"
        lineHeight={1.6}
        fontWeight="normal"
        color="subtle"
        // Takes `subtle-active` while the node is active.
        className={`${WORKFLOW_NODE_TEXT_CLASS_NAME}-subtle`}
        paddingHorizontal="2xl">
        {children}
      </BodyText>
    ) : (
      children
    )}
  </WorkflowDatabaseSchemaNodeCellFrame>
));

WorkflowDatabaseSchemaNodeCell.displayName = "WorkflowDatabaseSchemaNode.Cell";

export const WorkflowDatabaseSchemaNode = withStaticProperties(
  WorkflowDatabaseSchemaNodeRoot,
  {
    Header: WorkflowDatabaseSchemaNodeHeader,
    Body: WorkflowDatabaseSchemaNodeBody,
    Row: WorkflowDatabaseSchemaNodeRow,
    Cell: WorkflowDatabaseSchemaNodeCell
  }
);

const PLACEHOLDER_CLASS_NAME = "cyclone-workflow-placeholder-node";

// The placeholder's text takes `subtle-active` while pressed, focused or
// selected (not on hover).
const PLACEHOLDER_CSS = `
.${PLACEHOLDER_CLASS_NAME}-text {
  transition: color 200ms;
}
.${PLACEHOLDER_CLASS_NAME}:is(:active, :focus-visible) .${PLACEHOLDER_CLASS_NAME}-text,
.react-flow__node:is(.selected, :focus) .${PLACEHOLDER_CLASS_NAME}-text {
  color: var(--subtle-active);
}
`;

const WorkflowPlaceholderNodeFrame = styled(View, {
  name: "WorkflowPlaceholderNode",
  className: PLACEHOLDER_CLASS_NAME,
  render: "button",
  width: 160,
  alignItems: "center",
  justifyContent: "center",
  padding: "2xl",
  borderRadius: "card",
  borderWidth: 1,
  borderStyle: "dashed",
  borderColor: "hairline hover:subtle",
  backgroundColor: "transparent hover:surface",
  boxShadow: "none focus-visible:ring-offset",
  outline: "focus-visible:none",
  cursor: "pointer",
  transition: "200ms"
});

export type WorkflowPlaceholderNodeProps = Omit<
  GetProps<typeof WorkflowPlaceholderNodeFrame>,
  "onPress"
> & {
  /**
   * Called when the placeholder is pressed, in place of the default: turning
   * it into a `default` node labeled "Node" and stopping the animation of the
   * edges into it.
   */
  onPress?: (nodeId: string) => void;
};

/**
 * A dashed stand-in for a node that doesn't exist yet, such as the next step
 * of a workflow. Pressing it turns it into a node (see `onPress`).
 */
export const WorkflowPlaceholderNode = forwardRef<
  TamaguiElement,
  WorkflowPlaceholderNodeProps
>(({ children, onPress, ...props }, forwardedRef) => {
  const nonce = useNonce();
  const id = useNodeId();
  const { setNodes, setEdges } = useReactFlow();

  const handlePress = () => {
    if (!id) {
      return;
    }
    if (onPress) {
      onPress(id);
      return;
    }

    setEdges(edges =>
      edges.map(edge =>
        edge.target === id ? { ...edge, animated: false } : edge
      )
    );
    setNodes(nodes =>
      nodes.map(node =>
        node.id === id
          ? { ...node, type: "default", data: { ...node.data, label: "Node" } }
          : node
      )
    );
  };

  return (
    <WorkflowPlaceholderNodeFrame
      ref={forwardedRef}
      // Not a form's submit button. `type` is missing from View's props.
      {...({ type: "button" } as object)}
      onPress={handlePress}
      {...props}>
      {typeof children === "string" ? (
        <BodyText
          render="span"
          size="xs"
          color="subtle"
          className={`${PLACEHOLDER_CLASS_NAME}-text`}>
          {children}
        </BodyText>
      ) : (
        children
      )}
      <style
        nonce={nonce}
        href={PLACEHOLDER_CLASS_NAME}
        precedence="cyclone-ui">
        {PLACEHOLDER_CSS}
      </style>
      <Handle
        type="target"
        position={Position.Top}
        isConnectable={false}
        style={{ visibility: "hidden" }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        isConnectable={false}
        style={{ visibility: "hidden" }}
      />
    </WorkflowPlaceholderNodeFrame>
  );
});

WorkflowPlaceholderNode.displayName = "WorkflowPlaceholderNode";

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`WorkflowDatabaseSchemaNode.Row` is undefined on the server).
 */
export {
  WorkflowDatabaseSchemaNodeBody,
  WorkflowDatabaseSchemaNodeCell,
  WorkflowDatabaseSchemaNodeHeader,
  WorkflowDatabaseSchemaNodeRow
};

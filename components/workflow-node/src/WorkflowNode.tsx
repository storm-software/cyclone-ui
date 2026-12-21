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
import { Button } from "@cyclone-ui/button";
import { ContextMenu } from "@cyclone-ui/context-menu";
import { EyebrowText } from "@cyclone-ui/eyebrow-text";
import { HeadingExtraSmallText } from "@cyclone-ui/heading-text";
import { useNonce } from "@cyclone-ui/helpers/nonce";
import { DotsVertical, Loading } from "@cyclone-ui/icons";
import type { GetProps, SpaceTokens, TamaguiElement } from "@tamagui/core";
import { styled, Text, View, withStaticProperties } from "@tamagui/core";
import { useGetThemedIcon } from "@tamagui/helpers-tamagui";
import type { NodeToolbarProps } from "@xyflow/react";
import { NodeToolbar } from "@xyflow/react";
import type { CSSProperties, ReactNode } from "react";
import {
  Children,
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  use,
  useState
} from "react";

/** The class name of a `WorkflowNode`'s frame. */
export const WORKFLOW_NODE_CLASS_NAME = "cyclone-workflow-node";

// The node's horizontal padding as a CSS length, for a `WorkflowNode.Body`
// with a `horizontalMargin` to measure from the node's sides.
const NODE_PADDING_X = "--cyclone-workflow-node-padding-x";

type SpaceValue = SpaceTokens | number;

// A space token or pixels as a CSS length. Of a responsive value such as
// `"3xl max-sm:xl"`, the base value.
const toLength = (value: SpaceValue) =>
  typeof value === "number"
    ? `${value}px`
    : `var(--t-space-${String(value).split(" ")[0]})`;

const SURFACE_CLASS_NAME = `${WORKFLOW_NODE_CLASS_NAME}-surface`;

// A pressed control inside the node, such as the actions button or a handle,
// doesn't press the node.
const PRESSED_CONTROL =
  ":is(button, a, input, textarea, select, [role=button], .nodrag, .react-flow__handle):active";

/**
 * The class name prefix of a surface inside a node. With its color as the
 * suffix (`${WORKFLOW_NODE_PART_CLASS_NAME}-elevated`, `-floating` or
 * `-surface`), a surface follows the node's state like the node's own: the
 * color's `-hovered` and `-active` variants, with `hairline-hovered` and
 * `hairline-active` borders. `-tab` marks the kind tab.
 */
export const WORKFLOW_NODE_PART_CLASS_NAME = `${WORKFLOW_NODE_CLASS_NAME}-part`;

/**
 * The class name prefix of text or an icon inside a node. With its color as
 * the suffix (`${WORKFLOW_NODE_TEXT_CLASS_NAME}-ink`, `-subtle`, `-emphasis`
 * or `-primary`), it takes the color's `-active` variant while the node is
 * selected, focused or pressed (not on hover).
 */
export const WORKFLOW_NODE_TEXT_CLASS_NAME = `${WORKFLOW_NODE_CLASS_NAME}-text`;

const NODE_HOVERED = `.${WORKFLOW_NODE_CLASS_NAME}:hover`;
const NODE_ACTIVE = [
  `.react-flow__node:is(.selected, :focus) .${WORKFLOW_NODE_CLASS_NAME}`,
  `.${WORKFLOW_NODE_CLASS_NAME}:active:not(:has(${PRESSED_CONTROL}))`
];

// `part` inside a node in any of the `states`.
const within = (states: readonly string[], part: string) =>
  states.map(state => `${state} ${part}`).join(",\n");

// The tab's tint of its theme's `primary` (or a state of it) on the canvas.
const tabBackground = (primary: string) =>
  `color-mix(in oklab, var(--${primary}) 20%, var(--canvas))`;

// A part's resting colors come from its props; these rules override them in
// the hovered and active states.
const PART_CSS = [
  ...(["elevated", "floating", "surface"] as const).map(color => {
    const part = `.${WORKFLOW_NODE_PART_CLASS_NAME}-${color}`;

    return `
${part} {
  transition: background-color 200ms, border-color 200ms;
}
${within([NODE_HOVERED], part)} {
  background-color: var(--${color}-hovered);
  border-color: var(--hairline-hovered);
}
${within(NODE_ACTIVE, part)} {
  background-color: var(--${color}-active);
  border-color: var(--hairline-active);
}`;
  }),
  ...(["ink", "subtle", "emphasis", "primary"] as const).map(color => {
    const text = `.${WORKFLOW_NODE_TEXT_CLASS_NAME}-${color}`;

    return `
${text} {
  transition: color 200ms;
}
${within(NODE_ACTIVE, text)} {
  color: var(--${color}-active);
}`;
  }),
  `
.${WORKFLOW_NODE_PART_CLASS_NAME}-tab {
  background: ${tabBackground("primary")};
  transition: background-color 200ms;
}
${within([NODE_HOVERED], `.${WORKFLOW_NODE_PART_CLASS_NAME}-tab`)} {
  background: ${tabBackground("primary-hovered")};
}
${within(NODE_ACTIVE, `.${WORKFLOW_NODE_PART_CLASS_NAME}-tab`)} {
  background: ${tabBackground("primary-active")};
}`
].join("");

// React Flow wraps each node in `.react-flow__node`, which takes focus and the
// `selected` class when the node is clicked. The surface takes the `-hovered`
// colors under the pointer, and the `-active` colors while the node is
// selected, focused or pressed.
const WORKFLOW_NODE_CSS = `
.${SURFACE_CLASS_NAME} {
  background-color: var(--surface);
  border-color: var(--hairline);
  transition: background-color 200ms, border-color 200ms, box-shadow 200ms;
}
.${WORKFLOW_NODE_CLASS_NAME}:hover > .${SURFACE_CLASS_NAME} {
  background-color: var(--surface-hovered);
  border-color: var(--hairline-hovered);
}
.react-flow__node:is(.selected, :focus) .${WORKFLOW_NODE_CLASS_NAME} > .${SURFACE_CLASS_NAME},
.${WORKFLOW_NODE_CLASS_NAME}:active:not(:has(${PRESSED_CONTROL})) > .${SURFACE_CLASS_NAME} {
  background-color: var(--surface-active);
  border-color: var(--hairline-active);
}
.react-flow__node.selected .${WORKFLOW_NODE_CLASS_NAME} > .${SURFACE_CLASS_NAME} {
  box-shadow: var(--t-shadow-lg);
}
${PART_CSS}
.react-flow__node:focus-visible {
  outline: none;
}
.react-flow__node:focus-visible .${WORKFLOW_NODE_CLASS_NAME} > .${SURFACE_CLASS_NAME} {
  box-shadow: var(--ring-offset);
}
@keyframes cyclone-workflow-node-spin {
  from { transform: translate(-50%, -50%) rotate(0deg); }
  to { transform: translate(-50%, -50%) rotate(360deg); }
}
.${WORKFLOW_NODE_CLASS_NAME}-spinner {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 150%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: conic-gradient(from 0deg, var(--primary), transparent 300deg);
  animation: cyclone-workflow-node-spin 2s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .${WORKFLOW_NODE_CLASS_NAME}-spinner {
    animation-duration: 8s;
  }
}
`;

/**
 * A node's run state, drawn as a ring around it: a spinning `info` arc (or a
 * spinner over the node) while `loading`, and a `success` or `danger`
 * ring once it has run.
 */
export type WorkflowNodeStatus = "initial" | "loading" | "success" | "error";

/** How a `loading` node shows its state: a spinning ring or a spinner over it. */
export type WorkflowNodeStatusVariant = "border" | "overlay";

const WorkflowNodeFrame = styled(View, {
  name: "WorkflowNode",
  className: WORKFLOW_NODE_CLASS_NAME,
  // Positioned and a stacking context, so the surface layer below fills the
  // frame and the tab and status ring can paint behind it.
  position: "relative",
  zIndex: 0,
  width: 320,
  gap: "3xl",
  padding: "3xl"
});

// The card's fill and border, a layer under the content so the tab and the
// status ring can tuck behind it. Its colors and their transition live in
// `WORKFLOW_NODE_CSS`: a Tamagui `transition` would set them inline, where
// the hover, selected and pressed rules can't reach them.
const WorkflowNodeSurface = styled(View, {
  name: "WorkflowNodeSurface",
  className: SURFACE_CLASS_NAME,
  position: "absolute",
  inset: 0,
  zIndex: -1,
  pointerEvents: "none",
  borderWidth: 1,
  borderRadius: "card"
});

const WorkflowNodeRing = styled(View, {
  name: "WorkflowNodeRing",
  position: "absolute",
  inset: -2,
  zIndex: -2,
  pointerEvents: "none",
  overflow: "hidden"
});

// The card's radius plus the ring's width.
const RING_STYLE = { borderRadius: "calc(var(--t-radius-card) + 2px)" };

const WorkflowNodeOverlay = styled(View, {
  name: "WorkflowNodeOverlay",
  position: "absolute",
  inset: 0,
  zIndex: 10,
  alignItems: "center",
  justifyContent: "center",
  borderRadius: "card"
});

const OVERLAY_STYLE = {
  background: "color-mix(in oklab, var(--canvas) 50%, transparent)",
  backdropFilter: "blur(2px)"
};

// A View can't carry `color` in v3, so a Text passes it to an icon's
// `currentColor`.
const IconFrame = styled(Text, {
  name: "WorkflowNodeIcon",
  render: "span",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0
});

const StatusRing = ({
  status,
  variant
}: {
  status?: WorkflowNodeStatus;
  variant: WorkflowNodeStatusVariant;
}) => {
  const getThemedIcon = useGetThemedIcon({ size: 24, color: "currentColor" });

  if (status === "success" || status === "error") {
    return (
      <WorkflowNodeRing
        theme={status === "success" ? "success" : "danger"}
        backgroundColor="primary"
        style={RING_STYLE}
      />
    );
  }
  if (status !== "loading") {
    return null;
  }
  if (variant === "overlay") {
    return (
      <WorkflowNodeOverlay theme="info" style={OVERLAY_STYLE}>
        <IconFrame color="primary">{getThemedIcon(<Loading />)}</IconFrame>
      </WorkflowNodeOverlay>
    );
  }

  return (
    <WorkflowNodeRing theme="info" style={RING_STYLE}>
      <div className={`${WORKFLOW_NODE_CLASS_NAME}-spinner`} />
    </WorkflowNodeRing>
  );
};

// A `size` in `styled()` re-applies the size's bold weight, so set it here.
const WorkflowNodeDescription = styled(BodyText, {
  name: "WorkflowNodeDescription",
  size: "xs",
  fontWeight: "normal",
  color: "ink",
  className: `${WORKFLOW_NODE_TEXT_CLASS_NAME}-ink`
});

export type WorkflowNodeProps = GetProps<typeof WorkflowNodeFrame> & {
  /** What the node does, under its header. */
  description?: ReactNode;
  /**
   * The node's run state, drawn as a ring around it (see
   * `WorkflowNodeStatus`).
   *
   * @defaultValue "initial"
   */
  status?: WorkflowNodeStatus;
  /**
   * How a `loading` node shows its state.
   *
   * @defaultValue "border"
   */
  statusVariant?: WorkflowNodeStatusVariant;
};

/**
 * A workflow node: a card for React Flow's custom nodes. Compose it from a
 * `WorkflowNode.Tag` (the tab on its top edge), a `WorkflowNode.Header`, a
 * `WorkflowNode.Body`, `WorkflowNode.Chip`s and a `WorkflowNode.Footer`;
 * the `description` follows the header. Put the node's `WorkflowHandle`s
 * inside it.
 */
const WorkflowNodeRoot = forwardRef<TamaguiElement, WorkflowNodeProps>(
  (
    {
      children,
      description,
      status = "initial",
      statusVariant = "border",
      style,
      ...props
    },
    forwardedRef
  ) => {
    const nonce = useNonce();
    const paddingX = (props.paddingHorizontal ??
      props.padding ??
      "3xl") as SpaceValue;
    // For a `WorkflowNode.Body` with a `horizontalMargin`.
    const paddingStyle = {
      [NODE_PADDING_X]: toLength(paddingX)
    } as CSSProperties;
    let items = Children.toArray(children);
    if (description !== undefined && description !== null) {
      // After the header, wherever it is among the children.
      const header = items.findLastIndex(
        item => isValidElement(item) && item.type === WorkflowNodeHeader
      );
      items = items.toSpliced(
        header + 1,
        0,
        typeof description === "string" ? (
          <WorkflowNodeDescription key="description">
            {description}
          </WorkflowNodeDescription>
        ) : (
          <View key="description">{description}</View>
        )
      );
    }

    return (
      <WorkflowNodeFrame
        ref={forwardedRef}
        aria-busy={status === "loading" || undefined}
        {...props}
        style={{ ...paddingStyle, ...(style as CSSProperties) }}>
        <WorkflowNodeSurface />
        <StatusRing status={status} variant={statusVariant} />
        {items}
        <style
          nonce={nonce}
          href="cyclone-workflow-node"
          precedence="cyclone-ui">
          {WORKFLOW_NODE_CSS}
        </style>
      </WorkflowNodeFrame>
    );
  }
);

WorkflowNodeRoot.displayName = "WorkflowNode";

const WorkflowNodeTagFrame = styled(View, {
  name: "WorkflowNodeTag",
  position: "absolute",
  // Reaches under the card's rounded top corners, so the card's corner
  // curves over the tab.
  bottom: "100%",
  left: 0,
  marginBottom: -12,
  zIndex: -3,
  flexDirection: "row",
  alignItems: "center",
  gap: "xl",
  paddingHorizontal: "2xl",
  paddingTop: "md",
  paddingBottom: 14,
  borderTopLeftRadius: "lg",
  borderTopRightRadius: "lg",
  pointerEvents: "none",
  className: `${WORKFLOW_NODE_PART_CLASS_NAME}-tab`
});

export type WorkflowNodeTagProps = GetProps<typeof WorkflowNodeTagFrame> & {
  /** An icon before the label. */
  icon?: ReactNode;
};

/**
 * The tab on the node's top edge that names its kind, such as "LLM" or
 * "Output", in the `primary` color of its `theme`.
 */
const WorkflowNodeTag = forwardRef<TamaguiElement, WorkflowNodeTagProps>(
  ({ icon, children, ...props }, forwardedRef) => {
    const getThemedIcon = useGetThemedIcon({ size: 14, color: "currentColor" });

    return (
      // The stylesheet draws its tint of `primary`, which Tamagui would read
      // as tokens in a `color-mix()` `backgroundColor`.
      <WorkflowNodeTagFrame ref={forwardedRef} {...props}>
        {icon ? (
          <IconFrame
            color="primary"
            className={`${WORKFLOW_NODE_TEXT_CLASS_NAME}-primary`}
            aria-hidden={true}>
            {getThemedIcon(icon)}
          </IconFrame>
        ) : null}
        {typeof children === "string" ? (
          <BodyText
            size="xxs"
            fontWeight="medium"
            color="primary"
            className={`${WORKFLOW_NODE_TEXT_CLASS_NAME}-primary`}>
            {children}
          </BodyText>
        ) : (
          children
        )}
      </WorkflowNodeTagFrame>
    );
  }
);

WorkflowNodeTag.displayName = "WorkflowNode.Tag";

const WorkflowNodeHeaderFrame = styled(View, {
  name: "WorkflowNodeHeader",
  render: "header",
  flexDirection: "row",
  alignItems: "center",
  gap: "2xl",
  minHeight: 24
});

/**
 * The node's top row: a `WorkflowNode.Header.Icon`, a
 * `WorkflowNode.Header.Heading`, then an optional `WorkflowNode.Header.Tag`
 * and `WorkflowNode.Header.Actions` at the end.
 */
const WorkflowNodeHeaderImpl = forwardRef<
  TamaguiElement,
  GetProps<typeof WorkflowNodeHeaderFrame>
>((props, forwardedRef) => (
  <WorkflowNodeHeaderFrame ref={forwardedRef} {...props} />
));

WorkflowNodeHeaderImpl.displayName = "WorkflowNode.Header";

export type WorkflowNodeHeaderProps = GetProps<typeof WorkflowNodeHeaderFrame>;

/** A 20px icon before the heading, such as the provider's logo. */
const WorkflowNodeHeaderIcon = forwardRef<
  TamaguiElement,
  GetProps<typeof IconFrame>
>(({ children, ...props }, forwardedRef) => {
  const getThemedIcon = useGetThemedIcon({ size: 20, color: "currentColor" });

  return (
    <IconFrame
      ref={forwardedRef}
      aria-hidden={true}
      color="primary"
      className={`${WORKFLOW_NODE_TEXT_CLASS_NAME}-primary`}
      width={20}
      height={20}
      {...props}>
      {getThemedIcon(children)}
    </IconFrame>
  );
});

WorkflowNodeHeaderIcon.displayName = "WorkflowNode.Header.Icon";

/** The node's name. Not selectable, so dragging the node never selects it. */
const WorkflowNodeHeaderHeading = styled(HeadingExtraSmallText, {
  name: "WorkflowNodeHeaderHeading",
  color: "primary",
  className: `${WORKFLOW_NODE_TEXT_CLASS_NAME}-primary`,
  flex: 1,
  minWidth: 0,
  userSelect: "none"
});

export type WorkflowNodeHeaderHeadingProps = GetProps<
  typeof WorkflowNodeHeaderHeading
>;

const WorkflowNodeHeaderTagFrame = styled(View, {
  name: "WorkflowNodeHeaderTag",
  flexShrink: 0,
  flexDirection: "row",
  alignItems: "center",
  paddingHorizontal: "xl",
  paddingVertical: "xs",
  borderRadius: "tag",
  borderWidth: 1,
  borderColor: "hairline",
  backgroundColor: "surface",
  className: `${WORKFLOW_NODE_PART_CLASS_NAME}-surface`
});

export type WorkflowNodeHeaderTagProps = GetProps<
  typeof WorkflowNodeHeaderTagFrame
>;

/**
 * A small tag at the end of the header, before the actions, such as a
 * version or a "Beta" label: a bordered `surface` chip.
 */
const WorkflowNodeHeaderTag = forwardRef<
  TamaguiElement,
  WorkflowNodeHeaderTagProps
>(({ children, ...props }, forwardedRef) => (
  <WorkflowNodeHeaderTagFrame ref={forwardedRef} {...props}>
    {typeof children === "string" || typeof children === "number" ? (
      <BodyText
        render="span"
        size="xxs"
        fontFamily="display"
        fontWeight="medium"
        color="ink"
        className={`${WORKFLOW_NODE_TEXT_CLASS_NAME}-ink`}>
        {children}
      </BodyText>
    ) : (
      children
    )}
  </WorkflowNodeHeaderTagFrame>
));

WorkflowNodeHeaderTag.displayName = "WorkflowNode.Header.Tag";

/** An item of a node's actions menu. */
export interface WorkflowNodeAction {
  /** The value passed to `onAction`. */
  value: string;
  label: string;
  icon?: ReactNode;
  /** A theme for the item, such as `danger` for a destructive action. */
  theme?: string;
  disabled?: boolean;
}

export interface WorkflowNodeHeaderActionsProps {
  /** The menu's items. Nothing renders when there are none. */
  actions: readonly WorkflowNodeAction[];
  /** Called with the chosen item's `value`. */
  onAction?: (value: string) => void;
  /**
   * The menu button's accessible label.
   *
   * @defaultValue "Node actions"
   */
  label?: string;
}

/**
 * The vertical dots button at the end of the header, which opens a menu of
 * the node's `actions`. Pressing it doesn't drag or pan.
 */
const WorkflowNodeHeaderActions = ({
  actions,
  onAction,
  label = "Node actions"
}: WorkflowNodeHeaderActionsProps) => {
  const [open, setOpen] = useState(false);
  if (actions.length === 0) {
    return null;
  }

  return (
    <ContextMenu
      open={open}
      onOpenChange={setOpen}
      placement="bottom-end"
      onValueChange={(value: any) => {
        setOpen(false);
        onAction?.(value);
      }}>
      <ContextMenu.Trigger asChild={true}>
        <Button
          // React Flow ignores drags and pans that start on these classes.
          className="nodrag nopan"
          theme="base"
          variant="ghost"
          ghostOpacity={0.4}
          circular={true}
          tight={true}
          color="subtle"
          size="2xl"
          padding="md"
          marginVertical={-4}
          marginRight={-4}
          aria-label={label}>
          <Button.Icon>
            <DotsVertical size="xl" animated={false} />
          </Button.Icon>
        </Button>
      </ContextMenu.Trigger>
      <ContextMenu.Content>
        {actions.map(action => (
          <ContextMenu.Item
            key={action.value}
            aria-label={action.label}
            value={action.value}
            disabled={action.disabled}
            theme={action.theme as any}>
            {action.icon && (
              <ContextMenu.Item.Icon display="flex" alignItems="center">
                {isValidElement<{ color?: string }>(action.icon)
                  ? cloneElement(action.icon, {
                      color: action.icon.props.color ?? "currentColor"
                    })
                  : action.icon}
              </ContextMenu.Item.Icon>
            )}
            <ContextMenu.Item.Label>{action.label}</ContextMenu.Item.Label>
          </ContextMenu.Item>
        ))}
      </ContextMenu.Content>
    </ContextMenu>
  );
};

WorkflowNodeHeaderActions.displayName = "WorkflowNode.Header.Actions";

const WorkflowNodeHeader = withStaticProperties(WorkflowNodeHeaderImpl, {
  Icon: WorkflowNodeHeaderIcon,
  Heading: WorkflowNodeHeaderHeading,
  Tag: WorkflowNodeHeaderTag,
  Actions: WorkflowNodeHeaderActions
});

const WorkflowNodeBodyFrame = styled(View, {
  name: "WorkflowNodeBody",
  gap: "xl",
  padding: "2xl",
  borderRadius: "lg",
  backgroundColor: "elevated",
  borderWidth: 1,
  borderColor: "hairline",
  className: `${WORKFLOW_NODE_PART_CLASS_NAME}-elevated`
});

export type WorkflowNodeBodyProps = GetProps<typeof WorkflowNodeBodyFrame> & {
  /**
   * The space between the body and the node's sides, as a space token or
   * pixels. `0` makes the body span the node's full width, with no side
   * padding, side borders or rounded corners, such as for a list whose rows
   * reach the node's edges.
   *
   * @defaultValue the node's horizontal padding
   */
  horizontalMargin?: SpaceValue;
};

const WorkflowNodeBodyImpl = forwardRef<TamaguiElement, WorkflowNodeBodyProps>(
  ({ horizontalMargin, style, ...props }, forwardedRef) => {
    if (horizontalMargin === undefined) {
      return (
        <WorkflowNodeBodyFrame ref={forwardedRef} style={style} {...props} />
      );
    }

    // Measured from the node's sides: the margin less the node's padding.
    const margin = `calc(${toLength(horizontalMargin)} - var(${NODE_PADDING_X}, 0px))`;

    return (
      <WorkflowNodeBodyFrame
        ref={forwardedRef}
        {...(horizontalMargin === 0 && {
          paddingHorizontal: 0,
        })}
        {...props}
        style={{
          marginLeft: margin,
          marginRight: margin,
          ...(style as CSSProperties)
        }}
      />
    );
  }
);

WorkflowNodeBodyImpl.displayName = "WorkflowNode.Body";

const WorkflowNodeBodyHeaderFrame = styled(View, {
  name: "WorkflowNodeBodyHeader",
  alignSelf: "flex-start",
  flexDirection: "row",
  alignItems: "center",
  gap: "lg",
  paddingHorizontal: "xl",
  paddingVertical: "lg",
  borderRadius: "md",
  borderWidth: 1,
  borderColor: "hairline",
  backgroundColor: "floating",
  className: `${WORKFLOW_NODE_PART_CLASS_NAME}-floating`
});

export type WorkflowNodeBodyHeaderProps = GetProps<
  typeof WorkflowNodeBodyHeaderFrame
>;

/** The label of the body's content, such as "Prompt", in small capitals. */
const WorkflowNodeBodyHeader = forwardRef<
  TamaguiElement,
  WorkflowNodeBodyHeaderProps
>(({ children, ...props }, forwardedRef) => (
  <WorkflowNodeBodyHeaderFrame ref={forwardedRef} {...props}>
    {typeof children === "string" ? (
      <EyebrowText
        render="span"
        color="emphasis"
        className={`${WORKFLOW_NODE_TEXT_CLASS_NAME}-emphasis`}
        size="xxxs"
        fontWeight="semibold">
        {children}
      </EyebrowText>
    ) : (
      children
    )}
  </WorkflowNodeBodyHeaderFrame>
));

WorkflowNodeBodyHeader.displayName = "WorkflowNode.Body.Header";

const WorkflowNodeBodyContentFrame = styled(View, {
  name: "WorkflowNodeBodyContent",
  gap: "lg"
});

export type WorkflowNodeBodyContentProps = GetProps<
  typeof WorkflowNodeBodyContentFrame
>;

/** The body's content, such as a prompt. Text is set in the `subtle` color. */
const WorkflowNodeBodyContent = forwardRef<
  TamaguiElement,
  WorkflowNodeBodyContentProps
>(({ children, ...props }, forwardedRef) => (
  <WorkflowNodeBodyContentFrame ref={forwardedRef} {...props}>
    {typeof children === "string" ? (
      <BodyText
        size="xs"
        color="subtle"
        className={`${WORKFLOW_NODE_TEXT_CLASS_NAME}-subtle`}>
        {children}
      </BodyText>
    ) : (
      children
    )}
  </WorkflowNodeBodyContentFrame>
));

WorkflowNodeBodyContent.displayName = "WorkflowNode.Body.Content";

/**
 * An inset panel for the node's main setting, such as its prompt: a
 * `WorkflowNode.Body.Header` label over a `WorkflowNode.Body.Content`.
 */
const WorkflowNodeBody = withStaticProperties(WorkflowNodeBodyImpl, {
  Header: WorkflowNodeBodyHeader,
  Content: WorkflowNodeBodyContent
});

const WorkflowNodeChipFrame = styled(View, {
  name: "WorkflowNodeChip",
  alignSelf: "flex-start",
  flexDirection: "row",
  alignItems: "center",
  gap: "xl",
  paddingHorizontal: "xl",
  paddingVertical: "lg",
  borderRadius: "lg",
  borderWidth: 1,
  borderColor: "hairline",
  backgroundColor: "elevated",
  className: `${WORKFLOW_NODE_PART_CLASS_NAME}-elevated`
});

export type WorkflowNodeChipProps = GetProps<typeof WorkflowNodeChipFrame> & {
  /** An icon before the label. */
  icon?: ReactNode;
};

/** A setting's value as a chip, such as the model an LLM node runs. */
const WorkflowNodeChip = forwardRef<TamaguiElement, WorkflowNodeChipProps>(
  ({ icon, children, ...props }, forwardedRef) => {
    const getThemedIcon = useGetThemedIcon({ size: 16, color: "currentColor" });

    return (
      <WorkflowNodeChipFrame ref={forwardedRef} {...props}>
        {icon ? (
          <IconFrame
            color="ink"
            className={`${WORKFLOW_NODE_TEXT_CLASS_NAME}-ink`}
            aria-hidden={true}>
            {getThemedIcon(icon)}
          </IconFrame>
        ) : null}
        {typeof children === "string" ? (
          <BodyText
            size="xs"
            color="emphasis"
            className={`${WORKFLOW_NODE_TEXT_CLASS_NAME}-emphasis`}
            numberOfLines={1}>
            {children}
          </BodyText>
        ) : (
          children
        )}
      </WorkflowNodeChipFrame>
    );
  }
);

WorkflowNodeChip.displayName = "WorkflowNode.Chip";

const WorkflowNodeFooterFrame = styled(View, {
  name: "WorkflowNodeFooter",
  render: "footer",
  flexDirection: "row",
  flexWrap: "wrap",
  alignItems: "center",
  columnGap: "4xl",
  rowGap: "lg"
});

export type WorkflowNodeFooterProps = GetProps<typeof WorkflowNodeFooterFrame>;

export type WorkflowNodeFooterItemProps = GetProps<typeof View> & {
  /** An icon before the value. */
  icon?: ReactNode;
};

/** A run statistic in the footer, such as a token count or a duration. */
const WorkflowNodeFooterItem = forwardRef<
  TamaguiElement,
  WorkflowNodeFooterItemProps
>(({ icon, children, ...props }, forwardedRef) => {
  const getThemedIcon = useGetThemedIcon({ size: 14, color: "currentColor" });

  return (
    <View
      ref={forwardedRef}
      flexDirection="row"
      alignItems="center"
      gap="lg"
      {...props}>
      {icon ? (
        <IconFrame
          color="subtle"
          className={`${WORKFLOW_NODE_TEXT_CLASS_NAME}-subtle`}
          aria-hidden={true}>
          {getThemedIcon(icon)}
        </IconFrame>
      ) : null}
      {typeof children === "string" || typeof children === "number" ? (
        <BodyText
          size="xs"
          color="subtle"
          className={`${WORKFLOW_NODE_TEXT_CLASS_NAME}-subtle`}>
          {children}
        </BodyText>
      ) : (
        children
      )}
    </View>
  );
});

WorkflowNodeFooterItem.displayName = "WorkflowNode.Footer.Item";

/** The node's last row, of `WorkflowNode.Footer.Item`s such as run stats. */
const WorkflowNodeFooter = withStaticProperties(WorkflowNodeFooterFrame, {
  Item: WorkflowNodeFooterItem
});

/** Where a `WorkflowNode.Appendix` sits, outside the node. */
export type WorkflowNodeAppendixPosition = "top" | "bottom" | "left" | "right";

const WorkflowNodeAppendixFrame = styled(View, {
  name: "WorkflowNodeAppendix",
  position: "absolute",
  width: "100%",
  alignItems: "center",
  padding: "lg",
  borderRadius: "md",
  borderWidth: 1,
  borderColor: "hairline",
  backgroundColor: "surface",

  variants: {
    side: {
      top: { bottom: "100%", left: 0, marginBottom: "lg" },
      bottom: { top: "100%", left: 0, marginTop: "lg" },
      left: { top: 0, right: "100%", marginRight: "lg" },
      right: { top: 0, left: "100%", marginLeft: "lg" }
    }
  } as const,
  defaultVariants: {
    side: "top"
  }
});

export type WorkflowNodeAppendixProps = Omit<
  GetProps<typeof WorkflowNodeAppendixFrame>,
  "side" | "position"
> & {
  /**
   * The side of the node it sits on.
   *
   * @defaultValue "top"
   */
  position?: WorkflowNodeAppendixPosition;
};

/**
 * A card attached to one side of the node, outside it, for extra details
 * such as a run's output. It is as wide as the node.
 */
const WorkflowNodeAppendix = forwardRef<
  TamaguiElement,
  WorkflowNodeAppendixProps
>(({ position = "top", ...props }, forwardedRef) => (
  <WorkflowNodeAppendixFrame ref={forwardedRef} side={position} {...props} />
));

WorkflowNodeAppendix.displayName = "WorkflowNode.Appendix";

export const WorkflowNode = withStaticProperties(WorkflowNodeRoot, {
  Tag: WorkflowNodeTag,
  Header: WorkflowNodeHeader,
  Body: WorkflowNodeBody,
  Chip: WorkflowNodeChip,
  Footer: WorkflowNodeFooter,
  Appendix: WorkflowNodeAppendix
});

interface WorkflowNodeTooltipState {
  visible: boolean;
  setVisible: (visible: boolean) => void;
}

const WorkflowNodeTooltipContext =
  createContext<WorkflowNodeTooltipState | null>(null);

const useWorkflowNodeTooltip = (part: string) => {
  const state = use(WorkflowNodeTooltipContext);
  if (!state) {
    throw new Error(`${part} must be used within WorkflowNodeTooltip`);
  }

  return state;
};

/**
 * A tooltip for a node, which stays the same size as the canvas zooms. Wrap
 * the node in a `WorkflowNodeTooltip.Trigger` and put a
 * `WorkflowNodeTooltip.Content` beside it.
 */
const WorkflowNodeTooltipRoot = ({ children }: { children?: ReactNode }) => {
  const [visible, setVisible] = useState(false);

  return (
    <WorkflowNodeTooltipContext value={{ visible, setVisible }}>
      {children}
    </WorkflowNodeTooltipContext>
  );
};

export type WorkflowNodeTooltipTriggerProps = GetProps<typeof View>;

/** Shows the tooltip while the pointer is over it or focus is inside it. */
const WorkflowNodeTooltipTrigger = forwardRef<
  TamaguiElement,
  WorkflowNodeTooltipTriggerProps
>(({ onMouseEnter, onMouseLeave, onFocus, onBlur, ...props }, forwardedRef) => {
  const { setVisible } = useWorkflowNodeTooltip("WorkflowNodeTooltip.Trigger");

  return (
    <View
      ref={forwardedRef}
      onMouseEnter={event => {
        onMouseEnter?.(event);
        setVisible(true);
      }}
      onMouseLeave={event => {
        onMouseLeave?.(event);
        setVisible(false);
      }}
      onFocus={event => {
        onFocus?.(event);
        setVisible(true);
      }}
      onBlur={event => {
        onBlur?.(event);
        setVisible(false);
      }}
      {...props}
    />
  );
});

WorkflowNodeTooltipTrigger.displayName = "WorkflowNodeTooltip.Trigger";

export type WorkflowNodeTooltipContentProps = Omit<
  NodeToolbarProps,
  "isVisible"
>;

/**
 * The tooltip, beside the node on its `position` side (`top` by default).
 * Text is set in the body font.
 */
const WorkflowNodeTooltipContent = ({
  children,
  ...props
}: WorkflowNodeTooltipContentProps) => {
  const { visible } = useWorkflowNodeTooltip("WorkflowNodeTooltip.Content");

  return (
    <NodeToolbar isVisible={visible} {...props}>
      <View
        role="tooltip"
        paddingVertical="md"
        paddingHorizontal="lg"
        borderRadius="tooltip"
        borderWidth={1}
        borderColor="hairline"
        backgroundColor="surface">
        {typeof children === "string" ? (
          <BodyText size="xxs" color="emphasis">
            {children}
          </BodyText>
        ) : (
          children
        )}
      </View>
    </NodeToolbar>
  );
};

WorkflowNodeTooltipContent.displayName = "WorkflowNodeTooltip.Content";

export const WorkflowNodeTooltip = withStaticProperties(
  WorkflowNodeTooltipRoot,
  {
    Trigger: WorkflowNodeTooltipTrigger,
    Content: WorkflowNodeTooltipContent
  }
);

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`WorkflowNode.Header` is undefined on the server).
 */
export {
  WorkflowNodeAppendix,
  WorkflowNodeBody,
  WorkflowNodeBodyContent,
  WorkflowNodeBodyHeader,
  WorkflowNodeChip,
  WorkflowNodeFooter,
  WorkflowNodeFooterItem,
  WorkflowNodeHeader,
  WorkflowNodeHeaderActions,
  WorkflowNodeHeaderHeading,
  WorkflowNodeHeaderIcon,
  WorkflowNodeHeaderTag,
  WorkflowNodeTag,
  WorkflowNodeTooltipContent,
  WorkflowNodeTooltipTrigger
};

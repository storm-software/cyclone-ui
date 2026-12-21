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

import { HeadingExtraSmallText } from "@cyclone-ui/heading-text";
import { useNonce } from "@cyclone-ui/helpers/nonce";
import type {
  ColorTokens,
  GetProps,
  TamaguiElement,
  ThemeTokens
} from "@tamagui/core";
import {
  getVariable,
  styled,
  Text,
  useTheme,
  View,
  withStaticProperties
} from "@tamagui/core";
import { useGetThemedIcon } from "@tamagui/helpers-tamagui";
import type { PanelPosition } from "@xyflow/react";
import { Panel } from "@xyflow/react";
import type { CSSProperties, ReactNode } from "react";
import { createContext, forwardRef, use } from "react";

/** The class name of a `WorkflowGroupNode`'s frame. */
export const WORKFLOW_GROUP_NODE_CLASS_NAME = "cyclone-workflow-group-node";

const COLOR = "--cyclone-workflow-group-color";
const BASE_COLOR = `${COLOR}-base`;
const HOVERED_COLOR = `${COLOR}-hovered`;
const ACTIVE_COLOR = `${COLOR}-active`;

// A pressed control inside the group doesn't press the group.
const PRESSED_CONTROL =
  ":is(button, a, input, textarea, select, [role=button], .nodrag, .react-flow__handle):active";

// The border, tint and label take the group's color: its `-hovered` variant
// under the pointer, and its `-active` variant while the group is selected,
// focused or pressed. React Flow puts focus and the `selected` class on the
// `.react-flow__node` around the group.
const WORKFLOW_GROUP_NODE_CSS = `
.${WORKFLOW_GROUP_NODE_CLASS_NAME} {
  ${COLOR}: var(${BASE_COLOR});
  background: color-mix(in oklab, var(${COLOR}) 10%, transparent);
  border-color: var(${COLOR});
  transition: background-color 200ms, border-color 200ms;
}
.${WORKFLOW_GROUP_NODE_CLASS_NAME}:hover {
  ${COLOR}: var(${HOVERED_COLOR});
}
.react-flow__node:is(.selected, :focus) .${WORKFLOW_GROUP_NODE_CLASS_NAME},
.${WORKFLOW_GROUP_NODE_CLASS_NAME}:active:not(:has(${PRESSED_CONTROL})) {
  ${COLOR}: var(${ACTIVE_COLOR});
}
`;

/** Which of its theme's colors a group takes. */
export type WorkflowGroupNodeVariant = "primary" | "secondary";

/**
 * A group's color: a theme key or color token, such as a `data-*-emphasis`
 * data color, or any CSS color.
 */
export type WorkflowGroupNodeColor = ColorTokens | ThemeTokens | (string & {});

// A theme key or token as its CSS variable, so it follows theme changes;
// anything else as a CSS color.
const resolveColor = (
  color: WorkflowGroupNodeColor,
  theme: ReturnType<typeof useTheme>
) =>
  (theme[color as keyof typeof theme] as { variable?: string } | undefined)
    ?.variable ?? String(getVariable(color, "color"));

// A `color`'s `-hovered` or `-active` variant: its own theme key when it has
// one (as `secondary` does), otherwise the color moved toward `emphasis` (an
// eighth of the way when hovered, a quarter when active), which raises its
// contrast in light and dark mode alike.
const resolveStateColor = (
  color: WorkflowGroupNodeColor,
  accent: string,
  state: "hovered" | "active",
  theme: ReturnType<typeof useTheme>
) =>
  (
    theme[`${color}-${state}` as keyof typeof theme] as
      { variable?: string } | undefined
  )?.variable ??
  `color-mix(in oklab, ${accent} ${state === "hovered" ? 87.5 : 75}%, var(--emphasis))`;

// Black on a light color, white on a dark one (by OKLCH lightness).
const getContrastColor = (color: string) =>
  `oklch(from ${color} clamp(0, (0.565 - l) * 1000, 1) 0 0)`;

// The group's current color (a CSS variable), for its label.
const WorkflowGroupNodeColorContext = createContext<string | undefined>(
  undefined
);

const BORDER_WIDTH = 2;

// The label overlaps the group's border (it is the border's color), so the
// corner it shares with the group follows the group's outer radius. Clipping
// it to the inside of the border instead leaves an anti-aliased seam.
const OUTER_CORNERS: Partial<Record<PanelPosition, string>> = {
  "top-left": "borderTopLeftRadius",
  "top-right": "borderTopRightRadius",
  "bottom-left": "borderBottomLeftRadius",
  "bottom-right": "borderBottomRightRadius"
};

// The label's corners that face into the group are rounded.
const LABEL_CORNERS: Record<PanelPosition, readonly string[]> = {
  "top-left": ["borderBottomRightRadius"],
  "top-center": ["borderBottomLeftRadius", "borderBottomRightRadius"],
  "top-right": ["borderBottomLeftRadius"],
  "bottom-left": ["borderTopRightRadius"],
  "bottom-center": ["borderTopLeftRadius", "borderTopRightRadius"],
  "bottom-right": ["borderTopLeftRadius"],
  "center-left": ["borderTopRightRadius", "borderBottomRightRadius"],
  "center-right": ["borderTopLeftRadius", "borderBottomLeftRadius"]
};

// A View can't carry `color` in v3, so a Text passes it to the icon's
// `currentColor`.
const IconFrame = styled(Text, {
  name: "WorkflowGroupNodeIcon",
  render: "span",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0
});

export type WorkflowGroupNodeLabelProps = Omit<
  GetProps<typeof View>,
  "position" | "color"
> & {
  /**
   * The group's corner or edge the label sits in.
   *
   * @defaultValue "top-left"
   */
  position?: PanelPosition;
  /** A 16 px icon before the label. */
  icon?: ReactNode;
  /** The label's color, in place of the group's. */
  color?: WorkflowGroupNodeColor;
};

/**
 * A group's label, in a corner or along an edge of the group: the theme's
 * `secondary` color, or the group's `color`, with black or white text,
 * whichever reads on it.
 */
const WorkflowGroupNodeLabel = forwardRef<
  TamaguiElement,
  WorkflowGroupNodeLabelProps
>(
  (
    { children, icon, color, position = "top-left", style, ...props },
    forwardedRef
  ) => {
    const theme = useTheme();
    const groupColor = use(WorkflowGroupNodeColorContext);
    const accent = color ? resolveColor(color, theme) : groupColor;
    // A theme's `secondary` is light in some themes and dark in others.
    const contrast = { color: getContrastColor(accent ?? "var(--secondary)") };
    const getThemedIcon = useGetThemedIcon({ size: 16, color: "currentColor" });

    return (
      <View
        ref={forwardedRef}
        flexDirection="row"
        alignItems="center"
        gap="lg"
        paddingHorizontal="xl"
        paddingVertical="lg"
        {...Object.fromEntries(LABEL_CORNERS[position].map(key => [key, "md"]))}
        {...props}
        style={{
          ...(OUTER_CORNERS[position] && {
            [OUTER_CORNERS[position]]: "var(--t-radius-card)"
          }),
          background: accent ?? "var(--secondary)",
          transition: "background-color 200ms",
          ...(style as CSSProperties)
        }}>
        {icon ? (
          <IconFrame aria-hidden={true} style={contrast}>
            {getThemedIcon(icon)}
          </IconFrame>
        ) : null}
        {typeof children === "string" ? (
          <HeadingExtraSmallText style={contrast}>
            {children}
          </HeadingExtraSmallText>
        ) : (
          children
        )}
      </View>
    );
  }
);

WorkflowGroupNodeLabel.displayName = "WorkflowGroupNode.Label";

export type WorkflowGroupNodeProps = Omit<
  GetProps<typeof View>,
  "position" | "color"
> & {
  /** The group's name, in a corner (see `position`). */
  label?: ReactNode;
  /** A 16 px icon before the label. */
  icon?: ReactNode;
  /**
   * The group's corner or edge the label sits in.
   *
   * @defaultValue "top-left"
   */
  position?: PanelPosition;
  /**
   * Which of the theme's colors draws the border, background tint and label:
   * `primary` or `secondary`, and their `-active` variants while pressed.
   *
   * @defaultValue "secondary"
   */
  variant?: WorkflowGroupNodeVariant;
  /**
   * The border, background tint and label color in place of the `variant`'s,
   * such as a `data-*-emphasis` data color or any CSS color. The label's text
   * turns black or white, whichever reads on it.
   */
  color?: WorkflowGroupNodeColor;
};

/**
 * A group node, for a sub-flow: a tinted area with a border that fills the
 * node's size (set `width` and `height` on the node), with a `label` in a
 * corner. Its child nodes set `parentId` to the group's id. It takes its
 * `theme`'s `primary` or `secondary` color (see `variant`), or a `color`, and
 * their `-active` variants while pressed.
 */
const WorkflowGroupNodeRoot = forwardRef<
  TamaguiElement,
  WorkflowGroupNodeProps
>(
  (
    {
      label,
      icon,
      color,
      variant = "secondary",
      position = "top-left",
      children,
      className,
      style,
      ...props
    },
    forwardedRef
  ) => {
    const nonce = useNonce();
    const theme = useTheme();
    const accent = color ? resolveColor(color, theme) : `var(--${variant})`;
    const hovered = color
      ? resolveStateColor(color, accent, "hovered", theme)
      : `var(--${variant}-hovered)`;
    const active = color
      ? resolveStateColor(color, accent, "active", theme)
      : `var(--${variant}-active)`;

    return (
      <WorkflowGroupNodeColorContext value={`var(${COLOR})`}>
        <View
          ref={forwardedRef}
          // Positioned, so the label's panel sits in the frame's corner.
          position="relative"
          width="100%"
          height="100%"
          borderRadius="card"
          borderWidth={BORDER_WIDTH}
          {...props}
          className={
            className
              ? `${WORKFLOW_GROUP_NODE_CLASS_NAME} ${className}`
              : WORKFLOW_GROUP_NODE_CLASS_NAME
          }
          style={
            {
              // The stylesheet above draws the colors from these.
              [BASE_COLOR]: accent,
              [HOVERED_COLOR]: hovered,
              [ACTIVE_COLOR]: active,
              ...(style as CSSProperties)
            } as CSSProperties
          }>
          {label ? (
            <Panel
              position={position}
              // Over the border, flush with the group's outer edge.
              style={{ margin: -BORDER_WIDTH, padding: 0 }}>
              <WorkflowGroupNodeLabel position={position} icon={icon}>
                {label}
              </WorkflowGroupNodeLabel>
            </Panel>
          ) : null}
          {children}
          <style
            nonce={nonce}
            href="cyclone-workflow-group-node"
            precedence="cyclone-ui">
            {WORKFLOW_GROUP_NODE_CSS}
          </style>
        </View>
      </WorkflowGroupNodeColorContext>
    );
  }
);

WorkflowGroupNodeRoot.displayName = "WorkflowGroupNode";

export const WorkflowGroupNode = withStaticProperties(WorkflowGroupNodeRoot, {
  Label: WorkflowGroupNodeLabel
});

/**
 * Flat named export for React Server Components, which cannot dot into a
 * client module (`WorkflowGroupNode.Label` is undefined on the server).
 */
export { WorkflowGroupNodeLabel };

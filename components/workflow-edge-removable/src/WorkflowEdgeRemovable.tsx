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

import { Close } from "@cyclone-ui/icons";
import { WorkflowButtonEdge } from "@cyclone-ui/workflow-edge";
import type { ThemeParsed } from "@tamagui/core";
import { getConfig, useThemeName } from "@tamagui/core";
import type { EdgeProps } from "@xyflow/react";
import { useReactFlow } from "@xyflow/react";
import { useState } from "react";

// The button's full size in pixels; it rests at half of it.
const BUTTON_SIZE = 28;
const RESTING_SCALE = 0.5;
const TRANSITION =
  "transform 150ms ease-out, color 150ms, border-color 150ms, stroke 150ms";

// The `primary` color of the active color scheme's `danger` theme, which the
// button and edge turn while hovered. Edges draw in an SVG, where a `<Theme>`
// scope can't reach, so this reads the theme's value rather than its variable.
const useDangerColor = () => {
  const scheme = useThemeName().startsWith("light") ? "light" : "dark";
  const themes = getConfig().themes as Record<string, ThemeParsed | undefined>;

  return themes[`${scheme}_danger`]?.primary?.val as string | undefined;
};

export type WorkflowEdgeRemovableProps = EdgeProps & {
  /** The remove button's accessible label. Defaults to `"Remove connection"`. */
  removeLabel?: string;
};

/**
 * A bezier edge with a small X button at its midpoint that removes the edge.
 * The button grows to full size when the edge or the button is hovered (or the
 * button has focus), and the X, its circle and the edge line turn the theme's
 * danger color. Removal goes through React Flow, so `onEdgesChange` and
 * `onDelete` see it; edges with `deletable: false` show no button. Register it
 * as an edge type, such as `edgeTypes={{ removable: WorkflowEdgeRemovable }}`.
 */
export const WorkflowEdgeRemovable = ({
  removeLabel = "Remove connection",
  ...props
}: WorkflowEdgeRemovableProps) => {
  const { deleteElements } = useReactFlow();
  const danger = useDangerColor();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const active = hovered || focused;
  const deletable = props.deletable !== false;

  return (
    <WorkflowButtonEdge
      {...props}
      style={{
        ...props.style,
        transition: TRANSITION,
        ...(active && deletable && danger ? { stroke: danger } : null)
      }}
      onHoverChange={setHovered}>
      {deletable ? (
        <button
          type="button"
          aria-label={removeLabel}
          onClick={() => void deleteElements({ edges: [{ id: props.id }] })}
          onFocus={event => setFocused(event.currentTarget.matches(":focus-visible"))}
          onBlur={() => setFocused(false)}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: BUTTON_SIZE,
            height: BUTTON_SIZE,
            padding: 0,
            borderRadius: "50%",
            borderWidth: 1.5,
            borderStyle: "solid",
            borderColor: active && danger ? danger : "var(--hairline-hovered)",
            backgroundColor: "var(--canvas)",
            color: active && danger ? danger : "var(--ink)",
            cursor: "pointer",
            outline: "none",
            transform: `scale(${active ? 1 : RESTING_SCALE})`,
            transition: TRANSITION
          }}>
          <Close size={16} color="currentColor" animated={false} />
        </button>
      ) : null}
    </WorkflowButtonEdge>
  );
};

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

// Adapted from "Spin Cube" by Animshelf, a Digital Forge project (MIT).
// https://animshelf.dev/ui-blocks/loader-cube/

import { isWeb } from "@tamagui/core";
import type { IconProps } from "@tamagui/helpers-icon";
import { memo, useEffect, useId, useState } from "react";
import { AccessibilityInfo } from "react-native";
import { Defs, LinearGradient, Polygon, Stop, Svg } from "react-native-svg";
import { useIconColor } from "../use-icon-color";
import type { ThemedIconBodyProps } from "./themed-icon";
import { themedIcon } from "./themed-icon";

export type SpinCubeVariant = "regular" | "bold" | "filled";

export type SpinCubeProps = IconProps & {
  /**
   * The style of the cube: `regular` draws only its edges, `bold` draws them twice as thick, and `filled` adds translucent faces with thin edges.
   *
   * @defaultValue "regular"
   */
  variant?: SpinCubeVariant;

  /**
   * Spin the cube. When `false`, or when the user prefers reduced motion, it holds a still angle.
   *
   * @defaultValue true
   */
  animated?: boolean;
};

type Vertex = readonly [x: number, y: number];

type Point = readonly [x: number, y: number, z: number];

/** The time of one turn, in milliseconds. */
const TURN_DURATION = 3400;

/** The width of the edges in the 24×24 view box. */
export const SPIN_CUBE_STROKE_WIDTHS: Record<SpinCubeVariant, number> = {
  regular: 0.8,
  bold: 1.6,
  filled: 0.4
};

/** The distance from the center to a corner, for a side of 1, at the angle where perspective enlarges it the most. */
const CORNER_REACH = 0.874;

/** The distance from the viewer to the center of the cube, for a side of 1. */
const PERSPECTIVE = 600 / 44;

/** The `rotateX` and `rotateY` angles that turn the front face into each face. */
const FACES = [
  [0, 0],
  [0, 180],
  [0, 90],
  [0, -90],
  [90, 0],
  [-90, 0]
] as const;

/** The angles held when the cube does not spin. */
const STILL = [-24, 36] as const;

const round = (value: number) => Math.round(value * 1000) / 1000;

/** CSS `rotateX(x) rotateY(y)`: the Y rotation is applied to the point first. */
function rotate([px, py, pz]: Point, x: number, y: number): Point {
  const rx = (x * Math.PI) / 180;
  const ry = (y * Math.PI) / 180;
  const z = pz * Math.cos(ry) - px * Math.sin(ry);

  return [
    px * Math.cos(ry) + pz * Math.sin(ry),
    py * Math.cos(rx) - z * Math.sin(rx),
    py * Math.sin(rx) + z * Math.cos(rx)
  ];
}

/**
 * Project the faces of the cube, turned by `rotateX(x) rotateY(y)`, onto the view box.
 *
 * @remarks
 * React Native has no `transform-style: preserve-3d`, so the 3D is worked out here and drawn as flat polygons. The faces are ordered back to front, and faces seen edge-on are left out. `matrix` places the gradient, which is drawn on a unit square around the origin, on the face. The cube is sized so its corners, with edges of `strokeWidth`, stay inside the view box at every angle.
 */
export function projectSpinCube(x: number, y: number, strokeWidth: number) {
  const side = (12 - strokeWidth / 2) / CORNER_REACH;
  const half = side / 2;
  const perspective = side * PERSPECTIVE;

  return FACES.map(([faceX, faceY]) => {
    const turn = (point: Point) => rotate(rotate(point, faceX, faceY), x, y);
    const [a, b, c, d] = (
      [
        [-half, -half, half],
        [half, -half, half],
        [half, half, half],
        [-half, half, half]
      ] as const
    ).map(corner => {
      const [px, py, pz] = turn(corner);
      const scale = perspective / (perspective - pz);

      return [12 + px * scale, 12 + py * scale] as const;
    }) as [Vertex, Vertex, Vertex, Vertex];

    const matrix = [
      (b[0] - a[0] + c[0] - d[0]) / 2,
      (b[1] - a[1] + c[1] - d[1]) / 2,
      (d[0] - a[0] + c[0] - b[0]) / 2,
      (d[1] - a[1] + c[1] - b[1]) / 2,
      (a[0] + b[0] + c[0] + d[0]) / 4,
      (a[1] + b[1] + c[1] + d[1]) / 4
    ] as const;

    return {
      points: [a, b, c, d].map(point => point.map(round).join(",")).join(" "),
      matrix: `matrix(${matrix.map(round).join(" ")})`,
      area: Math.abs(matrix[0] * matrix[3] - matrix[1] * matrix[2]),
      depth: turn([0, 0, 1])[2]
    };
  })
    .filter(face => face.area > 0.1)
    .sort((first, second) => first.depth - second.depth);
}

/**
 * The current angle of the spin, or `undefined` when the cube is still.
 */
function useSpinAngle(animated: boolean): number | undefined {
  const [angle, setAngle] = useState<number | undefined>(0);

  useEffect(() => {
    if (!animated) {
      return;
    }

    let active = true;
    let frame: number | undefined;
    let start: number | undefined;
    // ponytail: one requestAnimationFrame loop and re-render per cube; move to Reanimated if it stutters while JS is busy
    const tick = (now: number) => {
      start ??= now;
      setAngle((((now - start) / TURN_DURATION) * 360) % 360);
      frame = requestAnimationFrame(tick);
    };
    const play = (reduce: boolean) => {
      if (!active) {
        return;
      }
      if (reduce) {
        setAngle(undefined);
      } else {
        frame = requestAnimationFrame(tick);
      }
    };
    AccessibilityInfo.isReduceMotionEnabled().then(play, () => play(false));

    return () => {
      active = false;
      if (frame !== undefined) {
        cancelAnimationFrame(frame);
      }
    };
  }, [animated]);

  return animated ? angle : undefined;
}

/**
 * A loading indicator: a cube that tumbles on two axes. It is drawn the same way on web and React Native.
 */
const Icon = ({
  size = 24,
  color: colorProp,
  strokeWidth: _strokeWidth,
  variant = "regular",
  animated = true,
  "aria-label": label = "Loading",
  ...props
}: ThemedIconBodyProps<SpinCubeProps>) => {
  const color = useIconColor(colorProp);
  const id = useId().replace(/[^\w-]/g, "");
  const angle = useSpinAngle(animated);
  const edgeWidth = SPIN_CUBE_STROKE_WIDTHS[variant];
  const faces = projectSpinCube(
    angle ?? STILL[0],
    angle ?? STILL[1],
    edgeWidth
  );
  const filled = variant === "filled";

  return (
    <Svg
      {...(isWeb
        ? { role: "progressbar", "aria-label": label }
        : // `Svg` does not translate the web props on native, as `View` does
          {
            accessible: true,
            accessibilityRole: "progressbar",
            accessibilityLabel: label
          })}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      {...props}>
      {filled && (
        <Defs>
          {faces.map(({ matrix }, index) => (
            <LinearGradient
              // eslint-disable-next-line react/no-array-index-key -- keyed by draw order, so a frame updates the elements instead of moving them
              key={index}
              id={`${id}-${index}`}
              gradientUnits="userSpaceOnUse"
              x1={-0.45}
              y1={-0.54}
              x2={0.45}
              y2={0.54}
              gradientTransform={matrix}>
              <Stop offset={0} stopColor={color} stopOpacity={0.85} />
              <Stop offset={1} stopColor={color} stopOpacity={0.3} />
            </LinearGradient>
          ))}
        </Defs>
      )}
      {faces.map(({ points }, index) => (
        <Polygon
          // eslint-disable-next-line react/no-array-index-key -- see the gradients
          key={index}
          points={points}
          fill={filled ? `url(#${id}-${index})` : "none"}
          stroke={color}
          strokeOpacity={filled ? 0.5 : 1}
          strokeWidth={edgeWidth}
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
};

Icon.displayName = "SpinCube";

export const SpinCube = memo<SpinCubeProps>(themedIcon(Icon));

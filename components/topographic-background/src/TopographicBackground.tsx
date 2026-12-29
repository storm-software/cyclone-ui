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

import type { ColorTokens, GetProps } from "@tamagui/core";
import {
  getTokens,
  getVariableValue,
  isWeb,
  styled,
  useTheme,
  useThemeName,
  View
} from "@tamagui/core";
import type { Ref } from "react";
import { useEffect, useRef } from "react";
import {
  topographyColorSrc,
  topographyDarkHighContrastSrc,
  topographyDarkLowContrastSrc,
  topographyDarkSrc,
  topographyLightHighContrastSrc,
  topographyLightLowContrastSrc,
  topographyLightSrc
} from "./images";
import type { Topography, TopographyTint } from "./topography";
import { startTopography } from "./topography";

const TopographicBackgroundFrame = styled(View, {
  name: "TopographicBackground",
  position: "absolute",
  inset: 0,
  overflow: "hidden",
  pointerEvents: "none"
});

// Painting under the cursor needs a hovering, precise pointer. Touch-first
// devices keep the static image, unless a `paintShader` animates it.
const HOVER_POINTER = "(hover: hover) and (pointer: fine)";

const fill = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%"
} as const;

/**
 * How much of the tint's saturation the map takes on. The tint never changes
 * the map's luminosity, so this only sets how vivid it looks.
 */
const TINT_STRENGTH = 0.5;

/**
 * The most OKLCH chroma a neutral token has (`secondary` in the `base` theme,
 * the highest, has 0.0104 in its active state).
 */
const NEUTRAL_CHROMA = 0.015;

/**
 * Colours the grey map under it. The maps are a ladder of lightness steps at
 * the neutral tokens' hue, so any other colour's map is the same ladder at that
 * colour's hue, which is what the `color` blend mode draws. A neutral colour's
 * map is the image itself, so it draws nothing.
 */
const TopographicTint = ({
  ref,
  color
}: {
  ref: Ref<HTMLElement>;
  color: string;
}) => {
  const theme = useTheme() as Record<string, unknown>;
  const tokens = getTokens().color as Record<string, unknown> | undefined;
  const value = String(getVariableValue(theme[color] ?? tokens?.[color]));
  const chroma = /^oklch\(\S+ ([\d.]+)/.exec(value)?.[1];

  return chroma !== undefined && Number(chroma) < NEUTRAL_CHROMA ? null : (
    <View
      ref={ref as never}
      position="absolute"
      inset={0}
      opacity={TINT_STRENGTH}
      backgroundColor={color}
      style={{ mixBlendMode: "color" }}
    />
  );
};

let colorContext: CanvasRenderingContext2D | null | undefined;

/** The tint the overlay shows, in sRGB, for the renderer to match. */
const readTint = (overlay: HTMLElement): TopographyTint => {
  colorContext ??= document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true });
  if (!colorContext) return [0, 0, 0, 0];

  colorContext.clearRect(0, 0, 1, 1);
  colorContext.fillStyle = getComputedStyle(overlay).backgroundColor;
  colorContext.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 0] = colorContext.getImageData(
    0,
    0,
    1,
    1
  ).data;

  return [r / 255, g / 255, b / 255, (a / 255) * TINT_STRENGTH];
};

/**
 * - `interactive`: the grey map for the current theme, gently warping, with
 *   colour painted in under the cursor. Touch-first devices get the static
 *   image for the current theme instead, or, with a `paintShader`, the
 *   warping map and that paint without the cursor brush.
 * - `dark`, `light`, `color`: the static image only, with no motion or hover.
 * - `dark-high-contrast`, `dark-low-contrast`, `light-high-contrast`,
 *   `light-low-contrast`: the static dark or light image with the same
 *   greys spread further apart or drawn closer together in lightness.
 */
export type TopographicBackgroundVariant =
  | "interactive"
  | "dark"
  | "dark-high-contrast"
  | "dark-low-contrast"
  | "light"
  | "light-high-contrast"
  | "light-low-contrast"
  | "color";

const CONTRAST_SRC = {
  "dark-high-contrast": topographyDarkHighContrastSrc,
  "dark-low-contrast": topographyDarkLowContrastSrc,
  "light-high-contrast": topographyLightHighContrastSrc,
  "light-low-contrast": topographyLightLowContrastSrc
};

/** How far apart the lightness steps of the map are. */
export type TopographicBackgroundContrast = "low" | "normal" | "high";

export type TopographicBackgroundProps = Omit<
  GetProps<typeof TopographicBackgroundFrame>,
  "color"
> & {
  /** @defaultValue "interactive" */
  variant?: TopographicBackgroundVariant;
  /**
   * Tints the map: a color token (`"primary"`, `"pink5"`) or any CSS color.
   * The map keeps its lightness steps and takes the color's hue. Neutral
   * tokens show the image unchanged, and so does the `color` variant.
   *
   * @defaultValue `"primary"` of the `theme` prop, if there is one
   */
  color?: ColorTokens | (string & {});
  /**
   * How far apart the map's lightness steps are. It applies to the
   * `interactive`, `dark` and `light` variants, and shows the package's own
   * image in place of `darkSrc` or `lightSrc` unless it is `normal`.
   *
   * @defaultValue "normal"
   */
  contrast?: TopographicBackgroundContrast;
  /**
   * URL of the dark (grey) topography image.
   *
   * @defaultValue topographyDarkSrc
   */
  darkSrc?: string;
  /**
   * URL of the light topography image.
   *
   * @defaultValue topographyLightSrc
   */
  lightSrc?: string;
  /**
   * URL of the same contours in colour.
   *
   * @defaultValue topographyColorSrc
   */
  colorSrc?: string;
  /**
   * GLSL that also paints the colour map in, with no pointer (rain, for
   * example). It must define
   * `float paint(vec2 px, vec2 viewport, float time, bool light)`, which
   * returns 0 (grey) to 1 (full colour) for the pixel at `px`, in CSS pixels
   * from the viewport's top left. `viewport` is the viewport's size in CSS
   * pixels, `time` is the frame's `requestAnimationFrame` timestamp in
   * seconds, modulo 3600, and `light` is true in a light theme. Frames are
   * drawn when `floor(timestamp / (1000 / 30))` changes, so a renderer
   * elsewhere on the page that follows the same rules can draw the same
   * effect in step. It eases in with the warp over the first 4 seconds. Name
   * any helpers so that they don't clash with the renderer's own (`hash`,
   * `noise`, `toLinear`). Only the `interactive` renderer draws it, also
   * on touch-first devices, and reduced motion turns it off.
   */
  paintShader?: string;
};

/**
 * A full-bleed topographic map background. It fills its nearest positioned
 * ancestor and ignores pointer events, so place it behind the content. Web
 * only: it renders an empty frame on native.
 */
export const TopographicBackground = ({
  variant = "interactive",
  color,
  contrast = "normal",
  darkSrc = topographyDarkSrc,
  lightSrc = topographyLightSrc,
  colorSrc = topographyColorSrc,
  paintShader,
  ...props
}: TopographicBackgroundProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const topographyRef = useRef<Topography>(null);
  const light = useThemeName().startsWith("light");
  const lightRef = useRef(light);
  const interactive = variant === "interactive";
  const tintRef = useRef<HTMLElement>(null);
  // Only an explicit `theme` tints the map, not one inherited from the page.
  const tint =
    variant === "color" ? undefined : color || (props.theme && "primary");

  const sources = {
    dark: darkSrc,
    light: lightSrc,
    color: colorSrc,
    ...CONTRAST_SRC
  };
  const withContrast = <T extends "dark" | "light">(mode: T) =>
    contrast === "normal" ? mode : (`${mode}-${contrast}-contrast` as const);
  const base = interactive ? (light ? "light" : "dark") : variant;
  const src =
    sources[base === "dark" || base === "light" ? withContrast(base) : base];
  // The renderer inverts the dark map itself in a light theme.
  const mapSrc = sources[withContrast("dark")];

  useEffect(() => {
    // Checked after hydration so the server-rendered (static shell) markup is
    // the same for every device: the static image, under an empty canvas.
    const brush = matchMedia(HOVER_POINTER).matches;
    if (!interactive || !canvasRef.current || (!brush && !paintShader)) {
      return;
    }
    const instance = startTopography(
      canvasRef.current,
      mapSrc,
      colorSrc,
      () => lightRef.current,
      paintShader,
      brush,
      () => (tintRef.current ? readTint(tintRef.current) : undefined)
    );
    topographyRef.current = instance;

    return () => {
      instance.stop();
      topographyRef.current = null;
    };
  }, [interactive, mapSrc, colorSrc, paintShader]);

  useEffect(() => {
    lightRef.current = light;
    topographyRef.current?.draw();
  }, [light, tint, props.theme]);

  return (
    <TopographicBackgroundFrame
      aria-hidden={true}
      accessibilityElementsHidden={true}
      importantForAccessibility="no-hide-descendants"
      // Keeps the tint's blend mode off the page behind the frame.
      {...(tint ? { isolation: "isolate" } : undefined)}
      {...props}>
      {isWeb ? (
        <>
          {/* Shown on its own when static or on touch devices, and under the
              canvas until (or instead of, without WebGL) the renderer takes
              over. Always in the server markup, so it paints from the static
              shell before hydration. */}
          <img
            alt=""
            draggable={false}
            src={src}
            style={{ ...fill, objectFit: "cover" }}
          />
          {tint ? <TopographicTint ref={tintRef} color={tint} /> : null}
          {interactive ? <canvas ref={canvasRef} style={fill} /> : null}
        </>
      ) : null}
    </TopographicBackgroundFrame>
  );
};

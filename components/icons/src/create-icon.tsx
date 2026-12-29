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

import type { BrandName } from "@cyclone-ui/helpers/brand-colors";
import type { getBrandColor } from "@cyclone-ui/helpers/get-brand-color";
import type { FontSizeTokens } from "@tamagui/core";
import { getVariableValue, isWeb, useThemeName } from "@tamagui/core";
import type { IconProps as TamaguiIconProps } from "@tamagui/helpers-icon";
import { themed } from "@tamagui/helpers-icon";
import type { ComponentType, FC, ReactNode, Ref } from "react";
import {
  createContext,
  memo,
  use,
  useEffect,
  useId,
  useRef,
  useState
} from "react";
import type { ViewStyle } from "react-native";
import { AccessibilityInfo, StyleSheet } from "react-native";
import type { NumberProp, SvgProps } from "react-native-svg";
import { Circle, Defs, G, Mask, Path, Rect, Svg } from "react-native-svg";
import { animatedProps, animationDuration, steadyRotation } from "./animate";
import type {
  IconComponent,
  IconElement,
  IconProps,
  IconSize,
  IconVariant,
  IconVariants
} from "./types";
import { ICON_VARIANTS } from "./types";
import { useIconColor } from "./use-icon-color";

/**
 * The props received by the inner icon component, after `themed` has resolved theme and token values.
 */
type ResolvedIconProps = SvgProps &
  Pick<IconProps, "variant" | "animated" | "mirrored"> & {
    size?: NumberProp;
    strokeWidth?: NumberProp;
  };

/**
 * Resolve an icon `size` prop to the value expected by `themed` from `@tamagui/helpers-icon`.
 *
 * @remarks
 * `themed` treats every string size as a font size token. This resolves `size` tokens (and token variables) to their pixel value first, so `size="4xl"` renders at the `4xl` size token. Strings that are not `size` tokens are passed through as font size tokens.
 *
 * @param size - The icon size prop.
 * @returns The pixel size, a font size token, or `undefined` for the default size.
 */
export function resolveIconSize(
  size: IconSize | boolean | null | undefined
): number | FontSizeTokens | undefined {
  if (size === undefined || size === null || size === false) {
    return undefined;
  }
  if (typeof size === "number") {
    return size;
  }

  // Tamagui v3 spells the default size as the boolean `true`
  const key =
    size === true
      ? "true"
      : typeof size === "string" && size.startsWith("$")
        ? size.slice(1)
        : size;

  const value = getVariableValue(key, "size");
  if (typeof value === "number") {
    return value;
  }

  return typeof size === "string" ? size : undefined;
}

/**
 * The variants tried, in order, when an icon does not have the requested one: same fill first, then same looping.
 */
const VARIANT_FALLBACKS: Record<IconVariant, IconVariant[]> = {
  regular: ["regular", "loop", "filled", "filled-loop"],
  bold: ["bold", "regular", "loop", "filled", "filled-loop"],
  loop: ["loop", "regular", "filled-loop", "filled"],
  filled: ["filled", "filled-loop", "regular", "loop"],
  "filled-loop": ["filled-loop", "filled", "loop", "regular"]
};

const ELEMENTS = {
  circle: Circle,
  defs: Defs,
  g: G,
  mask: Mask,
  path: Path,
  rect: Rect
} as unknown as Record<
  IconElement["type"],
  ComponentType<{ children?: ReactNode; ref?: Ref<unknown> }>
>;

/**
 * Web-only CSS transition for the icon color (not part of React Native's style types).
 */
const COLOR_TRANSITION = {
  transition: "color 200ms"
} as unknown as ViewStyle;

/**
 * The playback rate of every icon animation, relative to the line-md timings: 1.6× plays each one in ~62% of its authored duration (~38% shorter).
 */
const ANIMATION_SPEED = 1.6;

/**
 * The web APIs used by {@link RotatingElement} (the package has no DOM types).
 */
interface AnimatableNode {
  animate?: (
    keyframes: { transform: string[] },
    options: { delay: number; duration: number; iterations: number }
  ) => { cancel: () => void };
}
interface WebGlobals {
  matchMedia?: (query: string) => { matches: boolean };
}

/**
 * A web element that turns forever, played by the browser.
 *
 * @remarks
 * Re-rendering a rotation on every frame stutters when the main thread is busy (a page with many looping icons). A Web Animation needs no renders, and the browser can run it off the main thread. It overrides the `transform` attribute.
 */
function RotatingElement({
  element,
  ...props
}: {
  element: IconElement;
  children?: ReactNode;
}) {
  const Element = ELEMENTS[element.type];
  const ref = useRef<
    | (AnimatableNode & { elementRef?: { current: AnimatableNode | null } })
    | null
  >(null);

  useEffect(() => {
    const rotation = steadyRotation(element);
    // The DOM node (`@tamagui/react-native-svg`), or the component instance that holds it (`react-native-svg`)
    const node = ref.current?.elementRef?.current ?? ref.current;
    const { matchMedia } = globalThis as WebGlobals;
    if (
      !rotation ||
      !node?.animate ||
      matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const animation = node.animate(
      { transform: rotation.keyframes },
      {
        delay: (rotation.begin / ANIMATION_SPEED) * 1000,
        duration: (rotation.dur / ANIMATION_SPEED) * 1000,
        iterations: Infinity
      }
    );

    return () => animation.cancel();
  }, [element]);

  return <Element ref={ref} {...props} />;
}

function renderElements(
  elements: IconElement[],
  time: number,
  idPrefix: string,
  playing = false
): ReactNode[] {
  return elements.map((element, index) => {
    const Element = ELEMENTS[element.type];
    const props = animatedProps(element, time);
    if (props.id !== undefined) {
      props.id = `${idPrefix}${props.id}`;
    }
    if (props.mask !== undefined) {
      props.mask = `url(#${idPrefix}${props.mask})`;
    }

    const children =
      element.children &&
      renderElements(element.children, time, idPrefix, playing);

    return isWeb && playing && steadyRotation(element) ? (
      // eslint-disable-next-line react/no-array-index-key -- generated elements are never reordered
      <RotatingElement key={index} element={element} {...props}>
        {children}
      </RotatingElement>
    ) : (
      // eslint-disable-next-line react/no-array-index-key -- generated elements are never reordered
      <Element key={index} {...props}>
        {children}
      </Element>
    );
  });
}

/**
 * The animation time, in seconds, of an icon's playing elements.
 *
 * @remarks
 * The elements of a mounted body never change: the body is keyed by variant, so a new variant remounts and restarts at 0. Server and client both start at 0, so hydration matches. Reduced motion is checked before the first frame is scheduled; when it is preferred, the final frame is shown instead.
 */
function useAnimationTime(elements: IconElement[]) {
  const [duration] = useState(() => animationDuration(elements, isWeb));
  const [time, setTime] = useState(duration > 0 ? 0 : Infinity);

  useEffect(() => {
    if (duration <= 0) {
      return;
    }

    let active = true;
    let frame: number | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let start: number | undefined;
    // ponytail: one requestAnimationFrame loop and re-render per playing icon; share a ticker or move to native-driven animations if many loops run at once
    const tick = (now: number) => {
      start ??= now;
      const elapsed = ((now - start) / 1000) * ANIMATION_SPEED;
      if (elapsed >= duration) {
        setTime(Infinity);
        return;
      }
      setTime(elapsed);
      frame = requestAnimationFrame(tick);
    };
    const play = (reduce: boolean) => {
      if (!active) {
        return;
      }
      if (reduce || typeof requestAnimationFrame !== "function") {
        // Reduced motion, or no frame clock (for example a test renderer): show the final frame
        setTime(Infinity);
        return;
      }
      frame = requestAnimationFrame(tick);
    };

    const preference = AccessibilityInfo.isReduceMotionEnabled?.();
    if (preference) {
      preference.then(play, () => play(false));
    } else {
      timeout = setTimeout(() => play(false), 0);
    }

    return () => {
      active = false;
      clearTimeout(timeout);
      if (frame !== undefined) {
        cancelAnimationFrame(frame);
      }
    };
  }, [duration]);

  return time;
}

/**
 * Whether the icons inside are disabled, which `ThemeableIcon` sets. A logo with `brandColor` then uses its `inactive` shade.
 */
export const IconDisabledContext = createContext(false);

/**
 * Whether the icon's resolved variant has changed since it mounted.
 *
 * @remarks
 * Tracked above the keyed body, so it survives the remount a variant change causes. Once a change happens, the flag stays set.
 */
function useVariantChanged(resolvedVariant: IconVariant) {
  const [tracked, setTracked] = useState({
    variant: resolvedVariant,
    changed: false
  });
  if (tracked.variant !== resolvedVariant) {
    setTracked({ variant: resolvedVariant, changed: true });
  }

  return tracked.changed || tracked.variant !== resolvedVariant;
}

/**
 * Used in place of {@link useVariantChanged} by icons with a single variant, which can never change.
 */
const useNoVariantChange = (_resolvedVariant: IconVariant) => false;

/**
 * Create a themed Tamagui icon component from the SVG elements of each of its variants.
 *
 * @remarks
 * The elements are drawn on a 24×24 grid. `currentColor` paints with the resolved `color`, and the SVG animations are played with `requestAnimationFrame`, so the icon animates the same way on web and React Native. On web, the browser plays endless steady rotations instead, which keeps them smooth on a busy page. The `strokeWidth` prop supplied by `themed` is ignored.
 *
 * When `animated` is omitted, an icon renders its final frame on mount, unless it is a loop: either its only variant is `loop` or `filled-loop`, or one of those is requested with `variant`. A later change of the resolved variant draws the new variant in.
 *
 * @param displayName - The display name of the icon component.
 * @param variants - The SVG elements of the icon for each variant it has.
 * @param getColor - `getBrandColor`, for a logo with an entry in `BRAND_COLORS` under `displayName`. The `brandColor` prop paints with it. Passed in, so icons that are not logos don't bundle the colors.
 * @returns The themed icon component.
 */
export function createIcon(
  displayName: string,
  variants: IconVariants,
  getColor?: typeof getBrandColor
): IconComponent {
  // Declared here, not inline in `Icon`: React Compiler outlines inline
  // callbacks to module scope, where the `variants` they close over is
  // undefined ("variants is not defined" at render).
  const hasVariant = (name: IconVariant) => Boolean(variants[name]);
  const available = ICON_VARIANTS.filter(hasVariant);
  // An icon whose only artwork loops (a spinner) plays by default
  const soleLoop =
    available.length === 1 &&
    (available[0] === "loop" || available[0] === "filled-loop");
  // A single-variant icon always resolves to the same artwork
  const useHasChangedVariant =
    available.length > 1 ? useVariantChanged : useNoVariantChange;

  // The final frame only: no clock, no effect, no preference query
  const StaticBody = ({ elements }: { elements: IconElement[] }) => {
    const idPrefix = `${useId().replace(/[^\w-]/g, "")}-`;

    return <>{renderElements(elements, Infinity, idPrefix)}</>;
  };

  const PlayingBody = ({ elements }: { elements: IconElement[] }) => {
    const time = useAnimationTime(elements);
    const idPrefix = `${useId().replace(/[^\w-]/g, "")}-`;

    return <>{renderElements(elements, time, idPrefix, true)}</>;
  };

  const Icon = memo((props: ResolvedIconProps) => {
    const {
      color = "black",
      size = 24,
      variant,
      animated,
      mirrored = false,
      strokeWidth: _strokeWidth,
      style,
      ...otherProps
    } = props;
    const iconColor = useIconColor(color);

    const resolvedVariant =
      VARIANT_FALLBACKS[variant ?? "regular"]?.find(hasVariant) ??
      VARIANT_FALLBACKS.regular.find(hasVariant)!;
    const hasChangedVariant = useHasChangedVariant(resolvedVariant);
    // Checked against the requested variant, before any fallback
    const requestedLoop = variant === "loop" || variant === "filled-loop";
    const playing =
      animated ?? (soleLoop || requestedLoop || hasChangedVariant);

    // Keyed by variant, so a new variant draws itself in
    const Body = playing ? PlayingBody : StaticBody;
    const body = (
      <Body key={resolvedVariant} elements={variants[resolvedVariant]!} />
    );

    return (
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        color={iconColor}
        {...otherProps}
        style={{
          ...COLOR_TRANSITION,
          overflow: "visible",
          ...StyleSheet.flatten(style)
        }}>
        {mirrored ? <G transform="matrix(-1 0 0 1 24 0)">{body}</G> : body}
      </Svg>
    );
  });

  Icon.displayName = displayName;

  const ThemedIcon = themed(Icon as unknown as FC<TamaguiIconProps>);

  // Only a logo reads the theme and whether it is disabled
  const SizedIcon = (
    getColor
      ? ({ brandColor, ...props }: IconProps) => {
          const theme = useThemeName();
          const disabled = use(IconDisabledContext) || props.disabled;

          return (
            <ThemedIcon
              {...(props as TamaguiIconProps)}
              size={resolveIconSize(props.size)}
              color={
                brandColor
                  ? getColor(displayName as BrandName, {
                      theme,
                      shade: disabled
                        ? "inactive"
                        : brandColor === true
                          ? "base"
                          : brandColor
                    })
                  : props.color
              }
            />
          );
        }
      : ({ brandColor: _brandColor, ...props }: IconProps) => (
          <ThemedIcon
            {...(props as TamaguiIconProps)}
            size={resolveIconSize(props.size)}
          />
        )
  ) as IconComponent;
  SizedIcon.displayName = displayName;
  SizedIcon.variants = available;

  // Keep the static config added by `themed` so `styled()` works with the icon
  (SizedIcon as unknown as Record<string, unknown>).staticConfig = (
    ThemedIcon as unknown as Record<string, unknown>
  ).staticConfig;

  return SizedIcon;
}

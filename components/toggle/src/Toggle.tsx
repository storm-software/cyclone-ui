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

import type {
  ContainerShadowStyle,
  ContainerSurfaceVariant
} from "@cyclone-ui/container";
import {
  ContainerBackground,
  containerShadows,
  containerVariants,
  getContainerForeground
} from "@cyclone-ui/container";
import type { FormControlSize, StyleEnv } from "@cyclone-ui/helpers";
import {
  formSizeVariants,
  getFormFontSize,
  getFormSizeScale,
  getFormSizeToken,
  getSized,
  useFormControl
} from "@cyclone-ui/helpers";
import type { GetProps, TamaguiElement } from "@tamagui/core";
import { isWeb, styled, Text, useThemeName, View } from "@tamagui/core";
import type { ReactNode } from "react";
import { forwardRef, useCallback, useState } from "react";

export type ToggleSize = FormControlSize;
/** A `Container` variant; `quaternary` draws its own on and off states. */
export type ToggleVariant = ContainerSurfaceVariant;

// `quaternary` (the default), as on `Button`: no fill and a `hairline`
// border, hovering in the ghost shade. On, it fills with that shade. Drawn on
// the indicator itself, since it has no `Container` variant.
const getQuaternaryStyle = (
  pressed: boolean,
  borderless: boolean,
  disabled: boolean,
  pressedColor = "secondary-active",
  hoveredColor = "secondary-active/75"
) =>
  pressed
    ? {
        backgroundColor: `${pressedColor} group-hover/toggle:${pressedColor}`,
        borderColor: "hairline-active group-hover/toggle:hairline-active"
      }
    : {
        backgroundColor: disabled
          ? "transparent group-hover/toggle:transparent"
          : `transparent group-hover/toggle:${hoveredColor}`,
        borderColor: borderless
          ? "transparent group-hover/toggle:transparent"
          : "hairline group-hover/toggle:hairline"
      };

// The indicator's colors over its `Container` of the variant: the background
// (or, when `outlined`, the border) in the color's `-inactive` shade while off
// and `-active` while on.
const getIndicatorColors = (
  variant: ContainerSurfaceVariant,
  pressed: boolean
) => {
  const state = pressed ? "active" : "inactive";
  if (variant === "outlined") {
    return {
      borderColor: `primary-${state} group-hover/toggle:primary-hovered`
    };
  }

  const fill = containerVariants[variant].backgroundColor;

  return {
    backgroundColor: `${fill}-${state} group-hover/toggle:${fill}-hovered`
  };
};

/** Gap between the frame and the inner indicator at the medium size. */
const BASE_INSET = 2.5;

/** The gap between the frame and the inner indicator at `size`. */
export const getToggleInset = (size: FormControlSize) =>
  BASE_INSET * getFormSizeScale(size);

const ToggleFrame = styled(View, {
  displayName: "Toggle",
  render: "button",
  group: "toggle",
  transition: "200ms",
  flexDirection: "row",
  alignItems: "stretch",
  // Hug the content without overriding the parent's cross-axis alignment.
  width: "fit-content",
  // No container unless `framed`: the indicator fills the control.
  borderWidth: 0,
  backgroundColor: "transparent",
  borderRadius: "tab",
  outlineStyle: "none",
  boxShadow: "none focus-visible:ring-offset",
  cursor: "pointer",

  variants: {
    // Not `size`: Tamagui treats that as a width+height shorthand.
    // `styled.dynamic` re-brands the helper's carrier with this package's
    // `@tamagui/web` symbol type (runtime no-op).
    frameSize: styled.dynamic<FormControlSize>(
      formSizeVariants((size: FormControlSize) => {
        const height = getSized(getFormSizeToken(size));

        return {
          height,
          minHeight: height
        };
      })
    ),

    fluid: {
      true: {
        alignSelf: "stretch",
        width: "100%"
      }
    },

    // Shown by the `danger` theme, which recolors the variant's border too.
    invalid: {
      true: {}
    },

    disabled: {
      true: {
        opacity: 0.5,
        cursor: "not-allowed"
      }
    },

    // The sunken container around the indicator.
    framed: {
      true: {
        borderWidth: 1,
        borderColor: "hairline",
        backgroundColor: "sunken hover:sunken-hovered",
        borderRadius: "tabs"
      }
    },

    circular: {
      true: {
        borderRadius: 1000_000_000
      }
    },

    rounded: {
      true: {
        borderRadius: 1000_000_000
      }
    }
  } as const,

  defaultVariants: {
    frameSize: "md",
    fluid: false,
    invalid: false,
    disabled: false,
    framed: false,
    circular: false,
    rounded: false
  }
});

const ToggleIndicator = styled(View, {
  displayName: "ToggleIndicator",
  // Positioned and a stacking context, so a variant's `ContainerBackground`
  // fills the indicator and paints above it but below its content.
  position: "relative",
  zIndex: 0,

  transition: "400ms",
  flexGrow: 1,
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
  gap: "lg",
  paddingHorizontal: "2xl",
  borderRadius: "tab",
  borderWidth: 1,
  // Off: the `-inactive` shades, as a variant's indicator uses.
  borderColor: "hairline-inactive",
  backgroundColor: "surface-inactive group-hover/toggle:surface-hovered",
  boxShadow: "none",

  variants: {
    circular: {
      true: {
        borderRadius: 1000_000_000,
        paddingHorizontal: 0
      }
    },

    rounded: {
      true: {
        borderRadius: 1000_000_000
      }
    }
  } as const,

  defaultVariants: {
    circular: false,
    rounded: false
  }
});

export const ToggleText = styled(Text, {
  displayName: "ToggleText",
  transition: "200ms",
  userSelect: "none",
  whiteSpace: "nowrap",
  color: "emphasis group-hover/toggle:emphasis-hovered",

  variants: {
    textSize: styled.dynamic<FormControlSize>(
      formSizeVariants((size: FormControlSize, env: StyleEnv) => {
        const style = getFormFontSize(size, env, "sm");

        return {
          fontFamily: "display",
          fontWeight: "600",
          letterSpacing: style.letterSpacing,
          fontSize: style.fontSize,
          // Tamagui v3 reads a unitless `lineHeight` as a multiplier.
          lineHeight:
            typeof style.lineHeight === "number"
              ? `${style.lineHeight}px`
              : style.lineHeight
        };
      })
    ),

    active: {
      true: {
        color: "emphasis-active"
      }
    }
  } as const,

  defaultVariants: {
    textSize: "md",
    active: false
  }
});

/** Which side's corners to square off: the start, the end, or both. */
export type ToggleSquareCorners = "start" | "end" | "both";

/**
 * Corner radii that square off a toggle's `start` or `end` corners (or both),
 * such as where it meets its neighbors in a `ToggleGroup`.
 */
export const getSquareCornerStyle = (corners?: ToggleSquareCorners) => ({
  ...((corners === "start" || corners === "both") && {
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0
  }),
  ...((corners === "end" || corners === "both") && {
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0
  })
});

export interface ToggleProps extends Omit<
  GetProps<typeof ToggleFrame>,
  "children" | "role" | "onPress" | "frameSize"
> {
  /**
   * Wrap the indicator in a sunken container (border, background and an
   * inset). Off by default, so the indicator fills the control.
   */
  framed?: boolean;
  /**
   * Hide the indicator's border and background until it's pressed (see
   * `pressedBackgroundColor`) or hovered (see `hoveredBackgroundColor`).
   */
  borderless?: boolean;
  /** Whether the toggle is on. Makes the toggle controlled. */
  pressed?: boolean;
  /** The initial state when uncontrolled. */
  defaultPressed?: boolean;
  /** Called with the new state when the toggle is pressed. */
  onPressedChange?: (pressed: boolean) => void;
  /** Prevent changes without applying disabled colors. */
  readOnly?: boolean;
  /** The control size. */
  size?: ToggleSize;
  /**
   * Draws the indicator as a `Container` of the variant (as `Button` does),
   * inside the sunken frame when `framed`. Its background (or,
   * when `outlined`, its border) is the color's `-inactive` shade while off
   * and its `-active` shade while on. The default, `quaternary` (as on
   * `Button`), has no fill and a `hairline` border while off, and fills with
   * the ghost hover shade while on.
   */
  variant?: ToggleVariant;
  /** The indicator's shadow, while it shows. */
  shadowStyle?: ContainerShadowStyle;
  /**
   * The toggle content. Strings are wrapped in styled text; pass a function
   * to render different content (e.g. "On"/"Off" or icons) per state.
   */
  children?: ReactNode | ((pressed: boolean) => ReactNode);
  /**
   * The `quaternary` indicator color while pressed. Defaults to
   * `secondary-active`.
   */
  pressedBackgroundColor?: string;
  /**
   * The `quaternary` indicator color while hovered and unpressed. Defaults to
   * `secondary-active/75`.
   */
  hoveredBackgroundColor?: string;
  /**
   * Square off the frame's and indicator's corners on one side (`start`,
   * `end`) or `both`, where the toggle meets its neighbors. `ToggleGroup`
   * sets it on its items.
   */
  squareCorners?: ToggleSquareCorners;
}

/**
 * A button that can be toggled on or off. The pressed state is shown by a
 * raised indicator, optionally inside a sunken frame (`framed`).
 */
export const Toggle = forwardRef<TamaguiElement, ToggleProps>(
  (
    {
      pressed: pressedProp,
      defaultPressed = false,
      onPressedChange,
      size = "md",
      shadowStyle,
      invalid = false,
      disabled: disabledProp,
      readOnly: readOnlyProp,
      framed = false,
      borderless = false,
      circular = false,
      rounded = false,
      variant = "quaternary",
      pressedBackgroundColor,
      hoveredBackgroundColor,
      squareCorners,
      children,
      ...props
    },
    forwardedRef
  ) => {
    const formControl = useFormControl();
    const disabled = disabledProp ?? formControl?.disabled ?? false;
    const readOnly = readOnlyProp ?? formControl?.readOnly ?? false;
    const [uncontrolledPressed, setUncontrolledPressed] =
      useState(defaultPressed);
    const controlled = pressedProp !== undefined;
    const pressed = controlled ? pressedProp : uncontrolledPressed;

    // Always pass a theme: switching from none to a name remounts children.
    const themeName = useThemeName();

    const handlePress = useCallback(() => {
      if (readOnly) return;
      const next = !pressed;
      if (!controlled) {
        setUncontrolledPressed(next);
      }
      onPressedChange?.(next);
    }, [controlled, onPressedChange, pressed, readOnly]);

    // A circle keeps its square box instead of following `width`/`fluid`.
    const circleSize = circular ? getSized(getFormSizeToken(size)) : undefined;

    const content =
      typeof children === "function" ? children(pressed) : children;
    const containerVariant = variant === "quaternary" ? undefined : variant;
    const foreground =
      getContainerForeground(
        containerVariant,
        props.theme ?? (invalid ? "danger" : themeName)
      ) ?? "primary";

    return (
      <ToggleFrame
        theme={invalid ? "danger" : themeName}
        // Not typed on a styled View; keeps a toggle in a form from
        // submitting it (a `<button>`'s default type is `submit`).
        {...({ type: "button" } as object)}
        padding={framed ? getToggleInset(size) : 0}
        {...props}
        ref={forwardedRef}
        frameSize={size}
        invalid={invalid}
        disabled={disabled}
        framed={framed}
        circular={circular}
        rounded={rounded}
        {...(circular && {
          width: circleSize,
          minWidth: circleSize,
          alignSelf: "auto",
          flexGrow: 0
        })}
        {...getSquareCornerStyle(squareCorners)}
        aria-pressed={pressed}
        aria-readonly={readOnly || undefined}
        aria-invalid={invalid || undefined}
        onPress={disabled || readOnly ? undefined : handlePress}>
        <ToggleIndicator
          circular={circular}
          rounded={rounded}
          {...(containerVariant
            ? // The `Container` draws the border.
              { borderWidth: 0 }
            : getQuaternaryStyle(
                pressed,
                borderless,
                disabled === true,
                pressedBackgroundColor,
                hoveredBackgroundColor
              ))}
          {...(shadowStyle && { boxShadow: containerShadows[shadowStyle] })}
          {...getSquareCornerStyle(squareCorners)}>
          {containerVariant && (
            <ContainerBackground
              variant={containerVariant}
              shadowStyle={shadowStyle}
              transition="400ms"
              // Native has no `borderRadius: inherit`.
              {...(!isWeb && {
                borderRadius: circular || rounded ? 100_000 : "tab"
              })}
              {...getIndicatorColors(containerVariant, pressed)}
            />
          )}
          {typeof content === "string" || typeof content === "number" ? (
            <ToggleText textSize={size} active={pressed} color={foreground}>
              {content}
            </ToggleText>
          ) : (
            content
          )}
        </ToggleIndicator>
      </ToggleFrame>
    );
  }
);

Toggle.displayName = "Toggle";

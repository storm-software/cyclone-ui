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

import type { FormControlSize } from "@cyclone-ui/helpers";
import {
  getFormControlAriaProps,
  getFormSizeScale,
  getSpaced,
  useFormControl
} from "@cyclone-ui/helpers";
import type { Color } from "@react-stately/color";
import { parseColor } from "@react-stately/color";
import type { TamaguiElement, ViewProps } from "@tamagui/core";
import { View } from "@tamagui/core";
import { forwardRef, useCallback, useMemo, useRef, useState } from "react";
import { formatColor, getSwatchBackground, toColor } from "./utilities";

export type { Color } from "@react-stately/color";
export { parseColor };

const LOCALE = Intl.DateTimeFormat().resolvedOptions().locale;
/** The swatch diameter at the `md` size; other sizes scale from it. */
const BASE_SWATCH_SIZE = 20;
const HAIRLINE = "rgba(0, 0, 0, 0.1)";

/** The preset colors shown when `colors` is not set. */
export const DEFAULT_SWATCH_COLORS: readonly string[] = [
  "#EF4444",
  "#F97316",
  "#EAB308",
  "#22C55E",
  "#06B6D4",
  "#3B82F6",
  "#8B5CF6",
  "#EC4899",
  "#F43F5E"
];

export type ColorSwatchesSize = FormControlSize;

export interface ColorSwatchesProps extends Omit<
  ViewProps,
  "children" | "onChange" | "role" | "defaultValue"
> {
  /** The selected color (controlled), or `null` for none. */
  value?: string | Color | null;
  /** The initially selected color when uncontrolled. */
  defaultValue?: string | Color | null;
  /**
   * Called with the color of the swatch that was picked. Inside a `Field`,
   * the field also receives the color, as a hex string.
   */
  onChange?: (color: Color) => void;
  /**
   * The colors to offer, as hex, `rgb()`, `hsl()` or `hsb()` strings. Any
   * number of colors can be given, and they wrap onto more rows; invalid ones
   * are skipped. Spread `DEFAULT_SWATCH_COLORS` to add to the defaults.
   */
  colors?: readonly string[];
  /** The swatch size. */
  size?: ColorSwatchesSize;
  /** Disable the swatches. */
  disabled?: boolean;
  /** Show the selection without allowing it to be changed. */
  readOnly?: boolean;
}

/**
 * A row of preset colors to pick one from. It is a radio group: Tab moves to
 * the selected swatch, and the arrow keys move between swatches and pick them.
 *
 * @remarks
 * Uncontrolled on its own (or controlled with `value`/`onChange`); wrap it in
 * a `Field` to connect it to a form, which stores the color as a hex string.
 */
export const ColorSwatches = forwardRef<TamaguiElement, ColorSwatchesProps>(
  // Annotated: `ViewProps` has an index signature, which `forwardRef`'s
  // `PropsWithoutRef` (an `Omit`) collapses to `any`.
  (allProps: ColorSwatchesProps, forwardedRef) => {
    // Inside a form control (such as `Field`), any prop left unset falls back
    // to the control's state, which connects the swatches to the form.
    const formControl = useFormControl();
    const formOnChange = formControl?.onChange;
    const formOnBlur = formControl?.onBlur;
    const {
      value: controlledValue,
      defaultValue = null,
      onChange,
      colors = DEFAULT_SWATCH_COLORS,
      size = formControl?.size ?? "md",
      disabled = formControl?.disabled ?? false,
      readOnly = formControl?.readOnly ?? false,
      id = formControl?.id ?? formControl?.name,
      "aria-label": ariaLabel = formControl ? undefined : "Swatches",
      // A radio group is not a labelable element, so it references the field
      // label by id rather than through its `htmlFor`.
      "aria-labelledby": ariaLabelledBy = formControl && !ariaLabel
        ? `${formControl.id ?? formControl.name}-label`
        : undefined,
      onFocus = formControl?.onFocus,
      onBlur,
      onKeyDown,
      ...props
    } = allProps;

    const [uncontrolledValue, setUncontrolledValue] = useState(() =>
      toColor(defaultValue)
    );
    const value = toColor(
      controlledValue !== undefined
        ? controlledValue
        : formControl
          ? formControl.value
          : uncontrolledValue
    );
    const interactive = !disabled && !readOnly;
    const sizeScale = getFormSizeScale(size);
    const swatchSize = BASE_SWATCH_SIZE * sizeScale;

    const swatches = useMemo(
      () =>
        colors.flatMap(text => {
          const color = toColor(text);

          return color
            ? [{ key: text, color, css: color.toString("css") }]
            : [];
        }),
      [colors]
    );
    const selectedHex = value?.toString("hexa");
    const selectedIndex = swatches.findIndex(
      swatch => swatch.color.toString("hexa") === selectedHex
    );

    // Roving focus: one swatch is in the tab order, the focused one while
    // focus is inside, and otherwise the selected one (or the first).
    const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
    const tabStop =
      focusedIndex !== null && focusedIndex < swatches.length
        ? focusedIndex
        : Math.max(selectedIndex, 0);
    const swatchRefs = useRef<(TamaguiElement | null)[]>([]);

    const select = useCallback(
      (index: number) => {
        const swatch = swatches[index];
        if (!interactive || !swatch || index === selectedIndex) {
          return;
        }

        setUncontrolledValue(swatch.color);
        formOnChange?.(formatColor(swatch.color));
        onChange?.(swatch.color);
      },
      [formOnChange, interactive, onChange, selectedIndex, swatches]
    );

    // Tamagui v3 types `onKeyDown` as an intersection of the web and native
    // handlers; this handler reads the web keyboard event.
    const handleKeyDown = useCallback(
      (event: any) => {
        onKeyDown?.(event);
        if (disabled || event.defaultPrevented || focusedIndex === null) {
          return;
        }

        const count = swatches.length;
        let next: number;
        switch (event.key) {
          case "ArrowRight":
          case "ArrowDown":
            next = (focusedIndex + 1) % count;
            break;
          case "ArrowLeft":
          case "ArrowUp":
            next = (focusedIndex - 1 + count) % count;
            break;
          case "Home":
            next = 0;
            break;
          case "End":
            next = count - 1;
            break;
          case " ":
          case "Enter":
            event.preventDefault();
            select(focusedIndex);
            return;
          default:
            return;
        }

        event.preventDefault();
        (swatchRefs.current[next] as { focus?: () => void } | null)?.focus?.();
        // As in a radio group, moving to a swatch picks it.
        select(next);
      },
      [disabled, focusedIndex, onKeyDown, select, swatches.length]
    );

    const handleBlur = useCallback(
      (event: any) => {
        onBlur?.(event);
        // Moving focus between the swatches stays in the field.
        if (
          formOnBlur &&
          !(
            event.currentTarget as {
              contains?: (target: unknown) => boolean;
            }
          ).contains?.(event.relatedTarget)
        ) {
          formOnBlur();
        }
      },
      [formOnBlur, onBlur]
    );

    return (
      <View
        ref={forwardedRef}
        role="radiogroup"
        id={id}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-required={formControl?.required || undefined}
        aria-readonly={readOnly || undefined}
        aria-disabled={disabled || undefined}
        {...getFormControlAriaProps(formControl)}
        flexDirection="row"
        flexWrap="wrap"
        gap={getSpaced("xl") * sizeScale}
        {...props}
        onFocus={onFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}>
        {swatches.map(({ key, color, css }, index) => {
          const selected = index === selectedIndex;

          return (
            <View
              key={key}
              ref={(element: TamaguiElement | null) => {
                swatchRefs.current[index] = element;
              }}
              role="radio"
              aria-label={color.getColorName(LOCALE)}
              aria-checked={selected}
              aria-disabled={disabled || undefined}
              tabIndex={!disabled && index === tabStop ? 0 : -1}
              width={swatchSize}
              height={swatchSize}
              borderRadius={100_000}
              // The selected swatch shrinks inside a ring of its own color.
              borderWidth={2}
              borderColor={selected ? css : "transparent"}
              padding={selected ? 2 : 0}
              boxShadow="none focus-visible:ring-offset"
              outlineStyle="none"
              cursor={
                disabled ? "not-allowed" : readOnly ? "default" : "pointer"
              }
              opacity={disabled ? 0.5 : 1}
              transition="100ms"
              onPress={() => select(index)}
              onFocus={() => setFocusedIndex(index)}
              onBlur={() => setFocusedIndex(null)}>
              <View
                flex={1}
                borderRadius={100_000}
                scale={interactive ? "1 hover:1.1" : 1}
                transition="100ms"
                {...getSwatchBackground(css)}>
                {/* A hairline keeps light colors visible. */}
                <View
                  position="absolute"
                  inset={0}
                  borderRadius={100_000}
                  borderWidth={1}
                  borderColor={HAIRLINE}
                  pointerEvents="none"
                />
              </View>
            </View>
          );
        })}
      </View>
    );
  }
);

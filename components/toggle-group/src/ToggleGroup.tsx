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
  getFormSizeToken,
  getSized,
  useFormControl
} from "@cyclone-ui/helpers";
import type {
  ToggleProps,
  ToggleSquareCorners,
  ToggleVariant
} from "@cyclone-ui/toggle";
import { getToggleInset, Toggle } from "@cyclone-ui/toggle";
import type { GetProps, TamaguiElement } from "@tamagui/core";
import {
  styled,
  useThemeName,
  View,
  withStaticProperties
} from "@tamagui/core";
import {
  Children,
  createContext,
  forwardRef,
  isValidElement,
  use,
  useState
} from "react";

const ToggleGroupFrame = styled(View, {
  displayName: "ToggleGroup",
  role: "group",
  flexDirection: "row",
  alignItems: "stretch",
  width: "fit-content",
  borderRadius: "tabs",
  gap: "lg",

  variants: {
    fluid: {
      true: {
        alignSelf: "stretch",
        width: "100%"
      }
    },

    // One sunken container shared by every item.
    framed: {
      true: {
        borderWidth: 1,
        borderColor: "hairline",
        backgroundColor: "sunken"
      }
    },

    rounded: {
      true: {
        borderRadius: 1000_000_000
      }
    }
  } as const,

  defaultVariants: {
    fluid: false,
    framed: false,
    rounded: false
  }
});

interface ToggleGroupContextValue {
  selected: string[];
  select: (value: string) => void;
  size: FormControlSize;
  variant?: ToggleVariant;
  shadowStyle?: ToggleProps["shadowStyle"];
  fluid: boolean;
  invalid: boolean;
  disabled: boolean;
  readOnly: boolean;
  framed: boolean;
  borderless: boolean;
  rounded: boolean;
}

const ToggleGroupContext = createContext<ToggleGroupContextValue | null>(null);

// The corners an item squares off where it meets its neighbors: only its
// outer corners, at the group's ends, stay rounded.
const ToggleGroupCornersContext = createContext<
  ToggleSquareCorners | undefined
>(undefined);

/** The corners to square off on the item at `index` of `count`. */
export const getItemSquareCorners = (
  index: number,
  count: number
): ToggleSquareCorners | undefined =>
  count < 2
    ? undefined
    : index === 0
      ? "end"
      : index === count - 1
        ? "start"
        : "both";

export interface ToggleGroupProps extends Omit<
  GetProps<typeof ToggleGroupFrame>,
  "defaultValue" | "fluid" | "framed" | "rounded" | "variant"
> {
  /**
   * Allow more than one toggle to be selected at a time. The value is then a
   * `string[]` instead of a `string | null`.
   */
  multiple?: boolean;
  /** The selected value(s). Makes the group controlled. */
  value?: string | string[] | null;
  /** The initial selection when uncontrolled. */
  defaultValue?: string | string[] | null;
  /** Called with the new selection when a toggle is pressed. */
  onValueChange?: (value: string | string[] | null) => void;
  /** Allow deselecting the last selected toggle. Defaults to `true`. */
  allowEmpty?: boolean;
  /** The size of every toggle in the group. */
  size?: FormControlSize;
  /** Every toggle's colors; see `Toggle`'s `variant`. */
  variant?: ToggleVariant;
  /** Every toggle's indicator shadow; see `Toggle`'s `shadowStyle`. */
  shadowStyle?: ToggleProps["shadowStyle"];
  /** Show the failed-validation style. */
  invalid?: boolean;
  /** Disable every toggle in the group. */
  disabled?: boolean;
  /** Prevent selection changes without applying disabled colors. */
  readOnly?: boolean;
  /** Span the parent's width, sharing it evenly between the toggles. */
  fluid?: boolean;
  /** Wrap the items in one shared sunken container (a segmented control). */
  framed?: boolean;
  /** Every item's chip style; see `Toggle`'s `borderless`. */
  borderless?: boolean;
  /** Use pill-shaped corners. */
  rounded?: boolean;
}

const toArray = (value?: string | string[] | null) =>
  value == null ? [] : Array.isArray(value) ? value : [value];

/**
 * Picks the next selection after `value` is pressed, or `undefined` when the
 * press is rejected (removing the last value while `allowEmpty` is off).
 */
export const getNextSelection = (
  selected: string[],
  value: string,
  multiple: boolean,
  allowEmpty: boolean
): string[] | undefined => {
  const next = selected.includes(value)
    ? selected.filter(item => item !== value)
    : multiple
      ? [...selected, value]
      : [value];

  return next.length === 0 && !allowEmpty ? undefined : next;
};

const ToggleGroupFrameImpl = forwardRef<TamaguiElement, ToggleGroupProps>(
  (
    {
      multiple = false,
      value: valueProp,
      defaultValue,
      onValueChange,
      allowEmpty = true,
      size = "md",
      variant = "quaternary",
      shadowStyle,
      fluid = false,
      invalid = false,
      disabled: disabledProp,
      readOnly: readOnlyProp,
      framed = false,
      borderless = false,
      rounded = false,
      children,
      ...props
    },
    forwardedRef
  ) => {
    const formControl = useFormControl();
    const disabled = disabledProp ?? formControl?.disabled ?? false;
    const readOnly = readOnlyProp ?? formControl?.readOnly ?? false;
    const [uncontrolledSelected, setUncontrolledSelected] = useState(() =>
      toArray(defaultValue)
    );
    const controlled = valueProp !== undefined;
    const selected = controlled ? toArray(valueProp) : uncontrolledSelected;

    // Always pass a theme: switching from none to a name remounts children.
    const themeName = useThemeName();

    // Nulls and booleans drop out, so the ends are the first and last items.
    const items = Children.toArray(children).filter(isValidElement);

    const select = (value: string) => {
      if (readOnly) return;
      const next = getNextSelection(selected, value, multiple, allowEmpty);
      if (!next) {
        return;
      }
      if (!controlled) {
        setUncontrolledSelected(next);
      }
      onValueChange?.(multiple ? next : (next[0] ?? null));
    };

    return (
      <ToggleGroupContext.Provider
        value={{
          selected,
          select,
          size,
          variant,
          shadowStyle,
          fluid,
          invalid,
          disabled,
          readOnly,
          framed,
          borderless,
          rounded
        }}>
        <ToggleGroupFrame
          theme={invalid ? "danger" : themeName}
          // Space the items like a toggle insets its indicator.
          padding={framed ? getToggleInset(size) : 0}
          gap={getToggleInset(size)}
          {...props}
          ref={forwardedRef}
          fluid={fluid}
          framed={framed}
          rounded={rounded}
          aria-invalid={invalid || undefined}
          aria-disabled={disabled || undefined}
          aria-readonly={readOnly || undefined}>
          {items.map((child, index) => (
            <ToggleGroupCornersContext.Provider
              key={child.key}
              value={getItemSquareCorners(index, items.length)}>
              {child}
            </ToggleGroupCornersContext.Provider>
          ))}
        </ToggleGroupFrame>
      </ToggleGroupContext.Provider>
    );
  }
);

ToggleGroupFrameImpl.displayName = "ToggleGroup";

export interface ToggleGroupItemProps extends Omit<
  ToggleProps,
  "pressed" | "defaultPressed" | "onPressedChange" | "size" | "fluid" | "framed"
> {
  /** The value this toggle adds to the group's selection. */
  value: string;
}

/** A `Toggle` whose pressed state is driven by the enclosing `ToggleGroup`. */
const ToggleGroupItem = forwardRef<TamaguiElement, ToggleGroupItemProps>(
  ({ value, disabled, ...props }, forwardedRef) => {
    const group = use(ToggleGroupContext);
    const squareCorners = use(ToggleGroupCornersContext);
    if (!group) {
      throw new Error(
        "`ToggleGroup.Item` must be rendered inside `ToggleGroup`"
      );
    }

    // A framed group draws the border and inset, so its items shrink to
    // keep the group as tall as a standalone toggle.
    const height = group.framed
      ? getSized(getFormSizeToken(group.size)) -
        2 * (1 + getToggleInset(group.size))
      : undefined;

    return (
      <Toggle
        ref={forwardedRef}
        size={group.size}
        invalid={group.invalid}
        variant={group.variant}
        shadowStyle={group.shadowStyle}
        borderless={group.borderless}
        rounded={group.rounded}
        squareCorners={squareCorners}
        {...(height !== undefined && { height, minHeight: height })}
        {...(group.fluid && { flexGrow: 1, flexBasis: 0, width: "auto" })}
        {...props}
        disabled={group.disabled || disabled}
        readOnly={group.readOnly || props.readOnly}
        pressed={group.selected.includes(value)}
        onPressedChange={() => group.select(value)}
      />
    );
  }
);

ToggleGroupItem.displayName = "ToggleGroupItem";

/**
 * A row of `Toggle` buttons, optionally sharing one sunken frame (`framed`).
 * Selects a single value by default, or several with `multiple`.
 */
export const ToggleGroup = withStaticProperties(ToggleGroupFrameImpl, {
  Item: ToggleGroupItem
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`ToggleGroup.Item` is undefined on the server).
 */
export { ToggleGroupItem };

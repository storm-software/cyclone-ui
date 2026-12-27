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

import type { FormControlSize } from "@cyclone-ui/helpers";
import {
  getFormFontScale,
  getFormSizeToken,
  getSized
} from "@cyclone-ui/helpers";

const DEFAULT_CONTROL_SIZE = 42;

// Space tokens for the menu's chrome; small menus tighten them, larger ones
// keep the medium spacing. The padding is about half the gap.
const contentHorizontalPadding = {
  xs: "md",
  sm: "lg",
  md: "xl",
  lg: "xl"
} as const;
const contentVerticalPadding = {
  xs: "sm",
  sm: "md",
  md: "lg",
  lg: "lg"
} as const;
const contentGap = { xs: "lg", sm: "xl", md: "3xl", lg: "3xl" } as const;
const itemTextPaddingVertical = {
  xs: "sm",
  sm: "md",
  md: "lg",
  lg: "lg"
} as const;

const scaleMetric = (value: number, scale: number, minimum = 1): number =>
  Math.max(minimum, Math.round(value * scale));

/**
 * The text, spacing and indicator metrics of a context menu's items, scaled
 * with the size of the form control that opens it.
 */
export const getContextMenuSize = (val: FormControlSize = "md") => {
  const size = getFormSizeToken(val);
  const scale = getSized(size) / DEFAULT_CONTROL_SIZE;

  return {
    fontSize: 16 * getFormFontScale(val),
    // Unitless pixels: v3 emits a numeric `lineHeight` as a unitless CSS
    // multiplier (24 → 24 × font size), so style props must append `px`.
    lineHeight: 24 * getFormFontScale(val),
    valuePaddingLeft: scaleMetric(3.5, scale, 1),
    valuePaddingRight: scaleMetric(1, scale),
    itemPaddingVertical: scaleMetric(4, scale, 2),
    itemFramePaddingHorizontal: 18.4 * scale,
    contentHorizontalPadding: contentHorizontalPadding[val],
    contentVerticalPadding: contentVerticalPadding[val],
    contentGap: contentGap[val],
    itemTextPaddingVertical: itemTextPaddingVertical[val],
    itemTextPaddingHorizontal: 0.8 * scale,
    itemPaddingHorizontal: scaleMetric(5, scale, 2),
    dividerInset: scaleMetric(10, scale, 4),
    // Wider than its icon, which sits at the end: the rest separates it from
    // the text.
    indicatorWidth: scaleMetric(32, scale, 24),
    indicatorIconSize: 16 * getFormFontScale(val),
    confirmIconSize: 18.5 * getFormFontScale(val),
    scrollButtonHeight: scaleMetric(18, scale, 14),
    scrollIconSize: scaleMetric(20, scale, 14),
    viewportPadding: scaleMetric(7, scale, 3),
    gradientMargin: scaleMetric(1, scale)
  };
};

/**
 * How far to raise a submenu that would run past the bottom of the viewport.
 * It rises by whole items, so that one of its items lines up with the parent
 * item. If no item can line up without pushing the top out of the viewport,
 * it rises just enough to fit. A submenu taller than the viewport rises by its
 * overflow; `stayInFrame` then pins it to the top, and it scrolls.
 *
 * @param itemOffsets - Each item's top, measured from the first item's top.
 * @param overflow - How far the unraised submenu runs past the viewport.
 * @param room - How far the submenu can rise before its top leaves the viewport.
 */
export const getSubmenuLift = (
  itemOffsets: number[],
  overflow: number,
  room: number
): number => {
  if (overflow <= 0) {
    return 0;
  }

  const aligned = itemOffsets.find(offset => offset >= overflow);

  return aligned !== undefined && aligned <= room ? aligned : overflow;
};

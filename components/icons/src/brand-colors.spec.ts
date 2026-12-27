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

import { BRAND_COLORS } from "@cyclone-ui/helpers/brand-colors";
import { expect, it } from "vitest";
import brandColors from "../brand-colors.json";
import { allIcons } from "./all";

it("has the colors of every logo in brand-colors.json, and of no other name", () => {
  expect(Object.keys(BRAND_COLORS).sort()).toEqual(
    Object.keys(brandColors).sort()
  );
  expect(Object.keys(BRAND_COLORS).filter(name => !allIcons[name])).toEqual([]);
});

it("keeps the brand color as the base shade", () => {
  expect(BRAND_COLORS.Reddit.light!.base).toBe(brandColors.Reddit);
  expect(BRAND_COLORS.Reddit.dark!.base).toBe(brandColors.Reddit);
  // A per-mode entry
  expect(BRAND_COLORS.CycloneUI.light!.base).toBe(brandColors.CycloneUI.light);
  expect(BRAND_COLORS.CycloneUI.dark!.base).toBe(brandColors.CycloneUI.dark);
});

it("steps the shades the way the theme tokens do", () => {
  // Stormie uses Storm Teal, whose shades are the `brand` theme's `primary-active` and `primary-inactive` tokens
  expect(BRAND_COLORS.Stormie).toEqual({
    light: { base: "#1fb2a6", active: "#007970", inactive: "#5ddfd2" },
    dark: { base: "#3be4be", active: "#74ffdb", inactive: "#00ab8c" }
  });
});

it("leaves out a mode the brand color cannot be seen in", () => {
  // No hue: the theme's text color in both modes
  expect(BRAND_COLORS.Github).toEqual({});
  // Navy on a dark background
  expect(BRAND_COLORS.Pandas.light).toBeDefined();
  expect(BRAND_COLORS.Pandas.dark).toBeUndefined();
  // Yellow on a light background
  expect(BRAND_COLORS.Duckdb.light).toBeUndefined();
  expect(BRAND_COLORS.Duckdb.dark).toBeDefined();
});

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

import { expect, it } from "vitest";
import brandColors from "../brand-colors.json";
import { allIcons } from "./all";

it("gives every logo in brand-colors.json its brand shades, and no other icon", () => {
  expect(
    Object.keys(allIcons)
      .filter(name => allIcons[name]!.brand)
      .sort()
  ).toEqual(Object.keys(brandColors).sort());
});

it("keeps the brand color as the base shade", () => {
  expect(allIcons.Reddit!.brand!.light!.base).toBe(brandColors.Reddit);
  expect(allIcons.Reddit!.brand!.dark!.base).toBe(brandColors.Reddit);
  // A per-mode entry
  expect(allIcons.CycloneUI!.brand!.light!.base).toBe(
    brandColors.CycloneUI.light
  );
  expect(allIcons.CycloneUI!.brand!.dark!.base).toBe(
    brandColors.CycloneUI.dark
  );
});

it("steps the shades the way the theme tokens do", () => {
  // Stormie uses Storm Teal, whose shades are the `brand` theme's `primary-active` and `primary-inactive` tokens
  expect(allIcons.Stormie!.brand).toEqual({
    light: { base: "#1fb2a6", active: "#007970", inactive: "#5ddfd2" },
    dark: { base: "#3be4be", active: "#74ffdb", inactive: "#00ab8c" }
  });
});

it("leaves out a mode the brand color cannot be seen in", () => {
  // No hue: the theme's text color in both modes
  expect(allIcons.Github!.brand).toEqual({});
  // Navy on a dark background
  expect(allIcons.Pandas!.brand!.light).toBeDefined();
  expect(allIcons.Pandas!.brand!.dark).toBeUndefined();
  // Yellow on a light background
  expect(allIcons.Duckdb!.brand!.light).toBeUndefined();
  expect(allIcons.Duckdb!.brand!.dark).toBeDefined();
});

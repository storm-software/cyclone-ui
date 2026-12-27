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

import type { BrandName } from "./brand-colors";
import { BRAND_COLORS } from "./brand-colors";

/**
 * A brand color with the `active` and `inactive` shades the theme color tokens would give it.
 */
export interface BrandColorShades {
  base: string;
  active: string;
  inactive: string;
}

/**
 * The shades of a brand color in the light and dark theme modes.
 *
 * @remarks
 * A mode is missing when the brand color has no hue (GitHub's black) or cannot be seen on that mode's background.
 */
export type BrandColors = Partial<Record<"light" | "dark", BrandColorShades>>;

export interface GetBrandColorOptions {
  /**
   * The name of the theme the color is shown in, such as the result of `useThemeName`. Names that start with `light` are light, all others are dark.
   *
   * @defaultValue "light"
   */
  theme?: string;

  /**
   * The color itself, or the shade that stands out more (`active`) or less (`inactive`).
   *
   * @defaultValue "base"
   */
  shade?: keyof BrandColorShades;
}

/**
 * The theme's text colors, for a brand color that is missing in a mode.
 */
const INK_SHADES: BrandColorShades = {
  base: "ink",
  active: "ink-active",
  inactive: "ink-inactive"
};

/**
 * The color of a brand, such as `getBrandColor("Claude", { theme: "dark" })`.
 *
 * @param name - The brand's name: the component name of its `@cyclone-ui/icons` logo.
 * @param options - The theme and the shade.
 * @returns A hex color, or the theme's `ink`, `ink-active` or `ink-inactive` key when the brand has no color that can be seen in the theme.
 */
export function getBrandColor(
  name: BrandName,
  { theme = "light", shade = "base" }: GetBrandColorOptions = {}
): string {
  const mode = theme.startsWith("light") ? "light" : "dark";

  return (BRAND_COLORS[name][mode] ?? INK_SHADES)[shade];
}

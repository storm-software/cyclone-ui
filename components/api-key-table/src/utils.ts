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

import type { ThemeName } from "@tamagui/core";

// Characters left visible at the end of a masked key.
const VISIBLE_END = 4;
// The fewest dots in a masked key, so short previews still look like keys.
const MIN_HIDDEN = 16;

/**
 * Masks an API key, keeping its prefix (up to its last `_` or `-`, such as
 * `cyc_live_`) and its last four characters: `cyc_live_••••••••••••••••a5d3`.
 * A full key masks to its own length, so revealing it doesn't shift the
 * column; a preview of only the prefix and last four characters (such as
 * `cyc_svc_7d2e`) masks to the same shape.
 *
 * @param value - The key, or a preview of it.
 * @returns The masked key.
 */
export const maskAPIKey = (value: string) => {
  const end = value.slice(-VISIBLE_END);
  const prefix = /^.*[_-]/.exec(value.slice(0, -VISIBLE_END))?.[0] ?? "";

  return `${prefix}${"•".repeat(
    Math.max(value.length - prefix.length - end.length, MIN_HIDDEN)
  )}${end}`;
};

/**
 * Picks a color theme for an API key's scope by how much it allows: `danger`
 * for an admin scope, `warning` for one that writes, `info` for a read-only
 * one, and `themes[scope]` before any of them.
 *
 * @param scope - The scope, such as `Read & write`.
 * @param themes - Themes by scope, checked first.
 * @returns The scope's theme, or `undefined` to keep the surrounding theme.
 */
// ponytail: keyword match covers "Read & write", "read_write", "Admin"...;
// pass `themes` for scopes named otherwise (such as "Billing").
export const getAPIKeyScopeTheme = (
  scope: string,
  themes?: Record<string, ThemeName>
): ThemeName | undefined => {
  if (themes?.[scope]) {
    return themes[scope];
  }

  const key = scope.toLowerCase();

  return key.includes("admin")
    ? "danger"
    : key.includes("write")
      ? "warning"
      : key.includes("read")
        ? "info"
        : undefined;
};

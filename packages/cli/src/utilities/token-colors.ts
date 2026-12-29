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

/** Resolve a `color.*` token path (following `{color.*}` references) to its hex value. */
export function tokenColors(tokens: Record<string, any>) {
  const lookup = (path: string) =>
    path.split(".").reduce((group, key) => group?.[key], tokens.color)?.$value;

  return (path: string): string => {
    let value = lookup(path);
    while (typeof value === "string" && value.startsWith("{color.")) {
      value = lookup(value.slice("{color.".length, -1));
    }

    if (typeof value !== "string" || !/^#[0-9a-f]{6}$/i.test(value)) {
      throw new Error(`Missing Cyclone color token: color.${path}`);
    }

    return value;
  };
}

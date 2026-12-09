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

const NAME_ADDR = /^([^<]*)<([^>]*)>\s*$/;

/** Splits `Name <address>` into its parts; a bare address has no name. */
export const parseAddress = (
  value: string
): {
  name?: string;
  address: string;
} => {
  const match = NAME_ADDR.exec(value);

  return match
    ? {
        name: match[1]!.trim().replace(/^"(.*)"$/, "$1") || undefined,
        address: match[2]!.trim()
      }
    : { address: value.trim() };
};

/** Whether two mailboxes have the same address (names and case aside). */
export const isSameAddress = (a?: string | null, b?: string | null) =>
  Boolean(a && b) &&
  parseAddress(a!).address.toLowerCase() ===
    parseAddress(b!).address.toLowerCase();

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

/**
 * The resizable panels' sizes in pixels: the sidebar's width and the
 * composer's height (its least is the composer's own height, with one line).
 */
export const CHAT_CLIENT_PANEL_SIZES = {
  sidebar: { initial: 272, min: 200, max: 400 },
  composer: { initial: 55, min: 55, max: 480 }
} as const;

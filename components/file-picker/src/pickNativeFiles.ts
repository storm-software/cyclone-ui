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

export interface PickNativeFilesOptions {
  /** The file types to offer, as in an `<input type="file">`. */
  accept?: string;
  /** Whether more than one file can be picked. @defaultValue true */
  multiple?: boolean;
}

/**
 * Opens the system's file picker on native and resolves to the picked files,
 * or to none if it was dismissed. The web picks files with an
 * `<input type="file">`, so here it resolves to none.
 */
export const pickNativeFiles = async (
  _options?: PickNativeFilesOptions
): Promise<File[]> => [];

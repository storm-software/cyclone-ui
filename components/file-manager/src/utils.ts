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

import type { FileManagerListResult, FileManagerObject } from "./types";

/** A folder's contents, as far as they have loaded. */
export interface FileManagerListing {
  /** The subfolders' prefixes, in name order. */
  folders: string[];
  /** The files, in the order the bucket listed them. */
  files: FileManagerObject[];
  /** Set while more pages remain to load. */
  cursor?: string;
}

const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base"
});

/** Orders names as people expect: `file2` before `file10`, any case. */
export const compareFileManagerNames = (a: string, b: string) =>
  collator.compare(a, b);

/**
 * Makes a folder prefix of a path: no leading slash, and a trailing one
 * unless it's the root (`""`).
 */
export const toFolderPrefix = (path = "") => {
  const trimmed = path.replace(/^\/+/, "");

  return trimmed && !trimmed.endsWith("/") ? `${trimmed}/` : trimmed;
};

/**
 * The last part of a key or folder prefix: `hero.png` for
 * `images/hero.png`, and `2026` for `images/2026/`.
 */
export const getFileManagerName = (keyOrPrefix: string) => {
  const trimmed = keyOrPrefix.endsWith("/")
    ? keyOrPrefix.slice(0, -1)
    : keyOrPrefix;

  return trimmed.slice(trimmed.lastIndexOf("/") + 1);
};

/**
 * The folders from the top down to `prefix`, not counting the root:
 * `["images/", "images/2026/"]` for `images/2026/`.
 */
export const getFolderPath = (prefix: string): string[] => {
  const parts = prefix.split("/").filter(Boolean);

  return parts.map((_, index) => `${parts.slice(0, index + 1).join("/")}/`);
};

/** A file's type to show: its extension in capitals, or `File`. */
export const getFileManagerFileType = (key: string) => {
  const name = getFileManagerName(key);
  const dot = name.lastIndexOf(".");

  return dot > 0 && dot < name.length - 1
    ? name.slice(dot + 1).toUpperCase()
    : "File";
};

/**
 * How much of an upload is sent, as a whole percentage. It stays under 100
 * until the upload finishes: once the bytes are sent, the server still has to
 * store them.
 */
export const getUploadPercent = (loaded: number, size: number) =>
  size > 0 ? Math.max(0, Math.min(99, Math.floor((loaded / size) * 100))) : 0;

/**
 * Adds a page of `list()` results to a folder's listing, or starts one
 * without `previous`. It drops the empty object some tools (and New folder)
 * create to mark a folder, whose key is the folder's own prefix.
 */
export const mergeListingPage = (
  prefix: string,
  page: FileManagerListResult,
  previous?: FileManagerListing
): FileManagerListing => ({
  folders: [
    ...new Set([...(previous?.folders ?? []), ...page.delimitedPrefixes])
  ]
    .filter(folder => folder !== prefix)
    .sort((a, b) =>
      compareFileManagerNames(getFileManagerName(a), getFileManagerName(b))
    ),
  files: [
    ...(previous?.files ?? []),
    ...page.objects.filter(object => object.key !== prefix)
  ],
  // A truncated page without a cursor can't be continued.
  cursor: page.truncated ? page.cursor || undefined : undefined
});

/**
 * Why a new folder's name can't be used, or `undefined` if it can. An empty
 * name is left to the field's `required` check.
 */
export const getFolderNameError = (
  name: string,
  existing: readonly string[] = []
): string | undefined => {
  const trimmed = name.trim();
  if (!trimmed) {
    return undefined;
  }
  if (trimmed.includes("/")) {
    return "A folder name can't contain a slash (/).";
  }
  if (trimmed === "." || trimmed === "..") {
    return "Choose a name other than . or ..";
  }
  // Keys are case-sensitive, so `Photos` and `photos` are different folders.
  if (existing.some(folder => getFileManagerName(folder) === trimmed)) {
    return `There's already a folder named ${trimmed} here.`;
  }

  return undefined;
};

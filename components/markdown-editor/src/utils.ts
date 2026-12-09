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
 * The words in Markdown source: the runs between spaces that hold a letter or
 * digit, so syntax such as `#`, `-`, `>` and list numbers (`1.`) doesn't
 * count.
 */
export const countMarkdownWords = (source: string) =>
  source
    .split(/\s+/)
    .filter(word => /[\p{L}\p{N}]/u.test(word) && !/^\d+[.)]$/.test(word))
    .length;

// Browsers drop whitespace and control characters inside a scheme, so
// `java\tscript:` still runs script: strip them before reading it.
const getScheme = (url: string) =>
  /^([a-z][\d+.a-z-]*):/i
    .exec(url.replaceAll(/[\s\p{Cc}]/gu, ""))?.[1]
    ?.toLowerCase();

/**
 * The URL of a Markdown link or image when it is safe to follow: relative
 * URLs, `http(s)`, and `mailto`/`tel` links or `data:image/` images. Anything
 * else, such as `javascript:`, returns `undefined`.
 */
export const getSafeMarkdownUrl = (url: string, image = false) => {
  const scheme = getScheme(url);

  return !scheme ||
    scheme === "http" ||
    scheme === "https" ||
    (image
      ? /^data:image\//i.test(url.trim())
      : scheme === "mailto" || scheme === "tel")
    ? url
    : undefined;
};

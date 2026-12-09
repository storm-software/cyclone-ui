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

/** An adult's average silent reading speed, in words per minute. */
const WORDS_PER_MINUTE = 200;

/** The minutes it takes to read `words` words, rounded up. */
export const getReadingMinutes = (words: number) =>
  Math.ceil(words / WORDS_PER_MINUTE);

/**
 * The link a typed URL makes: web, email and phone links are kept, one
 * without a scheme (such as `example.com`) gets `https://`, and any other
 * scheme (such as `javascript:`) is refused with `null`. A port after a
 * host (`example.com:8080`) is not taken for a scheme.
 */
export const normalizeUrl = (url: string) => {
  const trimmed = url.trim();
  if (!trimmed) {
    return null;
  }
  if (/^(?:https?:|mailto:|tel:)/i.test(trimmed)) {
    return trimmed;
  }

  return /^[a-z][\w+.-]*:(?!\d)/i.test(trimmed) ? null : `https://${trimmed}`;
};

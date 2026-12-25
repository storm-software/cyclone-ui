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

/** Escape text for HTML text and attribute positions. */
export const escapeHtml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

// cspell:ignore apos

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " "
};

// An email can hold any number, such as `&#99999999;`: U+FFFD, as in browsers.
const toCharacter = (code: number) =>
  code <= 0x10ffff ? String.fromCodePoint(code) : "\uFFFD";

/** Replaces HTML entities, such as `&amp;`, with their characters. */
export const decodeEntities = (text: string) =>
  text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, entity: string) =>
    entity[0] === "#"
      ? toCharacter(
          entity[1]?.toLowerCase() === "x"
            ? Number.parseInt(entity.slice(2), 16)
            : Number(entity.slice(1))
        )
      : (ENTITIES[entity.toLowerCase()] ?? match)
  );

/**
 * An HTML document as plain text: a line per paragraph, heading, list item or
 * line break. `paragraphBreak` goes after each paragraph.
 */
export const htmlToText = (html: string, paragraphBreak = "\n") =>
  decodeEntities(
    html
      .replace(/<!--[\s\S]*?(?:-->|$)/g, "")
      .replace(
        /<(style|script|head|title|template)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi,
        ""
      )
      .replace(/\s+/g, " ")
      // The block around a last paragraph already ends its line.
      .replace(/<\/p\s*>\s*(?=<\/(?:li|blockquote|td|th|div)\b)/gi, "")
      .replace(/<li\b[^>]*>/gi, "• ")
      .replace(/<\/p\s*>/gi, paragraphBreak)
      .replace(/<(?:br|hr)\b[^>]*>/gi, "\n")
      .replace(/<\/(?:div|h[1-6]|li|tr|blockquote|pre)\s*>/gi, "\n")
      .replace(/<\/t[dh]\s*>/gi, " ")
      .replace(/<[^>]*(?:>|$)/g, "")
  )
    .replace(/ *\n */g, "\n")
    .replace(/^ +| +$/g, "")
    // The last block's own line end.
    .replace(/\n$/, "");

/** Plain text as HTML, with a paragraph per line: `""` without any text. */
export const textToHtml = (text: string) =>
  text.trim()
    ? text
        .split("\n")
        .map(line => `<p>${escapeHtml(line)}</p>`)
        .join("")
    : "";

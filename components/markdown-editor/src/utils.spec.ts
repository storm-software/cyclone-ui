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

import { describe, expect, it } from "vitest";
import { countMarkdownWords, getSafeMarkdownUrl } from "./utils";

describe("countMarkdownWords", () => {
  it("skips Markdown syntax and list numbers", () => {
    expect(
      countMarkdownWords(
        "# Rollout\n\n1. Enable **the** flag.\n- `v1/usage` stays\n> 0.5% drift"
      )
    ).toBe(8);
  });

  it("counts nothing in blank source", () => {
    expect(countMarkdownWords("  \n ")).toBe(0);
  });
});

describe("getSafeMarkdownUrl", () => {
  it.each(["https://x.dev", "/docs", "#rollout", "notes.md", "mailto:a@b.co"])(
    "keeps %s",
    url => {
      expect(getSafeMarkdownUrl(url)).toBe(url);
    }
  );

  it.each([
    "javascript:alert(1)",
    " JavaScript:alert(1)",
    "java\tscript:alert(1)",
    "vbscript:x",
    "data:text/html,<script>alert(1)</script>"
  ])("drops %s", url => {
    expect(getSafeMarkdownUrl(url)).toBeUndefined();
  });

  it("allows data: URLs only for images", () => {
    const png = "data:image/png;base64,AAAA";
    expect(getSafeMarkdownUrl(png, true)).toBe(png);
    expect(getSafeMarkdownUrl(png)).toBeUndefined();
    expect(getSafeMarkdownUrl("mailto:a@b.co", true)).toBeUndefined();
  });
});

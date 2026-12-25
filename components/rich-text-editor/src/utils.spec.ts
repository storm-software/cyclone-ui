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
import {
  getReadingMinutes,
  htmlToText,
  normalizeUrl,
  textToHtml
} from "./utils";

describe("getReadingMinutes", () => {
  it("rounds up to whole minutes at 200 words a minute", () => {
    expect(getReadingMinutes(0)).toBe(0);
    expect(getReadingMinutes(1)).toBe(1);
    expect(getReadingMinutes(200)).toBe(1);
    expect(getReadingMinutes(201)).toBe(2);
  });
});

describe("normalizeUrl", () => {
  it("keeps web, email and phone links", () => {
    expect(normalizeUrl("https://example.com/a?b=c")).toBe(
      "https://example.com/a?b=c"
    );
    expect(normalizeUrl("HTTP://example.com")).toBe("HTTP://example.com");
    expect(normalizeUrl("mailto:ana@example.com")).toBe(
      "mailto:ana@example.com"
    );
    expect(normalizeUrl("tel:+15550100")).toBe("tel:+15550100");
  });

  it("adds https:// to an address without a scheme", () => {
    expect(normalizeUrl("  example.com/docs ")).toBe(
      "https://example.com/docs"
    );
    expect(normalizeUrl("example.com:8080/path")).toBe(
      "https://example.com:8080/path"
    );
  });

  it("refuses other schemes and empty input", () => {
    expect(normalizeUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeUrl("JavaScript:alert(1)")).toBeNull();
    expect(normalizeUrl("data:text/html,<script>")).toBeNull();
    expect(normalizeUrl("   ")).toBeNull();
  });
});

describe("htmlToText", () => {
  it("puts blocks and line breaks on their own lines", () => {
    expect(
      htmlToText(
        "<h1>Title</h1><p>One<br>two</p><ul><li><p>a</p></li><li><p>b</p></li></ul>"
      )
    ).toBe("Title\nOne\ntwo\n• a\n• b");
  });

  it("drops what isn't text", () => {
    expect(
      htmlToText(
        "<style>p{color:red}</style><!-- note --><script>x()</script><p>Hi</p>"
      )
    ).toBe("Hi");
  });

  it("decodes entities once", () => {
    expect(htmlToText("<p>a &lt;b&gt; &amp;amp;</p>")).toBe("a <b> &amp;");
  });
});

describe("textToHtml", () => {
  it("escapes the text and round-trips through htmlToText", () => {
    const text = "Hi <Ana> & co\n\nSee you";

    expect(textToHtml(text)).toBe(
      "<p>Hi &lt;Ana&gt; &amp; co</p><p></p><p>See you</p>"
    );
    expect(htmlToText(textToHtml(text))).toBe(text);
  });

  it("is empty without text", () => {
    expect(textToHtml(" \n ")).toBe("");
  });
});

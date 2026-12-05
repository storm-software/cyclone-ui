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
import { getReadingMinutes, normalizeUrl } from "./utils";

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

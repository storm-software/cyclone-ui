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

import { BRAND_COLORS } from "../src/brand-colors";
import { getBrandColor } from "../src/get-brand-color";

describe("getBrandColor", () => {
  it("picks the shade for the theme's mode", () => {
    expect(getBrandColor("Claude")).toBe("#d97757");
    expect(
      getBrandColor("Claude", { theme: "light_brand", shade: "inactive" })
    ).toBe(BRAND_COLORS.Claude.light!.inactive);
    expect(
      getBrandColor("Claude", { theme: "dark-high-contrast", shade: "active" })
    ).toBe(BRAND_COLORS.Claude.dark!.active);
  });

  it("falls back to the theme's text color for a color that can't be seen", () => {
    expect(getBrandColor("Github", { theme: "dark" })).toBe("ink");
    expect(getBrandColor("Github", { shade: "inactive" })).toBe("ink-inactive");
    expect(getBrandColor("Duckdb", { theme: "light" })).toBe("ink");
    expect(getBrandColor("Duckdb", { theme: "dark" })).toBe("#fff000");
  });
});

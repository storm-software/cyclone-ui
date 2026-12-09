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
import { formatMonthYear, formatTenure } from "./utils";

describe("formatMonthYear", () => {
  it("shows the short month and year", () => {
    expect(formatMonthYear(new Date(2020, 0, 15))).toBe("Jan 2020");
  });
});

describe("formatTenure", () => {
  it("counts whole months between the start and end months", () => {
    expect(formatTenure(new Date(2022, 0), new Date(2026, 11, 7))).toBe(
      "4 yrs 11 mos"
    );
    expect(formatTenure(new Date(2023, 5), new Date(2024, 5))).toBe("1 yr");
    expect(formatTenure(new Date(2024, 2), new Date(2024, 3))).toBe("1 mo");
  });

  it("shows at least a month", () => {
    expect(formatTenure(new Date(2024, 2, 1), new Date(2024, 2, 20))).toBe(
      "1 mo"
    );
  });
});

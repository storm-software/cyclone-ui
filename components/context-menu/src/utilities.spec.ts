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

import { describe, expect, it, vi } from "vitest";

vi.mock("@cyclone-ui/helpers", async () => ({
  ...(await import("../../../packages/helpers/src/form-size")),
  // v3 size tokens are keyed bare (no `$`).
  getSized: (token: string) =>
    ({ "8xl": 32, "10xl": 42, "12xl": 52 })[token]
}));

import { getContextMenuSize, getSubmenuLift } from "./utilities";

describe("getContextMenuSize", () => {
  it("scales menu text, spacing and indicators with the control", () => {
    const small = getContextMenuSize("sm");
    const medium = getContextMenuSize("md");
    const large = getContextMenuSize("lg");

    expect(medium.fontSize).toBe(16);
    for (const metric of [
      "fontSize",
      "lineHeight",
      "indicatorIconSize",
      "itemFramePaddingHorizontal"
    ] as const) {
      expect(small[metric]).toBeLessThan(medium[metric]);
      expect(large[metric]).toBeGreaterThan(medium[metric]);
    }
  });

  it("uses the small space token for option text vertical padding", () => {
    expect(getContextMenuSize("md").itemTextPaddingVertical).toBe("sm");
  });
});

describe("getSubmenuLift", () => {
  const offsets = [0, 32, 64, 96, 128];

  it("stays in place when the submenu fits", () => {
    expect(getSubmenuLift(offsets, 0, 300)).toBe(0);
    expect(getSubmenuLift(offsets, -20, 300)).toBe(0);
  });

  it("rises by whole items so one lines up with the parent item", () => {
    expect(getSubmenuLift(offsets, 1, 300)).toBe(32);
    expect(getSubmenuLift(offsets, 40, 300)).toBe(64);
    expect(getSubmenuLift(offsets, 96, 300)).toBe(96);
  });

  it("rises just enough when no item can line up within the viewport", () => {
    expect(getSubmenuLift(offsets, 40, 50)).toBe(40);
    expect(getSubmenuLift(offsets, 140, 300)).toBe(140);
  });
});

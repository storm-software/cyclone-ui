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
  buildGrid,
  computeThresholds,
  getKeyTarget,
  getLevelColor,
  resolveRange,
  toIsoDate
} from "./utilities";

const bounds = (range: ReturnType<typeof resolveRange>) => [
  toIsoDate(range.start),
  toIsoDate(range.end)
];

describe("resolveRange", () => {
  it("expands a year, a month and a date pair", () => {
    expect(bounds(resolveRange(2024, []))).toEqual(["2024-01-01", "2024-12-31"]);
    expect(bounds(resolveRange("2024-02", []))).toEqual([
      "2024-02-01",
      "2024-02-29"
    ]);
    expect(bounds(resolveRange(["2025-10-01", "2025-12-31"], []))).toEqual([
      "2025-10-01",
      "2025-12-31"
    ]);
  });

  it("defaults to the 365 days ending on the latest date", () => {
    const data = [
      { date: "2025-06-30", value: 1 },
      { date: "2025-03-01", value: 1 }
    ];
    expect(bounds(resolveRange(undefined, data))).toEqual([
      "2024-07-01",
      "2025-06-30"
    ]);
  });
});

describe("buildGrid", () => {
  it("places days in week columns from the week start", () => {
    // 2025-01-01 is a Wednesday.
    const sunday = buildGrid([], resolveRange(2025, []), "sunday", 4, "quantile");
    expect(sunday.cells).toHaveLength(365);
    expect(sunday.cells[0]).toMatchObject({ row: 3, column: 0 });
    expect(sunday.cells[4]).toMatchObject({ row: 0, column: 1 }); // Sunday, Jan 5
    expect(sunday.weeks).toBe(53);

    const monday = buildGrid([], resolveRange(2025, []), "monday", 4, "quantile");
    expect(monday.cells[0]).toMatchObject({ row: 2, column: 0 });
    expect(monday.cells[5]).toMatchObject({ row: 0, column: 1 }); // Monday, Jan 6
  });

  it("sums values per day, drops days outside the range and spreads levels by quantile", () => {
    const grid = buildGrid(
      [
        { date: "2025-03-01", value: 1 },
        { date: "2025-03-02", value: 2 },
        { date: "2025-03-02", value: 1 },
        { date: "2025-03-03", value: 9 },
        { date: "2025-03-04", value: 100 },
        { date: "2025-04-01", value: 50 }
      ],
      resolveRange("2025-03", []),
      "sunday",
      4,
      "quantile"
    );
    expect(grid.cells.slice(0, 5).map(day => [day.value, day.level])).toEqual([
      [1, 1],
      [3, 2],
      [9, 3],
      [100, 4],
      [0, 0]
    ]);
    expect(grid.cells).toHaveLength(31);
  });

  it("uses explicit thresholds and labels each month start", () => {
    const grid = buildGrid(
      [
        { date: "2025-01-02", value: 2 },
        { date: "2025-01-03", value: 3 },
        { date: "2025-01-04", value: 10 }
      ],
      resolveRange(["2025-01-02", "2025-02-28"], []),
      "sunday",
      4,
      "quantile",
      [10, 3]
    );
    expect(grid.levels).toBe(3);
    expect(grid.cells.slice(0, 3).map(day => day.level)).toEqual([1, 2, 3]);
    expect(grid.monthTicks.map(tick => tick.month)).toEqual([0, 1]);
  });
});

describe("computeThresholds", () => {
  it("splits the min to max span evenly when linear", () => {
    expect(computeThresholds([0, 2, 10], 4, "linear")).toEqual([4, 6, 8]);
  });
});

describe("getLevelColor", () => {
  it("ramps a single color by opacity and indexes a multi-color ramp", () => {
    expect(getLevelColor("k", 1, 4, 1)).toBe(
      "color-mix(in oklab, var(--color-k-0) 25%, transparent)"
    );
    expect(getLevelColor("k", 4, 4, 1)).toBe("var(--color-k-0)");
    expect(getLevelColor("k", 2, 3, 5)).toBe("var(--color-k-2)");
  });
});

describe("getKeyTarget", () => {
  it("moves by day and week and clamps to the range", () => {
    expect(getKeyTarget("ArrowRight", 10, 365)).toBe(17);
    expect(getKeyTarget("ArrowLeft", 3, 365)).toBe(0);
    expect(getKeyTarget("End", 3, 365)).toBe(364);
    expect(getKeyTarget("a", 3, 365)).toBeNull();
  });
});

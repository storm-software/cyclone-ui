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
import { formatIncidentDuration, formatIncidentTime } from "./utils";

const NOW = new Date(2026, 11, 7, 9, 41);

describe("formatIncidentTime", () => {
  it("shows the 24-hour time today and adds the date on other days", () => {
    expect(formatIncidentTime(new Date(2026, 11, 7, 9, 4), NOW)).toBe("09:04");
    expect(formatIncidentTime(new Date(2026, 11, 7, 21, 30), NOW)).toBe(
      "21:30"
    );
    expect(formatIncidentTime(new Date(2026, 11, 6, 23, 58), NOW)).toBe(
      "Dec 6, 23:58"
    );
  });
});

describe("formatIncidentDuration", () => {
  it("rounds down to minutes, then hours and days", () => {
    expect(formatIncidentDuration(30_000)).toBe("<1m");
    expect(formatIncidentDuration(-5_000)).toBe("<1m");
    expect(formatIncidentDuration(37 * 60_000)).toBe("37m");
    expect(formatIncidentDuration(64 * 60_000)).toBe("1h 04m");
    expect(formatIncidentDuration((51 * 60 + 59) * 60_000)).toBe("2d 3h");
  });
});

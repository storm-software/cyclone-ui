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
import { formatApprovalTime } from "./utils";

// Thursday, Dec 18, 2026, 14:30 local time.
const now = new Date(2026, 11, 18, 14, 30);

describe("formatApprovalTime", () => {
  it("shows Now under a minute ago", () => {
    expect(formatApprovalTime(new Date(2026, 11, 18, 14, 29, 30), now)).toBe(
      "Now"
    );
  });

  it("shows the time earlier today", () => {
    const date = new Date(2026, 11, 18, 9, 41);

    expect(formatApprovalTime(date, now)).toBe(
      date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
    );
  });

  it("shows Yesterday for the day before, even just after midnight", () => {
    expect(formatApprovalTime(new Date(2026, 11, 17, 23, 59), now)).toBe(
      "Yesterday"
    );
    expect(
      formatApprovalTime(
        new Date(2026, 11, 17, 23, 59),
        new Date(2026, 11, 18, 0, 5)
      )
    ).toBe("Yesterday");
  });

  it("shows the weekday within the last week", () => {
    const date = new Date(2026, 11, 14, 8);

    expect(formatApprovalTime(date, now)).toBe(
      date.toLocaleDateString(undefined, { weekday: "short" })
    );
  });

  it("shows the date a week or more ago, with the year when it differs", () => {
    const thisYear = new Date(2026, 11, 6, 8);
    const lastYear = new Date(2025, 11, 30, 8);

    expect(formatApprovalTime(thisYear, now)).toBe(
      thisYear.toLocaleDateString(undefined, { month: "short", day: "numeric" })
    );
    expect(formatApprovalTime(lastYear, now)).toBe(
      lastYear.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric"
      })
    );
  });
});

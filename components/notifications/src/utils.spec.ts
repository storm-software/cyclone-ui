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
import { formatNotificationTime, getNotificationDay } from "./utils";

// 00:30 local time, so "5h ago" falls on the previous calendar day.
const NOW = new Date(2026, 10, 30, 0, 30);
const minutesAgo = (minutes: number) =>
  new Date(NOW.getTime() - minutes * 60_000);

describe("getNotificationDay", () => {
  it("groups by calendar day, not by 24 hours", () => {
    expect(getNotificationDay(minutesAgo(20), NOW)).toBe("Today");
    expect(getNotificationDay(minutesAgo(60), NOW)).toBe("Yesterday");
    expect(getNotificationDay(new Date(2026, 10, 28, 23), NOW)).toBe("Earlier");
  });
});

describe("formatNotificationTime", () => {
  it("shortens today's times", () => {
    expect(formatNotificationTime(minutesAgo(0), NOW)).toBe("now");
    expect(formatNotificationTime(minutesAgo(12), NOW)).toBe("12m");
    // A future date (clock skew) reads as now.
    expect(formatNotificationTime(minutesAgo(-5), NOW)).toBe("now");
  });

  it("shows hours later in the day", () => {
    const noon = new Date(2026, 10, 30, 12);
    expect(formatNotificationTime(new Date(2026, 10, 30, 7, 10), noon)).toBe(
      "4h"
    );
  });

  it("names yesterday and counts days within a week", () => {
    expect(formatNotificationTime(minutesAgo(60), NOW)).toBe("Yesterday");
    expect(formatNotificationTime(new Date(2026, 10, 27, 9), NOW)).toBe("3d");
  });

  it("shows a date after a week, with the year when it differs", () => {
    expect(formatNotificationTime(new Date(2026, 10, 2), NOW)).toMatch(/2/);
    expect(formatNotificationTime(new Date(2025, 10, 2), NOW)).toMatch(/2025/);
  });
});

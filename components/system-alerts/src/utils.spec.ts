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
  formatAlertDuration,
  formatAlertTime,
  isAlertBreach,
  matchesAlertQuery
} from "./utils";

describe("formatAlertDuration", () => {
  it("rounds down to minutes, then hours and days", () => {
    expect(formatAlertDuration(30_000)).toBe("<1m");
    expect(formatAlertDuration(38 * 60_000)).toBe("38m");
    expect(formatAlertDuration(64 * 60_000)).toBe("1h 04m");
    expect(formatAlertDuration((51 * 60 + 59) * 60_000)).toBe("2d 3h");
  });
});

describe("formatAlertTime", () => {
  const now = new Date(2026, 11, 7, 15, 0);

  it("adds the date when the time isn't today", () => {
    expect(formatAlertTime(new Date(2026, 11, 7, 14, 2), now)).toBe("14:02");
    expect(formatAlertTime(new Date(2026, 11, 6, 9, 5), now)).toBe(
      "Dec 6, 09:05"
    );
  });
});

describe("isAlertBreach", () => {
  it("compares in the rule's direction", () => {
    expect(isAlertBreach(9, 8)).toBe(true);
    expect(isAlertBreach(8, 8)).toBe(false);
    expect(isAlertBreach(85, 90, "below")).toBe(true);
    expect(isAlertBreach(95, 90, "below")).toBe(false);
    expect(isAlertBreach(100, undefined)).toBe(false);
  });
});

describe("matchesAlertQuery", () => {
  const alert = {
    title: "Checkout p99 above budget",
    service: "payments-edge",
    condition: "p99 latency > 8s for 5m"
  };

  it("matches the title, service or condition, ignoring case", () => {
    expect(matchesAlertQuery(alert, "")).toBe(true);
    expect(matchesAlertQuery(alert, "  CHECKOUT ")).toBe(true);
    expect(matchesAlertQuery(alert, "payments")).toBe(true);
    expect(matchesAlertQuery(alert, "latency")).toBe(true);
    expect(matchesAlertQuery(alert, "queue")).toBe(false);
  });
});

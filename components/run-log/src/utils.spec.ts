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
import { formatRunDuration, formatRunTime } from "./utils";

describe("formatRunDuration", () => {
  it("shows tenths of a second under a minute", () => {
    expect(formatRunDuration(0)).toBe("0.0s");
    expect(formatRunDuration(9_840)).toBe("9.8s");
    expect(formatRunDuration(59_940)).toBe("59.9s");
  });

  it("switches to minutes at a minute, after rounding", () => {
    expect(formatRunDuration(59_960)).toBe("1m 00s");
    expect(formatRunDuration(125_000)).toBe("2m 05s");
  });
});

describe("formatRunTime", () => {
  it("reads like a stopwatch", () => {
    expect(formatRunTime(0)).toBe("0:00.0");
    expect(formatRunTime(5_200)).toBe("0:05.2");
    expect(formatRunTime(59_960)).toBe("1:00.0");
    expect(formatRunTime(754_300)).toBe("12:34.3");
    // Clock skew before the start reads as the start.
    expect(formatRunTime(-300)).toBe("0:00.0");
  });
});

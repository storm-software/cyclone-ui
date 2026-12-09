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
import { formatUptime, getSystemStatusLevel, getUptime } from "./utils";

describe("getUptime", () => {
  it("averages the ticks with data", () => {
    expect(
      getUptime([
        { status: "none" },
        { status: "up" },
        { status: "degraded" },
        { status: "down", uptime: 97 }
      ])
    ).toBe(99);
    // A down tick without an uptime counts as fully down.
    expect(getUptime([{ status: "up" }, { status: "down" }])).toBe(50);
    expect(getUptime([{ status: "none" }])).toBeUndefined();
  });
});

describe("formatUptime", () => {
  it("cuts to the given decimals instead of rounding up to 100%", () => {
    expect(formatUptime(99.937)).toBe("99.93%");
    expect(formatUptime(99.9999)).toBe("99.99%");
    expect(formatUptime(99.937, 3)).toBe("99.937%");
    expect(formatUptime(100)).toBe("100%");
  });
});

describe("getSystemStatusLevel", () => {
  it("takes the worst latest status", () => {
    expect(getSystemStatusLevel(["up", "up"])).toBe("operational");
    expect(getSystemStatusLevel(["up", "none"])).toBe("operational");
    expect(getSystemStatusLevel(["up", "degraded"])).toBe("degraded");
    expect(getSystemStatusLevel(["degraded", "down"])).toBe("partial-outage");
    expect(getSystemStatusLevel(["down", "down"])).toBe("major-outage");
    expect(getSystemStatusLevel(["none", "none"])).toBe("unknown");
    expect(getSystemStatusLevel([])).toBe("unknown");
  });
});

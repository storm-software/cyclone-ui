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
import { getAPIKeyScopeTheme, maskAPIKey } from "./utils";

const dots = (count: number) => "•".repeat(count);

describe("maskAPIKey", () => {
  it("keeps the prefix and last four characters, at the key's length", () => {
    const key = "cyc_live_8fc2a41d9b7e4c06e1f0a5d3";

    expect(maskAPIKey(key)).toBe(`cyc_live_${dots(20)}a5d3`);
    expect(maskAPIKey(key)).toHaveLength(key.length);
  });

  it("masks a preview to the same shape as a full key", () => {
    expect(maskAPIKey("cyc_svc_7d2e")).toBe(`cyc_svc_${dots(16)}7d2e`);
  });

  it("uses the last separator, dashes included", () => {
    expect(maskAPIKey("sk-ant-api03-abcdefghijklmnopqrst")).toBe(
      `sk-ant-api03-${dots(16)}qrst`
    );
  });

  it("never treats a separator in the last four characters as the prefix", () => {
    expect(maskAPIKey("abcdefghij_xyz")).toBe(`${dots(16)}_xyz`);
  });
});

describe("getAPIKeyScopeTheme", () => {
  it("colors scopes by how much they allow, ignoring case", () => {
    expect(getAPIKeyScopeTheme("Admin")).toBe("danger");
    expect(getAPIKeyScopeTheme("Read & write")).toBe("warning");
    expect(getAPIKeyScopeTheme("write")).toBe("warning");
    expect(getAPIKeyScopeTheme("Read")).toBe("info");
  });

  it("checks the given themes first, and leaves unknown scopes neutral", () => {
    expect(getAPIKeyScopeTheme("Read", { Read: "success" })).toBe("success");
    expect(getAPIKeyScopeTheme("Billing", { Billing: "discovery" })).toBe(
      "discovery"
    );
    expect(getAPIKeyScopeTheme("Billing")).toBeUndefined();
  });
});

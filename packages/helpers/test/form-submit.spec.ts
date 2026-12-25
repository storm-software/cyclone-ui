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

import { afterEach, describe, expect, it, vi } from "vitest";
import { registerNativeForm, submitForm } from "../src/form-submit";

vi.mock("@tamagui/core", () => ({ isWeb: false }));

describe("submitForm on native", () => {
  const cleanups: (() => void)[] = [];
  const register = (name: string, submit: () => void) => {
    const cleanup = registerNativeForm(name, submit);
    cleanups.push(cleanup);

    return cleanup;
  };

  afterEach(() => {
    cleanups.splice(0).forEach(cleanup => cleanup());
  });

  it("submits only the form with that name", () => {
    const first = vi.fn();
    const second = vi.fn();
    register("first", first);
    register("second", second);
    submitForm("second");

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("does nothing once the form unmounted", () => {
    const submit = vi.fn();
    register("form", submit)();
    submitForm("form");

    expect(submit).not.toHaveBeenCalled();
  });

  it("keeps a newer form when an older one of that name unmounts", () => {
    const newer = vi.fn();
    const unmountOlder = register("form", vi.fn());
    register("form", newer);
    unmountOlder();
    submitForm("form");

    expect(newer).toHaveBeenCalledTimes(1);
  });
});

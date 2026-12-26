/* -------------------------------------------------------------------

                   🗲 Storm Software - Cyclone UI

 This code was released as part of the Cyclone UI project. Cyclone UI
 is maintained by Storm Software under the Apache-2.0 license, and is
 free for commercial and private use. For more information, please visit
 https://stormsoftware.com/licenses/projects/cyclone-ui.

 SPDX-License-Identifier: Apache-2.0

 ------------------------------------------------------------------- */

import { expect, it } from "vitest";
import { isFollowingEnd } from "./ScrollView";

it("follows the end until the reader scrolls up, and again once back", () => {
  const at = (following: boolean, top: number, lastTop: number) =>
    isFollowingEnd(following, { top, lastTop, distance: 100 - top });

  expect(at(true, 100, 90)).toBe(true);
  // Content grew: the end moved away without a scroll up.
  expect(at(true, 60, 60)).toBe(true);
  expect(at(true, 50, 60)).toBe(false);
  expect(at(false, 70, 50)).toBe(false);
  expect(at(false, 96, 70)).toBe(true);
});

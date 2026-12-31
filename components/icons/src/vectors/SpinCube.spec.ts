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
import { projectSpinCube, SPIN_CUBE_STROKE_WIDTHS } from "./SpinCube";

const vertices = (points: string) =>
  points.split(" ").map(point => point.split(",").map(Number));

describe("projectSpinCube", () => {
  it("draws the front face last, square to the viewer", () => {
    const faces = projectSpinCube(0, 0, 0.4);
    const [topLeft, , bottomRight] = vertices(faces.at(-1)!.points);

    // Perspective keeps the sides in view, behind the front face
    expect(faces).toHaveLength(6);
    expect(topLeft![0]).toBeLessThan(12 - 13.5 / 2);
    expect(topLeft![0]! + bottomRight![0]!).toBeCloseTo(24);
    expect(faces.at(-1)!.depth).toBe(1);
  });

  it("shows all six faces at the still angle", () => {
    expect(projectSpinCube(-24, 36, 0.4)).toHaveLength(6);
  });

  it.each(Object.entries(SPIN_CUBE_STROKE_WIDTHS))(
    "keeps the %s edges inside the view box, back to front, at every angle",
    (_variant, strokeWidth) => {
      for (let x = 0; x < 360; x += 15) {
        for (let y = 0; y < 360; y += 15) {
          const faces = projectSpinCube(x, y, strokeWidth);
          const depths = faces.map(face => face.depth);
          const values = faces.flatMap(face => vertices(face.points).flat());

          expect(depths).toEqual([...depths].sort((a, b) => a - b));
          expect(Math.min(...values)).toBeGreaterThanOrEqual(strokeWidth / 2);
          expect(Math.max(...values)).toBeLessThanOrEqual(24 - strokeWidth / 2);
        }
      }
    }
  );
});

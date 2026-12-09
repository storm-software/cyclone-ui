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

import {
  clampAvatarCrop,
  getAvatarColor,
  getAvatarCropRect,
  getAvatarInitials,
  AVATAR_COLORS,
  getAvatarTextColor
} from "./utilities";

describe("avatar crop", () => {
  it("centers a cover crop on a landscape image", () => {
    expect(getAvatarCropRect(400, 200, { x: 0, y: 0, zoom: 1 })).toEqual({
      x: 100,
      y: 0,
      size: 200
    });
  });

  it("keeps the image covering the window when panned", () => {
    // The landscape image is 2 windows wide, so it pans at most half a window.
    expect(clampAvatarCrop(400, 200, { x: 5, y: 5, zoom: 1 })).toEqual({
      x: 0.5,
      y: 0,
      zoom: 1
    });
    // Panned fully right, the crop is the image's left edge.
    expect(getAvatarCropRect(400, 200, { x: 0.5, y: 0, zoom: 1 }).x).toBe(0);
  });

  it("zooms out past the cover fit, keeping the image inside the window", () => {
    // At 0.5x the 400x200 image is 1 x 0.5 windows: it can't pan across, and
    // moves at most a quarter window up or down.
    expect(clampAvatarCrop(400, 200, { x: 5, y: 5, zoom: 0.1 })).toEqual({
      x: 0,
      y: 0.25,
      zoom: 0.5
    });
    // The crop is a 400px square centered on the whole image.
    expect(getAvatarCropRect(400, 200, { x: 0, y: 0, zoom: 0.5 })).toEqual({
      x: 0,
      y: -100,
      size: 400
    });
  });

  it("crops the zoomed-in, panned square", () => {
    // At 2x on a 200px square image, the window covers 100px; panning the
    // image up-left by a quarter window moves the crop down-right by 25px.
    expect(
      getAvatarCropRect(200, 200, { x: -0.25, y: -0.25, zoom: 2 })
    ).toEqual({ x: 75, y: 75, size: 100 });
  });
});

describe("avatar initials", () => {
  it("takes the first letters of the first and last words", () => {
    expect(getAvatarInitials(" ada  king lovelace ")).toBe("AL");
    expect(getAvatarInitials("cher")).toBe("C");
    expect(getAvatarInitials("   ")).toBe("");
  });

  it("skips punctuation and symbols unless nothing else is left", () => {
    expect(getAvatarInitials("User (Admin)")).toBe("UA");
    expect(getAvatarInitials('"Ada" - Lovelace!')).toBe("AL");
    expect(getAvatarInitials("@élodie")).toBe("É");
    expect(getAvatarInitials("?? !!")).toBe("?!");
  });
});

describe("avatar color", () => {
  it("picks the same color for the same name", () => {
    expect(getAvatarColor("Ada Lovelace")).toEqual(
      getAvatarColor(" Ada Lovelace ")
    );
  });

  it("spreads names over every palette color", () => {
    const colors = new Set(
      Array.from(
        { length: 500 },
        (_, i) => getAvatarColor(`user-${i}`).background
      )
    );
    expect(colors.size).toBe(AVATAR_COLORS.length);
  });

  it("keeps 4.5:1 contrast between every palette color and its text", () => {
    const luminance = (hex: string) => {
      const [r, g, b] = [1, 3, 5]
        .map(i => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
        .map(c => (c <= 0.039_28 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    for (const color of AVATAR_COLORS) {
      const l = luminance(color);
      const ratio =
        getAvatarTextColor(color) === "white" ? 1.05 / (l + 0.05) : (l + 0.05) / 0.05;
      expect(ratio, color).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("gives palette colors a contrasting text color, in any case", () => {
    expect(getAvatarTextColor("#7c3aed")).toBe("white");
    expect(getAvatarTextColor("#3B82F6")).toBe("black");
    expect(getAvatarTextColor("#123456")).toBeUndefined();
  });
});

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

/** The crop window's position over the image. */
export interface AvatarCrop {
  /** The image center's offset from the window center, in window widths. */
  x: number;
  /** The image center's offset from the window center, in window heights. */
  y: number;
  /** `1` is the smallest zoom that still covers the window; below it the image is letterboxed. */
  zoom: number;
}

export const AVATAR_CROP_MIN_ZOOM = 0.5;
export const AVATAR_CROP_MAX_ZOOM = 3;

// ponytail: fixed output size; add a prop when an app needs larger uploads.
/** The cropped image's side length, in pixels (smaller crops keep their size). */
const AVATAR_CROP_OUTPUT_SIZE = 512;

/**
 * The image's size in window units: at a zoom of `1` its short side spans the window.
 *
 * @param width - The image's natural width.
 * @param height - The image's natural height.
 * @param zoom - The crop zoom.
 * @returns The image's width and height, in window units.
 */
export const getAvatarCropScale = (
  width: number,
  height: number,
  zoom: number
) => {
  const short = Math.min(width, height);

  return { width: (width / short) * zoom, height: (height / short) * zoom };
};

const clamp = (value: number, max: number) =>
  Math.min(max, Math.max(-max, value));

/**
 * Clamps the zoom to `[AVATAR_CROP_MIN_ZOOM, AVATAR_CROP_MAX_ZOOM]` and the offset so the image covers the
 * window on each axis it's larger than, and stays inside the window on each axis it's smaller than.
 *
 * @param width - The image's natural width.
 * @param height - The image's natural height.
 * @param crop - The requested crop.
 * @returns The nearest valid crop.
 */
export const clampAvatarCrop = (
  width: number,
  height: number,
  crop: AvatarCrop
): AvatarCrop => {
  const zoom = Math.min(
    AVATAR_CROP_MAX_ZOOM,
    Math.max(AVATAR_CROP_MIN_ZOOM, crop.zoom)
  );
  const scale = getAvatarCropScale(width, height, zoom);

  return {
    x: clamp(crop.x, Math.abs(scale.width - 1) / 2),
    y: clamp(crop.y, Math.abs(scale.height - 1) / 2),
    zoom
  };
};

/**
 * The square of the image (in natural pixels) under the crop window.
 *
 * @param width - The image's natural width.
 * @param height - The image's natural height.
 * @param crop - The crop.
 * @returns The left, top and side length of the square.
 */
export const getAvatarCropRect = (
  width: number,
  height: number,
  crop: AvatarCrop
) => {
  const scale = getAvatarCropScale(width, height, crop.zoom);
  // Natural pixels per window unit, which is also the square's side length.
  const size = Math.min(width, height) / crop.zoom;

  return {
    x: (scale.width / 2 - crop.x - 0.5) * size,
    y: (scale.height / 2 - crop.y - 0.5) * size,
    size
  };
};

/**
 * Draws the part of `image` under the crop window to a square image file.
 *
 * @param image - The loaded image.
 * @param crop - The crop.
 * @param file - The picked file, whose name and type the result follows.
 * @returns The cropped image: a JPEG for JPEG photos, otherwise a PNG (which keeps transparency).
 */
export const cropAvatarImage = async (
  image: HTMLImageElement,
  crop: AvatarCrop,
  file: File
): Promise<File> => {
  const rect = getAvatarCropRect(image.naturalWidth, image.naturalHeight, crop);
  const side = Math.max(
    1,
    Math.min(AVATAR_CROP_OUTPUT_SIZE, Math.round(rect.size))
  );
  const canvas = document.createElement("canvas");
  canvas.width = side;
  canvas.height = side;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("The browser cannot draw the cropped image.");
  }

  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    rect.x,
    rect.y,
    rect.size,
    rect.size,
    0,
    0,
    side,
    side
  );

  const jpeg = file.type === "image/jpeg";
  const type = jpeg ? "image/jpeg" : "image/png";
  const blob = await new Promise<Blob | null>(resolve => {
    canvas.toBlob(resolve, type, 0.92);
  });
  if (!blob) {
    throw new Error("The browser cannot encode the cropped image.");
  }

  return new File(
    [blob],
    `${file.name.replace(/\.[^.]*$/, "")}.${jpeg ? "jpg" : "png"}`,
    { type }
  );
};

/**
 * The first letters of the first and last words of a name. Punctuation and symbols are skipped, so "User (Admin)" is "UA", unless the name has no letters or digits at all.
 *
 * @param name - A name, such as "Ada Lovelace".
 * @returns The initials, such as "AL".
 */
export const getAvatarInitials = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.flatMap(word => word.match(/[\p{L}\p{N}]/u)?.[0] ?? []);
  const chars =
    letters.length > 0 ? letters : words.map(word => Array.from(word)[0]!);

  return (chars.length > 1 ? [chars[0]!, chars.at(-1)!] : chars)
    .join("")
    .toUpperCase();
};

// Saturated hues in the style of `@cyclone-ui/color-swatches`' defaults
// (which are all included), with deeper shades between them so names spread
// over 24 colors. Each keeps 4.5:1 or more with its text color.
export const AVATAR_COLORS = [
  "#EF4444",
  "#F97316",
  "#EA580C",
  "#F59E0B",
  "#D97706",
  "#EAB308",
  "#84CC16",
  "#22C55E",
  "#16A34A",
  "#10B981",
  "#14B8A6",
  "#0D9488",
  "#06B6D4",
  "#0EA5E9",
  "#3B82F6",
  "#2563EB",
  "#6366F1",
  "#8B5CF6",
  "#7C3AED",
  "#A855F7",
  "#D946EF",
  "#EC4899",
  "#DB2777",
  "#F43F5E"
] as const;

// The palette colors where white beats black text.
const WHITE_TEXT_COLORS = new Set(["#2563EB", "#7C3AED", "#DB2777"]);

/**
 * The text color for a palette background: black, or white on the deeper blue, violet and pink, where it contrasts more.
 *
 * @param background - A hex color, in any case.
 * @returns `"black"` or `"white"`, or `undefined` for a color outside the palette.
 */
export const getAvatarTextColor = (background: string) => {
  const hex = background.toUpperCase();
  if (!(AVATAR_COLORS as readonly string[]).includes(hex)) {
    return undefined;
  }

  return WHITE_TEXT_COLORS.has(hex) ? "white" : "black";
};

/**
 * A background color from the avatar palette, picked by a hash of the name, so a name always gets the same color. Also returns a text color that contrasts with it at 4.5:1 or more.
 *
 * @param name - A name, such as "Ada Lovelace".
 * @returns The `background` and text `color`.
 */
export const getAvatarColor = (name: string) => {
  let hash = 0;
  for (const char of name.trim()) {
    hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  }
  const background = AVATAR_COLORS[hash % AVATAR_COLORS.length]!;

  return { background, color: getAvatarTextColor(background)! };
};

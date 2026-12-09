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

import type { Color, ColorChannel } from "@react-stately/color";

// The color helpers live with the swatches, which use them too.
export {
  CHECKERBOARD,
  formatColor,
  getSwatchBackground,
  toColor
} from "@cyclone-ui/color-swatches";

const HUES = [0, 60, 120, 180, 240, 300, 360];

/**
 * Build a color slider's track gradient, the same one React Aria uses. The
 * end stops are inset by half the thumb, so the thumb's center always sits on
 * the color it selects.
 *
 * @param color - The slider's display color, in the slider's color space.
 * @param channel - The channel the slider sets.
 * @param inset - Half the thumb width, in pixels.
 * @returns The CSS gradient.
 */
export const getColorSliderBackground = (
  color: Color,
  channel: ColorChannel,
  inset: number
) => {
  const { minValue, maxValue } = color.getChannelRange(channel);
  const stops =
    channel === "hue"
      ? HUES
      : // A middle stop keeps the hue visible between black and white.
        channel === "lightness"
        ? [minValue, (minValue + maxValue) / 2, maxValue]
        : [minValue, maxValue];
  const colors = stops.map(value =>
    color.withChannelValue(channel, value).toString("css")
  );
  colors[0] += ` ${inset}px`;
  colors[colors.length - 1] += ` calc(100% - ${inset}px)`;

  return `linear-gradient(to right, ${colors.join(", ")})`;
};

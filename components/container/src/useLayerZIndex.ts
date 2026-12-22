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

"use client";

import { useState } from "react";

// Tamagui gives every top-level dialog and modal sheet portal the same z-index
// (`stackZIndex` 100000 plus its first layer's 5001), so whichever portal
// mounted last paints on top, whatever order they opened in. Steps of 100
// leave room for the portals nested in a layer (popovers, selects), which
// Tamagui stacks 1 above it.
let lastLayerZIndex = 105_001;

const nextLayerZIndex = () => (lastLayerZIndex += 100);

/**
 * The z-index for a floating layer's portal (a dialog or sheet), taken each
 * time `open` turns `true`, so the layer paints above every layer opened
 * before it: a dialog opened from a sheet, or a sheet from a dialog. Kept
 * after closing for the exit animation; `undefined` until the first open.
 */
export const useLayerZIndex = (open: boolean) => {
  const [layer, setLayer] = useState<{ open: boolean; zIndex?: number }>({
    open: false
  });

  if (open !== layer.open) {
    setLayer({ open, zIndex: open ? nextLayerZIndex() : layer.zIndex });
  }

  return layer.zIndex;
};

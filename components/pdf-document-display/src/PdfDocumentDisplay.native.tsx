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

import { PdfIcon } from "@cyclone-ui/icons/vectors";
import { createStyledHOC, View } from "@tamagui/core";
import type {
  PdfDocumentDisplayProps,
  PdfDocumentDisplay as WebPdfDocumentDisplay
} from "./PdfDocumentDisplay";

export type { PdfDocumentDisplayProps } from "./PdfDocumentDisplay";

// react-pdf (pdf.js) renders into the DOM, and pdf.js's build doesn't even
// parse on Hermes, so native shows the PDF icon the web version shows while a
// document loads.
export const PdfDocumentDisplay: typeof WebPdfDocumentDisplay = createStyledHOC(
  View,
  (
    {
      src: _src,
      onLoadProgress: _onLoadProgress,
      onLoadSuccess: _onLoadSuccess,
      onLoadError: _onLoadError,
      pageNumber: _pageNumber,
      pageProps: _pageProps,
      hideContextMenu: _hideContextMenu,
      ...props
    }: PdfDocumentDisplayProps,
    forwardedRef
  ) => (
    <View ref={forwardedRef} {...props}>
      <PdfIcon width="100%" height="100%" />
    </View>
  )
);

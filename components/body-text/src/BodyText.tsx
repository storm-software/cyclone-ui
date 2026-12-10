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

import type { GetProps, TamaguiElement } from "@tamagui/core";
import { createStyledHOC, styled } from "@tamagui/core";
import { SizableText } from "@tamagui/text";
import type { ForwardedRef } from "react";

export const BodyTextBase = styled(SizableText, {
  displayName: "BodyText",
  render: "p",
  color: "ink",
  fontFamily: "body",
  size: "md",
  fontWeight: "normal"
});

export const BodyText = createStyledHOC(
  BodyTextBase,
  (
    { color, ...props }: GetProps<typeof BodyTextBase>,
    forwardedRef: ForwardedRef<TamaguiElement>
  ) => (
    // `ink` stays a style default, even for `color={undefined}`: as a prop it
    // would beat the color a `styled(BodyText)` layer passes down as a class
    // (a field's error message showed in `ink`, not its theme's color).
    <BodyTextBase
      ref={forwardedRef}
      {...props}
      {...(color === undefined ? undefined : { color })}
    />
  ),
  { displayName: "BodyText" }
);

export type BodyTextProps = GetProps<typeof BodyText>;

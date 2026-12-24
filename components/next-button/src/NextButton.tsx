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

import type { ButtonProps } from "@cyclone-ui/button";
import { Button } from "@cyclone-ui/button";
import { RightArrow } from "@cyclone-ui/icons/vectors";
import { useHover } from "@stryke/hooks";
import type { TamaguiComponent, TamaguiElement } from "@tamagui/core";
import { createStyledHOC, isWeb, useComposedRefs, View } from "@tamagui/core";
import { XStack } from "@tamagui/stacks";
import type { Ref } from "react";

// Declared here rather than picked from the arrow's props: where a consumer's
// react-native types give those an index signature, `Pick` makes the prop
// required.
export type NextButtonProps = ButtonProps & {
  hideText?: boolean;
  /** Animate the arrow shrinking back when the hover ends, instead of snapping. */
  animateShrink?: boolean;
};

export const NextButton: TamaguiComponent<NextButtonProps, TamaguiElement> =
  createStyledHOC(
    Button,
    (
      {
        children,
        hideText = false,
        animateShrink = false,
        ...props
      }: NextButtonProps,
      forwardedRef
    ) => {
      const [hoverRef, hovering] = useHover();
      // `useHover` adds DOM listeners, which native refs do not have.
      const ref = useComposedRefs(
        forwardedRef,
        isWeb ? (hoverRef as Ref<TamaguiElement>) : undefined
      );

      return (
        <Button
          ref={ref}
          aria-label="Next"
          tooltip="Next"
          justifyContent="center"
          {...props}>
          <View display="unset">
            <XStack gap="2xl" alignItems="center">
              {!hideText && <Button.Text>{children || "Next"}</Button.Text>}
              <Button.Icon>
                <RightArrow
                  fitContent
                  isComplete={hovering}
                  animateShrink={animateShrink}
                />
              </Button.Icon>
            </XStack>
          </View>
        </Button>
      );
    }
  );

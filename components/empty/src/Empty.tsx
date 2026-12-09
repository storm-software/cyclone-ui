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

import { BodyText } from "@cyclone-ui/body-text";
import { HeadingExtraSmallText } from "@cyclone-ui/heading-text";
import { ThemeableIcon } from "@cyclone-ui/icons";
import {
  createStyledHOC,
  styled,
  View,
  withStaticProperties
} from "@tamagui/core";
import { YStack } from "@tamagui/stacks";
import type { GetProps } from "@tamagui/web";

/**
 * The frame: a centered column that grows to fill its parent. Its border is
 * dashed but has no width, so `borderWidth={1}` outlines it.
 */
const EmptyFrame = styled(YStack, {
  displayName: "Empty",
  flexGrow: 1,
  width: "100%",
  minWidth: 0,
  alignItems: "center",
  justifyContent: "center",
  gap: "7xl",
  padding: "10xl max-md:7xl",
  borderRadius: "lg",
  // Without a width, the web falls back to `medium` once a style is set.
  borderWidth: 0,
  borderStyle: "dashed",
  borderColor: "border"
});

/** The media, title and description, in a column up to 384px wide. */
const EmptyHeader = styled(YStack, {
  displayName: "EmptyHeader",
  maxWidth: 384,
  alignItems: "center",
  gap: "xl"
});

export type EmptyMediaVariant = "default" | "icon";

const EmptyMediaFrame = styled(View, {
  displayName: "EmptyMedia",
  flexShrink: 0,
  alignItems: "center",
  justifyContent: "center",
  marginBottom: "xl",

  variants: {
    variant: {
      // Shows an avatar or an image as it is.
      default: {
        backgroundColor: "transparent"
      },
      // A tile behind a single icon.
      icon: {
        width: 56,
        height: 56,
        borderRadius: "lg",
        borderWidth: 1,
        borderColor: "hairline",
        backgroundColor: "elevated"
      }
    }
  } as const,

  defaultVariants: {
    variant: "default"
  }
});

/**
 * An icon, an avatar or an image above the title. With `variant="icon"` the
 * icon is drawn at 32px in the `emphasis` color, and the tile is hidden from
 * screen readers.
 */
const EmptyMedia = createStyledHOC(
  EmptyMediaFrame,
  ({ children, ...props }, forwardedRef) => {
    const isIcon = props.variant === "icon";

    return (
      <EmptyMediaFrame
        ref={forwardedRef}
        aria-hidden={isIcon || undefined}
        {...props}>
        {isIcon ? (
          <ThemeableIcon color="emphasis" size={32}>
            {children}
          </ThemeableIcon>
        ) : (
          children
        )}
      </EmptyMediaFrame>
    );
  },
  {
    displayName: "Empty.Media"
  }
);

/** The title, as an `<h3>`. Set `render` to match the page's outline. */
const EmptyTitle = styled(HeadingExtraSmallText, {
  displayName: "EmptyTitle",
  render: "h3",
  textAlign: "center"
});

/**
 * The text under the title, in `BodyText`'s `ink` color: `subtle` is below
 * 4.5:1 contrast on light surfaces.
 */
const EmptyDescription = styled(BodyText, {
  displayName: "EmptyDescription",
  size: "sm",
  // After `size`, whose font weight would otherwise be bold.
  fontWeight: "normal",
  textAlign: "center"
});

/** The actions under the header, such as buttons, a search field or links. */
const EmptyContent = styled(YStack, {
  displayName: "EmptyContent",
  width: "100%",
  maxWidth: 384,
  minWidth: 0,
  alignItems: "center",
  gap: "4xl"
});

export type EmptyProps = GetProps<typeof EmptyFrame>;
export type EmptyHeaderProps = GetProps<typeof EmptyHeader>;
export type EmptyMediaProps = GetProps<typeof EmptyMedia>;
export type EmptyTitleProps = GetProps<typeof EmptyTitle>;
export type EmptyDescriptionProps = GetProps<typeof EmptyDescription>;
export type EmptyContentProps = GetProps<typeof EmptyContent>;

export const Empty = withStaticProperties(EmptyFrame, {
  Header: EmptyHeader,
  Media: EmptyMedia,
  Title: EmptyTitle,
  Description: EmptyDescription,
  Content: EmptyContent
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`Empty.Title` is undefined on the server).
 */
export { EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle };

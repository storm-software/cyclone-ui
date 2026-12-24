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

import { Button } from "@cyclone-ui/button";
import {
  ChevronDoubleRight,
  ChevronRight,
  DotsHorizontal
} from "@cyclone-ui/icons";
import { Link } from "@cyclone-ui/link";
import type { LinkTextExtraProps } from "@cyclone-ui/link-text";
import { Popover } from "@cyclone-ui/popover";
import type { FontSizeTokens, GetProps, ThemeName } from "@tamagui/core";
import {
  createStyledContext,
  createStyledHOC,
  styled,
  Text,
  Theme,
  View
} from "@tamagui/core";
import { XGroup } from "@tamagui/group";
import { withStaticProperties } from "@tamagui/helpers";
import { XStack, YStack } from "@tamagui/stacks";
import type { TextContextStyles } from "@tamagui/text";
import { SizableText } from "@tamagui/text";
import type { ReactNode } from "react";
import { Children, createContext, use, useCallback, useState } from "react";
import { getBreadcrumbCollapse } from "./utilities";

export type BreadcrumbVariant = "chevron" | "double" | "slash";

export type BreadcrumbContextProps = TextContextStyles & {
  theme?: ThemeName | null;
} & {
  size: FontSizeTokens;
  separator: BreadcrumbVariant;
} & Pick<
    LinkTextExtraProps,
    "variant" | "mixed" | "inverse" | "faded" | "themed"
  >;

export const BreadcrumbContext = createStyledContext<
  BreadcrumbContextProps,
  "size" | "separator" | "variant" | "mixed" | "inverse" | "faded" | "themed"
>(
  {
    size: true,
    separator: "slash",
    variant: "base",
    mixed: false,
    inverse: false,
    faded: true,
    themed: false
  } as BreadcrumbContextProps,
  {
    // Only the keys that styled consumers declare as variants; v3 forwards every
    // injected context key that is not a variant to the DOM element.
    keys: ["size"]
  }
);

// Set inside the collapsed breadcrumbs menu, where `Breadcrumb.Item` renders a
// menu row instead of a link and separator. Pressing a row closes the menu.
const BreadcrumbMenuContext = createContext<(() => void) | null>(null);

const BREADCRUMB_MENU_VIEWPORT_PADDING = 10;

export interface BreadcrumbExtraProps {
  /**
   * The name of the current page, displayed after the links
   */
  currentName: string;

  /**
   * The maximum number of breadcrumbs to display, including the current page.
   * When there are more, the middle links collapse into a menu behind a
   * `DotsThree` button.
   *
   * @defaultValue 8
   */
  maxItems?: number;

  /**
   * The number of breadcrumbs to display before the collapsed menu
   *
   * @defaultValue 1
   */
  itemsBeforeCollapse?: number;

  /**
   * The number of breadcrumbs to display after the collapsed menu, including
   * the current page
   *
   * @defaultValue 1
   */
  itemsAfterCollapse?: number;

  /**
   * The accessible label of the button that opens the collapsed menu
   *
   * @defaultValue "Show path"
   */
  expandText?: string;
}

// A plain stack rather than `styled(XGroup)`, which never hands `transition`
// to the rendered frame; the group lives in a `display: contents` `XGroup`.
const BreadcrumbFrame = styled(XStack, {
  displayName: "Breadcrumb",
  context: BreadcrumbContext,
  transition: "200ms",
  alignItems: "center",
  // A trail longer than a phone is wide continues on the next line.
  flexWrap: "wrap",
  flexShrink: 1,
  gap: "4xl",

  variants: {
    size: {
      xs: { gap: "2xl" },
      sm: { gap: "3xl" },
      md: { gap: "4xl" },
      lg: { gap: "7xl" }
    }
  } as const
});

const BreadcrumbCurrent = styled(Text, {
  displayName: "BreadcrumbCurrent",
  context: BreadcrumbContext,

  theme: "base",
  transition: "200ms",
  cursor: "default",
  color: "primary",
  verticalAlign: "middle",
  fontFamily: "display",

  variants: {
    size: {
      xs: {
        fontSize: "xs",
        lineHeight: "xs",
        fontWeight: "medium"
      },
      sm: {
        fontSize: "sm",
        lineHeight: "sm",
        fontWeight: "medium"
      },
      md: {
        fontSize: "md",
        lineHeight: "md",
        fontWeight: "medium"
      },
      lg: {
        fontSize: "lg",
        lineHeight: "md",
        fontWeight: "semibold"
      }
    }
  } as const,

  defaultVariants: {
    size: "sm"
  }
});

/**
 * The resting text color of `LinkText` for the breadcrumb's variant, so the menu
 * button reads as one of the links. Icons take a single SVG color, so there are
 * no hover or press clauses.
 */
const getBreadcrumbEllipsisColor = ({
  variant = "base",
  mixed,
  inverse,
  themed
}: Pick<
  BreadcrumbContextProps,
  "variant" | "mixed" | "inverse" | "themed"
>) => {
  const link = themed ? "primary" : "link";

  return variant === "base" || (mixed && inverse) ? link : variant;
};

// Not a bare `SizableText`: its default `color: "color"` isn't a Cyclone theme
// value, so Tamagui warns `unknown color "color"` whenever one renders.
const BreadcrumbSlash = styled(SizableText, {
  displayName: "BreadcrumbSlash",
  color: "border"
});

const BreadcrumbSeparator = () => {
  const { separator, size } = BreadcrumbContext.useStyledContext();

  if (separator === "chevron") {
    return <ChevronRight color="border" size="2xl" variant="bold" />;
  } else if (separator === "double") {
    return <ChevronDoubleRight color="border" size="2xl" variant="bold" />;
  } else if (separator === "slash") {
    return (
      <BreadcrumbSlash
        fontFamily="body"
        fontSize={size === "lg" ? "md" : size === "xs" ? "xs" : "sm"}
        lineHeight="sm"
        fontWeight={
          size === "xs" || size === "sm"
            ? "medium"
            : size === "lg"
              ? "black"
              : "bold"
        }>
        /
      </BreadcrumbSlash>
    );
  }

  return null;
};

interface BreadcrumbEllipsisProps {
  children: ReactNode;
  expandText: string;
}

/**
 * The `DotsHorizontal` button that stands in for the collapsed links and lists them
 * in a popover menu.
 */
const BreadcrumbEllipsis = ({
  children,
  expandText
}: BreadcrumbEllipsisProps) => {
  const context = BreadcrumbContext.useStyledContext();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <Popover open={open} onOpenChange={setOpen} placement="bottom-start">
        <Popover.Trigger asChild={true}>
          <Button
            variant="ghost"
            circular={true}
            tight={true}
            size="6xl"
            aria-label={expandText}
            tooltip={expandText}>
            <Button.Icon>
              <DotsHorizontal
                color={getBreadcrumbEllipsisColor(context)}
                size="4xl"
              />
            </Button.Icon>
          </Button>
        </Popover.Trigger>

        <Popover.Content
          padding="lg"
          borderWidth={1}
          borderColor="hairline"
          maxWidth="90vw"
          maxHeight={`calc(var(--tamagui-popper-available-height) - ${BREADCRUMB_MENU_VIEWPORT_PADDING}px)`}
          overflow="hidden">
          <BreadcrumbMenuContext value={close}>
            <YStack flexShrink={1} minHeight={0} overflowY="auto">
              {children}
            </YStack>
          </BreadcrumbMenuContext>
        </Popover.Content>
      </Popover>

      <BreadcrumbSeparator />
    </>
  );
};

const BreadcrumbImpl = createStyledHOC(
  BreadcrumbFrame,
  (
    {
      children,
      currentName,
      maxItems = 8,
      itemsBeforeCollapse = 1,
      itemsAfterCollapse = 1,
      expandText = "Show path",
      size = "md",
      ...props
    }: GetProps<typeof BreadcrumbFrame> &
      Partial<BreadcrumbContextProps> &
      BreadcrumbExtraProps,
    forwardRef
  ) => {
    const { theme } = BreadcrumbContext.useStyledContext();

    const items = Children.toArray(children);
    const collapse = getBreadcrumbCollapse(items.length, {
      maxItems,
      itemsBeforeCollapse,
      itemsAfterCollapse
    });
    const trail = collapse
      ? [
          ...items.slice(0, collapse.start),
          <BreadcrumbEllipsis key="breadcrumb-ellipsis" expandText={expandText}>
            {items.slice(collapse.start, collapse.end)}
          </BreadcrumbEllipsis>,
          ...items.slice(collapse.end)
        ]
      : items;

    return (
      <Theme name={theme}>
        <BreadcrumbFrame ref={forwardRef} theme={theme} size={size} {...props}>
          <XGroup display="contents">
            {trail}
            <BreadcrumbCurrent size={size}>
              {currentName || "Current"}
            </BreadcrumbCurrent>
          </XGroup>
        </BreadcrumbFrame>
      </Theme>
    );
  },
  {
    displayName: "Breadcrumb"
  }
);

// Types and static config only: the item renders `Link` itself, as a `render`
// element (such as Next's `<Link>`) given to a `styled()` over an HOC replaces
// the HOC, so the link lost all its styles.
const BreadcrumbLink = styled(Link, {
  displayName: "BreadcrumbItem",
  context: BreadcrumbContext,

  transition: "200ms"
});

const BreadcrumbItemImpl = createStyledHOC(
  BreadcrumbLink,
  ({ children, size: sizeProp, ...props }, forwardRef) => {
    const { size, variant, mixed, inverse, faded, themed } =
      BreadcrumbContext.useStyledContext();
    const closeMenu = use(BreadcrumbMenuContext);

    // LinkText only sets its font family for its own sizes; any other size (the
    // context default is `true`) leaves SizableText's `body` family, which is
    // not a configured font, so the browser falls back to its default serif.
    const resolvedSize = sizeProp ?? size;
    const linkSize =
      resolvedSize === "xs" || resolvedSize === "md" || resolvedSize === "lg"
        ? resolvedSize
        : "sm";

    if (closeMenu) {
      return (
        // A block, so the row fills the menu width and long names end in an
        // ellipsis.
        <Link
          ref={forwardRef}
          display="block"
          overflow="hidden"
          textOverflow="ellipsis"
          borderRadius="button"
          paddingHorizontal="3xl"
          paddingVertical="xl"
          size={linkSize}
          variant={variant}
          mixed={mixed}
          inverse={inverse}
          faded={faded}
          themed={themed}
          underline="none"
          {...props}
          onPress={(event: any) => {
            (props as { onPress?: (event: any) => void }).onPress?.(event);
            closeMenu();
          }}>
          {children}
        </Link>
      );
    }

    return (
      <XGroup.Item>
        <View display="block">
          <Link
            ref={forwardRef}
            transition="200ms"
            size={linkSize}
            variant={variant}
            mixed={mixed}
            inverse={inverse}
            faded={faded}
            themed={themed}
            {...props}>
            {children}
          </Link>
        </View>

        <BreadcrumbSeparator />
      </XGroup.Item>
    );
  },
  {
    displayName: "BreadcrumbItem"
  }
);

export const Breadcrumb = withStaticProperties(BreadcrumbImpl, {
  Item: BreadcrumbItemImpl
});

export type BreadcrumbProps = GetProps<typeof Breadcrumb>;

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`Breadcrumb.Item` is undefined on the server).
 */
export { BreadcrumbItemImpl as BreadcrumbItem };

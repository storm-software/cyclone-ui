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
import type { ButtonProps } from "@cyclone-ui/button";
import { Button } from "@cyclone-ui/button";
import { ArrowLeft, ThemeableIcon } from "@cyclone-ui/icons";
import { ScrollView } from "@cyclone-ui/scroll-view";
import type { ViewProps } from "@tamagui/core";
import { isWeb, styled, View, withStaticProperties } from "@tamagui/core";
import type { GetProps } from "@tamagui/web";
import type { ReactNode } from "react";
import { createContext, use, useLayoutEffect, useMemo, useState } from "react";

/** The parts of the screen the system draws over, in pixels. */
export interface MobilePageInsets {
  /** The status bar's height. */
  top?: number;
  /** The home indicator's or the navigation bar's height. */
  bottom?: number;
}

export interface MobilePageContextValue {
  /** Leaves the page. `MobilePage.BackButton` shows while it is set. */
  onBack?: () => void;
  /** Tells the page a footer covers its bottom edge. */
  setHasFooter: (hasFooter: boolean) => void;
}

const MobilePageContext = createContext<MobilePageContextValue | null>(null);

/**
 * The `MobilePage` a component is inside, or `null` outside one and inside
 * a `MobilePage.Content`. A block uses it to make its own top bar the page's
 * header: `MobilePage.BackButton` first, on the `floating` background.
 */
export const useMobilePage = () => use(MobilePageContext);

export interface MobilePageProps extends ViewProps {
  /** Shows a Back button at the start of the header, such as to leave the screen. */
  onBack?: () => void;
  /**
   * The safe area, such as from `useSafeAreaInsets()`. The page paints the
   * status bar's area in the header's color and keeps its content above the
   * bottom one. On the web it defaults to the browser's
   * `env(safe-area-inset-*)`.
   */
  insets?: MobilePageInsets;
}

const inset = (edge: "top" | "bottom", value?: number) =>
  value === undefined && isWeb
    ? { style: { height: `env(safe-area-inset-${edge}, 0px)` } }
    : { height: value ?? 0 };

/**
 * A phone screen: a header, the content and an optional footer, in a column
 * that fills its parent. It replaces the navigator's header, so hide that
 * one.
 */
const MobilePageRoot = ({
  onBack,
  insets,
  children,
  ...props
}: MobilePageProps) => {
  const [hasFooter, setHasFooter] = useState(false);
  const context = useMemo(() => ({ onBack, setHasFooter }), [onBack]);

  return (
    <MobilePageContext value={context}>
      <View
        flex={1}
        flexDirection="column"
        minWidth={0}
        minHeight={0}
        backgroundColor="canvas"
        {...props}>
        <View
          aria-hidden={true}
          flexShrink={0}
          backgroundColor="floating"
          {...inset("top", insets?.top)}
        />
        {children}
        <View
          aria-hidden={true}
          flexShrink={0}
          backgroundColor={hasFooter ? "floating" : "transparent"}
          {...inset("bottom", insets?.bottom)}
        />
      </View>
    </MobilePageContext>
  );
};

export type MobilePageBackButtonProps = ButtonProps;

/**
 * The Back button of the page it is in. It renders nothing without an
 * `onPress` or a page with `onBack`, so a block can always put it first in
 * its header.
 */
const MobilePageBackButton = ({
  onPress,
  ...props
}: MobilePageBackButtonProps) => {
  const page = use(MobilePageContext);
  const back = onPress ?? page?.onBack;

  return back ? (
    <Button
      aria-label="Back"
      tooltip="Back"
      variant="ghost"
      size="sm"
      circular={true}
      flexGrow={0}
      flexShrink={0}
      onPress={back}
      {...props}>
      <Button.Icon>
        <ArrowLeft color="currentColor" />
      </Button.Icon>
    </Button>
  ) : null;
};

const MobilePageHeaderFrame = styled(View, {
  displayName: "MobilePageHeader",
  render: "header",
  flexDirection: "row",
  alignItems: "center",
  gap: "2xl",
  flexShrink: 0,
  minHeight: 56,
  paddingHorizontal: "4xl",
  paddingVertical: "xl",
  borderBottomWidth: 1,
  borderBottomColor: "hairline",
  backgroundColor: "floating"
});

export type MobilePageHeaderProps = GetProps<typeof MobilePageHeaderFrame>;

/**
 * The bar at the top: the Back button (when the page has `onBack`), then its
 * children, usually an `Icon`, the `Title` and the `Actions`.
 */
const MobilePageHeader = ({ children, ...props }: MobilePageHeaderProps) => (
  <MobilePageHeaderFrame {...props}>
    <MobilePageBackButton />
    {children}
  </MobilePageHeaderFrame>
);

export interface MobilePageIconProps extends ViewProps {
  /** A Cyclone icon. */
  children?: ReactNode;
}

/**
 * The page's icon, before the title: drawn at 24px in the `emphasis` color
 * and hidden from screen readers, which read the title.
 */
const MobilePageIcon = ({ children, ...props }: MobilePageIconProps) => (
  <View aria-hidden={true} flexShrink={0} {...props}>
    <ThemeableIcon color="emphasis" size={24}>
      {children}
    </ThemeableIcon>
  </View>
);

/** The page's name, as an `<h1>` on one line. It fills the header's free space. */
const MobilePageTitle = styled(BodyText, {
  displayName: "MobilePageTitle",
  render: "h1",
  size: "lg",
  color: "emphasis",
  // After `size`, which sets its own weight.
  fontWeight: "medium",
  numberOfLines: 1,
  flex: 1,
  minWidth: 0
});

export type MobilePageTitleProps = GetProps<typeof MobilePageTitle>;

/** Buttons at the end of the header. */
const MobilePageActions = styled(View, {
  displayName: "MobilePageActions",
  flexDirection: "row",
  alignItems: "center",
  gap: "md",
  flexShrink: 0,
  marginLeft: "auto"
});

export type MobilePageActionsProps = GetProps<typeof MobilePageActions>;

export interface MobilePageContentProps extends ViewProps {
  /**
   * Scrolls the content, with padding around it and a gap between its
   * children. Leave it off for a block that fills the page and scrolls by
   * itself.
   *
   * @defaultValue false
   */
  scroll?: boolean;
}

/**
 * What the page shows under its own `Header`, down to the footer. A block in
 * it keeps its own bar: the page's header is already above it.
 */
const MobilePageContent = ({
  scroll = false,
  children,
  ...props
}: MobilePageContentProps) => (
  <MobilePageContext value={null}>
    {scroll ? (
      <ScrollView
        // The page's whole width, where a `ScrollView` is 84% wide by default.
        size="lg"
        flex={1}
        minHeight={0}
        // A tap on a button presses it, where it would only close the keyboard.
        keyboardShouldPersistTaps="handled">
        <View
          render="main"
          flexDirection="column"
          gap="4xl"
          padding="4xl"
          {...props}>
          {children}
        </View>
      </ScrollView>
    ) : (
      <View render="main" flex={1} minWidth={0} minHeight={0} {...props}>
        {children}
      </View>
    )}
  </MobilePageContext>
);

const MobilePageFooterFrame = styled(View, {
  displayName: "MobilePageFooter",
  render: "footer",
  flexDirection: "column",
  gap: "xl",
  flexShrink: 0,
  paddingHorizontal: "4xl",
  paddingVertical: "3xl",
  borderTopWidth: 1,
  borderTopColor: "hairline",
  backgroundColor: "floating"
});

export type MobilePageFooterProps = GetProps<typeof MobilePageFooterFrame>;

/**
 * A bar at the bottom, such as for the page's main action. Its color runs
 * down over the bottom safe area.
 */
const MobilePageFooter = (props: MobilePageFooterProps) => {
  const setHasFooter = use(MobilePageContext)?.setHasFooter;
  useLayoutEffect(() => {
    setHasFooter?.(true);

    return () => setHasFooter?.(false);
  }, [setHasFooter]);

  return <MobilePageFooterFrame {...props} />;
};

export const MobilePage = withStaticProperties(MobilePageRoot, {
  Header: MobilePageHeader,
  BackButton: MobilePageBackButton,
  Icon: MobilePageIcon,
  Title: MobilePageTitle,
  Actions: MobilePageActions,
  Content: MobilePageContent,
  Footer: MobilePageFooter
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`MobilePage.Title` is undefined on the server).
 */
export {
  MobilePageActions,
  MobilePageBackButton,
  MobilePageContent,
  MobilePageFooter,
  MobilePageHeader,
  MobilePageIcon,
  MobilePageTitle
};

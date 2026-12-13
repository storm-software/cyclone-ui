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

/* eslint-disable react/no-clone-element */

"use client";

import { BodyText } from "@cyclone-ui/body-text";
import { Breadcrumb } from "@cyclone-ui/breadcrumb";
import { HeadingTitleText } from "@cyclone-ui/heading-text";
import { ThemeableIcon } from "@cyclone-ui/icons";
import type { TabsProps } from "@cyclone-ui/tabs";
import {
  Tabs,
  TabsContentItem,
  TabsContext,
  TabsHeaderItem,
  TabsHeaderList
} from "@cyclone-ui/tabs";
import type { TagProps } from "@cyclone-ui/tag";
import { Tag } from "@cyclone-ui/tag";
import type { GetProps } from "@tamagui/core";
import {
  createStyledContext,
  createStyledHOC,
  getConfig,
  getTokens,
  getVariableValue,
  styled,
  View,
  withStaticProperties
} from "@tamagui/core";
import type { ReactElement, ReactNode } from "react";
import { Children, cloneElement, isValidElement } from "react";

/**
 * The narrowest the heading (title, meta and description) gets before the
 * header's actions wrap onto their own line below it.
 */
export const PAGE_HEADING_MIN_WIDTH = 320;

const PageContext = createStyledContext<{ fullScreen?: boolean }>({
  fullScreen: false
});

/**
 * The extra side padding of a full-screen page's header and tabs: a share of
 * the page's width (`%` padding is relative to it), so only wide pages get
 * it, up to 48px. None on small screens.
 */
const getPageInset = (fullScreen?: boolean) =>
  fullScreen ? "clamp(0px, 4% - 16px, 48px) max-md:0px" : undefined;

const PageFrame = styled(View, {
  displayName: "Page",
  context: PageContext,
  flexDirection: "column",
  gap: "8xl max-md:7xl",
  width: "100%",
  minWidth: 0,
  boxSizing: "border-box",
  paddingHorizontal: "8xl max-md:4xl",
  paddingVertical: "12xl max-md:10xl",

  variants: {
    /**
     * Fills a wide app window: narrower side padding, and the tabs'
     * underline only as long as the tabs. Small screens are unchanged.
     */
    fullScreen: {
      true: {
        paddingHorizontal: "4xl"
      }
    }
  } as const
});

export type PageProps = GetProps<typeof PageFrame>;

const PageTitle = styled(HeadingTitleText, {
  displayName: "PageTitle",
  flexShrink: 1,
  minWidth: 0,
  // Long unbroken words (ids, URLs) wrap instead of widening the page.
  wordWrap: "anywhere"
});

export type PageTitleProps = GetProps<typeof PageTitle>;

const PageMetaFrame = styled(View, {
  displayName: "PageMeta",
  flexDirection: "row",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "xl",
  // Shrinks to the row (`View` defaults to `flexShrink: 0`), so the tags wrap.
  flexShrink: 1,
  minWidth: 0
});

export type PageMetaProps = GetProps<typeof PageMetaFrame>;

export type PageMetaItemProps = TagProps;

/** A `Tag`; text children are wrapped in a `Tag.Text`. */
const PageMetaItem = ({
  children,
  variant = "tertiary",
  rounded = true,
  ...props
}: PageMetaItemProps) => (
  <Tag variant={variant} rounded={rounded} {...props}>
    {typeof children === "string" || typeof children === "number" ? (
      <Tag.Text>{children}</Tag.Text>
    ) : (
      children
    )}
  </Tag>
);

const PageMeta = withStaticProperties(PageMetaFrame, {
  Item: PageMetaItem
});

const PageDescription = styled(BodyText, {
  displayName: "PageDescription",
  color: "subtle",
  // A readable line length on wide screens.
  maxWidth: "75ch",
  wordWrap: "anywhere"
});

export type PageDescriptionProps = GetProps<typeof PageDescription>;

const PageActions = styled(View, {
  displayName: "PageActions",
  flexDirection: "row",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "xl",
  flexShrink: 1,
  minWidth: 0
});

export type PageActionsProps = GetProps<typeof PageActions>;

const PageHeaderFrame = styled(View, {
  displayName: "PageHeader",
  render: "header",
  flexDirection: "column",
  gap: "4xl",
  minWidth: 0
});

export type PageHeaderProps = PageProps;

// The heading and the actions share a row while the heading keeps at least
// `PAGE_HEADING_MIN_WIDTH`; past that the actions wrap onto the next line.
const PageHeaderRow = styled(View, {
  displayName: "PageHeaderRow",
  flexDirection: "row",
  flexWrap: "wrap",
  alignItems: "flex-start",
  columnGap: "8xl",
  rowGap: "4xl",
  minWidth: 0
});

// Grows to push the actions to the end of the row.
const PageHeading = styled(View, {
  displayName: "PageHeading",
  flexDirection: "row",
  alignItems: "flex-start",
  gap: "4xl max-sm:3xl",
  flexGrow: 1,
  flexShrink: 1,
  flexBasis: PAGE_HEADING_MIN_WIDTH,
  minWidth: 0
});

const PageHeadingText = styled(View, {
  displayName: "PageHeadingText",
  flexDirection: "column",
  gap: "xl",
  flexGrow: 1,
  flexShrink: 1,
  minWidth: 0
});

const PageMediaFrame = styled(View, {
  displayName: "PageMedia",
  flexShrink: 0,
  aspectRatio: 1,
  alignItems: "center",
  justifyContent: "center"
});

const getLineHeight = (font: string, size: string) => {
  const fonts = getConfig().fonts as Record<
    string,
    { lineHeight?: Record<string, unknown> } | undefined
  >;

  return Number(getVariableValue(fonts[font]?.lineHeight?.[size])) || 0;
};

/**
 * The height of one line of the title (at each screen size) and of the
 * description, and the gap between them: the media's size, so it is as tall
 * as the text beside it while neither wraps. Read from the tokens instead of
 * stretched to the text, because a square sized by the height of its row
 * can't be laid out in one pass (browsers size the text before the square's
 * width is known, and the wrapped text overflows).
 */
const getPageMediaSize = (description: boolean) => {
  const extra = description
    ? Number(getVariableValue(getTokens().space.xl)) +
      getLineHeight("body", "md")
    : 0;

  return `${getLineHeight("display", "3xl") + extra}px max-sm:${
    getLineHeight("display", "2xl") + extra
  }px`;
};

export type PageMediaProps = GetProps<typeof PageMediaFrame>;

// Fills the square. The limits too: an `Avatar` size sets all four.
const PAGE_MEDIA_FILL = {
  width: "100%",
  height: "100%",
  minWidth: 0,
  minHeight: 0,
  maxWidth: "100%",
  maxHeight: "100%"
} as const;

/**
 * Cyclone icons carry the variants they were drawn with. An avatar or image
 * does not, so the media can tell an icon from other content.
 */
const isIconElement = (child: ReactNode): child is ReactElement => {
  if (!isValidElement(child)) {
    return false;
  }

  const type = child.type as { variants?: unknown };

  return (
    (typeof type === "function" ||
      (typeof type === "object" && type !== null)) &&
    Array.isArray(type.variants)
  );
};

/** The same tile `Empty.Media` uses for `variant="icon"`. */
const PAGE_ICON_TILE = {
  width: 56,
  height: 56,
  borderRadius: "lg",
  borderWidth: 1,
  borderColor: "hairline",
  backgroundColor: "elevated"
} as const;

/**
 * An icon or an `Avatar` before the title and description. An icon is drawn
 * at 32px in the `emphasis` color inside a tile (the same as `Empty.Media`
 * with `variant="icon"`), and the tile is hidden from screen readers. An
 * avatar or image fills the square (unless it sets its own size props).
 */
const PageMedia = createStyledHOC(
  PageMediaFrame,
  ({ children, ...props }: PageMediaProps, forwardedRef) => {
    const contents = Children.toArray(children);
    const isIcon = contents.length > 0 && contents.every(isIconElement);

    return (
      <PageMediaFrame
        ref={forwardedRef}
        aria-hidden={isIcon || undefined}
        {...props}
        {...(isIcon ? PAGE_ICON_TILE : null)}>
        {isIcon ? (
          <ThemeableIcon color="emphasis" size={32}>
            {children}
          </ThemeableIcon>
        ) : (
          Children.map(children, child =>
            isValidElement<Record<string, unknown>>(child)
              ? cloneElement(child, { ...PAGE_MEDIA_FILL, ...child.props })
              : child
          )
        )}
      </PageMediaFrame>
    );
  },
  { displayName: "PageMedia" }
);

// The meta follows the title, and drops below it when they don't fit.
const PageTitleRow = styled(View, {
  displayName: "PageTitleRow",
  flexDirection: "row",
  flexWrap: "wrap",
  alignItems: "center",
  columnGap: "4xl",
  rowGap: "xl",
  minWidth: 0
});

type PageHeaderSlot = "breadcrumb" | "media" | "title" | "heading" | "actions";

const getPageHeaderSlot = (child: ReactNode): PageHeaderSlot => {
  const type = isValidElement(child) ? child.type : undefined;

  return type === Breadcrumb
    ? "breadcrumb"
    : type === PageMedia
      ? "media"
      : type === PageTitle || type === PageMeta
        ? "title"
        : type === PageActions
          ? "actions"
          : "heading";
};

/**
 * Lays out its direct children, in any order and each optional: the
 * `Breadcrumb` on top, then the `Media` beside the `Title` with its `Meta`
 * and the `Description` (and any other children) below them, and the
 * `Actions` at the end of the row.
 */
const PageHeader = createStyledHOC(
  PageHeaderFrame,
  ({ children, ...props }: PageHeaderProps, forwardedRef) => {
    const { fullScreen } = PageContext.useStyledContext();
    const slots: Record<PageHeaderSlot, ReactNode[]> = {
      breadcrumb: [],
      media: [],
      title: [],
      heading: [],
      actions: []
    };
    for (const child of Children.toArray(children)) {
      const slot = getPageHeaderSlot(child);

      slots[slot].push(
        // A long trail wraps rather than widening the page.
        slot === "breadcrumb"
          ? cloneElement(child as ReactElement<{ flexWrap?: string }>, {
              flexWrap:
                (child as ReactElement<{ flexWrap?: string }>).props
                  .flexWrap ?? "wrap"
            })
          : child
      );
    }

    const hasDescription = slots.heading.some(
      child => isValidElement(child) && child.type === PageDescription
    );
    const mediaSize = getPageMediaSize(hasDescription);
    const hasRow =
      slots.media.length > 0 ||
      slots.title.length > 0 ||
      slots.heading.length > 0 ||
      slots.actions.length > 0;

    return (
      <PageHeaderFrame
        ref={forwardedRef}
        paddingHorizontal={getPageInset(fullScreen)}
        {...props}>
        {slots.breadcrumb}
        {hasRow && (
          <PageHeaderRow>
            <PageHeading>
              {slots.media.map(child => {
                const contents = Children.toArray(
                  (child as ReactElement<{ children?: ReactNode }>).props
                    .children
                );
                const isIcon =
                  contents.length > 0 && contents.every(isIconElement);

                return cloneElement(child as ReactElement<PageMediaProps>, {
                  height: mediaSize,
                  // The tile is shorter than the title plus a description, so
                  // it drops by the gap between them to sit with the title.
                  ...(hasDescription && isIcon ? { marginTop: "xl" } : null),
                  ...(child as ReactElement<PageMediaProps>).props
                });
              })}
              <PageHeadingText>
                {slots.title.length > 0 && (
                  <PageTitleRow>{slots.title}</PageTitleRow>
                )}
                {slots.heading}
              </PageHeadingText>
            </PageHeading>
            {slots.actions}
          </PageHeaderRow>
        )}
      </PageHeaderFrame>
    );
  },
  { displayName: "PageHeader" }
);

export type PageContentProps = TabsProps;

/**
 * The underlined `Tabs` that switch between the `Body` sections with a
 * matching `value`. Without `Tabs`, it simply holds the `Body`.
 */
const PageContent = ({
  tabStyle = "underline",
  ...props
}: PageContentProps) => (
  <Tabs
    tabStyle={tabStyle}
    height="auto"
    flexGrow={1}
    minWidth={0}
    gap="7xl"
    {...props}
  />
);

// Scrolls the tabs sideways once they outgrow the page.
const PageTabsScroller = styled(View, {
  displayName: "PageTabs",
  minWidth: 0,
  overflowX: "auto",
  overflowY: "hidden",
  scrollbarWidth: "none"
});

export type PageTabsProps = GetProps<typeof TabsHeaderList>;

const PageTabsImpl = ({ children, ...props }: PageTabsProps) => {
  const { fullScreen } = PageContext.useStyledContext();

  return (
    <PageTabsScroller paddingHorizontal={getPageInset(fullScreen)}>
      {/* At least the page's width, so its underline runs across the page
          (only under the tabs on a wide full-screen page). */}
      <TabsHeaderList
        alignSelf="flex-start"
        minWidth={fullScreen ? "0px max-md:100%" : "100%"}
        {...props}>
        {/* Keyed, since the items animate in an `AnimatePresence`. */}
        {Children.toArray(children)}
      </TabsHeaderList>
    </PageTabsScroller>
  );
};

export type PageTabsItemProps = GetProps<typeof TabsHeaderItem>;

// Sized to the label, rather than sharing the row equally.
const PageTabsItem = (props: PageTabsItemProps) => (
  <TabsHeaderItem
    flexGrow={0}
    flexShrink={0}
    flexBasis="auto"
    paddingHorizontal="4xl"
    {...props}
  />
);

const PageTabs = withStaticProperties(PageTabsImpl, {
  Item: PageTabsItem
});

const PageBodyFrame = styled(View, {
  displayName: "PageBody",
  flexDirection: "column",
  gap: "4xl",
  flexGrow: 1,
  minWidth: 0
});

export interface PageBodyExtraProps {
  /**
   * The value of the `Tabs.Item` that shows this body. Without it, the body
   * always shows.
   */
  value?: string;
}

export type PageBodyProps = GetProps<typeof PageBodyFrame> &
  PageBodyExtraProps;

const PageBody = ({ value, ...props }: PageBodyProps) => {
  const {
    state: { currentTab }
  } = TabsContext.useStyledContext();

  if (value === undefined) {
    return <PageBodyFrame {...props} />;
  }

  // Unselected tab panels stay unmounted (`TabsContentItem` would leave an
  // empty, absolutely positioned frame over the page).
  return value === currentTab ? (
    <TabsContentItem value={value}>
      <PageBodyFrame {...props} />
    </TabsContentItem>
  ) : null;
};

/**
 * The layout of a page's content area. Every part is optional:
 *
 * - `Page.Header`: the `Breadcrumb`, then a `Media` icon on the same tile as
 *   `Empty` (or an avatar as tall as the `Title` and `Description`), with
 *   `Meta` tags beside the `Title` (or below when they don't fit) and the
 *   `Description` in subtle text, and the `Actions` at the end of the row
 *   (or below the heading on narrow pages).
 * - `Page.Content`: underlined `Page.Tabs` (of `Page.Tabs.Item`) that switch
 *   the `Page.Body` with the matching `value`, or a single `Page.Body`.
 */
export const Page = withStaticProperties(PageFrame, {
  Header: PageHeader,
  Breadcrumb,
  Media: PageMedia,
  Title: PageTitle,
  Meta: PageMeta,
  Description: PageDescription,
  Actions: PageActions,
  Content: PageContent,
  Tabs: PageTabs,
  Body: PageBody
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`Page.Header` is undefined on the server).
 */
export { BreadcrumbItem as PageBreadcrumbItem } from "@cyclone-ui/breadcrumb";
export {
  Breadcrumb as PageBreadcrumb,
  PageActions,
  PageBody,
  PageContent,
  PageDescription,
  PageHeader,
  PageMedia,
  PageMeta,
  PageMetaItem,
  PageTabs,
  PageTabsItem,
  PageTitle
};

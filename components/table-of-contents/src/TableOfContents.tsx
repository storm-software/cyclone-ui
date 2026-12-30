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
import { useNonce } from "@cyclone-ui/helpers/nonce";
import { List, MenuUnfoldRight } from "@cyclone-ui/icons";
import type { GetProps } from "@tamagui/core";
import { createStyledHOC, styled, View } from "@tamagui/core";
import { XStack, YStack } from "@tamagui/stacks";
import type { ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Platform } from "react-native";
import { isScrolledToEnd } from "./utilities";

const ITEM_HEIGHT = 48;
const LEVEL_INDENT = 16;
const RAIL_LEFT = 9;
const LABEL_GAP = 24;
const RAIL_CURVE_RADIUS = 8;
const ACTIVE_MARKER_SIZE = 7;
// The open floating panel; leaves a gap at both sides of a narrow phone.
const FLOATING_WIDTH = "min(300px, calc(100vw - 48px))";
const MOTION_DURATION = 240;
const MOTION_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

// `grid-template-rows` interpolates an auto height. A CSS `height` transition cannot.
const TABLE_OF_CONTENTS_MOTION = `
.table-of-contents-panel { display: grid !important; grid-template-rows: 0fr; min-height: 0 !important; transition: grid-template-rows ${MOTION_DURATION}ms ${MOTION_EASING}; }
.table-of-contents-panel[data-open="true"] { grid-template-rows: 1fr; }
.table-of-contents-panel-clip { min-height: 0 !important; overflow: hidden !important; }
.table-of-contents-panel[data-floating="true"] { width: 0; transition: grid-template-rows ${MOTION_DURATION}ms ${MOTION_EASING}, width ${MOTION_DURATION}ms ${MOTION_EASING}; }
.table-of-contents-panel[data-floating="true"][data-open="true"] { width: ${FLOATING_WIDTH}; }
.table-of-contents-heading { background-color: transparent !important; color: var(--subtle); transition: background-color 160ms ease, color 160ms ease; }
@media (hover: hover) {
  .table-of-contents-heading:hover { color: var(--subtle-hovered); }
}
.table-of-contents-heading:focus-visible,
.table-of-contents-heading:active { color: var(--primary); }
.table-of-contents-heading:active { background-color: var(--surface-active) !important; }
@media (prefers-reduced-motion: reduce) {
  .table-of-contents-panel, .table-of-contents-heading { transition: none; }
}
`;

const HEADING_COLOR =
  "subtle group-hover/tableOfContentsHeading:primary group-press/tableOfContentsHeading:primary group-focus-visible/tableOfContentsHeading:primary";

interface BrowserElement {
  getBoundingClientRect: () => { top: number };
  parentElement: (BrowserElement & ScrollMetrics) | null;
}

interface ScrollMetrics {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
  contains: (element: BrowserElement) => boolean;
}

/** The scrolled element, or the document's scroller for a page scroll. */
const getScrollContainer = (
  target: unknown,
  browserDocument: BrowserDocument
): ScrollMetrics | undefined => {
  if (target === browserDocument) {
    return browserDocument.scrollingElement ?? undefined;
  }

  return target && typeof (target as ScrollMetrics).scrollTop === "number"
    ? (target as ScrollMetrics)
    : undefined;
};

interface BrowserMediaQuery {
  matches: boolean;
  addEventListener: (type: "change", listener: () => void) => void;
  removeEventListener: (type: "change", listener: () => void) => void;
}

interface BrowserWindow {
  innerHeight: number;
  getComputedStyle: (element: BrowserElement) => { overflowY: string };
  matchMedia: (query: string) => BrowserMediaQuery;
  requestAnimationFrame: (callback: () => void) => number;
  cancelAnimationFrame: (frame: number) => void;
  addEventListener: (
    type: "scroll" | "resize" | "hashchange",
    listener: () => void,
    options?: boolean | { passive?: boolean }
  ) => void;
  removeEventListener: (
    type: "scroll" | "resize" | "hashchange",
    listener: () => void,
    options?: boolean
  ) => void;
}

interface FloatingRoot {
  contains: (target: unknown) => boolean;
  querySelector: (selector: string) => { focus: () => void } | null;
}

interface BrowserDocument {
  activeElement: unknown;
  addEventListener: (
    type: "pointerdown" | "keydown",
    listener: (event: { target?: unknown; key?: string }) => void
  ) => void;
  removeEventListener: (
    type: "pointerdown" | "keydown",
    listener: (event: { target?: unknown; key?: string }) => void
  ) => void;
  getElementById: (id: string) => BrowserElement | null;
  scrollingElement: ScrollMetrics | null;
}

interface Point {
  x: number;
  y: number;
}

interface RailGeometry {
  length: number;
  markerDistances: number[];
  path: string;
  points: Point[];
}

function getBrowserGlobals() {
  return globalThis as unknown as {
    window?: BrowserWindow;
    document?: BrowserDocument;
  };
}

export interface TableOfContentsItem {
  /** The label displayed for the heading. */
  title: ReactNode;
  /** A hash URL pointing to the heading, for example `#installation`. */
  url: string;
  /** The document heading level. */
  depth: number;
}

export interface TableOfContentsExtraProps {
  /** Headings in document order. */
  items: readonly TableOfContentsItem[];
  /** The title displayed above the links. */
  children?: ReactNode;
}

const TableOfContentsFrame = styled(YStack, {
  displayName: "TableOfContents",
  render: "nav",
  width: "100%",
  minWidth: 240,
  maxWidth: 360,

  variants: {
    /**
     * Shows a button in the bottom right corner of the page, closed by default,
     * that opens the links upward over the page.
     */
    floating: {
      true: {
        position: "fixed",
        right: 16,
        bottom: 16,
        zIndex: "40",
        // The heading stays first in the DOM and the tab order, below the links.
        flexDirection: "column-reverse",
        width: "auto",
        minWidth: 0,
        borderWidth: 1,
        borderColor: "hairline",
        borderRadius: "xl",
        boxShadow: "color-shadow-resting-raised",
        backgroundColor: "floating/70",
        backdropFilter: "blur(12px)",
        transition: "160ms"
      }
    }
  } as const
});

const TableOfContentsHeading = styled(XStack, {
  render: "button",
  alignItems: "center",
  gap: "3xl",
  width: "100%",
  minHeight: "7xl",
  padding: 0,
  borderWidth: 0,
  backgroundColor: "transparent",
  cursor: "pointer",
  borderRadius: "xs",
  outlineWidth: "focus-visible:0px",
  boxShadow: "focus-visible:ring-subtle",
  transition: "160ms"
});

const TableOfContentsHeadingText = styled(BodyText, {
  render: "span",
  color: HEADING_COLOR,
  fontWeight: "normal",
  transition: "160ms"
});

const TableOfContentsItems = styled(View, {
  position: "relative",
  width: "100%"
});

const TableOfContentsList = styled(YStack, {
  render: "ol",

  position: "relative",
  margin: 0,
  padding: 0
});

const TableOfContentsListItem = styled(View, {
  render: "li",

  height: ITEM_HEIGHT,
  margin: 0,
  padding: 0
});

const TableOfContentsLinkFrame = styled(View, {
  displayName: "TableOfContentsLink",
  render: "a",
  alignItems: "center",
  display: "flex",
  flexDirection: "row",
  height: "100%",
  paddingRight: "2xl",
  borderRadius: "xs",
  cursor: "pointer",
  outlineWidth: "focus:0px",
  boxShadow: "focus:ring-subtle"
});

const TableOfContentsLink = createStyledHOC(
  TableOfContentsLinkFrame,
  (
    {
      href,
      style,
      ...props
    }: GetProps<typeof TableOfContentsLinkFrame> & {
      href: string;
    },
    forwardedRef
  ) => (
    <TableOfContentsLinkFrame
      ref={forwardedRef}
      {...props}
      {...({ href } as any)}
      style={[{ textDecoration: "none" }, style]}
    />
  )
);

const TableOfContentsLinkText = styled(BodyText, {
  render: "span",
  transition: "color 160ms ease-out",
  color: "primary-inactive group-hover/tableOfContentsItem:primary-hovered",
  fontWeight: "normal",

  variants: {
    active: {
      true: {
        color: "primary",
        fontWeight: "medium"
      }
    },
    reducedMotion: {
      true: {
        transition: "none"
      }
    }
  } as const
});

const TableOfContentsRailLayer = styled(View, {
  position: "absolute",
  top: 0,
  left: 0,
  overflow: "hidden",
  pointerEvents: "none"
});

function getItemDepth(item: TableOfContentsItem) {
  return Number.isFinite(item.depth) ? item.depth : 0;
}

function getLineLength(start: Point, end: Point) {
  return Math.hypot(end.x - start.x, end.y - start.y);
}

function getCubicPoint(
  progress: number,
  start: Point,
  controlStart: Point,
  controlEnd: Point,
  end: Point
) {
  const remaining = 1 - progress;

  return {
    x:
      remaining ** 3 * start.x +
      3 * remaining ** 2 * progress * controlStart.x +
      3 * remaining * progress ** 2 * controlEnd.x +
      progress ** 3 * end.x,
    y:
      remaining ** 3 * start.y +
      3 * remaining ** 2 * progress * controlStart.y +
      3 * remaining * progress ** 2 * controlEnd.y +
      progress ** 3 * end.y
  };
}

function getCubicLength(
  start: Point,
  controlStart: Point,
  controlEnd: Point,
  end: Point
) {
  const steps = 16;
  let length = 0;
  let previous = start;

  for (let step = 1; step <= steps; step += 1) {
    const point = getCubicPoint(
      step / steps,
      start,
      controlStart,
      controlEnd,
      end
    );
    length += getLineLength(previous, point);
    previous = point;
  }

  return length;
}

function getRailGeometry(
  items: readonly TableOfContentsItem[],
  minDepth: number
): RailGeometry {
  const points = items.map((item, index) => ({
    x: RAIL_LEFT + (getItemDepth(item) - minDepth) * LEVEL_INDENT,
    y: (index + 0.5) * ITEM_HEIGHT
  }));
  const first = points[0];

  if (!first) return { length: 0, markerDistances: [], path: "", points };

  let path = `M ${first.x} 0 L ${first.x} ${first.y}`;
  let pathLength = first.y;
  const markerDistances = [pathLength];

  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const point = points[index];

    if (!previous || !point) continue;

    if (previous.x === point.x) {
      path += ` L ${point.x} ${point.y}`;
      pathLength += getLineLength(previous, point);
      markerDistances.push(pathLength);
      continue;
    }

    const midpoint = (previous.y + point.y) / 2;
    const curveStart = {
      x: previous.x,
      y: midpoint - RAIL_CURVE_RADIUS
    };
    const controlStart = { x: previous.x, y: midpoint - 2 };
    const controlEnd = { x: point.x, y: midpoint + 2 };
    const curveEnd = { x: point.x, y: midpoint + RAIL_CURVE_RADIUS };
    path += ` L ${previous.x} ${midpoint - RAIL_CURVE_RADIUS}`;
    path += ` C ${previous.x} ${midpoint - 2}, ${point.x} ${midpoint + 2}, ${point.x} ${midpoint + RAIL_CURVE_RADIUS}`;
    path += ` L ${point.x} ${point.y}`;
    pathLength += getLineLength(previous, curveStart);
    pathLength += getCubicLength(
      curveStart,
      controlStart,
      controlEnd,
      curveEnd
    );
    pathLength += getLineLength(curveEnd, point);
    markerDistances.push(pathLength);
  }

  const last = points.at(-1);
  const height = items.length * ITEM_HEIGHT;

  return {
    length: last ? pathLength + height - last.y : pathLength,
    markerDistances,
    path: last ? `${path} L ${last.x} ${height}` : path,
    points
  };
}

function getHashId(url: string) {
  const hashIndex = url.indexOf("#");
  if (hashIndex < 0 || hashIndex === url.length - 1) return;

  try {
    return decodeURIComponent(url.slice(hashIndex + 1));
  } catch {
    return url.slice(hashIndex + 1);
  }
}

/** Whether the reader asked the system for reduced motion (web only). */
export function usePrefersReducedMotion() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const browserWindow = getBrowserGlobals().window;
    if (Platform.OS !== "web" || !browserWindow) return;

    const query = browserWindow.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPrefersReducedMotion(query.matches);

    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return prefersReducedMotion;
}

function TableOfContentsRail({
  items,
  activeIndex,
  minDepth,
  prefersReducedMotion,
  scrolledToEnd
}: {
  items: readonly TableOfContentsItem[];
  activeIndex: number;
  minDepth: number;
  prefersReducedMotion: boolean;
  scrolledToEnd: boolean;
}) {
  const height = items.length * ITEM_HEIGHT;
  const maxDepth = Math.max(...items.map(getItemDepth));
  const width =
    RAIL_LEFT + (Math.max(minDepth, maxDepth) - minDepth) * LEVEL_INDENT + 2;
  const geometry = getRailGeometry(items, minDepth);
  // At the end of the content the tracker runs to the end of the rail.
  const activeY = scrolledToEnd ? height : (activeIndex + 0.5) * ITEM_HEIGHT;
  const railTransition = prefersReducedMotion
    ? "none"
    : `clip-path ${MOTION_DURATION}ms ${MOTION_EASING}`;
  const markerTransition = prefersReducedMotion
    ? "none"
    : `offset-distance ${MOTION_DURATION}ms ${MOTION_EASING}`;

  if (Platform.OS !== "web") {
    return (
      <TableOfContentsRailLayer
        aria-hidden={true}
        left={RAIL_LEFT}
        width={2}
        height={height}
        backgroundColor="hairline"
      />
    );
  }

  return (
    <TableOfContentsRailLayer
      aria-hidden={true}
      width={width + ACTIVE_MARKER_SIZE}
      height={height + ACTIVE_MARKER_SIZE}>
      <svg
        aria-hidden="true"
        focusable="false"
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}>
        <path
          d={geometry.path}
          fill="none"
          stroke="var(--hairline)"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <TableOfContentsRailLayer
        width={width}
        height={height}
        style={{
          clipPath: `polygon(0 0, 100% 0, 100% ${activeY}px, 0 ${activeY}px)`,
          transition: railTransition
        }}>
        <svg
          aria-hidden="true"
          focusable="false"
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}>
          <path
            d={geometry.path}
            fill="none"
            stroke="var(--primary)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </TableOfContentsRailLayer>

      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: ACTIVE_MARKER_SIZE,
          height: ACTIVE_MARKER_SIZE,
          borderRadius: "50%",
          backgroundColor: "var(--primary)",
          offsetPath: `path("${geometry.path}")`,
          offsetDistance: `${
            scrolledToEnd
              ? geometry.length
              : (geometry.markerDistances[activeIndex] ?? 0)
          }px`,
          offsetRotate: "0deg",
          transition: markerTransition
        }}
      />
    </TableOfContentsRailLayer>
  );
}

export interface ActiveTableOfContentsItem {
  /** The index into `items` of the heading the reader is in; `0` with no match. */
  activeIndex: number;
  /** The `url` of the heading the reader is in. */
  activeUrl: string;
  /** Whether the content is scrolled to its end, which selects the last item. */
  scrolledToEnd: boolean;
  /** Selects a heading, e.g. when its link is pressed. */
  setActiveUrl: (url: string) => void;
}

/**
 * Tracks which of the `items` the reader is in. On web it follows the scroll
 * position of the headings the items point at; elsewhere the first item (or the
 * one passed to `setActiveUrl`) stays active.
 */
export function useActiveTableOfContentsItem(
  items: readonly TableOfContentsItem[]
): ActiveTableOfContentsItem {
  const [activeUrl, setActiveUrl] = useState(items[0]?.url ?? "");
  const [scrolledToEnd, setScrolledToEnd] = useState(false);
  const activeIndex = Math.max(
    0,
    items.findIndex(item => item.url === activeUrl)
  );

  useEffect(() => {
    const { window: browserWindow, document: browserDocument } =
      getBrowserGlobals();
    if (
      Platform.OS !== "web" ||
      !browserWindow ||
      !browserDocument ||
      items.length === 0
    ) {
      return;
    }

    const targets = items.flatMap(item => {
      const id = getHashId(item.url);
      const element = id ? browserDocument.getElementById(id) : null;

      return element ? [{ element, url: item.url }] : [];
    });

    if (targets.length === 0) return;

    let frame = 0;
    // The list can mount after scrolling (for example inside a collapsible).
    // Find its scroller now instead of waiting for another scroll event.
    let scroller = browserDocument.scrollingElement ?? undefined;
    let ancestor = targets[0]?.element.parentElement;
    while (ancestor) {
      if (
        /^(?:auto|scroll|overlay)$/.test(
          browserWindow.getComputedStyle(ancestor).overflowY
        )
      ) {
        scroller = ancestor;
        break;
      }
      ancestor = ancestor.parentElement;
    }
    const updateActiveItem = () => {
      frame = 0;
      const activationLine = Math.min(browserWindow.innerHeight * 0.35, 180);
      let next = targets[0];
      const atEnd = !!scroller && isScrolledToEnd(scroller);

      setScrolledToEnd(atEnd);

      // The last headings can't scroll up to the activation line, so the
      // end of the content selects the last item.
      if (atEnd) {
        next = targets.at(-1);
      } else {
        for (const target of targets) {
          if (target.element.getBoundingClientRect().top <= activationLine) {
            next = target;
          } else {
            break;
          }
        }
      }

      if (next) {

        setActiveUrl(current => (current === next.url ? current : next.url));
      }
    };
    const scheduleUpdate = (event?: { target?: unknown }) => {
      const target = getScrollContainer(event?.target, browserDocument);

      // Ignores unrelated scroll areas, such as a side nav.
      if (targets[0] && target?.contains(targets[0].element)) {
        scroller = target;
      }

      if (!frame) {
        frame = browserWindow.requestAnimationFrame(updateActiveItem);
      }
    };

    updateActiveItem();
    browserWindow.addEventListener("scroll", scheduleUpdate, true);
    browserWindow.addEventListener("resize", scheduleUpdate, {
      passive: true
    });
    browserWindow.addEventListener("hashchange", scheduleUpdate);

    return () => {
      browserWindow.cancelAnimationFrame(frame);
      browserWindow.removeEventListener("scroll", scheduleUpdate, true);
      browserWindow.removeEventListener("resize", scheduleUpdate);
      browserWindow.removeEventListener("hashchange", scheduleUpdate);
    };
  }, [items]);

  return { activeIndex, activeUrl, scrolledToEnd, setActiveUrl };
}

export const TableOfContents = createStyledHOC(
  TableOfContentsFrame,
  (
    {
      items,
      children = "On this page",
      floating = false,
      ...props
    }: GetProps<typeof TableOfContentsFrame> & TableOfContentsExtraProps,
    forwardedRef
  ) => {
    const nonce = useNonce();
    const { activeIndex, scrolledToEnd, setActiveUrl } =
      useActiveTableOfContentsItem(items);
    const prefersReducedMotion = usePrefersReducedMotion();
    const [expanded, setExpanded] = useState(!floating);
    const panelRef = useRef<{ parentElement: FloatingRoot | null }>(null);
    const minDepth = items.length ? Math.min(...items.map(getItemDepth)) : 0;
    const activePathIndexes = useMemo(() => {
      const result = new Set([activeIndex]);
      const activeItem = items[activeIndex];
      let depth = activeItem ? getItemDepth(activeItem) : minDepth;

      for (let index = activeIndex - 1; index >= 0; index -= 1) {
        const item = items[index];
        if (item && getItemDepth(item) < depth) {
          result.add(index);
          depth = getItemDepth(item);
        }
      }

      return result;
    }, [activeIndex, items, minDepth]);

    // The floating panel covers the page, so a press outside or Escape closes it.
    useEffect(() => {
      const browserDocument = getBrowserGlobals().document;
      if (
        Platform.OS !== "web" ||
        !floating ||
        !expanded ||
        !browserDocument
      ) {
        return;
      }

      const handlePointerDown = (event: { target?: unknown }) => {
        if (!panelRef.current?.parentElement?.contains(event.target)) {
          setExpanded(false);
        }
      };
      const handleKeyDown = (event: { key?: string }) => {
        if (event.key !== "Escape") return;

        // Focus inside the closing links moves back to the button.
        const root = panelRef.current?.parentElement;
        if (root?.contains(browserDocument.activeElement)) {
          root.querySelector("button")?.focus();
        }
        setExpanded(false);
      };
      browserDocument.addEventListener("pointerdown", handlePointerDown);
      browserDocument.addEventListener("keydown", handleKeyDown);

      return () => {
        browserDocument.removeEventListener("pointerdown", handlePointerDown);
        browserDocument.removeEventListener("keydown", handleKeyDown);
      };
    }, [expanded, floating]);

    if (items.length === 0) return null;

    return (
      <TableOfContentsFrame
        ref={forwardedRef}
        aria-label="Table of contents"
        floating={floating}
        {...(floating && {
          // More opaque under the links; brightens on hover while closed. The
          // light theme's hovered surface is darker, so only dark uses it.
          backgroundColor: expanded
            ? "floating/90"
            : "floating/70 hover:floating/100 dark:hover:floating-hovered/95"
        })}
        {...props}>
        <TableOfContentsHeading
          group="tableOfContentsHeading"
          // A styled stack does not type `type`; a button defaults to submit.
          {...({ type: "button" } as object)}
          className="table-of-contents-heading"
          {...(floating && { paddingHorizontal: "4xl", minHeight: 44 })}
          aria-expanded={expanded}
          aria-label={
            expanded ? "Collapse table of contents" : "Expand table of contents"
          }
          onPress={() => setExpanded(current => !current)}>
          {expanded || floating ? (
            <List aria-hidden={true} color="currentColor" size="5xl" animated={true} />
          ) : (
            <MenuUnfoldRight
              aria-hidden={true}
              color="currentColor"
              size="5xl"
              animated={true}
            />
          )}
          <TableOfContentsHeadingText>{children}</TableOfContentsHeadingText>
        </TableOfContentsHeading>

        {Platform.OS === "web" ? (
          <style nonce={nonce}>{TABLE_OF_CONTENTS_MOTION}</style>
        ) : null}
        {Platform.OS === "web" || expanded ? (
          <View
            ref={panelRef as never}
            className="table-of-contents-panel"
            data-floating={floating ? "true" : undefined}
            data-open={expanded ? "true" : undefined}
            {...(!floating && { width: "100%" })}>
            <View
              className="table-of-contents-panel-clip"
              width="100%"
              pointerEvents={expanded ? "auto" : "none"}
              {...{ inert: !expanded }}
              aria-hidden={expanded ? undefined : true}>
              <TableOfContentsItems
                {...(floating
                  ? {
                      // Fixed, so the labels don't rewrap as the panel widens.
                      width: FLOATING_WIDTH,
                      maxHeight: "min(60vh, 480px)",
                      overflowY: "auto",
                      paddingTop: "xl",
                      paddingHorizontal: "4xl"
                    }
                  : { marginTop: "3xl" })}>
                <TableOfContentsRail
                  items={items}
                  activeIndex={activeIndex}
                  minDepth={minDepth}
                  prefersReducedMotion={prefersReducedMotion}
                  scrolledToEnd={scrolledToEnd}
                />

                <TableOfContentsList style={{ listStyle: "none" }}>
                  {items.map((item, index) => {
                    const depth = getItemDepth(item) - minDepth;
                    const active = index === activeIndex;

                    return (
                      // eslint-disable-next-line react/no-array-index-key
                      <TableOfContentsListItem key={`${item.url}-${index}`}>
                        <TableOfContentsLink
                          group="tableOfContentsItem"
                          href={item.url}
                          aria-current={active ? "location" : undefined}
                          paddingLeft={
                            RAIL_LEFT + depth * LEVEL_INDENT + LABEL_GAP
                          }
                          onPress={() => {
                            setActiveUrl(item.url);
                            if (floating) setExpanded(false);
                          }}>
                          <TableOfContentsLinkText
                            active={activePathIndexes.has(index)}
                            reducedMotion={prefersReducedMotion}>
                            {item.title}
                          </TableOfContentsLinkText>
                        </TableOfContentsLink>
                      </TableOfContentsListItem>
                    );
                  })}
                </TableOfContentsList>
              </TableOfContentsItems>
            </View>
          </View>
        ) : null}
      </TableOfContentsFrame>
    );
  },
  { displayName: "TableOfContents" }
);

export type TableOfContentsProps = GetProps<typeof TableOfContents>;

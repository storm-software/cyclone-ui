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

import { useNonce } from "@cyclone-ui/helpers/nonce";
import { isWeb } from "@tamagui/constants";
import type { GetProps, TamaguiComponent } from "@tamagui/core";
import { createStyledHOC, styled } from "@tamagui/core";
import { ScrollView as TamaguiScrollView } from "@tamagui/scroll-view";
import type { RefObject } from "react";
import { useMemo, useRef } from "react";

export const SCROLL_VIEW_CLASS_NAME = "cyclone-scroll-view";

// `::-webkit-scrollbar-thumb` ignores `transition`, so the thumb color reads a
// registered (and therefore animatable) custom property that transitions on
// the scroll view itself. A transparent border on the thumb's outer side (with
// `background-clip: padding-box`) leaves an `lg` gap between the scrollbar and
// the scroll view's outer edge without adding padding around the content.
// The inner (padding-box) radius is the outer radius minus the border width,
// so the border-side radii add `lg` back to keep the visible 6px thumb fully
// rounded instead of clipped flat on that side. Matching `lg` track margins
// keep both ends of the thumb the same distance from the scroll view's edges.
// Touch screens can't hover, so they always show the thumb.
export const SCROLL_VIEW_STYLES = `
@property --cyclone-scroll-view-thumb { syntax: "<color>"; inherits: true; initial-value: transparent; }
.${SCROLL_VIEW_CLASS_NAME} { --cyclone-scroll-view-thumb: transparent; transition: --cyclone-scroll-view-thumb 200ms ease-out, scrollbar-color 200ms ease-out; }
.${SCROLL_VIEW_CLASS_NAME}:hover { --cyclone-scroll-view-thumb: color-mix(in srgb, var(--subtle) 70%, black); }
.${SCROLL_VIEW_CLASS_NAME}::-webkit-scrollbar { width: calc(6px + var(--t-space-lg)); height: calc(6px + var(--t-space-lg)); background: transparent; }
.${SCROLL_VIEW_CLASS_NAME}::-webkit-scrollbar-track { background: transparent; }
.${SCROLL_VIEW_CLASS_NAME}::-webkit-scrollbar-track:vertical { margin-block: var(--t-space-lg); }
.${SCROLL_VIEW_CLASS_NAME}::-webkit-scrollbar-track:horizontal { margin-inline: var(--t-space-lg); }
.${SCROLL_VIEW_CLASS_NAME}:hover::-webkit-scrollbar, .${SCROLL_VIEW_CLASS_NAME}:hover::-webkit-scrollbar-track { background: color-mix(in srgb, var(--sunken) 0%, transparent); }
.${SCROLL_VIEW_CLASS_NAME}::-webkit-scrollbar-thumb { background-color: var(--cyclone-scroll-view-thumb); background-clip: padding-box; border: 0 solid transparent; }
.${SCROLL_VIEW_CLASS_NAME}::-webkit-scrollbar-thumb:vertical { border-right-width: var(--t-space-lg); border-radius: 3px calc(3px + var(--t-space-lg)) calc(3px + var(--t-space-lg)) 3px / 3px; }
.${SCROLL_VIEW_CLASS_NAME}::-webkit-scrollbar-thumb:horizontal { border-bottom-width: var(--t-space-lg); border-radius: 3px / 3px 3px calc(3px + var(--t-space-lg)) calc(3px + var(--t-space-lg)); }
.${SCROLL_VIEW_CLASS_NAME}:hover::-webkit-scrollbar-thumb:hover { background-color: var(--subtle-hovered); }
.${SCROLL_VIEW_CLASS_NAME}::-webkit-scrollbar-button { display: none; }
.${SCROLL_VIEW_CLASS_NAME}::-webkit-scrollbar-corner { background: transparent; }
@supports not selector(::-webkit-scrollbar) {
  .${SCROLL_VIEW_CLASS_NAME} { scrollbar-color: transparent transparent; }
  .${SCROLL_VIEW_CLASS_NAME}:hover { scrollbar-color: var(--subtle-hovered) transparent; }
}
@media (hover: none), (any-pointer: coarse) {
  .${SCROLL_VIEW_CLASS_NAME} { --cyclone-scroll-view-thumb: color-mix(in srgb, var(--subtle) 70%, black); }
  @supports not selector(::-webkit-scrollbar) {
    .${SCROLL_VIEW_CLASS_NAME} { scrollbar-color: color-mix(in srgb, var(--subtle) 70%, black) transparent; }
  }
}
`;

// Built on Tamagui's `ScrollView` (a DOM `WebScrollView` on web) rather than
// React Native's: React Native Web drops `className`, so the
// `SCROLL_VIEW_CLASS_NAME` selectors in `SCROLL_VIEW_STYLES` never matched.
const ScrollViewFrame = styled(
  TamaguiScrollView,
  {
    displayName: "ScrollView",
    // No `scrollbar-gutter`: with `overflow: auto`, the scrollbar only takes
    // space once the content overflows, so content that fits stays centered.
    scrollEnabled: true,

    variants: {
      size: {
        sm: {
          width: "84%"
        },
        lg: {
          width: "100%"
        }
      },
      fullscreen: {
        // v3 removed `fullscreenStyle`; this is its v2 value.
        true: {
          position: "absolute",
          inset: 0
        }
      }
    } as const,

    defaultVariants: {
      size: "sm"
    }
  }
  // v2 passed `{ accept: { contentContainerStyle: "style" } }` here so
  // `contentContainerStyle` resolved Tamagui tokens. v3 removed `accept`, so
  // `contentContainerStyle` is now passed to the underlying scroll view
  // unresolved.
);

export interface ScrollViewVariants {
  size?: "sm" | "lg";
  fullscreen?: boolean;
}

// Spelled out because the inferred type references `WebScrollViewProps`,
// which `@tamagui/scroll-view` does not export (TS2883).
// Keep Tamagui's deferred props so the v3.2 styled HOC remains assignable.
type ResolvedScrollViewComponent =
  typeof TamaguiScrollView extends TamaguiComponent<
    infer Props,
    infer Ref,
    infer NonStyledProps,
    infer BaseStyles,
    any,
    infer StaticProperties
  >
    ? TamaguiComponent<
        Props,
        Ref,
        NonStyledProps,
        BaseStyles,
        ScrollViewVariants,
        StaticProperties
      >
    : never;

// An interface (unlike the conditional alias above) keeps its name in emitted
// declarations, so dependents such as `Popover.Content.ScrollView` reference it
// rather than expanding it back to `WebScrollViewProps`.
export interface ScrollViewComponent extends ResolvedScrollViewComponent {}

export const ScrollView: ScrollViewComponent = createStyledHOC(
  ScrollViewFrame,
  ({ children, className, ...props }, forwardedRef) => {
    const nonce = useNonce();

    return (
      <ScrollViewFrame
        {...props}
        ref={forwardedRef}
        className={`${SCROLL_VIEW_CLASS_NAME}${className ? ` ${className}` : ""}`}>
        {isWeb ? <style nonce={nonce}>{SCROLL_VIEW_STYLES}</style> : null}
        {children}
      </ScrollViewFrame>
    );
  },
  { displayName: "ScrollView" }
);

export type ScrollView = TamaguiScrollView;

// How close to the end, in pixels, still counts as at the end.
const END_SLOP = 8;

/** Whether a scroll view keeps to its end after scrolling to `top`. */
export const isFollowingEnd = (
  following: boolean,
  { top, lastTop, distance }: { top: number; lastTop: number; distance: number }
) => distance <= END_SLOP || (following && top >= lastTop);

/**
 * Props that keep a native `ScrollView` at its end as its content grows or
 * the keyboard opens, until the reader scrolls up. They are empty on the web,
 * where the ref is the DOM node: set its `scrollTop` there.
 */
export const useNativeFollowEnd = (
  scrollRef: RefObject<unknown>,
  onAtEndChange?: (atEnd: boolean) => void
): Pick<ScrollViewProps, "onScroll" | "onContentSizeChange" | "onLayout"> => {
  const followingRef = useRef(true);
  const lastTopRef = useRef(0);

  return useMemo(() => {
    if (isWeb) {
      return {};
    }
    const follow = () => {
      if (followingRef.current) {
        (
          scrollRef.current as {
            scrollToEnd: (options: { animated: boolean }) => void;
          } | null
        )?.scrollToEnd({ animated: false });
      }
    };

    return {
      onContentSizeChange: follow,
      // The end moves once the new size is applied.
      onLayout: () => requestAnimationFrame(follow),
      onScroll: ({ nativeEvent }) => {
        const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
        const top = contentOffset.y;
        const distance = contentSize.height - layoutMeasurement.height - top;
        followingRef.current = isFollowingEnd(followingRef.current, {
          top,
          lastTop: lastTopRef.current,
          distance
        });
        lastTopRef.current = top;
        onAtEndChange?.(distance <= END_SLOP);
      }
    };
  }, [scrollRef, onAtEndChange]);
};

export type ScrollViewProps = GetProps<typeof ScrollView>;

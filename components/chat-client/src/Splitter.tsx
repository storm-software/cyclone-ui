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

import { View } from "@tamagui/core";
import type { KeyboardEvent, PointerEvent } from "react";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { CHAT_CLIENT_PANEL_SIZES } from "./panels";

const RESIZE_STEP = 16;

const clamp = (size: number, min: number, max: number) =>
  Math.round(Math.min(Math.max(size, min), Math.max(min, max)));

/**
 * The largest the panel can get: its maximum, or less where its flexible
 * neighbors (the main column, or the messages) would get smaller than their
 * own minimum.
 */
const getMaxSize = (panel: HTMLElement, max: number, vertical: boolean) => {
  let room = 0;
  for (const sibling of panel.parentElement?.children ?? []) {
    const style = getComputedStyle(sibling);
    if (sibling !== panel && Number(style.flexGrow) > 0) {
      room += vertical
        ? (sibling as HTMLElement).offsetHeight -
          (Number.parseFloat(style.minHeight) || 0)
        : (sibling as HTMLElement).offsetWidth -
          (Number.parseFloat(style.minWidth) || 0);
    }
  }
  const current = vertical ? panel.offsetHeight : panel.offsetWidth;

  return Math.min(max, current + Math.max(0, room));
};

interface SplitterDrag {
  pointerId: number;
  panel: HTMLElement;
  start: number;
  startSize: number;
  max: number;
  size: number;
}

export interface SplitterProps {
  /** The sidebar's right edge, or the composer's top edge. */
  panel: keyof typeof CHAT_CLIENT_PANEL_SIZES;
  /** The accessible name, such as "Resize sidebar". */
  label: string;
  size: number;
  onSizeChange: (size: number) => void;
}

/**
 * The handle on a panel's edge that resizes it by dragging, or with the arrow
 * keys, Home and End. Render it in the panel, which must be positioned. While
 * dragging, it sizes the panel itself, so the panel's content doesn't
 * re-render on every move; the size is committed on release.
 */
export const Splitter = ({
  panel,
  label,
  size,
  onSizeChange
}: SplitterProps) => {
  const { min, max } = CHAT_CLIENT_PANEL_SIZES[panel];
  // The composer grows upward from its top edge; the sidebar rightward.
  const vertical = panel === "composer";
  // The composer only sets its least height, so its text and files never
  // overflow it.
  const property = vertical ? "minHeight" : "width";
  const dragRef = useRef<SplitterDrag | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const measure = (element: HTMLElement) =>
    vertical ? element.offsetHeight : element.offsetWidth;

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    const element = event.currentTarget;
    const frame = element.parentElement;
    if (event.button !== 0 || !frame) {
      return;
    }
    // Stops the drag from selecting text.
    event.preventDefault();
    element.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      panel: frame,
      start: vertical ? event.clientY : event.clientX,
      // What it shows, which is less than `size` where the window squeezed it.
      startSize: measure(frame),
      max: getMaxSize(frame, max, vertical),
      size: measure(frame)
    };
    setDragging(true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (drag?.pointerId !== event.pointerId) {
      return;
    }
    const delta = vertical
      ? drag.start - event.clientY
      : event.clientX - drag.start;
    drag.size = clamp(drag.startSize + delta, min, drag.max);
    drag.panel.style[property] = `${drag.size}px`;
  };

  const handlePointerEnd = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (drag?.pointerId !== event.pointerId) {
      return;
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current = null;
    // A drag that didn't move the panel keeps the size it comes back to when
    // there's room again.
    if (drag.size !== drag.startSize) {
      // The new size must be rendered before the panel's style is handed
      // back to React, or it would flash back to its old size.
      // eslint-disable-next-line react-dom/no-flush-sync
      flushSync(() => onSizeChange(drag.size));
    }
    drag.panel.style[property] = "";
    setDragging(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const frame = event.currentTarget.parentElement;
    if (!frame) {
      return;
    }
    const current = measure(frame);
    const grow = vertical ? "ArrowUp" : "ArrowRight";
    const shrink = vertical ? "ArrowDown" : "ArrowLeft";
    const next =
      event.key === grow
        ? current + RESIZE_STEP
        : event.key === shrink
          ? current - RESIZE_STEP
          : event.key === "Home"
            ? min
            : event.key === "End"
              ? max
              : undefined;
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    onSizeChange(clamp(next, min, getMaxSize(frame, max, vertical)));
  };

  return (
    <View
      role="separator"
      aria-label={label}
      aria-orientation={vertical ? "horizontal" : "vertical"}
      aria-valuenow={size}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      position="absolute"
      zIndex={10}
      // Centered on the edge: the gap between the sidebar and the messages,
      // or between the messages and the composer.
      {...(vertical
        ? { top: -2, left: 0, right: 0, height: 11, cursor: "ns-resize" }
        : { top: 0, bottom: 0, right: -5, width: 9, cursor: "ew-resize" })}
      alignItems="center"
      justifyContent="center"
      // The primary line shows focus instead of the browser's ring.
      outlineStyle="none"
      style={{ touchAction: "none" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}>
      <View
        {...(vertical
          ? { height: 2, width: "100%" }
          : { width: 2, height: "100%" })}
        backgroundColor={
          hovered || focused || dragging ? "primary" : "transparent"
        }
      />
    </View>
  );
};

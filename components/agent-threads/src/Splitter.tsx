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
import { PANEL_SIZES } from "./parts";

const RESIZE_STEP = 16;

const clamp = (size: number, min: number, max: number) =>
  Math.round(Math.min(Math.max(size, min), Math.max(min, max)));

/**
 * The largest the panel can get: its maximum, or less where its flexible
 * neighbor (the open thread, or its messages) would get smaller than its own
 * minimum. A panel that opens over the thread can cover all of it.
 */
const getMaxSize = (panel: HTMLElement, max: number, vertical: boolean) => {
  const over = getComputedStyle(panel).position === "absolute";
  let room = 0;
  for (const sibling of panel.parentElement?.children ?? []) {
    const style = getComputedStyle(sibling);
    if (sibling !== panel && Number(style.flexGrow) > 0) {
      room += vertical
        ? (sibling as HTMLElement).offsetHeight -
          (Number.parseFloat(style.minHeight) || 0)
        : (sibling as HTMLElement).offsetWidth -
          (over ? 0 : Number.parseFloat(style.minWidth) || 0);
    }
  }
  const current = over ? 0 : vertical ? panel.offsetHeight : panel.offsetWidth;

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
  /**
   * The panel it resizes: the sidebar from its right edge, the changes from
   * their left edge, or the terminal from its top edge.
   */
  panel: keyof typeof PANEL_SIZES;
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
  const { min, max } = PANEL_SIZES[panel];
  const vertical = panel === "terminal";
  const property = vertical ? "height" : "width";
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
    const delta = (vertical ? event.clientY : event.clientX) - drag.start;
    drag.size = clamp(
      drag.startSize + (panel === "sidebar" ? delta : -delta),
      min,
      drag.max
    );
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
    const [grow, shrink] = {
      sidebar: ["ArrowRight", "ArrowLeft"],
      changes: ["ArrowLeft", "ArrowRight"],
      terminal: ["ArrowUp", "ArrowDown"]
    }[panel];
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
      // Its line covers the panel's 1px border. Beside the thread, the rest
      // of it reaches away from the thread's scrollbar.
      {...(vertical
        ? { top: -5, left: 0, right: 0, height: 9, cursor: "ns-resize" }
        : {
            // On phones the panels fill the screen, or open over it.
            display: "flex max-md:none",
            top: 0,
            bottom: 0,
            width: 9,
            alignItems: "flex-start",
            cursor: "ew-resize",
            ...(panel === "sidebar" ? { right: -9 } : { left: -2 })
          })}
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

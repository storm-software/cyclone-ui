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
import type { EmailClientPanel } from "./panels";
import { EMAIL_CLIENT_PANEL_WIDTHS } from "./panels";

const RESIZE_STEP = 16;

const clamp = (width: number, min: number, max: number) =>
  Math.round(Math.min(Math.max(width, min), Math.max(min, max)));

/**
 * The widest the panel can get: its maximum, or less where its flexible
 * neighbors (the main column, or the thread beside the list) would get
 * narrower than their own minimum width.
 */
const getMaxWidth = (panel: HTMLElement, max: number) => {
  let room = 0;
  for (const sibling of panel.parentElement?.children ?? []) {
    const style = getComputedStyle(sibling);
    if (sibling !== panel && Number(style.flexGrow) > 0) {
      room +=
        (sibling as HTMLElement).offsetWidth -
        (Number.parseFloat(style.minWidth) || 0);
    }
  }

  return Math.min(max, panel.offsetWidth + Math.max(0, room));
};

interface EmailClientSplitterDrag {
  pointerId: number;
  panel: HTMLElement;
  startX: number;
  startWidth: number;
  max: number;
  width: number;
}

export interface EmailClientSplitterProps {
  panel: EmailClientPanel;
  /**
   * The panel edge it sits on: on the `end` edge dragging right widens the
   * panel, on the `start` edge dragging left does.
   */
  edge: "start" | "end";
  /** The accessible name, such as "Resize sidebar". */
  label: string;
  width: number;
  onWidthChange: (width: number) => void;
}

/**
 * The handle on a panel's edge that resizes it by dragging, or with the arrow
 * keys, Home and End. Render it in the panel, which must be positioned. While
 * dragging, it sets the panel's width itself, so the panel's content doesn't
 * re-render on every move; the width is committed on release.
 */
export const EmailClientSplitter = ({
  panel,
  edge,
  label,
  width,
  onWidthChange
}: EmailClientSplitterProps) => {
  const { min, max } = EMAIL_CLIENT_PANEL_WIDTHS[panel];
  const dragRef = useRef<EmailClientSplitterDrag | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);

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
      startX: event.clientX,
      // What it shows, which is less than `width` where the window squeezed it.
      startWidth: frame.offsetWidth,
      max: getMaxWidth(frame, max),
      width: frame.offsetWidth
    };
    setDragging(true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (drag?.pointerId !== event.pointerId) {
      return;
    }
    const delta = event.clientX - drag.startX;
    drag.width = clamp(
      drag.startWidth + (edge === "end" ? delta : -delta),
      min,
      drag.max
    );
    drag.panel.style.width = `${drag.width}px`;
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
    // A drag that didn't move the panel (such as one squeezed to its minimum)
    // keeps the width it comes back to when there's room again.
    if (drag.width !== drag.startWidth) {
      // The new width must be rendered before the panel's style is handed
      // back to React, or it would flash back to its old width.
      // eslint-disable-next-line react-dom/no-flush-sync
      flushSync(() => onWidthChange(drag.width));
    }
    drag.panel.style.width = "";
    setDragging(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const frame = event.currentTarget.parentElement;
    if (!frame) {
      return;
    }
    const current = frame.offsetWidth;
    const grow = edge === "end" ? "ArrowRight" : "ArrowLeft";
    const shrink = edge === "end" ? "ArrowLeft" : "ArrowRight";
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
    onWidthChange(clamp(next, min, getMaxWidth(frame, max)));
  };

  return (
    <View
      role="separator"
      aria-label={label}
      aria-orientation="vertical"
      aria-valuenow={width}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      position="absolute"
      top={0}
      bottom={0}
      // Its line covers the panel's border; the rest of it reaches away from
      // the thread, so it never covers the thread's scrollbar.
      // (Offsets count from inside the panel's 1px border.)
      {...(edge === "end" ? { right: -9 } : { left: -2 })}
      zIndex={10}
      width={9}
      alignItems="flex-start"
      cursor="ew-resize"
      outlineWidth={0}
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
        width={2}
        height="100%"
        backgroundColor={
          hovered || focused || dragging ? "primary" : "transparent"
        }
      />
    </View>
  );
};

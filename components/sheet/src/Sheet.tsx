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
import { Button } from "@cyclone-ui/button";
import type {
  ContainerSurfaceProps,
  ContainerSurfaceVariant
} from "@cyclone-ui/container";
import {
  ContainerBackground,
  containerShadows,
  getContainerForeground,
  useLayerZIndex
} from "@cyclone-ui/container";
import { HeadingLargeText } from "@cyclone-ui/heading-text";
import { Close } from "@cyclone-ui/icons";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { isWeb } from "@tamagui/constants";
import type { GetProps, TamaguiElement } from "@tamagui/core";
import { createStyledHOC, styled, Theme, useThemeName } from "@tamagui/core";
import { useAdaptTarget, useAdaptTargetScope } from "@tamagui/adapt";
import {
  Dialog as TamaguiDialog,
  DialogContent as TamaguiDialogContent,
  DialogOverlay as TamaguiDialogOverlay,
  DialogPortalFrame as TamaguiDialogPortalFrame,
  useDialogContext as useTamaguiDialogContext
} from "@tamagui/dialog";
import { withStaticProperties } from "@tamagui/helpers";
import { XStack, YStack } from "@tamagui/stacks";
import type { FC, ReactNode, PointerEvent as ReactPointerEvent } from "react";
import {
  createContext,
  use,
  useCallback,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore
} from "react";
import { Modal, PanResponder, Platform } from "react-native";

export type SheetDirection = "top" | "right" | "bottom" | "left";
export type SheetSize = "xs" | "sm" | "md" | "lg";
export type SheetVariant = ContainerSurfaceVariant;

const sheetSizeStyles: Record<
  SheetDirection,
  Record<SheetSize, Record<string, string>>
> = {
  top: {
    xs: { height: "20vw" },
    sm: { height: "30vw" },
    md: { height: "60vw" },
    lg: { height: "90vw" }
  },
  right: {
    xs: { width: "20vw" },
    sm: { width: "30vw" },
    md: { width: "60vw" },
    lg: { width: "90vw" }
  },
  bottom: {
    xs: { height: "20vw" },
    sm: { height: "30vw" },
    md: { height: "60vw" },
    lg: { height: "90vw" }
  },
  left: {
    xs: { width: "20vw" },
    sm: { width: "30vw" },
    md: { width: "60vw" },
    lg: { width: "90vw" }
  }
};

interface SheetContextValue {
  direction: SheetDirection;
  size?: SheetSize;
  disableDrag: boolean;
  dragOffset: number;
  dragging: boolean;
  panHandlers: Partial<ReturnType<typeof PanResponder.create>["panHandlers"]>;
  pointerHandlers: Record<string, unknown>;
  setFrameSize: (size: number) => void;
  transition: SheetProps["transition"];
  snapPoints: SheetProps["snapPoints"];
  surface: ContainerSurfaceProps;
  overlay: boolean;
  /** Stands in for a `Popover` on a small screen. */
  adapted: boolean;
  setDialogOpen: (open: boolean) => void;
}

const SheetContext = createContext<SheetContextValue | null>(null);

const useSheetContext = () => {
  const context = use(SheetContext);

  if (!context) {
    throw new Error("Sheet compound components must be rendered within Sheet");
  }

  return context;
};

const sheetSurfaceStyles = {
  backgroundColor: "elevated",
  borderWidth: 0,
  borderColor: "transparent"
};

// Without a `variant` or `accented`, the sheet keeps its borderless
// `elevated` surface and needs no `Container`.
const hasContainerSurface = ({
  variant,
  accented
}: ContainerSurfaceProps) =>
  variant !== undefined ||
  accented === true;

/**
 * The `Container` layer that draws a sheet's surface, and the frame styles
 * around it: the frame's own surface gives way to the layer (an outlined
 * or quaternary sheet keeps an opaque `elevated` backing so its content stays
 * readable over the page), and the frame draws the shadow, which its overflow would clip.
 */
const getSheetSurface = (surface: ContainerSurfaceProps) => {
  const { shadowStyle } = surface;

  return hasContainerSurface(surface)
    ? {
        layer: (
          <ContainerBackground
            {...surface}
            variant={surface.variant ?? "elevated"}
            {...(surface.variant === undefined && { borderWidth: 0 })}
          />
        ),
        frame: {
          backgroundColor:
            surface.variant === "outlined" || surface.variant === "quaternary"
              ? "elevated"
              : "transparent",
          ...(shadowStyle && { boxShadow: containerShadows[shadowStyle] })
        }
      }
    : {
        layer: null,
        frame: shadowStyle ? { boxShadow: containerShadows[shadowStyle] } : {}
      };
};

const sheetLayoutStyles = {
  flexDirection: "column" as const,
  // `clip` on web: a `hidden` frame can still be scrolled by code, and
  // focusing into a sheet while it slides in scrolled its content out of view.
  overflow: (isWeb ? "clip" : "hidden") as "hidden"
};

const sheetFrameStyles = {
  ...sheetSurfaceStyles,
  ...sheetLayoutStyles
};

const sheetFrameDirectionStyles: Record<
  SheetDirection,
  Record<string, unknown>
> = {
  top: {
    top: 0,
    left: 0,
    right: 0,
    height: "80vh",
    maxHeight: "80vh",
    borderBottomLeftRadius: "sheet",
    borderBottomRightRadius: "sheet"
  },
  bottom: {
    right: 0,
    bottom: 0,
    left: 0,
    height: "80vh",
    maxHeight: "80vh",
    borderTopLeftRadius: "sheet",
    borderTopRightRadius: "sheet"
  },
  right: {
    top: 0,
    right: 0,
    bottom: 0,
    width: "80vw",
    maxWidth: "80vw",
    borderTopLeftRadius: "sheet",
    borderBottomLeftRadius: "sheet"
  },
  left: {
    top: 0,
    left: 0,
    bottom: 0,
    width: "80vw",
    maxWidth: "80vw",
    borderTopRightRadius: "sheet",
    borderBottomRightRadius: "sheet"
  }
};

const SheetDialogFrame = styled(TamaguiDialogContent, {
  displayName: "SheetDialogFrame",

  ...sheetFrameStyles,
  position: "absolute"
});

// The dialog content frame sets a z-index, so `zIndex: -1` paints above the frame's own
// background and below its in-flow children.
const SheetDialogBackground = styled(YStack, {
  displayName: "SheetBackground",
  position: "absolute",
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  zIndex: -1,
  pointerEvents: "none",

  ...sheetSurfaceStyles
});

const sheetHandleStyles = {
  position: "absolute" as const,
  backgroundColor: "subtle",
  borderRadius: 100,
  cursor: "grab press:grabbing",
  opacity: "0.5 hover:0.7",
  zIndex: 10
};

const SheetDialogHandle = styled(XStack, {
  displayName: "SheetHandle",

  ...sheetHandleStyles,
  // Web-only CSS property that is not a Tamagui style prop.
  style: { touchAction: "none" } as any
});

const sheetHandleDirectionStyles: Record<
  SheetDirection,
  Record<string, unknown>
> = {
  top: {
    right: "35%",
    bottom: 5,
    left: "35%",
    height: 8,
    marginTop: 10
  },
  bottom: {
    top: 5,
    right: "35%",
    left: "35%",
    height: 8,
    marginBottom: 10
  },
  right: {
    top: "35%",
    bottom: "35%",
    left: 5,
    width: 8,
    marginLeft: 10
  },
  left: {
    top: "35%",
    right: 5,
    bottom: "35%",
    width: 8,
    marginRight: 10
  }
};

const sheetFrameHandleInsetStyles: Record<
  SheetDirection,
  Record<string, unknown>
> = {
  top: { paddingBottom: "3xl" },
  right: { paddingLeft: "3xl" },
  bottom: { paddingTop: "3xl" },
  left: { paddingRight: "3xl" }
};

export type SheetContainerProps = GetProps<typeof TamaguiDialogContent> & {
  /**
   * Renders an X button in the frame's top-right corner that closes the sheet.
   * Defaults to `true` when the sheet has no `overlay`, since clicking outside
   * then no longer closes it.
   */
  closable?: boolean;
};
export type SheetBackgroundProps = GetProps<typeof SheetDialogBackground>;
export type SheetFrameProps = SheetContainerProps;
export type SheetOverlayProps = GetProps<typeof TamaguiDialogOverlay>;
export type SheetHandleProps = GetProps<typeof SheetDialogHandle>;
export type SheetScrollViewProps = GetProps<typeof ScrollView>;

const SheetCloseButton: FC = () => {
  const { setDialogOpen } = useSheetContext();

  return (
    <Button
      aria-label="Close"
      tooltip="Close"
      variant="ghost"
      size="sm"
      circular={true}
      flexGrow={0}
      position="absolute"
      top="2xl"
      right="2xl"
      zIndex={10}
      {...useSheetForeground()}
      onPress={() => setDialogOpen(false)}>
      <Button.Icon>
        <Close variant="bold" color="currentColor" animated={true} />
      </Button.Icon>
    </Button>
  );
};

/**
 * Whether an outside press or focus landed in another floating layer (a
 * dialog, drawer or message) rather than on the page or this layer's overlay.
 * Closing that layer must not also dismiss this one, which is outside its
 * React tree. Overlays sit outside their `role="dialog"` content.
 */
const isInOtherLayer = (event: { trigger?: unknown }) => {
  const target = event.trigger as { closest?: (selector: string) => unknown };

  return !!target?.closest?.(
    '[role="dialog"], [role="alertdialog"], [aria-live]'
  );
};

const SheetDialogContainer: FC<SheetContainerProps> = ({
  children,
  closable,
  ...props
}) => {
  const {
    direction,
    size,
    dragOffset,
    dragging,
    setFrameSize,
    transition: sheetTransition,
    snapPoints,
    surface,
    overlay,
    adapted
  } = useSheetContext();
  const frameRef = useRef<TamaguiElement>(null);
  const {
    onLayout,
    transition = sheetTransition ?? "400ms",
    ...frameProps
  } = props;
  // Drawn by the frame, not `Sheet.Background`: `Sheet.Frame` callers render
  // no background.
  const { layer, frame } = getSheetSurface(surface);
  const isVertical = direction === "top" || direction === "bottom";
  // A bottom sheet's first snap point is its height (% of the viewport);
  // `"fit"` sizes it to its content.
  const snapPoint = direction === "bottom" ? snapPoints?.[0] : undefined;
  const snapStyles =
    snapPoint === undefined
      ? {}
      : snapPoint === "fit"
        ? { height: "auto" }
        : { height: `${snapPoint}vh`, maxHeight: `${snapPoint}vh` };
  // v2 passed the presence offset as runtime `enterStyle`/`exitStyle` objects;
  // in v3 it is an `enter:`/`exit:` clause on the dragged axis.
  const presenceOffset =
    direction === "top" || direction === "left" ? "-100%" : "100%";
  const draggedOffset = `${dragOffset}px enter:${presenceOffset} exit:${presenceOffset}`;

  return (
    <SheetDialogFrame
      {...sheetFrameDirectionStyles[direction]}
      {...(size ? sheetSizeStyles[direction][size] : {})}
      {...snapStyles}
      {...sheetFrameHandleInsetStyles[direction]}
      {...frame}
      ref={frameRef}
      // Focus goes to the frame rather than the first control: focusing a
      // field would open the on-screen keyboard while the sheet slides in.
      {...(adapted && {
        "data-adapted-sheet": "",
        tabIndex: -1,
        outlineStyle: "none",
        onOpenAutoFocus: (event: { cancel: () => void }) => {
          event.cancel();
          (frameRef.current as HTMLElement | null)?.focus({
            preventScroll: true
          });
        }
      })}
      {...frameProps}
      x={isVertical ? 0 : draggedOffset}
      y={isVertical ? draggedOffset : 0}
      transition={dragging ? "0ms" : transition}
      // Without an overlay, only the close button, Escape or a drag closes it.
      // Never closes for a press in another layer (a modal or message).
      onInteractOutside={(event: { cancel: () => void; trigger?: unknown }) => {
        if (!overlay || isInOtherLayer(event)) {
          event.cancel();
        }
      }}
      onLayout={event => {
        const { height, width } = event.nativeEvent.layout;
        setFrameSize(isVertical ? height : width);
        onLayout?.(event);
      }}>
      {layer}
      {children}
      {(closable ?? !overlay) && <SheetCloseButton />}
    </SheetDialogFrame>
  );
};

// `Sheet.Container` and the v2-style `Sheet.Frame` are the same dialog frame.
const SheetContainer = SheetDialogContainer;
const SheetFrame = SheetDialogContainer;

// The dialog frame draws a `Container` surface itself.
const SheetBackground: FC<SheetBackgroundProps> = props =>
  hasContainerSurface(useSheetContext().surface) ? null : (
    <SheetDialogBackground {...props} />
  );

const SheetOverlay: FC<SheetOverlayProps> = props => {
  const { overlay, setDialogOpen } = useSheetContext();

  if (!overlay) {
    return null;
  }

  return (
    <TamaguiDialogOverlay
      backgroundColor="backdrop"
      opacity="0.6 enter:0 exit:0"
      transition="200ms"
      // On web, the content closes on a press outside it.
      {...(!isWeb && { onPress: () => setDialogOpen(false) })}
      {...props}
    />
  );
};

const SheetHandle: FC<SheetHandleProps> = props => {
  const { direction, disableDrag, panHandlers, pointerHandlers } =
    useSheetContext();

  return (
    <SheetDialogHandle
      {...sheetHandleDirectionStyles[direction]}
      pointerEvents={disableDrag ? "none" : "auto"}
      {...(!disableDrag &&
        (Platform.OS === "web" ? pointerHandlers : panHandlers))}
      {...props}
    />
  );
};

const SheetScrollView: FC<SheetScrollViewProps> = props => (
  <ScrollView flex={1} size="lg" {...props} />
);

const SheetHeadingText = styled(HeadingLargeText, {
  displayName: "SheetHeading",
  color: "primary"
});

const SheetBodyText = styled(BodyText, {
  displayName: "SheetBody",
  color: "ink",
  flexGrow: 1
});

/** The `on-primary` / `on-secondary` text color on a filled sheet. */
const useSheetForeground = () => {
  const foreground = getContainerForeground(
    useSheetContext().surface.variant,
    useThemeName()
  );

  return foreground ? { color: foreground } : undefined;
};

const SheetBody = createStyledHOC(SheetBodyText, (props, forwardedRef) => (
  <SheetBodyText ref={forwardedRef} {...useSheetForeground()} {...props} />
));

const SheetHeading = createStyledHOC(
  SheetHeadingText,
  (props, forwardedRef) => {
    const foreground = useSheetForeground();

    return (
      <TamaguiDialog.Title asChild>
        <SheetHeadingText ref={forwardedRef} {...foreground} {...props} />
      </TamaguiDialog.Title>
    );
  }
);

const SheetDescription = createStyledHOC(BodyText, (props, forwardedRef) => {
  const foreground = useSheetForeground();

  return (
    <TamaguiDialog.Description asChild>
      <BodyText ref={forwardedRef} {...foreground} {...props} />
    </TamaguiDialog.Description>
  );
});

const sheetFooterDirectionStyles: Record<
  SheetDirection,
  Record<string, unknown>
> = {
  top: { paddingBottom: "2xl" },
  right: { paddingLeft: "2xl" },
  bottom: { paddingTop: "2xl" },
  left: { paddingRight: "2xl" }
};

const sheetFooterStyles = {
  alignItems: "center",
  justifyContent: "flex-end",
  gap: "3xl",
  width: "100%"
};

export type SheetFooterProps = GetProps<typeof XStack>;

const SheetFooter: FC<SheetFooterProps> = props => {
  const { direction } = useSheetContext();

  return (
    <XStack
      {...sheetFooterStyles}
      {...sheetFooterDirectionStyles[direction]}
      {...props}
    />
  );
};

/**
 * The `ContainerSurfaceProps` draw the sheet's surface with a `Container` in
 * the frame. `primary` and `secondary` also draw `Sheet.Heading`, `Sheet.Body`
 * and `Sheet.Description` in `on-primary` / `on-secondary`. Without a
 * `variant` (or `accented`), the sheet keeps its borderless
 * `elevated` surface.
 */
export type SheetProps = {
  children: ReactNode;
  theme?: string;
  direction?: SheetDirection;
  size?: SheetSize;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Keeps the page underneath inert while open. Defaults to `true`. */
  modal?: boolean;
  disableDrag?: boolean;
  /** Closes the sheet when it is dragged outward far or fast enough. */
  dismissOnSnapToBottom?: boolean;
  /**
   * A bottom sheet's height: the first point as a percentage of the viewport
   * height, or `"fit"` for its content's height. Defaults to 80.
   */
  snapPoints?: (number | "fit")[];
  transition?: GetProps<typeof YStack>["transition"];
  /**
   * Draws `Sheet.Overlay` under the sheet and closes the sheet on a click
   * outside it. When `false`, the page stays visible, outside clicks are
   * ignored, and the frame gets a close button in its top-right corner (see
   * `closable`). Defaults to `true`.
   */
  overlay?: boolean;
} & ContainerSurfaceProps;

const SheetPortal = ({
  zIndex,
  children
}: {
  /** `undefined` until the sheet first opens. */
  zIndex: number | undefined;
  children: ReactNode;
}) => {
  const { open, hasPresentParts, onOpenChange } = useTamaguiDialogContext();

  if (!isWeb) {
    // Tamagui's native portal renders its content elsewhere in the React tree,
    // where the contexts around the sheet (its popover, form or select) are
    // missing. React Native's modal keeps them.
    // ponytail: phones only; a popover that isn't a sheet (wide screens) opens
    // behind this, and needs a portal host in here.
    return (
      <Modal
        transparent={true}
        visible={open || hasPresentParts}
        onRequestClose={() => onOpenChange(false)}>
        <TamaguiDialogPortalFrame pointerEvents={open ? "auto" : "none"}>
          {children}
        </TamaguiDialogPortalFrame>
      </Modal>
    );
  }

  return (
    <TamaguiDialog.Portal
      role="presentation"
      aria-modal={undefined}
      zIndex={zIndex}>
      {children}
    </TamaguiDialog.Portal>
  );
};

const EMPTY_PAN_HANDLERS = {};
const subscribeToHydration = () => () => undefined;
const getHydratedSnapshot = () => true;
const getServerHydratedSnapshot = () => !isWeb;

const SheetFrameImpl: FC<SheetProps> = ({
  children,
  theme = "base",
  direction = "bottom",
  size,
  modal = true,
  dismissOnSnapToBottom = true,
  disableDrag = false,
  snapPoints,
  transition,
  variant,
  shadowStyle,
  accented,
  onOpenChange,
  open,
  defaultOpen,
  overlay = true
}: SheetProps) => {
  const surface = useMemo(
    () => ({ variant, shadowStyle, accented }),
    [variant, shadowStyle, accented]
  );
  // Upstream portal implementations initialize non-deterministic browser
  // contexts, so the portal waits for hydration.
  const mounted = useSyncExternalStore(
    subscribeToHydration,
    getHydratedSnapshot,
    getServerHydratedSnapshot
  );
  const [dragOffset, setDragOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [frameSize, setFrameSize] = useState(0);
  const [uncontrolledOpen, setUncontrolledOpen] = useState(
    defaultOpen ?? false
  );
  // Inside a `Popover`'s `<Adapt>`, the popover owns the open state, and waits
  // for the close animation before unmounting its adapted content.
  const adapt = useAdaptTarget(useAdaptTargetScope() ?? undefined);

  const dialogOpen = adapt
    ? Boolean(adapt.open) && !adapt.handoff.hidden
    : (open ?? uncontrolledOpen);
  // Stacks the sheet above any dialog or sheet opened before it.
  const zIndex = useLayerZIndex(dialogOpen);
  const setDialogOpen = useCallback(
    (value: boolean) => {
      if (open === undefined) {
        setUncontrolledOpen(value);
      }
      adapt?.onOpenChange?.(value);
      onOpenChange?.(value);
    },
    [adapt, open, onOpenChange]
  );
  const onAnimationComplete = useCallback(
    ({ open: completedOpen }: { open: boolean }) =>
      adapt?.handoff.onTransition({
        phase: "end",
        cause: completedOpen ? "open" : "close",
        finished: true
      }),
    [adapt]
  );

  const isVertical = direction === "top" || direction === "bottom";
  const directionSign = direction === "top" || direction === "left" ? -1 : 1;

  const updateDrag = useCallback(
    (distance: number) => {
      setDragOffset(directionSign * Math.max(0, directionSign * distance));
    },
    [directionSign]
  );

  const finishDrag = useCallback(
    (distance: number, velocity: number, dragSize = frameSize) => {
      const outwardDistance = directionSign * distance;
      const outwardVelocity = directionSign * velocity;
      const shouldDismiss =
        dismissOnSnapToBottom &&
        (outwardDistance > dragSize * 0.25 || outwardVelocity > 0.5);

      setDragging(false);

      if (shouldDismiss) {
        setDragOffset(0);
        setDialogOpen(false);
      } else {
        setTimeout(() => setDragOffset(0), 0);
      }
    },
    [directionSign, dismissOnSnapToBottom, frameSize, setDialogOpen]
  );

  const cancelDrag = useCallback(() => {
    setDragging(false);
    setDragOffset(0);
  }, []);

  const panResponder = useMemo(
    () =>
      // Web handles dragging through pointer events; native keeps its responder.
      isWeb
        ? undefined
        : PanResponder.create({
            onStartShouldSetPanResponder: () => !disableDrag,
            onMoveShouldSetPanResponder: (_, gestureState) =>
              !disableDrag &&
              Math.abs(isVertical ? gestureState.dy : gestureState.dx) > 3,
            onPanResponderGrant: () => setDragging(true),
            onPanResponderMove: (_, gestureState) => {
              const distance = isVertical ? gestureState.dy : gestureState.dx;
              updateDrag(distance);
            },
            onPanResponderRelease: (_, gestureState) => {
              const velocity = isVertical ? gestureState.vy : gestureState.vx;
              const distance = isVertical ? gestureState.dy : gestureState.dx;
              finishDrag(distance, velocity);
            },
            onPanResponderTerminate: cancelDrag,
            onPanResponderTerminationRequest: () => false
          }),
    [cancelDrag, disableDrag, finishDrag, isVertical, updateDrag]
  );

  const panHandlers = panResponder?.panHandlers ?? EMPTY_PAN_HANDLERS;
  const pointerGesture = useRef({
    pointerId: -1,
    start: 0,
    last: 0,
    lastTime: 0,
    velocity: 0,
    frameSize: 0
  });
  const pointerHandlers = useMemo(() => {
    return {
      onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
        const target = event.currentTarget;
        const position = isVertical ? event.clientY : event.clientX;
        const frame = target.closest('[role="dialog"]');
        const frameRect = frame?.getBoundingClientRect();
        pointerGesture.current = {
          pointerId: event.pointerId,
          start: position,
          last: position,
          lastTime: event.timeStamp,
          velocity: 0,
          frameSize: frameRect
            ? isVertical
              ? frameRect.height
              : frameRect.width
            : frameSize
        };
        target.setPointerCapture(event.pointerId);
        setDragging(true);

        const cleanup = () => {
          window.removeEventListener("pointermove", handlePointerMove);
          window.removeEventListener("pointerup", handlePointerEnd, true);
          window.removeEventListener(
            "pointercancel",
            handlePointerCancel,
            true
          );
        };

        const handlePointerMove = (pointerEvent: PointerEvent) => {
          const gesture = pointerGesture.current;
          if (gesture.pointerId !== pointerEvent.pointerId) return;
          const nextPosition = isVertical
            ? pointerEvent.clientY
            : pointerEvent.clientX;
          const elapsed = pointerEvent.timeStamp - gesture.lastTime;

          if (elapsed > 0) {
            gesture.velocity = (nextPosition - gesture.last) / elapsed;
          }
          gesture.last = nextPosition;
          gesture.lastTime = pointerEvent.timeStamp;
          updateDrag(nextPosition - gesture.start);
        };

        const handlePointerEnd = (pointerEvent: PointerEvent) => {
          const gesture = pointerGesture.current;
          if (gesture.pointerId !== pointerEvent.pointerId) return;
          const nextPosition = isVertical
            ? pointerEvent.clientY
            : pointerEvent.clientX;
          const elapsed = pointerEvent.timeStamp - gesture.lastTime;
          const velocity =
            elapsed > 0
              ? (nextPosition - gesture.last) / elapsed
              : gesture.velocity;

          cleanup();
          if (target.hasPointerCapture(pointerEvent.pointerId)) {
            target.releasePointerCapture(pointerEvent.pointerId);
          }
          pointerGesture.current.pointerId = -1;
          finishDrag(nextPosition - gesture.start, velocity, gesture.frameSize);
        };

        const handlePointerCancel = (pointerEvent: PointerEvent) => {
          if (pointerGesture.current.pointerId !== pointerEvent.pointerId)
            return;
          cleanup();
          pointerGesture.current.pointerId = -1;
          cancelDrag();
        };

        window.addEventListener("pointermove", handlePointerMove);
        window.addEventListener("pointerup", handlePointerEnd, true);
        window.addEventListener("pointercancel", handlePointerCancel, true);
      }
    };
  }, [cancelDrag, finishDrag, frameSize, isVertical, updateDrag]);
  const context = useMemo<SheetContextValue>(
    () => ({
      direction,
      size,
      disableDrag,
      dragOffset,
      dragging,
      panHandlers,
      pointerHandlers,
      setFrameSize,
      transition,
      snapPoints,
      surface,
      overlay,
      adapted: Boolean(adapt),
      setDialogOpen
    }),
    [
      direction,
      size,
      disableDrag,
      dragOffset,
      dragging,
      panHandlers,
      pointerHandlers,
      transition,
      snapPoints,
      surface,
      overlay,
      adapt,
      setDialogOpen
    ]
  );
  const content = mounted ? (
    <TamaguiDialog
      modal={modal}
      open={dialogOpen}
      onOpenChange={setDialogOpen}
      onAnimationComplete={onAnimationComplete}>
      <SheetPortal zIndex={zIndex}>{children}</SheetPortal>
    </TamaguiDialog>
  ) : null;

  return (
    <Theme name={theme}>
      <SheetContext.Provider value={context}>{content}</SheetContext.Provider>
    </Theme>
  );
};

export interface SheetComponent extends FC<SheetProps> {
  Frame: FC<SheetFrameProps>;
  Container: FC<SheetContainerProps>;
  Background: FC<SheetBackgroundProps>;
  Handle: FC<SheetHandleProps>;
  Overlay: FC<SheetOverlayProps>;
  ScrollView: FC<SheetScrollViewProps>;
  Heading: typeof HeadingLargeText;
  Body: typeof BodyText;
  Description: typeof BodyText;
  Footer: FC<SheetFooterProps>;
}

export const Sheet: SheetComponent = withStaticProperties(SheetFrameImpl, {
  Frame: SheetFrame,
  Container: SheetContainer,
  Background: SheetBackground,
  Handle: SheetHandle,
  Overlay: SheetOverlay,
  ScrollView: SheetScrollView,
  Heading: SheetHeading,
  Body: SheetBody,
  Description: SheetDescription,
  Footer: SheetFooter
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`Sheet.Frame` is undefined on the server).
 */
export {
  SheetBackground,
  SheetBody,
  SheetContainer,
  SheetDescription,
  SheetFooter,
  SheetFrame,
  SheetHandle,
  SheetHeading,
  SheetOverlay,
  SheetScrollView
};

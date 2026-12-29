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
import type {
  ContainerSurfaceProps,
  ContainerSurfaceVariant
} from "@cyclone-ui/container";
import {
  ContainerBackground,
  containerShadows,
  containerVariants,
  isUncoloredTheme
} from "@cyclone-ui/container";
import { AdaptContext, useAdaptContext } from "@tamagui/adapt";
import type { GetProps, SizeTokens, TamaguiElement } from "@tamagui/core";
import {
  createStyledContext,
  createStyledHOC,
  isWeb,
  styled,
  useThemeName,
  withStaticProperties
} from "@tamagui/core";
import { usePopperContext, usePopperContextSlow } from "@tamagui/popper";
import type { TooltipProps as TamaguiTooltipProps } from "@tamagui/tooltip";
import {
  Tooltip as TamaguiTooltip,
  TooltipGroup as TamaguiTooltipGroup
} from "@tamagui/tooltip";
import type { CSSProperties, ReactNode } from "react";
import { forwardRef, Suspense } from "react";

export type TooltipVariant = ContainerSurfaceVariant;

/**
 * The surface of the tooltip's content and arrow, drawn by a `Container`.
 * `Tooltip.Content` can also set its own. `variant` defaults to `tertiary` and
 * `shadowStyle` to `raised`; an `outlined` or `quaternary` tooltip keeps an
 * opaque `elevated` backing so its text stays readable over the page.
 */
export interface TooltipContextProps extends ContainerSurfaceProps {
  size: SizeTokens;
}

export const TooltipContext = createStyledContext<TooltipContextProps, "size">(
  {
    size: "12xl"
  } as TooltipContextProps,
  {
    // Not the surface props: `TooltipContentImpl` turns them into a
    // `ContainerBackground` and the arrow's colors.
    keys: ["size"]
  }
);

const TooltipFrame = styled(TamaguiTooltip, {
  displayName: "Tooltip",
  context: TooltipContext
});

const TooltipFrameImpl = createStyledHOC(
  TooltipFrame,
  (
    {
      children,
      size = true,
      variant,
      shadowStyle,
      accented,
      ...props
    }: TamaguiTooltipProps & Partial<TooltipContextProps>,
    forwardedRef
  ) => {
    return (
      <TooltipContext.Provider
        size={size}
        variant={variant}
        shadowStyle={shadowStyle}
        accented={accented}>
        {/* v3's Tooltip (Popper) has no `size` prop; size lives in context. */}
        {/* Popper's styled contexts assign random identity keys to refs and
            callbacks. Stream this subtree so Cache Components can prerender
            the surrounding navigation without evaluating those keys. */}
        <Suspense fallback={null}>
          <TamaguiTooltip ref={forwardedRef} {...props}>
            {children}
          </TamaguiTooltip>
        </Suspense>
      </TooltipContext.Provider>
    );
  },
  { displayName: "Tooltip" }
);

// The rotated arrow is centered on the box edge, so the content border draws
// across its base. Shift it inward by the border width; its fill covers the line.
const TooltipArrow = (props: GetProps<typeof TamaguiTooltip.Arrow>) => {
  const { placement } = usePopperContext("");
  const borderWidth =
    typeof props.borderWidth === "number" ? props.borderWidth : 0;
  const side = placement?.split("-")[0];
  const inset = !borderWidth
    ? undefined
    : side === "top"
      ? { marginBottom: borderWidth }
      : side === "left"
        ? { marginRight: borderWidth }
        : side === "right"
          ? { marginLeft: borderWidth }
          : { marginTop: borderWidth };

  return <TamaguiTooltip.Arrow size={12} {...props} {...inset} />;
};

// The `ContainerBackground` draws the surface. Positioned for it (Popper
// positions a wrapper, not this frame), and `isolation` makes the stacking
// context: Tamagui hands a content `zIndex` to the portal instead.
// No `context: TooltipContext`: it would merge the context's `size` into the
// content's props, and v3's content has no `size`, so it reached the DOM.
const TooltipContent = styled(
  TamaguiTooltip.Content,
  {
    displayName: "Tooltip",
    position: "relative",
    isolation: "isolate",
    transition: "200ms",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "transparent",
    paddingVertical: "md",
    paddingHorizontal: "lg",
    borderWidth: 0,
    borderRadius: "tooltip",
    x: "enter:0 exit:0",
    y: "enter:-5px exit:-5px",
    opacity: "enter:0 exit:0",
    scale: "enter:0.9 exit:0.9",
    outlineColor: "focus-visible:primary-active",
    outlineWidth: "focus-visible:3px",
    outlineOffset: "focus-visible:lg",
    outlineStyle: "focus-visible:solid"
  },
  // Tamagui's `Tooltip.Content` HOC passes `backgroundColor="background"`,
  // `borderRadius="2"` and its own padding to its inner content, and `styled()`
  // turns ours into classes that lose to them, so forward them as props.
  {
    inlineProps: new Set([
      "backgroundColor",
      "borderRadius",
      "paddingVertical",
      "paddingHorizontal"
    ])
  }
);

// Text defaults to `ink`; without a color theme, a tooltip's defaults to
// `emphasis`. Remapping the variable reaches text at any depth, while an
// explicit color still wins. Web only, like the content.
const TooltipText = ({ children }: { children?: ReactNode }) =>
  isUncoloredTheme(useThemeName()) ? (
    <div
      style={
        { display: "contents", "--ink": "var(--emphasis)" } as CSSProperties
      }>
      {children}
    </div>
  ) : (
    children
  );

interface TooltipContentExtraProps extends ContainerSurfaceProps {
  hasArrow?: boolean;
  arrowBorderColor?: GetProps<typeof TooltipContent>["borderColor"];
}

const TooltipContentImpl = createStyledHOC(
  TooltipContent,
  (
    {
      children,
      hasArrow = true,
      arrowBorderColor,
      variant: variantProp,
      shadowStyle: shadowStyleProp,
      accented: accentedProp,
      backgroundColor: backgroundColorProp,
      borderColor,
      borderWidth,
      ...props
    }: Omit<GetProps<typeof TooltipContent>, "variant"> &
      TooltipContentExtraProps,
    forwardedRef
  ) => {
    const context = TooltipContext.useStyledContext();
    // Tamagui's tooltip content has no adapt scope of its own, so inside an
    // adapted Popover (a small-screen sheet) it took the Popover's and portaled
    // into the sheet in place of the sheet's content. Shadow that scope with an
    // inactive one, so the tooltip always floats.
    const { scopeName: adaptScope } = useAdaptContext();
    const variant = variantProp ?? context.variant ?? "tertiary";
    const shadowStyle = shadowStyleProp ?? context.shadowStyle ?? "raised";
    const accented = accentedProp ?? context.accented;
    // Unlike `Button`, a transparent variant (`outlined`, `quaternary`) keeps
    // an opaque backing so its text stays readable over the page.
    const backgroundColor =
      containerVariants[variant].backgroundColor === "transparent"
        ? "elevated"
        : "transparent";
    // Explicit colors and widths win over the variant's, on the surface the
    // `ContainerBackground` draws and on the arrow.
    const overrides = {
      ...(backgroundColorProp !== undefined && {
        backgroundColor: backgroundColorProp
      }),
      ...(borderColor !== undefined && { borderColor }),
      ...(borderWidth !== undefined && { borderWidth })
    };

    // Touch screens have no hover to open it, and native showed it all the time.
    if (!isWeb) {
      return null;
    }

    return (
      <AdaptContext.Provider scope={adaptScope}>
        <TooltipContent
          ref={forwardedRef}
          boxShadow={containerShadows[shadowStyle]}
          backgroundColor={backgroundColor}
          borderRadius="tooltip"
          paddingVertical="md"
          paddingHorizontal="lg"
          {...props}>
          {/* Tamagui wraps the children in a `display: contents` theme node, so
            the layer's `borderRadius="inherit"` reads 0; set it directly. */}
          <ContainerBackground
            borderRadius={props.borderRadius ?? "tooltip"}
            variant={variant}
            shadowStyle={shadowStyle}
            accented={accented}
            {...overrides}
          />
          {hasArrow && (
            <TooltipArrow
              {...containerVariants[variant]}
              {...(backgroundColor !== "transparent" && { backgroundColor })}
              {...(accented && { borderColor: "primary" })}
              {...(shadowStyle === "flat" && { borderWidth: 0 })}
              {...overrides}
              {...(arrowBorderColor && { borderColor: arrowBorderColor })}
            />
          )}
          {typeof children === "string" ? (
            <BodyText color="emphasis">{children}</BodyText>
          ) : (
            <TooltipText>{children}</TooltipText>
          )}
        </TooltipContent>
      </AdaptContext.Provider>
    );
  },
  { displayName: "Tooltip" }
);

type TooltipTriggerProps = GetProps<typeof TamaguiTooltip.Trigger>;

// Tamagui's `PopperAnchor` only wires `onHoverReference`/`onLeaveReference`
// for a scoped anchor on web, and the tooltip's scope is `""`. Without them a
// tooltip opens only if the pointer moves again after entering the trigger, so
// entering and resting on it sometimes never opens it. Wire them here.
const TooltipTriggerImpl = forwardRef<TamaguiElement, TooltipTriggerProps>(
  ({ onMouseEnter, onMouseLeave, ...props }, ref) => {
    const popper = usePopperContextSlow(
      (props as { scope?: string }).scope ?? ""
    );

    return (
      <TamaguiTooltip.Trigger
        ref={ref}
        {...props}
        onMouseEnter={event => {
          onMouseEnter?.(event);
          popper.onHoverReference?.(event.nativeEvent);
        }}
        onMouseLeave={event => {
          onMouseLeave?.(event);
          popper.onLeaveReference?.();
        }}
      />
    );
  }
);

TooltipTriggerImpl.displayName = "TooltipTrigger";

export const Tooltip = withStaticProperties(TooltipFrameImpl, {
  Content: TooltipContentImpl,
  Trigger: TooltipTriggerImpl
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`Tooltip.Content` is undefined on the server).
 */
export { TooltipContentImpl as TooltipContent };
export const TooltipTrigger = TooltipTriggerImpl;

/**
 * Shows one of its tooltips at a time: opening one closes the others. Use it
 * for triggers that overlap: a tooltip stays open while the pointer is within
 * its trigger's box, even over another trigger.
 */
export const TooltipGroup = (
  props: GetProps<typeof TamaguiTooltipGroup>
): ReactNode =>
  // Tamagui's native group renders nothing, not even its children.
  isWeb ? <TamaguiTooltipGroup {...props} /> : props.children;

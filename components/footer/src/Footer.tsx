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

import type { BadgeColor } from "@cyclone-ui/badge";
import { Badge } from "@cyclone-ui/badge";
import { BodyText } from "@cyclone-ui/body-text";
import { EyebrowText } from "@cyclone-ui/eyebrow-text";
import { HeadingSmallText } from "@cyclone-ui/heading-text";
import { Link } from "@cyclone-ui/link";
import type { GetProps } from "@tamagui/core";
import {
  createStyledHOC,
  styled,
  View,
  withStaticProperties
} from "@tamagui/core";
import { createContext, use, useId, useState } from "react";

interface FooterLinkHoverContextValue {
  hoveredLinkId: string | null;
  setHoveredLinkId: (linkId: string | null) => void;
}

const FooterLinkHoverContext =
  createContext<FooterLinkHoverContextValue | null>(null);

const FooterFrame = styled(View, {
  displayName: "Footer",
  render: "footer",
  position: "relative",
  width: "100%",
  overflow: "hidden",
  borderTopWidth: 1,

  variants: {
    variant: {
      primary: {
        backgroundColor: "primary",
        borderTopColor: "transparent",
      },
      secondary: {
        backgroundColor: "secondary",
        borderTopColor: "border",
      },
      tertiary: {
        backgroundColor: "surface",
        borderTopColor: "hairline",
      },
      quaternary: {
        backgroundColor: "transparent",
        borderTopColor: "hairline",
      },
    },
  },

  defaultVariants: {
    variant: "tertiary"
  }
});

const FooterContainer = styled(View, {
  displayName: "FooterContainer",
  position: "relative",
  zIndex: "10",
  width: "100%",
  maxWidth: 1440,
  marginHorizontal: "auto",
  paddingTop: "14xl max-md:11xl",
  paddingHorizontal: "8xl max-md:4xl",
  paddingBottom: "12xl max-md:10xl",
  gap: "12xl max-md:10xl"
});

const FooterMain = styled(View, {
  displayName: "FooterMain",
  width: "100%",
  flexDirection: "row max-md:column",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: "7xl max-md:10xl"
});

const FooterIntroduction = styled(View, {
  displayName: "FooterIntroduction",
  flexBasis: "400px max-md:auto",
  flexGrow: 0,
  minWidth: 0,
  maxWidth: "400px max-md:none",
  flexShrink: 1,
  gap: "4xl",
  width: "max-md:100%"
});

const FooterStatement = styled(HeadingSmallText, {
  displayName: "FooterStatement",
  render: "h2",
  margin: 0,
  color: "primary",
  textTransform: "uppercase",
  letterSpacing: 2
});

const FooterDescription = styled(BodyText, {
  displayName: "FooterDescription",
  render: "p",
  maxWidth: 560,
  margin: 0,
  color: "primary",
  opacity: 0.85,
  lineHeight: "1.75em"
});

const FooterAction = styled(View, {
  displayName: "FooterAction",
  flexBasis: "0px max-md:auto",
  flexGrow: 1,
  minWidth: 0,
  alignItems: "center max-md:flex-start",
  width: "max-md:100%"
});

const FooterNavigation = styled(View, {
  displayName: "FooterNavigation",
  render: "nav",
  flexBasis: "0px max-md:auto",
  flexGrow: 1,
  minWidth: 0,
  maxWidth: "760px max-md:none",
  flexDirection: "row",
  flexWrap: "wrap",
  alignItems: "flex-start",
  justifyContent: "space-between max-md:flex-start",
  gap: "6xl max-md:8xl",
  width: "max-md:100%"
});

/**
 * Social icon links. Place between `FooterIntroduction` and `FooterNavigation`:
 * a single row after the navigation on wide screens, a two-column grid when
 * space runs short, and a centered row under the introduction on small screens.
 */
const FooterSocialLinks = styled(View, {
  displayName: "FooterSocialLinks",
  render: "nav",
  display: "grid",
  gridAutoFlow: "column max-xl:row max-md:column",
  gridTemplateColumns: "none max-xl:repeat(2,auto) max-md:none",
  justifyContent: "flex-end max-md:center",
  justifyItems: "center",
  alignItems: "center",
  gap: "4xl",
  flexShrink: 0,
  order: "1 max-md:0",
  width: "auto max-md:100%"
});

const FooterSectionFrame = styled(View, {
  displayName: "FooterSection",
  minWidth: "120px max-md:132px",
  flexBasis: "120px max-md:132px",
  flexGrow: 1,
  gap: "4xl"
});

const FooterSectionTitle = styled(EyebrowText, {
  displayName: "FooterSectionTitle",
  render: "h3",
  margin: 0,
  letterSpacing: 1
});

const FooterSectionLinks = styled(View, {
  displayName: "FooterSectionLinks",
  alignItems: "flex-start",
  gap: "5xl"
});

const FooterLink = styled(Link, {
  displayName: "FooterLink",
  width: "fit-content",
  color: "primary hover:primary-hovered focus-visible:primary-active",
  opacity: "0.85 hover:1 focus-visible:1",
  textDecorationLine: "none",
  x: "hover:3px",
  outlineColor: "focus-visible:primary",
  outlineOffset: "focus-visible:3px",
  outlineStyle: "focus-visible:solid",
  outlineWidth: "focus-visible:2px"
});

const FooterRail = styled(View, {
  displayName: "FooterRail",
  width: "100%",
  paddingTop: "4xl",
  borderTopWidth: 1,
  borderTopColor: "hairline",
  flexDirection: "row max-md:column",
  alignItems: "center max-md:flex-start",
  justifyContent: "space-between",
  gap: "5xl"
});

const FooterBrand = styled(View, {
  displayName: "FooterBrand",
  minWidth: 0,
  alignItems: "center",
  flexDirection: "row",
  flexWrap: "wrap",
  gap: "5xl"
});

const FooterCopyright = styled(BodyText, {
  displayName: "FooterCopyright",
  render: "span",
  color: "subtle",
  fontSize: "sm"
});

const FooterStatusIndicatorFrame = styled(View, {
  displayName: "FooterStatusIndicator",
  group: "status",
  minWidth: 0,
  alignItems: "center",
  flexDirection: "row",
  gap: "3xl",
  // Takes a line of its own below the copyright in `FooterBrand`, which
  // wraps, on small screens.
  flexBasis: "auto max-md:100%",

  variants: {
    // A native `<button>`, set by `FooterStatusIndicator` when it has an
    // `onPress`: drops the button chrome and focuses like `Footer.Link`.
    pressable: {
      true: {
        cursor: "pointer",
        backgroundColor: "transparent",
        borderWidth: 0,
        padding: 0,
        outlineColor: "focus-visible:primary",
        outlineOffset: "focus-visible:3px",
        outlineStyle: "focus-visible:solid",
        outlineWidth: "focus-visible:2px"
      }
    }
  } as const
});

// Pulls the dot into the flow: a `Badge` without children would center it on
// the root's corner.
const STATUS_DOT_SLOT_PROPS = {
  badge: { position: "relative", top: 0, right: 0, x: 0, y: 0 }
} as const;

const FooterLegalNavigation = styled(View, {
  displayName: "FooterLegalNavigation",
  render: "nav",
  alignItems: "center",
  flexDirection: "row",
  flexWrap: "wrap",
  gap: "5xl"
});

/**
 * Oversized wordmark bleeding off the bottom edge of the footer. Children are
 * stretched to the content width and faded out toward the bottom.
 */
const FooterBackgroundLogo = styled(View, {
  displayName: "FooterBackgroundLogo",
  pointerEvents: "none",
  width: "100%",
  maxWidth: 1440,
  marginHorizontal: "auto",
  paddingHorizontal: "8xl max-md:4xl",
  // Percentages resolve against the width, so the crop scales with the logo.
  marginBottom: "-2%",
  opacity: 0.18,
  maskImage: "linear-gradient(to bottom, #000, transparent)"
});

export type FooterProps = GetProps<typeof FooterFrame>;

export type FooterContainerProps = GetProps<typeof FooterContainer>;
export type FooterMainProps = GetProps<typeof FooterMain>;
export type FooterIntroductionProps = GetProps<typeof FooterIntroduction>;
export type FooterStatementProps = GetProps<typeof FooterStatement>;
export type FooterDescriptionProps = GetProps<typeof FooterDescription>;
export type FooterActionProps = GetProps<typeof FooterAction>;
export type FooterNavigationProps = GetProps<typeof FooterNavigation>;
export type FooterSocialLinksProps = GetProps<typeof FooterSocialLinks>;
export type FooterSectionProps = GetProps<typeof FooterSectionFrame>;
export type FooterSectionTitleProps = GetProps<typeof FooterSectionTitle>;
export type FooterSectionLinksProps = GetProps<typeof FooterSectionLinks>;
export type FooterLinkProps = GetProps<typeof FooterLink>;
export type FooterRailProps = GetProps<typeof FooterRail>;
export type FooterBrandProps = GetProps<typeof FooterBrand>;
export type FooterCopyrightProps = GetProps<typeof FooterCopyright>;
export type FooterLegalNavigationProps = GetProps<typeof FooterLegalNavigation>;

export type FooterStatusIndicatorProps = Omit<
  GetProps<typeof FooterStatusIndicatorFrame>,
  "pressable"
> & {
  /**
   * The color of the status dot
   *
   * @defaultValue "success"
   */
  color?: BadgeColor;

  /**
   * Should the status dot pulse
   *
   * @defaultValue true
   */
  pulse?: boolean;

  /**
   * Renders the indicator as a button that calls this when pressed, for
   * example to open a status page (the app handles the navigation)
   */
  onPress?: GetProps<typeof FooterStatusIndicatorFrame>["onPress"];
};

const FooterLinkImpl = createStyledHOC(
  FooterLink,
  ({ children, onMouseEnter, onMouseLeave, ...props }, forwardedRef) => {
    const linkId = useId();
    const hoverContext = use(FooterLinkHoverContext);
    const hovered = hoverContext ? hoverContext.hoveredLinkId !== null : false;
    const active = hoverContext?.hoveredLinkId === linkId;

    return (
      <FooterLink
        ref={forwardedRef}
        underline="none"
        {...props}
        {...(hovered && {
          color: active ? "primary-active" : "primary-inactive"
        })}
        onMouseEnter={(event: any) => {
          onMouseEnter?.(event);
          hoverContext?.setHoveredLinkId(linkId);
        }}
        onMouseLeave={(event: any) => {
          onMouseLeave?.(event);
          hoverContext?.setHoveredLinkId(null);
        }}>
        {children}
      </FooterLink>
    );
  },
  { displayName: "FooterLink" }
);

const FooterRailLink = styled(FooterLinkImpl, {
  displayName: "FooterRailLink",
  // v2 had `underline: true`, which matches no LinkText underline variant and
  // so rendered without an underline (FooterLink sets `textDecorationLine:
  // "none"`). v3 rejects the value; "none" keeps the rendered result.
  underline: "none"
});

/**
 * A pulsing status dot and a short status message, such as "All systems
 * normal". Place it in `Footer.Brand` after `Footer.Copyright`: it sits next
 * to the copyright, and below it on small screens. With an `onPress`, it is a
 * button (for example to a status page).
 */
const FooterStatusIndicator = createStyledHOC(
  FooterStatusIndicatorFrame,
  (
    {
      children,
      color = "success",
      pulse = true,
      onPress,
      ...props
    }: FooterStatusIndicatorProps,
    forwardedRef
  ) => (
    <FooterStatusIndicatorFrame
      ref={forwardedRef}
      {...(onPress
        ? {
            render: "button",
            // Not a submit button: pressing it inside a form must not send it.
            ...({ type: "button" } as object),
            onPress
          }
        : {
            // Announces a changed status to assistive tech. The text carries
            // the status, so the dot's color is never the only cue. A button's
            // content is its name instead, which a live region inside would
            // not change.
            role: "status"
          })}
      pressable={Boolean(onPress)}
      {...props}>
      <Badge
        variant="dot"
        color={color}
        pulse={pulse}
        slotProps={STATUS_DOT_SLOT_PROPS}
      />
      <FooterCopyright
        {...(onPress && { color: "subtle group-hover/status:primary" })}>
        {children}
      </FooterCopyright>
    </FooterStatusIndicatorFrame>
  ),
  { displayName: "FooterStatusIndicator" }
);

const FooterFrameImpl = createStyledHOC(
  FooterFrame,
  ({ children, variant = "tertiary", ...props }, forwardedRef) => {
    const [hoveredLinkId, setHoveredLinkId] = useState<string | null>(null);

    return (
      <FooterFrame ref={forwardedRef} variant={variant} {...props}>
        <FooterLinkHoverContext.Provider
          value={{ hoveredLinkId, setHoveredLinkId }}>
          {children}
        </FooterLinkHoverContext.Provider>
      </FooterFrame>
    );
  },
  { displayName: "Footer" }
);

export const Footer = withStaticProperties(FooterFrameImpl, {
  Container: FooterContainer,
  Main: FooterMain,
  BackgroundLogo: FooterBackgroundLogo,
  Introduction: FooterIntroduction,
  Statement: FooterStatement,
  Description: FooterDescription,
  Action: FooterAction,
  Navigation: FooterNavigation,
  SocialLinks: FooterSocialLinks,
  Section: withStaticProperties(FooterSectionFrame, {
    Title: FooterSectionTitle,
    Links: FooterSectionLinks
  }),
  Link: FooterLinkImpl,
  Rail: withStaticProperties(FooterRail, {
    Link: FooterRailLink
  }),
  Brand: FooterBrand,
  Copyright: FooterCopyright,
  StatusIndicator: FooterStatusIndicator,
  LegalNavigation: FooterLegalNavigation
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`Footer.Container` is undefined on the server).
 */
export {
  FooterAction,
  FooterBackgroundLogo,
  FooterBrand,
  FooterContainer,
  FooterCopyright,
  FooterDescription,
  FooterIntroduction,
  FooterLegalNavigation,
  FooterLinkImpl as FooterLink,
  FooterMain,
  FooterNavigation,
  FooterRail,
  FooterRailLink,
  FooterSectionFrame,
  FooterSectionLinks,
  FooterSectionTitle,
  FooterSocialLinks,
  FooterStatement,
  FooterStatusIndicator
};

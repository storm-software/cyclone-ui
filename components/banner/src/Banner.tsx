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
import type { ContainerProps } from "@cyclone-ui/container";
import { Container, useContainerForeground } from "@cyclone-ui/container";
import { useNonce } from "@cyclone-ui/helpers/nonce";
import {
  ArrowRight,
  Bell,
  Close,
  getIconByTheme,
  ThemeableIcon
} from "@cyclone-ui/icons";
import { Link } from "@cyclone-ui/link";
import type { ColorThemeName } from "@cyclone-ui/state/theme";
import { AnimatePresence } from "@tamagui/animate-presence";
import type { GetProps } from "@tamagui/core";
import {
  createStyledHOC,
  isWeb,
  styled,
  useThemeName,
  View,
  withStaticProperties
} from "@tamagui/core";
import { XStack } from "@tamagui/stacks";
import type { ReactNode } from "react";
import {
  Children,
  createContext,
  isValidElement,
  use,
  useEffect,
  useRef,
  useState
} from "react";

/** Starts the banner's exit animation; called by `Banner.Close`. */
const BannerDismissContext = createContext<(() => void) | undefined>(undefined);

/** Whether `chromeColor` or `chromeBackground` replaced the surface. */
const BannerChromeContext = createContext(false);

/**
 * The text and icon color on the banner's `secondary` surface, in the banner's
 * theme: `on-secondary` for a colored type, `primary` for `base`.
 */
const useBannerForeground = () => useContainerForeground() ?? "primary";

export type BannerProps = Omit<ContainerProps, "variant"> & {
  /**
   * The color theme. It sets the background, the border, the text color, and
   * the default `Banner.Icon`. Without it, the `theme` prop is used.
   */
  type?: ColorThemeName;

  /**
   * Called once `Banner.Close` was pressed and the exit animation has
   * finished. The banner stays hidden until it is remounted, so clear the
   * state that rendered it here (for example, remember the dismissal).
   */
  onDismiss?: () => void;

  /**
   * The banner's background color, in place of the `type`'s `secondary`
   * surface. A color token or a CSS color.
   */
  chromeColor?: string;

  /**
   * Drawn behind the content, over `chromeColor`, such as a
   * `<TopographicBackground />` or an SVG.
   */
  chromeBackground?: ReactNode;

  /**
   * On hover, a glowing line sweeps out from the center along the bottom
   * border (as on effect.website).
   */
  animatedBorder?: boolean;

  /**
   * Scrolls the content (all but `Banner.Close`) like a ticker. By default it
   * scrolls only when the content doesn't fit on one line. It pauses on
   * hover and focus, and with reduced motion the content scrolls by hand
   * instead. Web only.
   */
  marquee?: boolean;

  /**
   * Holds the banner at zero height. When it turns `false`, the banner slides
   * open and pushes the content below it down. Unlike the fade-in, it doesn't
   * replay when the banner remounts. Web only.
   */
  collapsed?: boolean;
};

/** Ticker speed, in pixels per second. */
const MARQUEE_SPEED = 40;

const MARQUEE_CSS = `
@keyframes cyclone-banner-marquee {
  to {
    transform: translateX(calc(-100% / var(--cyclone-banner-marquee-copies)));
  }
}

.cyclone-banner-marquee {
  animation: cyclone-banner-marquee var(--cyclone-banner-marquee-duration) linear infinite;
}

.cyclone-banner-marquee:hover,
.cyclone-banner-marquee:focus-within {
  animation-play-state: paused;
}

@media (prefers-reduced-motion: reduce) {
  .cyclone-banner-marquee {
    animation: none;
  }

  .cyclone-banner-viewport {
    overflow-x: auto !important;
  }
}
`;

// Grid rows animate between `0fr` and `1fr`, which CSS can't do with `height`.
const REVEAL_CSS = `
.cyclone-banner-reveal {
  display: grid;
  grid-template-rows: 1fr;
  transition: grid-template-rows 400ms ease-out;
}

.cyclone-banner-reveal[data-collapsed] {
  grid-template-rows: 0fr;
}

.cyclone-banner-reveal > * {
  min-height: 0;
  overflow: hidden;
}

@media (prefers-reduced-motion: reduce) {
  .cyclone-banner-reveal {
    transition: none;
  }
}
`;

/**
 * The content row. It stays on one line; when it scrolls, it is repeated
 * enough times to fill the row, and the track moves by one copy per cycle.
 */
const BannerContent = ({
  children,
  marquee
}: {
  children: ReactNode;
  marquee?: boolean;
}) => {
  const nonce = useNonce();
  const viewportRef = useRef<HTMLElement>(null);
  const copyRef = useRef<HTMLElement>(null);
  // The content's one-line width and the room for it, in pixels.
  const [size, setSize] = useState({ content: 0, room: 0 });

  const items = Children.toArray(children);
  const closes = items.filter(
    child => isValidElement(child) && child.type === BannerClose
  );
  const content = items.filter(child => !closes.includes(child));
  const scrolls =
    process.env.TAMAGUI_TARGET === "web" &&
    (marquee ?? size.content > size.room);
  const copies = scrolls
    ? Math.max(2, Math.ceil(size.room / Math.max(size.content, 1)) + 1)
    : 1;

  useEffect(() => {
    const viewport = viewportRef.current;
    const copy = copyRef.current;
    if (!viewport || !copy || typeof ResizeObserver === "undefined") {
      return;
    }

    // 0.5px of slack, so subpixel noise doesn't flip the mode.
    const measure = () =>
      setSize({
        content: Math.ceil(copy.offsetWidth - 0.5),
        room: viewport.clientWidth
      });
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(copy);

    return () => observer.disconnect();
  }, []);

  const copy = (index: number) => (
    <XStack
      key={index}
      ref={index === 0 ? (copyRef as never) : undefined}
      flexShrink={0}
      alignItems="center"
      columnGap="4xl"
      // The space between repeats; inside the copy's share of the track.
      {...(scrolls && { marginRight: "4xl" })}>
      {content}
    </XStack>
  );

  return (
    <>
      {isWeb && scrolls ? <style nonce={nonce}>{MARQUEE_CSS}</style> : null}
      <View
        ref={viewportRef as never}
        className="cyclone-banner-viewport"
        flex={1}
        overflow="hidden"
        flexDirection="row"
        justifyContent={scrolls ? "flex-start" : "center"}
        style={{
          whiteSpace: "nowrap",
          ...(scrolls && {
            maskImage:
              "linear-gradient(90deg, transparent, #000 24px, #000 calc(100% - 24px), transparent)"
          })
        }}>
        <View
          flexDirection="row"
          flexShrink={0}
          {...(scrolls && {
            className: "cyclone-banner-marquee",
            style: {
              "--cyclone-banner-marquee-copies": copies,
              "--cyclone-banner-marquee-duration": `${Math.max(size.content, 1) / MARQUEE_SPEED}s`
            } as never
          })}>
          {copy(0)}
          {/* The repeats are decoration: hidden from assistive technology
              and out of the tab order. */}
          {Array.from({ length: copies - 1 }, (_, index) => (
            <div
              key={index}
              aria-hidden={true}
              inert={true}
              style={{ display: "flex", flexShrink: 0 }}>
              {copy(index + 1)}
            </div>
          ))}
        </View>
      </View>
      {closes}
    </>
  );
};

/** The `animatedBorder` glow, drawn over the bottom border. */
const BannerBorderGlow = () => {
  const foreground = useBannerForeground();

  return (
    <View
      aria-hidden={true}
      position="absolute"
      left={0}
      right={0}
      bottom={-1}
      height={1}
      pointerEvents="none"
      transition="500ms ease-out"
      opacity="0 group-hover/banner:1"
      scaleX="0 group-hover/banner:1"
      style={{
        backgroundImage: `linear-gradient(90deg, transparent, var(--${foreground}), transparent)`,
        boxShadow: `0 0 8px var(--${foreground})`
      }}
    />
  );
};

const BannerFrame = ({
  children,
  theme,
  type,
  onDismiss,
  chromeColor,
  chromeBackground,
  animatedBorder,
  marquee,
  collapsed,
  ...props
}: BannerProps) => {
  const nonce = useNonce();
  const [dismissed, setDismissed] = useState(false);

  const surface = (
    <Container
      {...props}
      theme={type ?? theme}
      variant="secondary"
      tight={true}
      borderRadius={0}
      borderTopWidth={0}
      borderLeftWidth={0}
      borderRightWidth={0}
      borderBottomWidth={1}
      // An explicit color beats the variant's.
      {...(chromeColor && { backgroundColor: chromeColor as never })}
      // Positions the `chromeBackground` layer.
      position="relative"
      {...(animatedBorder && { group: "banner" as never })}>
      {chromeBackground ? (
        <View
          aria-hidden={true}
          position="absolute"
          inset={0}
          overflow="hidden"
          pointerEvents="none">
          {chromeBackground}
        </View>
      ) : null}
      <XStack
        position="relative"
        minHeight={48}
        alignItems="center"
        paddingVertical="lg"
        // Symmetric, so the content stays centered beside the
        // absolutely positioned `Banner.Close`.
        paddingHorizontal="10xl">
        <BannerContent marquee={marquee}>{children}</BannerContent>
      </XStack>
      {animatedBorder ? <BannerBorderGlow /> : null}
    </Container>
  );

  return (
    <BannerDismissContext value={() => setDismissed(true)}>
      <BannerChromeContext value={Boolean(chromeColor || chromeBackground)}>
        <AnimatePresence onExitComplete={onDismiss}>
          {!dismissed && (
            <View
              key="banner"
              width="100%"
              overflow="hidden"
              // Fades in on mount. When dismissed it fades and collapses, so the
              // content below slides up instead of jumping. Naming `exit` keeps
              // `createComponent` off its `avoidReRenders` path, so the exit
              // timing is used.
              transition={{ duration: "300ms", exit: "300ms ease-out" }}
              opacity="enter:0 exit:0"
              height="exit:0px">
              {collapsed === undefined ? (
                surface
              ) : (
                <div
                  className="cyclone-banner-reveal"
                  data-collapsed={collapsed || undefined}>
                  <style
                    nonce={nonce}
                    href="cyclone-banner-reveal"
                    precedence="cyclone-ui">
                    {REVEAL_CSS}
                  </style>
                  <div>{surface}</div>
                </div>
              )}
            </View>
          )}
        </AnimatePresence>
      </BannerChromeContext>
    </BannerDismissContext>
  );
};

BannerFrame.displayName = "Banner";

const BannerIcon = createStyledHOC(
  ThemeableIcon,
  ({ children, ...props }, forwardedRef) => {
    const theme = useThemeName();
    const foreground = useBannerForeground();

    return (
      <ThemeableIcon
        ref={forwardedRef}
        size="4xl"
        color={foreground}
        {...props}>
        {children || getIconByTheme({ theme }) || <Bell />}
      </ThemeableIcon>
    );
  },
  {
    displayName: "Banner.Icon"
  }
);

const BannerMessageFrame = styled(BodyText, {
  displayName: "BannerMessage",
  size: "sm",
  // After `size`: the body font's weights are keyed by name, so the size
  // variant's weight falls back to bold.
  fontWeight: "normal",
  flexShrink: 1,
  textAlign: "center"
});

/** The message paragraph. Its text is muted; `Banner.Message.Title` is not. */
const BannerMessage = createStyledHOC(
  BannerMessageFrame,
  ({ children, ...props }, forwardedRef) => {
    const foreground = useBannerForeground();

    return (
      <BannerMessageFrame
        ref={forwardedRef}
        color={`${foreground}/85`}
        {...props}>
        {children}
      </BannerMessageFrame>
    );
  },
  {
    displayName: "Banner.Message"
  }
);

const BannerTitleFrame = styled(BodyText, {
  displayName: "BannerTitle",
  render: "span",
  size: "sm",
  fontWeight: "medium"
});

/**
 * The lead sentence of `Banner.Message`, in the full text color. It is
 * followed by a space, so the text after it can start on the next line of
 * the JSX.
 */
const BannerTitle = createStyledHOC(
  BannerTitleFrame,
  ({ children, ...props }, forwardedRef) => {
    const foreground = useBannerForeground();

    return (
      <>
        <BannerTitleFrame ref={forwardedRef} color={foreground} {...props}>
          {children}
        </BannerTitleFrame>{" "}
      </>
    );
  },
  {
    displayName: "Banner.Message.Title"
  }
);

// The hover shift lives on a plain `View` (as in `Link`'s external icon): on a
// `styled(ThemeableIcon)` HOC the `x` clause compiles to a class and snaps.
const BannerLinkArrow = styled(View, {
  displayName: "BannerLinkArrow",
  render: "span",
  display: "inline-flex",
  marginLeft: "lg",
  transition: "200ms",
  x: "0px group-hover/link:2px"
});

/** A call-to-action link with an arrow that nudges forward on hover. */
const BannerLink = createStyledHOC(
  Link,
  ({ children, ...props }, forwardedRef) => {
    const foreground = useBannerForeground();

    return (
      <Link
        ref={forwardedRef}
        size="sm"
        underline="none"
        color={foreground}
        {...props}>
        {children}
        <BannerLinkArrow style={{ verticalAlign: "middle" }}>
          <ThemeableIcon render="span" size="2xl">
            {/* `currentColor` follows the link's text color and its states. */}
            <ArrowRight color="currentColor" />
          </ThemeableIcon>
        </BannerLinkArrow>
      </Link>
    );
  },
  {
    displayName: "Banner.Link"
  }
);

/**
 * Dismisses the banner. A `secondary` button with no border: it matches the
 * banner at rest and shows the theme's hovered shade on hover. On a custom
 * `chromeColor` or `chromeBackground`, a `ghost` button.
 */
const BannerClose = createStyledHOC(
  Button,
  ({ children, onPress, ...props }, forwardedRef) => {
    const dismiss = use(BannerDismissContext);
    // On a custom chrome, the `secondary` fill would no longer match.
    const chrome = use(BannerChromeContext);
    const foreground = useBannerForeground();

    return (
      <View
        position="absolute"
        top={0}
        right="xl"
        bottom={0}
        justifyContent="center">
        <Button
          ref={forwardedRef}
          variant={chrome ? "ghost" : "secondary"}
          shadowStyle="flat"
          circular={true}
          tight={true}
          tooltip="Dismiss"
          size="9xl"
          {...props}
          onPress={event => {
            onPress?.(event);
            dismiss?.();
          }}>
          {children || (
            <Button.Icon
              position="absolute"
              inset={0}
              justifyContent="center"
              opacity="0.75 group-hover/button:1">
              {/* The icon's own `color` wins over the button's: a `secondary`
                  button colors its content `on-primary` in colored themes. */}
              <Close color={foreground} />
            </Button.Icon>
          )}
        </Button>
      </View>
    );
  },
  {
    displayName: "Banner.Close"
  }
);

export type BannerIconProps = GetProps<typeof BannerIcon>;
export type BannerMessageProps = GetProps<typeof BannerMessage>;
export type BannerTitleProps = GetProps<typeof BannerTitle>;
export type BannerLinkProps = GetProps<typeof BannerLink>;
export type BannerCloseProps = GetProps<typeof BannerClose>;

export const Banner = withStaticProperties(BannerFrame, {
  Icon: BannerIcon,
  Message: withStaticProperties(BannerMessage, {
    Title: BannerTitle
  }),
  Link: BannerLink,
  Close: withStaticProperties(BannerClose, {
    Icon: Button.Icon
  })
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`Banner.Link` is undefined on the server).
 */
export { BannerClose, BannerIcon, BannerLink, BannerMessage, BannerTitle };
export const BannerCloseIcon = Button.Icon;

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
import { LayoutLeft2, LayoutRight2 } from "@cyclone-ui/icons";
import type { ScrollViewProps } from "@cyclone-ui/scroll-view";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { AnimatePresence } from "@tamagui/animate-presence";
import { useIsomorphicLayoutEffect } from "@tamagui/constants";
import type { GetProps } from "@tamagui/core";
import {
  createStyledHOC,
  isWeb,
  styled,
  useMedia,
  View,
  withStaticProperties
} from "@tamagui/core";
import type {
  FocusEvent,
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
  ReactElement,
  ReactNode
} from "react";
import {
  Children,
  createContext,
  isValidElement,
  use,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from "react";
import type {
  AdminPageResizeEdge,
  AdminPageShortcutEvent,
  AdminPageSkipLink,
  AdminPageWidth,
  AdminPageWidthBounds
} from "./utilities";
import {
  clampAdminPageWidth,
  getDraggedWidth,
  getKeyboardResizedWidth,
  getPanelWidthBounds,
  getSideNavWidthBounds,
  isSideNavShortcut,
  PAGE_BANNER_HEIGHT,
  PAGE_PANEL_DEFAULT_WIDTH,
  PAGE_SIDE_NAV_DEFAULT_WIDTH,
  PAGE_SIDE_NAV_MIN_WIDTH,
  PAGE_TOP_NAV_HEIGHT,
  sortSkipLinks
} from "./utilities";

/** Hover time on the toggle button before a collapsed side nav flies out. */
const PEEK_OPEN_DELAY = 200;

/** Time to move between the toggle button and the flyout before it closes. */
const PEEK_CLOSE_DELAY = 300;

/** Built-in skip links come first, in this order; custom ones follow. */
const SKIP_LINK_INDEX = {
  main: 0,
  sideNav: 1,
  panel: 2,
  topNav: 3,
  banner: 4
} as const;

export const PAGE_CUSTOM_SKIP_LINK_INDEX = 5;

interface AdminPageBrowserKeyboardEvent extends AdminPageShortcutEvent {
  defaultPrevented: boolean;
  preventDefault: () => void;
}

type AdminPageKeyboardListener = (event: AdminPageBrowserKeyboardEvent) => void;

interface AdminPageBrowserElement {
  focus: () => void;
  hasAttribute: (name: string) => boolean;
  setAttribute: (name: string, value: string) => void;
}

interface AdminPageBrowserWindow {
  innerWidth: number;
  requestAnimationFrame: (callback: () => void) => number;
  document: {
    getElementById: (id: string) => AdminPageBrowserElement | null;
    addEventListener: (type: "keydown", listener: AdminPageKeyboardListener) => void;
    removeEventListener: (
      type: "keydown",
      listener: AdminPageKeyboardListener
    ) => void;
  };
}

/** Keeps a splitter drag going when the cursor outruns the handle. */
interface AdminPagePointerCaptureTarget {
  setPointerCapture: (pointerId: number) => void;
  releasePointerCapture: (pointerId: number) => void;
  hasPointerCapture: (pointerId: number) => boolean;
}

const getBrowserWindow = () =>
  (globalThis as typeof globalThis & { window?: AdminPageBrowserWindow }).window;

const getViewportWidth = () => getBrowserWindow()?.innerWidth ?? 0;

const containsFocus = (event: FocusEvent) =>
  (
    event.currentTarget as unknown as { contains: (node: unknown) => boolean }
  ).contains(event.relatedTarget);

/** A stable function that always calls the latest `callback` from props. */
const useEventCallback = <Args extends unknown[], Result>(
  callback: (...args: Args) => Result
) => {
  const callbackRef = useRef(callback);

  useIsomorphicLayoutEffect(() => {
    callbackRef.current = callback;
  });

  return useCallback((...args: Args) => callbackRef.current(...args), []);
};

export type AdminPageScreen = "desktop" | "mobile";

export type AdminPageSideNavTrigger =
  | "toggle-button"
  | "shortcut"
  | "splitter"
  | "skip-link"
  | "backdrop"
  | "escape"
  | "hook";

export interface AdminPageSideNavChangeDetails {
  /**
   * The side nav keeps a separate state for desktop (inline) and mobile
   * (overlay) screens; this is the one that changed.
   */
  screen: AdminPageScreen;
  trigger: AdminPageSideNavTrigger;
}

interface AdminPageContextValue {
  isDesktop: boolean;
  bannerHeight: number;
  /** Combined height of the fixed banner and top nav. */
  headerOffset: number;
  setBannerHeight: (height: number) => void;
  setTopNavHeight: (height: number) => void;
  sideNavId: string;
  mainId: string;
  panelId: string;
  hasSideNav: boolean;
  setHasSideNav: (hasSideNav: boolean) => void;
  sideNavWidth: number;
  setSideNavWidth: (width: number) => void;
  sideNavExpanded: Record<AdminPageScreen, boolean>;
  updateSideNavExpanded: (
    expanded: boolean,
    trigger: AdminPageSideNavTrigger
  ) => void;
  sideNavPeeking: boolean;
  startSideNavPeek: () => void;
  endSideNavPeek: () => void;
  holdSideNavPeek: () => void;
  panelOpen: boolean;
  setPanelOpen: (open: boolean) => void;
  registerSkipLink: (link: Omit<AdminPageSkipLink, "order">) => () => void;
}

const AdminPageContext = createContext<AdminPageContextValue | null>(null);

const useAdminPageContext = (consumer: string) => {
  const context = use(AdminPageContext);

  if (!context) {
    throw new Error(`${consumer} must be rendered inside <AdminPage>.`);
  }

  return context;
};

interface AdminPageAreaContextValue {
  area: "sideNav" | "panel";
  areaId: string;
  edge: AdminPageResizeEdge;
  width: number;
  setWidth: (width: number) => void;
  getBounds: () => AdminPageWidthBounds;
}

const AdminPageAreaContext = createContext<AdminPageAreaContextValue | null>(null);

const AdminPageMainContext = createContext({ fixed: false });

export interface AdminPageSideNavState {
  /** Whether the side nav is expanded on the current screen size. */
  expanded: boolean;
  /** Whether the collapsed side nav is shown as a flyout on hover. */
  peeking: boolean;
  expand: () => void;
  collapse: () => void;
  toggle: () => void;
}

/** Reads and changes the side nav state from anywhere inside `<AdminPage>`. */
export const useAdminPageSideNav = (): AdminPageSideNavState => {
  const { isDesktop, sideNavExpanded, sideNavPeeking, updateSideNavExpanded } =
    useAdminPageContext("useAdminPageSideNav");
  const expanded = sideNavExpanded[isDesktop ? "desktop" : "mobile"];

  return useMemo(
    () => ({
      expanded,
      peeking: sideNavPeeking,
      expand: () => updateSideNavExpanded(true, "hook"),
      collapse: () => updateSideNavExpanded(false, "hook"),
      toggle: () => updateSideNavExpanded(!expanded, "hook")
    }),
    [expanded, sideNavPeeking, updateSideNavExpanded]
  );
};

export interface AdminPagePanelState {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
}

/** Opens and closes `AdminPage.Panel` from any trigger inside `<AdminPage>`. */
export const useAdminPagePanel = (): AdminPagePanelState => {
  const { panelOpen, setPanelOpen } = useAdminPageContext("useAdminPagePanel");

  return useMemo(
    () => ({
      open: panelOpen,
      setOpen: setPanelOpen,
      toggle: () => setPanelOpen(!panelOpen)
    }),
    [panelOpen, setPanelOpen]
  );
};

/**
 * Adds a link to the page's skip links that moves focus to the element with
 * `id`. Pass `undefined` to remove it while the target is not rendered.
 */
export const useAdminPageSkipLink = (
  id: string | undefined,
  label: string,
  index: number = PAGE_CUSTOM_SKIP_LINK_INDEX
) => {
  const { registerSkipLink } = useAdminPageContext("useAdminPageSkipLink");

  useIsomorphicLayoutEffect(
    () => (id ? registerSkipLink({ id, label, index }) : undefined),
    [id, label, index, registerSkipLink]
  );
};

const AdminPageFrame = styled(View, {
  displayName: "AdminPage",
  position: "relative",
  width: "100%",
  minHeight: "100dvh",
  boxSizing: "border-box",
  // One row holds the inline areas; each claims its own column, so they can
  // be written in any order. The banner, top nav and overlays are fixed and
  // take no cell.
  display: "grid",
  gridTemplateColumns: "auto minmax(0, 1fr) auto",
  alignItems: "flex-start",
  backgroundColor: "canvas"
});

const AdminPageSkipLinksFrame = styled(View, {
  displayName: "AdminPageSkipLinks",
  position: "fixed",
  top: "2xl",
  left: "2xl",
  zIndex: "90",
  flexDirection: "column",
  gap: "md",
  variants: {
    visible: {
      true: {
        padding: "2xl",
        backgroundColor: "elevated",
        borderWidth: 1,
        borderColor: "hairline",
        borderRadius: "md",
        boxShadow: "lg"
      },
      // The links stay in the tab order, so the first Tab on the page reveals them.
      false: {
        width: 1,
        height: 1,
        overflow: "hidden",
        opacity: 0.00000001,
        pointerEvents: "none"
      }
    }
  } as const,
  defaultVariants: {
    visible: false
  }
});

const AdminPageSkipLinksLabel = styled(BodyText, {
  displayName: "AdminPageSkipLinksLabel",
  render: "span",
  color: "subtle",
  size: "sm",
  fontWeight: "600"
});

const AdminPageSkipLinkItem = styled(View, {
  displayName: "AdminPageSkipLink",
  render: "a",
  paddingVertical: "lg",
  paddingHorizontal: "xl",
  borderRadius: "md",
  backgroundColor: "transparent hover:secondary",
  boxShadow: "none focus-visible:ring-offset",
  outlineWidth: 0
});

const AdminPageSkipLinkText = styled(BodyText, {
  displayName: "AdminPageSkipLinkText",
  render: "span",
  color: "emphasis",
  size: "sm",
  textDecorationLine: "underline"
});

interface AdminPageSkipLinksProps {
  label: string;
  links: AdminPageSkipLink[];
  onNavigate: (id: string) => void;
}

const AdminPageSkipLinks = ({ label, links, onNavigate }: AdminPageSkipLinksProps) => {
  const [visible, setVisible] = useState(false);

  if (!links.length) {
    return null;
  }

  return (
    <AdminPageSkipLinksFrame
      visible={visible}
      onFocus={() => setVisible(true)}
      onBlur={event => {
        if (!containsFocus(event)) {
          setVisible(false);
        }
      }}>
      <AdminPageSkipLinksLabel>{label}</AdminPageSkipLinksLabel>
      {links.map(link => (
        <AdminPageSkipLinkItem
          key={link.id}
          {...{ href: `#${link.id}` }}
          onClick={(event: MouseEvent) => {
            event.preventDefault();
            onNavigate(link.id);
          }}>
          <AdminPageSkipLinkText>{link.label}</AdminPageSkipLinkText>
        </AdminPageSkipLinkItem>
      ))}
    </AdminPageSkipLinksFrame>
  );
};

const AdminPageBackdrop = styled(View, {
  displayName: "AdminPageBackdrop",
  position: "fixed",
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: "20",
  display: "flex lg:none",
  backgroundColor: "backdrop",
  opacity: "1 enter:0 exit:0",
  transition: {
    duration: "200ms",
    easing: "ease-out",
    enter: "200ms ease-out"
  }
});

export interface AdminPageRootProps {
  children?: ReactNode;
  /**
   * Starts the side nav collapsed on desktop. It always starts collapsed on
   * mobile, where it opens as an overlay.
   *
   * @default false
   */
  defaultSideNavCollapsed?: boolean;
  /**
   * Lets `Ctrl` + `[` toggle the side nav.
   *
   * @default false
   */
  sideNavShortcutEnabled?: boolean;
  /**
   * Lets hovering `AdminPage.SideNavToggle` open a collapsed side nav as a flyout
   * on desktop.
   *
   * @default true
   */
  sideNavFlyoutEnabled?: boolean;
  /** Runs before each shortcut toggle; return `false` to ignore the key press. */
  canToggleSideNavWithShortcut?: () => boolean;
  /** Called when the side nav expands or collapses; persist it to restore `defaultSideNavCollapsed`. */
  onSideNavExpandedChange?: (
    expanded: boolean,
    details: AdminPageSideNavChangeDetails
  ) => void;
  /** Controls whether `AdminPage.Panel` is open. */
  panelOpen?: boolean;
  /** @default true */
  defaultPanelOpen?: boolean;
  onPanelOpenChange?: (open: boolean) => void;
  /**
   * Heading shown above the skip links.
   *
   * @default "Skip to"
   */
  skipLinksLabel?: string;
}

export type AdminPageProps = GetProps<typeof AdminPageFrame> & AdminPageRootProps;

interface AdminPageSeed {
  bannerHeight: number;
  topNavHeight: number;
  hasSideNav: boolean;
  sideNavWidth: number;
}

const findChild = <Props,>(children: ReactNode, type: unknown) =>
  Children.toArray(children).find(
    (child): child is ReactElement<Props> =>
      isValidElement<Props>(child) && child.type === type
  );

/**
 * Areas register themselves once mounted, which is too late for the server
 * render. Reading the root's direct children first keeps the SSR markup from
 * shifting on hydration; wrapped areas still register as usual.
 */
const getAdminPageSeed = (children: ReactNode): AdminPageSeed => {
  const banner = findChild<AdminPageBannerProps>(children, AdminPageBanner);
  const topNav = findChild<AdminPageTopNavProps>(children, AdminPageTopNav);
  const sideNav = findChild<AdminPageSideNavProps>(children, AdminPageSideNav);

  return {
    bannerHeight: banner ? (banner.props.height ?? PAGE_BANNER_HEIGHT) : 0,
    topNavHeight: topNav ? (topNav.props.height ?? PAGE_TOP_NAV_HEIGHT) : 0,
    hasSideNav: Boolean(sideNav),
    sideNavWidth: sideNav?.props.defaultWidth ?? PAGE_SIDE_NAV_DEFAULT_WIDTH
  };
};

const AdminPageRoot = createStyledHOC(
  AdminPageFrame,
  (
    {
      children,
      defaultSideNavCollapsed = false,
      sideNavShortcutEnabled = false,
      sideNavFlyoutEnabled = true,
      canToggleSideNavWithShortcut,
      onSideNavExpandedChange,
      panelOpen: panelOpenProp,
      defaultPanelOpen = true,
      onPanelOpenChange,
      skipLinksLabel = "Skip to",
      ...props
    }: AdminPageProps,
    forwardedRef
  ) => {
    // Matches the `lg:` / `max-lg:` style clauses that switch the side nav
    // and panel between inline and overlay.
    const isDesktop = useMedia().lg ?? false;
    const screen: AdminPageScreen = isDesktop ? "desktop" : "mobile";
    const [seed] = useState(() => getAdminPageSeed(children));
    const [bannerHeight, setBannerHeight] = useState(seed.bannerHeight);
    const [topNavHeight, setTopNavHeight] = useState(seed.topNavHeight);
    const [hasSideNav, setHasSideNav] = useState(seed.hasSideNav);
    const [sideNavWidth, setSideNavWidth] = useState(seed.sideNavWidth);
    const [sideNavExpanded, setSideNavExpanded] = useState<
      Record<AdminPageScreen, boolean>
    >({ desktop: !defaultSideNavCollapsed, mobile: false });
    const [sideNavPeeking, setSideNavPeeking] = useState(false);
    const [previousScreen, setPreviousScreen] = useState(screen);
    const [uncontrolledPanelOpen, setUncontrolledPanelOpen] =
      useState(defaultPanelOpen);
    const [skipLinks, setSkipLinks] = useState<AdminPageSkipLink[]>([]);
    const skipLinkOrderRef = useRef(0);
    const peekTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
      undefined
    );
    const baseId = useId();
    const sideNavId = `${baseId}-side-nav`;
    const mainId = `${baseId}-main`;
    const panelId = `${baseId}-panel`;
    const panelOpen = panelOpenProp ?? uncontrolledPanelOpen;
    const notifySideNavChange = useEventCallback(
      (expanded: boolean, details: AdminPageSideNavChangeDetails) =>
        onSideNavExpandedChange?.(expanded, details)
    );
    const notifyPanelOpenChange = useEventCallback((open: boolean) =>
      onPanelOpenChange?.(open)
    );
    const canToggleWithShortcut = useEventCallback(
      () => canToggleSideNavWithShortcut?.() ?? true
    );

    // Crossing the breakpoint closes the overlays, so a mobile side nav
    // left open doesn't reappear the next time the window narrows.
    if (previousScreen !== screen) {
      setPreviousScreen(screen);
      setSideNavPeeking(false);
      setSideNavExpanded(current =>
        current.mobile ? { ...current, mobile: false } : current
      );
    }

    const clearPeekTimer = useCallback(() => {
      if (peekTimerRef.current !== undefined) {
        clearTimeout(peekTimerRef.current);
        peekTimerRef.current = undefined;
      }
    }, []);

    useEffect(() => clearPeekTimer, [clearPeekTimer]);

    const updateSideNavExpanded = useCallback(
      (expanded: boolean, trigger: AdminPageSideNavTrigger) => {
        clearPeekTimer();
        setSideNavPeeking(false);

        if (sideNavExpanded[screen] !== expanded) {
          setSideNavExpanded(current => ({
            ...current,
            [screen]: expanded
          }));
          notifySideNavChange(expanded, { screen, trigger });
        }
      },
      [clearPeekTimer, notifySideNavChange, screen, sideNavExpanded]
    );

    const startSideNavPeek = useCallback(() => {
      clearPeekTimer();

      if (
        sideNavFlyoutEnabled &&
        isDesktop &&
        !sideNavExpanded.desktop &&
        !sideNavPeeking
      ) {
        peekTimerRef.current = setTimeout(
          () => setSideNavPeeking(true),
          PEEK_OPEN_DELAY
        );
      }
    }, [
      clearPeekTimer,
      isDesktop,
      sideNavExpanded.desktop,
      sideNavFlyoutEnabled,
      sideNavPeeking
    ]);

    // Also cancels a flyout that hasn't opened yet.
    const endSideNavPeek = useCallback(() => {
      clearPeekTimer();
      peekTimerRef.current = setTimeout(
        () => setSideNavPeeking(false),
        PEEK_CLOSE_DELAY
      );
    }, [clearPeekTimer]);

    const setPanelOpen = useCallback(
      (open: boolean) => {
        if (open !== panelOpen) {
          setUncontrolledPanelOpen(open);
          notifyPanelOpenChange(open);
        }
      },
      [notifyPanelOpenChange, panelOpen]
    );

    const registerSkipLink = useCallback(
      (link: Omit<AdminPageSkipLink, "order">) => {
        const entry = { ...link, order: skipLinkOrderRef.current++ };

        setSkipLinks(current => [
          ...current.filter(({ id }) => id !== link.id),
          entry
        ]);

        return () =>
          setSkipLinks(current => current.filter(item => item !== entry));
      },
      []
    );

    const navigateToSkipLink = useCallback(
      (id: string) => {
        if (id === sideNavId) {
          updateSideNavExpanded(true, "skip-link");
        }

        const browserWindow = getBrowserWindow();

        // Wait for a collapsed side nav to render before focusing it.
        browserWindow?.requestAnimationFrame(() => {
          const target = browserWindow.document.getElementById(id);

          if (target) {
            if (!target.hasAttribute("tabindex")) {
              target.setAttribute("tabindex", "-1");
            }

            target.focus();
          }
        });
      },
      [updateSideNavExpanded, sideNavId]
    );

    const overlayOpen = hasSideNav && sideNavExpanded.mobile && !isDesktop;
    const sideNavExpandedOnScreen = sideNavExpanded[screen];

    useEffect(() => {
      const browserDocument = getBrowserWindow()?.document;

      if (!browserDocument || !hasSideNav || !sideNavShortcutEnabled) {
        return;
      }

      const handleKeyDown = (event: AdminPageBrowserKeyboardEvent) => {
        if (
          !event.defaultPrevented &&
          isSideNavShortcut(event) &&
          canToggleWithShortcut()
        ) {
          event.preventDefault();
          updateSideNavExpanded(!sideNavExpandedOnScreen, "shortcut");
        }
      };

      browserDocument.addEventListener("keydown", handleKeyDown);

      return () =>
        browserDocument.removeEventListener("keydown", handleKeyDown);
    }, [
      canToggleWithShortcut,
      hasSideNav,
      updateSideNavExpanded,
      sideNavExpandedOnScreen,
      sideNavShortcutEnabled
    ]);

    useEffect(() => {
      const browserDocument = getBrowserWindow()?.document;

      if (!browserDocument || !(overlayOpen || sideNavPeeking)) {
        return;
      }

      const handleKeyDown = (event: AdminPageBrowserKeyboardEvent) => {
        if (event.key !== "Escape" || event.defaultPrevented) {
          return;
        }

        if (overlayOpen) {
          updateSideNavExpanded(false, "escape");
        } else {
          clearPeekTimer();
          setSideNavPeeking(false);
        }
      };

      browserDocument.addEventListener("keydown", handleKeyDown);

      return () =>
        browserDocument.removeEventListener("keydown", handleKeyDown);
    }, [clearPeekTimer, overlayOpen, updateSideNavExpanded, sideNavPeeking]);

    const headerOffset = bannerHeight + topNavHeight;

    const context = useMemo<AdminPageContextValue>(
      () => ({
        isDesktop,
        bannerHeight,
        headerOffset,
        setBannerHeight,
        setTopNavHeight,
        sideNavId,
        mainId,
        panelId,
        hasSideNav,
        setHasSideNav,
        sideNavWidth,
        setSideNavWidth,
        sideNavExpanded,
        updateSideNavExpanded,
        sideNavPeeking,
        startSideNavPeek,
        endSideNavPeek,
        holdSideNavPeek: clearPeekTimer,
        panelOpen,
        setPanelOpen,
        registerSkipLink
      }),
      [
        bannerHeight,
        clearPeekTimer,
        endSideNavPeek,
        hasSideNav,
        headerOffset,
        isDesktop,
        mainId,
        panelId,
        panelOpen,
        registerSkipLink,
        setPanelOpen,
        updateSideNavExpanded,
        sideNavExpanded,
        sideNavId,
        sideNavPeeking,
        sideNavWidth,
        startSideNavPeek
      ]
    );

    return (
      <AdminPageContext.Provider value={context}>
        <AdminPageFrame ref={forwardedRef} {...props} paddingTop={headerOffset}>
          <AdminPageSkipLinks
            label={skipLinksLabel}
            links={sortSkipLinks(skipLinks)}
            onNavigate={navigateToSkipLink}
          />
          {children}
          <AnimatePresence>
            {overlayOpen ? (
              <AdminPageBackdrop
                key="backdrop"
                aria-hidden={true}
                top={headerOffset}
                onPress={() => updateSideNavExpanded(false, "backdrop")}
              />
            ) : null}
          </AnimatePresence>
        </AdminPageFrame>
      </AdminPageContext.Provider>
    );
  },
  { displayName: "AdminPage" }
);

const AdminPageBannerFrame = styled(View, {
  displayName: "AdminPageBanner",
  role: "region",
  position: "fixed",
  top: 0,
  left: 0,
  right: 0,
  zIndex: "40",
  boxSizing: "border-box",
  overflow: "hidden",
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
  gap: "2xl",
  paddingHorizontal: "4xl max-md:2xl",
  backgroundColor: "primary",
  outlineWidth: 0
});

export interface AdminPageBannerExtraProps {
  /** @default 48 */
  height?: number;
  /**
   * Accessible name of the banner region.
   *
   * @default "Banner"
   */
  label?: string;
  /** Defaults to `label`. */
  skipLinkLabel?: string;
}

export type AdminPageBannerProps = GetProps<typeof AdminPageBannerFrame> &
  AdminPageBannerExtraProps;

const AdminPageBanner = createStyledHOC(
  AdminPageBannerFrame,
  (
    {
      children,
      height = PAGE_BANNER_HEIGHT,
      label = "Banner",
      skipLinkLabel,
      ...props
    }: AdminPageBannerProps,
    forwardedRef
  ) => {
    const { setBannerHeight } = useAdminPageContext("AdminPage.Banner");
    const id = useId();

    useIsomorphicLayoutEffect(() => {
      setBannerHeight(height);

      return () => setBannerHeight(0);
    }, [height, setBannerHeight]);

    useAdminPageSkipLink(id, skipLinkLabel ?? label, SKIP_LINK_INDEX.banner);

    return (
      <AdminPageBannerFrame
        ref={forwardedRef}
        id={id}
        tabIndex={-1}
        aria-label={label}
        {...props}
        height={height}>
        {children}
      </AdminPageBannerFrame>
    );
  },
  { displayName: "AdminPageBanner" }
);

const AdminPageTopNavFrame = styled(View, {
  displayName: "AdminPageTopNav",
  render: "header",
  position: "fixed",
  left: 0,
  right: 0,
  zIndex: "40",
  boxSizing: "border-box",
  flexDirection: "row",
  alignItems: "stretch",
  backgroundColor: "surface",
  borderBottomWidth: 1,
  borderBottomColor: "hairline",
  outlineWidth: 0
});

export interface AdminPageTopNavExtraProps {
  /** @default 56 */
  height?: number;
  /** @default "Top navigation" */
  label?: string;
  /** Defaults to `label`. */
  skipLinkLabel?: string;
}

export type AdminPageTopNavProps = GetProps<typeof AdminPageTopNavFrame> &
  AdminPageTopNavExtraProps;

const AdminPageTopNavImpl = createStyledHOC(
  AdminPageTopNavFrame,
  (
    {
      children,
      height = PAGE_TOP_NAV_HEIGHT,
      label = "Top navigation",
      skipLinkLabel,
      ...props
    }: AdminPageTopNavProps,
    forwardedRef
  ) => {
    const { bannerHeight, setTopNavHeight } = useAdminPageContext("AdminPage.TopNav");
    const id = useId();

    useIsomorphicLayoutEffect(() => {
      setTopNavHeight(height);

      return () => setTopNavHeight(0);
    }, [height, setTopNavHeight]);

    useAdminPageSkipLink(id, skipLinkLabel ?? label, SKIP_LINK_INDEX.topNav);

    return (
      <AdminPageTopNavFrame
        ref={forwardedRef}
        id={id}
        tabIndex={-1}
        aria-label={label}
        {...props}
        top={bannerHeight}
        height={height}>
        {children}
      </AdminPageTopNavFrame>
    );
  },
  { displayName: "AdminPageTopNav" }
);

const AdminPageTopNavStartFrame = styled(View, {
  displayName: "AdminPageTopNavStart",
  boxSizing: "border-box",
  flexShrink: 0,
  flexDirection: "row",
  alignItems: "center",
  gap: "2xl",
  paddingHorizontal: "4xl max-md:2xl",
  // Matches the side nav, so the strip of top nav border it covers vanishes.
  backgroundColor: "surface",
  variants: {
    // Lines up with an expanded inline side nav and covers the top nav's
    // bottom border above it, so the side nav reads as full height.
    aligned: {
      true: {
        marginBottom: "0px lg:-1px",
        borderRightWidth: "0px lg:1px",
        borderRightColor: "hairline"
      }
    }
  } as const
});

const AdminPageTopNavStart = createStyledHOC(
  AdminPageTopNavStartFrame,
  (props, forwardedRef) => {
    const { hasSideNav, sideNavExpanded, sideNavWidth } =
      useAdminPageContext("AdminPage.TopNav.Start");
    const aligned = hasSideNav && sideNavExpanded.desktop;

    return (
      <AdminPageTopNavStartFrame
        ref={forwardedRef}
        aligned={aligned}
        width={aligned ? `auto lg:${sideNavWidth}px` : undefined}
        {...props}
      />
    );
  },
  { displayName: "AdminPageTopNavStart" }
);

const AdminPageTopNavMiddle = styled(View, {
  displayName: "AdminPageTopNavMiddle",
  flexGrow: 1,
  flexShrink: 1,
  minWidth: 0,
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
  gap: "2xl",
  paddingHorizontal: "4xl max-md:2xl"
});

const AdminPageTopNavEnd = styled(View, {
  displayName: "AdminPageTopNavEnd",
  flexShrink: 0,
  // Stays on the end edge when there's no `AdminPage.TopNav.Middle`.
  marginLeft: "auto",
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "flex-end",
  gap: "lg",
  paddingRight: "4xl max-md:2xl"
});

const AdminPageTopNav = withStaticProperties(AdminPageTopNavImpl, {
  Start: AdminPageTopNavStart,
  Middle: AdminPageTopNavMiddle,
  End: AdminPageTopNavEnd
});

const AdminPageSideNavToggleFrame = styled(View, {
  displayName: "AdminPageSideNavToggle",
  render: "button",
  role: "button",
  width: 36,
  height: 36,
  flexShrink: 0,
  padding: 0,
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  backgroundColor: "transparent hover:secondary-hovered press:secondary-active",
  borderWidth: 0,
  borderRadius: "full",
  boxShadow: "focus-visible:ring-offset"
});

export interface AdminPageSideNavToggleExtraProps {
  /** @default "Expand sidebar" */
  expandLabel?: string;
  /** @default "Collapse sidebar" */
  collapseLabel?: string;
}

export type AdminPageSideNavToggleProps = GetProps<typeof AdminPageSideNavToggleFrame> &
  AdminPageSideNavToggleExtraProps;

/**
 * Expands and collapses the side nav. Hovering it while the side nav is
 * collapsed on desktop opens the side nav as a flyout.
 */
const AdminPageSideNavToggle = createStyledHOC(
  AdminPageSideNavToggleFrame,
  (
    {
      expandLabel = "Expand sidebar",
      collapseLabel = "Collapse sidebar",
      onPress,
      onMouseEnter,
      onMouseLeave,
      ...props
    }: AdminPageSideNavToggleProps,
    forwardedRef
  ) => {
    const page = useAdminPageContext("AdminPage.SideNavToggle");
    const expanded =
      page.sideNavExpanded[page.isDesktop ? "desktop" : "mobile"];

    if (!page.hasSideNav) {
      return null;
    }

    return (
      <AdminPageSideNavToggleFrame
        ref={forwardedRef}
        aria-controls={page.sideNavId}
        aria-expanded={expanded}
        aria-label={expanded ? collapseLabel : expandLabel}
        {...props}
        onPress={event => {
          onPress?.(event);
          page.updateSideNavExpanded(!expanded, "toggle-button");
        }}
        onMouseEnter={event => {
          onMouseEnter?.(event);
          page.startSideNavPeek();
        }}
        onMouseLeave={event => {
          onMouseLeave?.(event);
          page.endSideNavPeek();
        }}>
        {expanded ? (
          <LayoutRight2
            aria-hidden={true}
            size={20}
            color="ink"
            variant="filled"
            animated={true}
          />
        ) : (
          <LayoutLeft2 aria-hidden={true} size={20} color="ink" animated={true} />
        )}
      </AdminPageSideNavToggleFrame>
    );
  },
  { displayName: "AdminPageSideNavToggle" }
);

const AdminPageSideNavFrame = styled(View, {
  displayName: "AdminPageSideNav",
  render: "nav",
  gridColumn: "1",
  gridRow: "1",
  position: "sticky max-lg:fixed",
  left: 0,
  zIndex: "30",
  alignSelf: "flex-start",
  flexShrink: 0,
  boxSizing: "border-box",
  maxWidth: "90vw",
  flexDirection: "column",
  backgroundColor: "surface",
  borderRightWidth: 1,
  borderRightColor: "hairline",
  boxShadow: "none max-lg:lg",
  outlineWidth: 0,
  variants: {
    peeking: {
      true: {
        position: "fixed",
        boxShadow: "lg"
      }
    }
  } as const
});

export interface AdminPageSideNavExtraProps {
  /**
   * Starting width in pixels. Resizing changes it until the side nav
   * remounts; persist `AdminPage.SideNav.Splitter`'s `onResizeEnd` to restore it.
   *
   * @default 320
   */
  defaultWidth?: number;
  /** @default 240 */
  minWidth?: AdminPageWidth;
  /** @default "50vw" */
  maxWidth?: AdminPageWidth;
  /**
   * Accessible name of the navigation landmark.
   *
   * @default "Sidebar"
   */
  label?: string;
  /** Defaults to `label`. */
  skipLinkLabel?: string;
}

export type AdminPageSideNavProps = Omit<
  GetProps<typeof AdminPageSideNavFrame>,
  "minWidth" | "maxWidth"
> &
  AdminPageSideNavExtraProps;

const AdminPageSideNavImpl = createStyledHOC(
  AdminPageSideNavFrame,
  (
    {
      children,
      defaultWidth = PAGE_SIDE_NAV_DEFAULT_WIDTH,
      minWidth = PAGE_SIDE_NAV_MIN_WIDTH,
      maxWidth = "50vw",
      label = "Sidebar",
      skipLinkLabel,
      onMouseEnter,
      onMouseLeave,
      ...props
    }: AdminPageSideNavProps,
    forwardedRef
  ) => {
    const page = useAdminPageContext("AdminPage.SideNav");
    const { setHasSideNav, setSideNavWidth } = page;

    // `defaultWidth` only seeds the width, so a later change doesn't discard
    // the user's resize.
    useIsomorphicLayoutEffect(() => {
      setHasSideNav(true);
      setSideNavWidth(defaultWidth);

      return () => setHasSideNav(false);
    }, [setHasSideNav, setSideNavWidth]);

    useAdminPageSkipLink(
      page.sideNavId,
      skipLinkLabel ?? label,
      SKIP_LINK_INDEX.sideNav
    );

    const getBounds = useCallback(
      () => getSideNavWidthBounds(getViewportWidth(), minWidth, maxWidth),
      [maxWidth, minWidth]
    );

    const area = useMemo<AdminPageAreaContextValue>(
      () => ({
        area: "sideNav",
        areaId: page.sideNavId,
        edge: "end",
        width: page.sideNavWidth,
        setWidth: setSideNavWidth,
        getBounds
      }),
      [getBounds, page.sideNavId, page.sideNavWidth, setSideNavWidth]
    );

    const desktopDisplay =
      page.sideNavExpanded.desktop || page.sideNavPeeking ? "flex" : "none";
    const mobileDisplay = page.sideNavExpanded.mobile ? "flex" : "none";

    return (
      <AdminPageAreaContext.Provider value={area}>
        <AdminPageSideNavFrame
          ref={forwardedRef}
          id={page.sideNavId}
          tabIndex={-1}
          aria-label={label}
          {...props}
          peeking={page.sideNavPeeking}
          display={`${desktopDisplay} max-lg:${mobileDisplay}`}
          top={page.headerOffset}
          height={`calc(100dvh - ${page.headerOffset}px)`}
          width={page.sideNavWidth}
          onMouseEnter={event => {
            onMouseEnter?.(event);

            if (page.sideNavPeeking) {
              page.holdSideNavPeek();
            }
          }}
          onMouseLeave={event => {
            onMouseLeave?.(event);

            if (page.sideNavPeeking) {
              page.endSideNavPeek();
            }
          }}>
          {children}
        </AdminPageSideNavFrame>
      </AdminPageAreaContext.Provider>
    );
  },
  { displayName: "AdminPageSideNav" }
);

const AdminPageSectionHeader = styled(View, {
  displayName: "AdminPageSectionHeader",
  flexShrink: 0,
  flexDirection: "column",
  gap: "2xl",
  padding: "4xl",
  paddingBottom: "2xl"
});

const AdminPageSectionBodyContent = styled(View, {
  displayName: "AdminPageSectionBodyContent",
  flexDirection: "column",
  gap: "md",
  paddingHorizontal: "4xl",
  paddingVertical: "2xl"
});

/** The scroll container between the header and footer. */
const AdminPageSectionBody = ({ children, ...props }: ScrollViewProps) => (
  <ScrollView size="lg" flex={1} minHeight={0} {...props}>
    <AdminPageSectionBodyContent>{children}</AdminPageSectionBodyContent>
  </ScrollView>
);

const AdminPageSectionFooter = styled(View, {
  displayName: "AdminPageSectionFooter",
  flexShrink: 0,
  flexDirection: "column",
  gap: "2xl",
  padding: "4xl",
  borderTopWidth: 1,
  borderTopColor: "hairline"
});

const AdminPageSplitterFrame = styled(View, {
  displayName: "AdminPageSplitter",
  role: "separator",
  position: "absolute",
  top: 0,
  bottom: 0,
  zIndex: "10",
  width: 9,
  alignItems: "center",
  cursor: "ew-resize",
  display: "flex max-lg:none",
  outlineWidth: 0,
  variants: {
    // Centered on the area's border.
    edge: {
      end: {
        right: -5
      },
      start: {
        left: -5
      }
    }
  } as const
});

const AdminPageSplitterLine = styled(View, {
  displayName: "AdminPageSplitterLine",
  width: 2,
  height: "100%",
  backgroundColor: "transparent",
  transition: "100ms",
  variants: {
    active: {
      true: {
        backgroundColor: "primary"
      }
    }
  } as const
});

export interface AdminPageResizeStartDetails {
  initialWidth: number;
}

export interface AdminPageResizeEndDetails {
  initialWidth: number;
  finalWidth: number;
}

export interface AdminPageSplitterProps {
  /** Accessible name; defaults to "Resize sidebar" or "Resize panel". */
  label?: string;
  onResizeStart?: (details: AdminPageResizeStartDetails) => void;
  /** Persist `finalWidth` to restore it with the area's `defaultWidth`. */
  onResizeEnd?: (details: AdminPageResizeEndDetails) => void;
}

interface AdminPageSplitterDrag {
  pointerId: number;
  startX: number;
  initialWidth: number;
  width: number;
}

/**
 * Resizes `AdminPage.SideNav` or `AdminPage.Panel` by dragging or with the arrow,
 * `Home` and `End` keys. Double-clicking the side nav's splitter collapses it.
 */
const AdminPageSplitter = ({
  label,
  onResizeStart,
  onResizeEnd
}: AdminPageSplitterProps) => {
  const area = use(AdminPageAreaContext);
  const { updateSideNavExpanded } = useAdminPageContext("AdminPage splitter");
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  // Read from the viewport, so it is only known once the user interacts.
  const [bounds, setBounds] = useState<AdminPageWidthBounds>();
  const dragRef = useRef<AdminPageSplitterDrag | null>(null);

  if (!area) {
    throw new Error(
      "AdminPage.SideNav.Splitter and AdminPage.Panel.Splitter must be rendered inside AdminPage.SideNav or AdminPage.Panel."
    );
  }

  const handlePointerDown = (event: PointerEvent) => {
    if (event.button !== 0) {
      return;
    }

    // Stops the drag from selecting text.
    event.preventDefault();
    (
      event.currentTarget as unknown as AdminPagePointerCaptureTarget
    ).setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      initialWidth: area.width,
      width: area.width
    };
    setBounds(area.getBounds());
    setDragging(true);
    onResizeStart?.({ initialWidth: area.width });
  };

  const handlePointerMove = (event: PointerEvent) => {
    const drag = dragRef.current;

    if (drag?.pointerId !== event.pointerId) {
      return;
    }

    drag.width = clampAdminPageWidth(
      getDraggedWidth(
        drag.initialWidth,
        event.clientX - drag.startX,
        area.edge
      ),
      area.getBounds()
    );
    area.setWidth(drag.width);
  };

  const handlePointerEnd = (event: PointerEvent) => {
    const drag = dragRef.current;

    if (drag?.pointerId !== event.pointerId) {
      return;
    }

    const target = event.currentTarget as unknown as AdminPagePointerCaptureTarget;

    if (target.hasPointerCapture(event.pointerId)) {
      target.releasePointerCapture(event.pointerId);
    }

    dragRef.current = null;
    setDragging(false);
    onResizeEnd?.({ initialWidth: drag.initialWidth, finalWidth: drag.width });
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const nextBounds = area.getBounds();
    const width = getKeyboardResizedWidth(
      area.width,
      event.key,
      area.edge,
      nextBounds
    );

    if (width === undefined) {
      return;
    }

    event.preventDefault();
    setBounds(nextBounds);
    area.setWidth(width);
    onResizeEnd?.({ initialWidth: area.width, finalWidth: width });
  };

  return (
    <AdminPageSplitterFrame
      edge={area.edge}
      style={{ touchAction: "none" }}
      tabIndex={0}
      aria-controls={area.areaId}
      aria-label={
        label ?? (area.area === "sideNav" ? "Resize sidebar" : "Resize panel")
      }
      aria-orientation="vertical"
      aria-valuenow={area.width}
      aria-valuemin={bounds?.min}
      aria-valuemax={bounds === undefined ? undefined : Math.round(bounds.max)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onDoubleClick={() => {
        if (area.area === "sideNav") {
          updateSideNavExpanded(false, "splitter");
        }
      }}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => {
        setBounds(area.getBounds());
        setFocused(true);
      }}
      onBlur={() => setFocused(false)}>
      <AdminPageSplitterLine active={hovered || focused || dragging} />
    </AdminPageSplitterFrame>
  );
};

const AdminPageSideNav = withStaticProperties(AdminPageSideNavImpl, {
  Header: AdminPageSectionHeader,
  Body: AdminPageSectionBody,
  Footer: AdminPageSectionFooter,
  Splitter: AdminPageSplitter
});

const AdminPageMainFrame = styled(View, {
  displayName: "AdminPageMain",
  render: "main",
  gridColumn: "2",
  gridRow: "1",
  minWidth: 0,
  alignSelf: "stretch",
  flexDirection: "column",
  outlineWidth: 0,
  variants: {
    // On desktop, main scrolls on its own instead of with the document.
    fixed: {
      true: {
        position: "relative lg:sticky",
        alignSelf: "stretch lg:flex-start",
        overflowY: "visible lg:auto"
      }
    }
  } as const
});

export interface AdminPageMainExtraProps {
  /**
   * Gives main its own scroll container on desktop, so only its content
   * scrolls. Smaller screens always scroll the document.
   *
   * @default false
   */
  fixed?: boolean;
  /** @default "Main content" */
  skipLinkLabel?: string;
}

export type AdminPageMainProps = GetProps<typeof AdminPageMainFrame> & AdminPageMainExtraProps;

const AdminPageMainImpl = createStyledHOC(
  AdminPageMainFrame,
  (
    {
      children,
      fixed = false,
      skipLinkLabel = "Main content",
      ...props
    }: AdminPageMainProps,
    forwardedRef
  ) => {
    const { headerOffset, mainId } = useAdminPageContext("AdminPage.Main");
    const mainContext = useMemo(() => ({ fixed }), [fixed]);

    useAdminPageSkipLink(mainId, skipLinkLabel, SKIP_LINK_INDEX.main);

    return (
      <AdminPageMainContext.Provider value={mainContext}>
        <AdminPageMainFrame
          ref={forwardedRef}
          id={mainId}
          tabIndex={-1}
          {...props}
          fixed={fixed}
          top={fixed ? `0px lg:${headerOffset}px` : undefined}
          height={
            fixed ? `auto lg:calc(100dvh - ${headerOffset}px)` : undefined
          }>
          {children}
        </AdminPageMainFrame>
      </AdminPageMainContext.Provider>
    );
  },
  { displayName: "AdminPageMain" }
);

const AdminPageMainHeaderFrame = styled(View, {
  displayName: "AdminPageMainHeader",
  render: "header",
  // Native has no sticky position and would take it out of the flow.
  position: "sticky native:relative",
  zIndex: "10",
  flexShrink: 0,
  flexDirection: "row",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "4xl",
  paddingHorizontal: "8xl max-md:4xl",
  paddingVertical: "4xl",
  backgroundColor: "canvas",
  borderBottomWidth: 1,
  borderBottomColor: "hairline"
});

/** Stays at the top of main while its content scrolls. */
const AdminPageMainHeader = createStyledHOC(
  AdminPageMainHeaderFrame,
  (props, forwardedRef) => {
    const { headerOffset } = useAdminPageContext("AdminPage.Main.Header");
    const { fixed } = use(AdminPageMainContext);

    return (
      <AdminPageMainHeaderFrame
        ref={forwardedRef}
        // Native has no sticky position: `top` would only shift the header.
        top={
          isWeb ? (fixed ? `${headerOffset}px lg:0px` : headerOffset) : undefined
        }
        {...props}
      />
    );
  },
  { displayName: "AdminPageMainHeader" }
);

const AdminPageMainContent = styled(View, {
  displayName: "AdminPageMainContent",
  width: "100%",
  maxWidth: 1440,
  marginHorizontal: "auto",
  boxSizing: "border-box",
  flexDirection: "column",
  gap: "7xl",
  paddingHorizontal: "8xl max-md:4xl",
  paddingVertical: "7xl max-md:4xl"
});

const AdminPageMain = withStaticProperties(AdminPageMainImpl, {
  Header: AdminPageMainHeader,
  Content: AdminPageMainContent
});

const AdminPagePanelFrame = styled(View, {
  displayName: "AdminPagePanel",
  render: "aside",
  gridColumn: "3",
  gridRow: "1",
  position: "sticky max-lg:fixed",
  right: 0,
  zIndex: "30",
  alignSelf: "flex-start",
  flexShrink: 0,
  boxSizing: "border-box",
  maxWidth: "90vw",
  flexDirection: "column",
  backgroundColor: "surface",
  borderLeftWidth: 1,
  borderLeftColor: "hairline",
  boxShadow: "none max-lg:lg",
  outlineWidth: 0,
  opacity: "1 enter:0 exit:0",
  x: "0 enter:24 exit:24",
  // Only the presence animation; resizing must follow the pointer.
  transition: {
    duration: "200ms",
    easing: "ease-out",
    properties: "opacity, transform",
    enter: "200ms ease-out"
  }
});

export interface AdminPagePanelExtraProps {
  /**
   * Starting width in pixels. It is also the minimum resize width, up to
   * 400px.
   *
   * @default 365
   */
  defaultWidth?: number;
  /** Defaults to half of the space beside an inline side nav. */
  maxWidth?: AdminPageWidth;
  /**
   * Accessible name of the complementary landmark.
   *
   * @default "Panel"
   */
  label?: string;
  /** Defaults to `label`. */
  skipLinkLabel?: string;
}

export type AdminPagePanelProps = Omit<GetProps<typeof AdminPagePanelFrame>, "maxWidth"> &
  AdminPagePanelExtraProps;

/**
 * Sits beside main on desktop and over it on smaller screens. Open and close
 * it with `useAdminPagePanel` or the `panelOpen` prop on `<AdminPage>`.
 */
const AdminPagePanelImpl = createStyledHOC(
  AdminPagePanelFrame,
  (
    {
      children,
      defaultWidth = PAGE_PANEL_DEFAULT_WIDTH,
      maxWidth,
      label = "Panel",
      skipLinkLabel,
      ...props
    }: AdminPagePanelProps,
    forwardedRef
  ) => {
    const page = useAdminPageContext("AdminPage.Panel");
    // Kept here rather than in the frame so it survives closing the panel.
    const [width, setWidth] = useState(defaultWidth);
    const inlineSideNavWidth =
      page.isDesktop && page.hasSideNav && page.sideNavExpanded.desktop
        ? page.sideNavWidth
        : 0;

    useAdminPageSkipLink(
      page.panelOpen ? page.panelId : undefined,
      skipLinkLabel ?? label,
      SKIP_LINK_INDEX.panel
    );

    const getBounds = useCallback(
      () =>
        getPanelWidthBounds(
          getViewportWidth(),
          inlineSideNavWidth,
          defaultWidth,
          maxWidth
        ),
      [defaultWidth, inlineSideNavWidth, maxWidth]
    );

    const area = useMemo<AdminPageAreaContextValue>(
      () => ({
        area: "panel",
        areaId: page.panelId,
        edge: "start",
        width,
        setWidth,
        getBounds
      }),
      [getBounds, page.panelId, width]
    );

    return (
      <AdminPageAreaContext.Provider value={area}>
        <AnimatePresence>
          {page.panelOpen ? (
            <AdminPagePanelFrame
              key="panel"
              ref={forwardedRef}
              id={page.panelId}
              tabIndex={-1}
              aria-label={label}
              {...props}
              top={page.headerOffset}
              height={`calc(100dvh - ${page.headerOffset}px)`}
              width={width}>
              {children}
            </AdminPagePanelFrame>
          ) : null}
        </AnimatePresence>
      </AdminPageAreaContext.Provider>
    );
  },
  { displayName: "AdminPagePanel" }
);

const AdminPagePanel = withStaticProperties(AdminPagePanelImpl, {
  Header: AdminPageSectionHeader,
  Body: AdminPageSectionBody,
  Footer: AdminPageSectionFooter,
  Splitter: AdminPageSplitter
});

/**
 * The base layout of an application page. Compose its areas as direct
 * children, in any order:
 *
 * - `AdminPage.Banner`: a fixed strip at the very top for announcements.
 * - `AdminPage.TopNav`: fixed below the banner, with `Start`, `Middle` and `End` slots.
 * - `AdminPage.SideNav`: inline on desktop, an overlay on smaller screens, with
 *   `Header`, `Body` (scrolls), `Footer` and a resize `Splitter`.
 * - `AdminPage.Main`: the page content, with a sticky `Header` and padded `Content`.
 * - `AdminPage.Panel`: an optional resizable area beside main.
 *
 * Every area is reachable through the page's skip links.
 */
export const AdminPage = withStaticProperties(AdminPageRoot, {
  Banner: AdminPageBanner,
  TopNav: AdminPageTopNav,
  SideNav: AdminPageSideNav,
  SideNavToggle: AdminPageSideNavToggle,
  Main: AdminPageMain,
  Panel: AdminPagePanel
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`AdminPage.Banner` is undefined on the server).
 */
export {
  AdminPageBanner,
  AdminPageMain,
  AdminPageMainContent,
  AdminPageMainHeader,
  AdminPagePanel,
  AdminPageSectionBody as AdminPagePanelBody,
  AdminPageSectionFooter as AdminPagePanelFooter,
  AdminPageSectionHeader as AdminPagePanelHeader,
  AdminPageSplitter as AdminPagePanelSplitter,
  AdminPageSideNav,
  AdminPageSectionBody as AdminPageSideNavBody,
  AdminPageSectionFooter as AdminPageSideNavFooter,
  AdminPageSectionHeader as AdminPageSideNavHeader,
  AdminPageSplitter as AdminPageSideNavSplitter,
  AdminPageSideNavToggle,
  AdminPageTopNav,
  AdminPageTopNavEnd,
  AdminPageTopNavMiddle,
  AdminPageTopNavStart
};

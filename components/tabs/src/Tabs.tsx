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

import type {
  ContainerSurfaceProps,
  ContainerVariant
} from "@cyclone-ui/container";
import {
  ContainerBackground,
  containerShadows,
  containerVariants,
  getContainerForeground
} from "@cyclone-ui/container";
import { HeadingSmallText } from "@cyclone-ui/heading-text";
import { getSized, getSpaced } from "@cyclone-ui/helpers";
import { AnimatePresence } from "@tamagui/animate-presence";
import { isWeb } from "@tamagui/constants";
import type {
  FontSizeTokens,
  GetProps,
  SizeTokens,
  ViewProps
} from "@tamagui/core";
import {
  createStyledContext,
  createStyledHOC,
  styled,
  useThemeName,
  View,
  withStaticProperties
} from "@tamagui/core";
import { getFontSized } from "@tamagui/get-font-sized";
import { YStack } from "@tamagui/stacks";
import type {
  TabLayout as TamaguiTabLayout,
  TabsContentProps as TamaguiTabsContentProps,
  TabsTabProps as TamaguiTabsTabProps
} from "@tamagui/tabs";
import { Tabs as TamaguiTabs } from "@tamagui/tabs";
import { AnimatePresence as MotionPresence, motion } from "motion/react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import {
  Children,
  useCallback,
  useLayoutEffect,
  useMemo,
  useState
} from "react";
import { TabsFluidIndicator } from "./fluid";

export type TabOrientation = "horizontal" | "vertical";
export type TabStyle = "underline" | "floating" | "tabbed" | "fluid";
export type TabVariant = ContainerVariant;

// The variant of the fluid pill: a filled variant, or `primary`.
const getFluidVariant = (variant: TabVariant | undefined) =>
  !variant || variant === "outlined" ? "primary" : variant;

export interface TabsState {
  /**
   * The current tab user is on
   */
  currentTab: string;

  /**
   * Layout of the Tab user might intend to select (hovering / focusing)
   */
  intentAt: TamaguiTabLayout | null;

  /**
   * Layout of the Tab user selected
   */
  activeAt: TamaguiTabLayout | null;

  /**
   * Used to get the direction of activation for animating the active indicator
   */
  prevActiveAt: TamaguiTabLayout | null;

  /**
   * List of step names
   */
  steps: string[];
}

const initialState: TabsState = {
  currentTab: "",
  activeAt: null,
  intentAt: null,
  prevActiveAt: null,
  steps: [] as string[]
};

/**
 * The `ContainerSurfaceProps` style the selected tab's indicator. The
 * `floating` style draws its pill as a `Container` (`variant` defaults to
 * `tertiary` and `shadowStyle` to `raised`), with the selected label in the
 * variant's `on-primary` / `on-secondary` color. The `fluid` style only takes
 * the `variant`, whose background fills its pill (`primary` by default, and
 * for `outlined`). The `underline` and `tabbed` styles ignore them.
 */
export interface TabsContextProps extends ContainerSurfaceProps {
  /**
   * The internal state of the tabs
   */
  state: TabsState;

  /**
   * The function to update the state
   */
  setState: Dispatch<SetStateAction<TabsState>>;

  /**
   * The function to handle the interaction on the tabs
   */
  onInteraction: TamaguiTabsTabProps["onInteraction"];

  /**
   * The direction of the tabs list (i.e. horizontal or vertical)
   *
   * @default "horizontal"
   */
  orientation: TabOrientation;

  /**
   * The theme of the tabs
   */
  theme?: string | null;

  /**
   * The layout style of the tabs
   *
   * @default "floating"
   */
  tabStyle: TabStyle;

  /**
   * Whether the tabs display their style-owned borders, and the floating
   * pill its border
   *
   * @default true
   */
  bordered: boolean;

  /**
   * The size of the tabs
   *
   * @default true
   */
  size: SizeTokens;
}

export const TabsContext = createStyledContext<
  TabsContextProps,
  | "state"
  | "setState"
  | "onInteraction"
  | "orientation"
  | "tabStyle"
  | "variant"
  | "shadowStyle"
  | "glass"
  | "noise"
  | "accented"
  | "bordered"
  | "size"
>(
  {
    state: {
      ...initialState
    },
    setState: ((_next: TabsState) => {}) as Dispatch<SetStateAction<TabsState>>,
    onInteraction: (_type: any, _layout: any) => {},
    orientation: "horizontal",
    tabStyle: "floating",
    bordered: true,
    size: true
  } as TabsContextProps,
  {
    // Only the keys that styled consumers declare as variants; v3 forwards every
    // injected context key that is not a variant to the DOM element.
    keys: ["orientation", "tabStyle", "bordered", "size"]
  }
);

const TabsFrame = styled(TamaguiTabs, {
  displayName: "Tabs",
  context: TabsContext,
  activationMode: "manual",
  borderRadius: "tabs",
  position: "relative",
  height: "100%",
  width: "100%",

  variants: {
    // Only size tokens restyle the frame. `getSized(true)` clamps to the
    // smallest token (0), which `TabsContext` would then hand to every header
    // item as its size, so the `true` default is left alone.
    size: styled.dynamic<SizeTokens>((val: SizeTokens, { tokens }) =>
      typeof val === "string" && val in tokens.size
        ? { size: getSized(val) }
        : undefined
    ),

    tabStyle: {
      underline: {},
      floating: {},
      tabbed: {},
      fluid: {}
    },

    bordered: {
      false: {}
    }
  } as const,
  defaultVariants: {
    size: true,
    tabStyle: "floating",
    bordered: true
  }
});

type TabsContextOwnedProps =
  | "orientation"
  | "tabStyle"
  | keyof ContainerSurfaceProps
  | "bordered"
  | "size";

/** Props the root shares through `TabsContext` take concrete values, not flat clauses. */
export type TabsProps = Omit<
  GetProps<typeof TabsFrame>,
  TabsContextOwnedProps
> &
  Partial<Pick<TabsContextProps, TabsContextOwnedProps>>;

const TabsFrameImpl = createStyledHOC(
  TabsFrame,
  (
    {
      children,
      orientation = "horizontal",
      tabStyle: tabStyleProp = "floating",
      variant,
      shadowStyle,
      glass,
      noise,
      accented,
      bordered = true,
      size = true,
      onValueChange,
      theme,
      ...rest
    }: TabsProps,
    forwardedRef
  ) => {
    // The fluid indicator is WebGL; native falls back to the floating pill.
    const tabStyle =
      tabStyleProp === "fluid" && !isWeb ? "floating" : tabStyleProp;
    const [state, setState] = useState<TabsState>({
      ...initialState,
      // Seeds the selected tab, so the server render shows its content.
      currentTab: rest.value ?? rest.defaultValue ?? ""
    });
    const { steps, currentTab } = state;

    const handleSetCurrentTab = useCallback(
      (currentTab: string) => {
        onValueChange?.(currentTab);
        setState(prev => ({ ...prev, currentTab }));
      },
      [setState, onValueChange]
    );
    const handleSetIntentIndicator = useCallback(
      (intentAt: TamaguiTabLayout) => setState(prev => ({ ...prev, intentAt })),
      [setState]
    );
    const handleSetActiveIndicator = useCallback(
      (activeAt: TamaguiTabLayout) =>
        setState(prev => ({ ...prev, prevActiveAt: prev.activeAt, activeAt })),
      [setState]
    );

    const handleInteraction: TamaguiTabsTabProps["onInteraction"] = useCallback(
      (type: "select" | "focus" | "hover", layout: TamaguiTabLayout | null) => {
        if (layout) {
          if (type === "select") {
            handleSetActiveIndicator(layout);
          } else {
            handleSetIntentIndicator(layout);
          }
        }
      },
      [handleSetActiveIndicator, handleSetIntentIndicator]
    );

    useLayoutEffect(() => {
      if (!currentTab) {
        // eslint-disable-next-line react/set-state-in-effect
        setState(prev => ({ ...prev, currentTab: prev.steps[0] as string }));
      }
    }, [currentTab, steps]);

    return (
      <TabsContext.Provider
        state={state}
        setState={setState}
        onInteraction={handleInteraction}
        theme={theme}
        size={size}
        tabStyle={tabStyle}
        variant={variant}
        shadowStyle={shadowStyle}
        glass={glass}
        noise={noise}
        accented={accented}
        bordered={bordered}
        orientation={orientation}>
        <TabsFrame
          ref={forwardedRef}
          value={currentTab}
          size={size}
          // Before `rest` so callers can stack vertical tabs on small screens.
          flexDirection={orientation === "horizontal" ? "column" : "row"}
          {...rest}
          bordered={bordered}
          onValueChange={handleSetCurrentTab}
          tabStyle={tabStyle}
          orientation={orientation}>
          {children}
        </TabsFrame>
      </TabsContext.Provider>
    );
  }
);

const TabsRovingIndicator = styled(YStack, {
  displayName: "TabsIndicator",
  context: TabsContext,
  transition: "100ms",
  position: "absolute",
  pointerEvents: "none",
  opacity: "enter:0 exit:0",

  variants: {
    // Styled by the `.resolve` below because the color depends on `tabStyle`.
    active: styled.dynamic<boolean>(),

    // Receives `"true"` from the `group-hover/tabs:true` clause.
    intent: styled.dynamic<boolean | "true">(val => ({
      backgroundColor:
        val === true || val === "true" ? "transparent" : undefined,
      borderColor: val === true || val === "true" ? "transparent" : undefined
    })),

    orientation: {
      horizontal: {},
      vertical: {}
    },

    // Styled by the `.resolve` below because the axis depends on `orientation`.
    size: styled.dynamic<SizeTokens>(),

    tabStyle: {
      underline: {
        borderRadius: 0,
        borderColor: "transparent"
      },
      // A `ContainerBackground` draws the pill. A stacking context, so its
      // negative `zIndex` paints above this frame.
      floating: {
        borderRadius: "tab",
        zIndex: 0,
        alignItems: "center",
        justifyContent: "center"
      },
      tabbed: {},
      // Drawn by `TabsFluidIndicator` instead.
      fluid: {}
    },

    bordered: {
      false: {
        borderWidth: 0
      }
    }
  } as const,
  defaultVariants: {
    size: true,
    orientation: "horizontal",
    tabStyle: "underline",
    active: false,
    intent: false
  }
}).resolve(props => {
  // A size token sets the indicator thickness; the default `true` leaves it to
  // the explicit width/height props.
  const thickness =
    typeof props.size === "string" || typeof props.size === "number"
      ? getSized(props.size) * 0.1
      : undefined;
  const horizontal = props.orientation !== "vertical";

  return {
    // The floating pill is drawn by `TabsRovingIndicatorImpl`.
    backgroundColor:
      props.active && (props.tabStyle ?? "underline") === "underline"
        ? "primary"
        : undefined,
    height: horizontal ? thickness : undefined,
    width: horizontal ? undefined : thickness
  };
});

const TabsRovingIndicatorImpl = createStyledHOC(
  TabsRovingIndicator,
  ({ children, height, width, active, ...rest }, forwardedRef) => {
    const {
      orientation,
      tabStyle,
      bordered,
      variant = "tertiary",
      shadowStyle = "raised",
      glass,
      noise,
      accented
    } = TabsContext.useStyledContext();
    const isActiveUnderline =
      active && tabStyle === "underline" && orientation === "horizontal";
    const isPill = active && tabStyle === "floating";

    return (
      <TabsRovingIndicator
        ref={forwardedRef}
        {...rest}
        active={active}
        // The pill's shadow; its `ContainerBackground` draws none.
        {...(isPill && { boxShadow: containerShadows[shadowStyle] })}
        width={
          orientation === "horizontal" || tabStyle === "floating"
            ? width
            : undefined
        }
        height={
          isActiveUnderline
            ? "xs"
            : orientation === "vertical" || tabStyle === "floating"
              ? height
              : undefined
        }
        bottom={
          tabStyle === "underline" && orientation === "horizontal"
            ? -2
            : undefined
        }
        right={
          tabStyle === "underline" && orientation === "vertical"
            ? -2
            : undefined
        }>
        {isPill && (
          <ContainerBackground
            variant={variant}
            shadowStyle={shadowStyle}
            glass={glass}
            noise={noise}
            accented={accented}
            {...(bordered === false && { borderWidth: 0 })}
            // Native has no `borderRadius: inherit`; the layer would be square.
            borderRadius="tab"
          />
        )}
        {children}
      </TabsRovingIndicator>
    );
  }
);

// The "Tabs with Transition Panel" example of motion-primitives'
// `TransitionPanel` (https://motion-primitives.com/docs/transition-panel):
// the old panel blurs out downwards while the new one blurs in from above.
// `popLayout` takes the leaving panel out of the layout, so the new one
// sizes the list straight away.
const PANEL_VARIANTS = {
  enter: { opacity: 0, y: -50, filter: "blur(4px)" },
  // Clearing the filter keeps it from containing `position: fixed`
  // descendants once the panel settles.
  center: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transitionEnd: { filter: "none" }
  },
  exit: { opacity: 0, y: 50, filter: "blur(4px)" }
};

const PANEL_TRANSITION = { duration: 0.2, ease: "easeInOut" } as const;

const TransitionPanel = ({
  active,
  panelKey,
  children
}: {
  active: boolean;
  panelKey: string;
  children: ReactNode;
}) => (
  <MotionPresence initial={false} mode="popLayout">
    {active && (
      <motion.div
        key={panelKey}
        variants={PANEL_VARIANTS}
        transition={PANEL_TRANSITION}
        initial="enter"
        animate="center"
        exit="exit"
        style={{ display: "flex", flexDirection: "column" }}>
        {children}
      </motion.div>
    )}
  </MotionPresence>
);

const TabsHeaderList = styled(YStack, {
  displayName: "Tabs",
  context: TabsContext,
  transition: "100ms",
  borderStyle: "solid",
  position: "relative",
  padding: "sm",

  variants: {
    orientation: {
      horizontal: {},
      vertical: {
        minWidth: "20xl"
      }
    },

    tabStyle: {
      underline: {
        borderColor: "transparent",
        borderBottomColor: "sunken",
        borderBottomWidth: "lg",
        borderRadius: 0
      },
      floating: {
        backgroundColor: "sunken",
        borderRadius: "tabs",
        borderColor: "hairline",
        borderWidth: 1
      },
      tabbed: {
        backgroundColor: "transparent",
        borderWidth: 0,
        padding: 0
      },
      fluid: {
        backgroundColor: "sunken",
        borderRadius: 999,
        borderColor: "hairline",
        borderWidth: 1
      }
    },

    bordered: {
      false: {
        borderWidth: 0,
        borderBottomWidth: 0
      }
    }
  } as const,
  defaultVariants: {
    orientation: "horizontal",
    tabStyle: "floating"
  }
});

const TabsHeaderListImpl = createStyledHOC(
  TabsHeaderList,
  ({ children, ...rest }: ViewProps, forwardedRef) => {
    const {
      state: { activeAt, intentAt, prevActiveAt, currentTab, steps },
      orientation,
      tabStyle,
      variant,
      bordered
    } = TabsContext.useStyledContext();
    const fluidVariant = getFluidVariant(variant);

    // Native measures each tab against the list, while the indicators sit at
    // the header's corner: add the list's offset (the header's border and
    // padding). On web the indicators start at the list already.
    const [listOffset, setListOffset] = useState({ x: 0, y: 0 });
    const handleListLayout = useCallback(
      (event: { nativeEvent: { layout: { x: number; y: number } } }) => {
        const { x, y } = event.nativeEvent.layout;
        setListOffset(prev => (prev.x === x && prev.y === y ? prev : { x, y }));
      },
      [setListOffset]
    );

    // 1 = right, 0 = nowhere, -1 = left
    const direction = useMemo(
      () =>
        !activeAt || !prevActiveAt || activeAt.x === prevActiveAt.x
          ? 0
          : activeAt.x > prevActiveAt.x
            ? -1
            : 1,
      [activeAt, prevActiveAt]
    );

    return (
      <TabsHeaderList
        group="tabs"
        ref={forwardedRef}
        orientation={orientation}
        tabStyle={tabStyle}
        bordered={bordered}
        {...rest}>
        {tabStyle === "fluid" ? (
          <TabsFluidIndicator
            selected={currentTab}
            count={steps.length}
            color={containerVariants[fluidVariant].backgroundColor}
          />
        ) : (
          tabStyle !== "tabbed" && (
            <>
              {tabStyle === "underline" && (
                <TabsRovingIndicatorImpl
                  width={intentAt?.width ?? 0}
                  height={intentAt?.height ?? 0}
                  x={(intentAt?.x ?? 0) + listOffset.x}
                  y={(intentAt?.y ?? 0) + listOffset.y}
                  opacity={`0 group-hover/tabs:${intentAt ? 1 : 0}`}
                  orientation={orientation}
                  tabStyle={tabStyle}
                  bordered={bordered}
                  intent={intentAt ? "group-hover/tabs:true" : undefined}
                />
              )}
              <AnimatePresence>
                {activeAt && (
                  <TabsRovingIndicatorImpl
                    width={activeAt.width}
                    height={activeAt.height}
                    x={activeAt.x + listOffset.x}
                    y={activeAt.y + listOffset.y}
                    active={true}
                    orientation={orientation}
                    tabStyle={tabStyle}
                    bordered={bordered}
                  />
                )}
              </AnimatePresence>
            </>
          )
        )}

        <TamaguiTabs.List
          onLayout={isWeb ? undefined : handleListLayout}
          loop={false}
          aria-label="Tabs"
          gap="md"
          position="relative"
          zIndex={1}
          backgroundColor="transparent">
          <AnimatePresence mode="wait" custom={{ direction }} initial={false}>
            {/* Presence tracks children by key; items come without one. */}
            {Children.toArray(children)}
          </AnimatePresence>
        </TamaguiTabs.List>
      </TabsHeaderList>
    );
  }
);

// No `context: TabsContext` here: its `variant` (primary / secondary / ...)
// would override `HeadingSmallText`'s own `variant` (base / editorial) and
// drop the `display` font. `TabsHeaderItemImpl` passes `size`, `selected` and
// `color` explicitly instead.
const TabsHeaderItemHeading = styled(HeadingSmallText, {
  displayName: "TabsHeading",
  transition: "200ms",
  cursor: "pointer",
  textAlign: "center",
  paddingVertical: "xl",

  variants: {
    // One step below `HeadingSmallText` (lg), and one more for inactive tabs.
    // Declared before `size` so an explicit font size key still wins.
    selected: {
      true: {
        color: "primary",
        fontSize: "md max-sm:sm",
        fontWeight: "semibold"
      },
      false: {
        color: "primary-inactive",
        fontSize: "sm max-sm:xs",
        fontWeight: "normal"
      }
    },

    // Only font size keys restyle the text; `true` keeps the heading's size.
    size: styled.dynamic<FontSizeTokens | SizeTokens | number>((val, env) =>
      typeof val === "string" && !!env.font && val in env.font.size
        ? getFontSized(val, env)
        : undefined
    )
  } as const,
  defaultVariants: {
    size: true,
    selected: false
  }
});

// Centers each label on its capitals instead of its line box. Where the line
// box puts the letters depends on how the browser rounds the font's metrics:
// at exactly 2x, the inactive (smaller) label sat 1.5px high. The trimmed box
// is centered in a box one line tall, so tabs keep their height, and browsers
// without `text-box` keep the line box as before.
const TABS_HEADING_STYLE = isWeb
  ? ({
      textBox: "trim-both cap alphabetic",
      alignContent: "center",
      minHeight: "calc(1lh + 2 * var(--t-space-xl))"
    } as const)
  : undefined;

const TabsHeaderItem = styled(TamaguiTabs.Tab, {
  displayName: "TabsHeading",
  context: TabsContext,

  transition: "100ms",

  variants: {
    orientation: {
      horizontal: {
        flex: 1
      },
      vertical: {}
    },

    size: styled.dynamic<SizeTokens>(val => {
      const space = getSpaced(val, { scale: 5 });

      return {
        paddingVertical: space,
        paddingHorizontal: space
      };
    }),

    tabStyle: {
      underline: {},
      floating: {},
      // Styled by the `.resolve` below because it depends on `orientation`.
      tabbed: {},
      fluid: {}
    },

    // Styled by the `.resolve` below; it only applies to the tabbed style.
    selected: styled.dynamic<boolean>(),

    bordered: {
      false: {
        borderWidth: 0
      }
    }
  } as const,

  defaultVariants: {
    orientation: "horizontal",
    size: true,
    tabStyle: "floating",
    selected: false
  }
}).resolve(props => {
  if (props.tabStyle !== "tabbed") {
    return undefined;
  }

  const horizontal = props.orientation !== "vertical";
  const borderWidth = props.bordered === false ? 0 : 1;

  return {
    backgroundColor: props.selected ? "surface" : "canvas hover:canvas-hovered",
    borderColor: "hairline",
    borderWidth,
    // Tamagui v3's Tabs.List is a Group that drops the connecting border on
    // every tab but the first; tabbed tabs are spaced apart and keep it.
    borderLeftWidth: horizontal ? borderWidth : undefined,
    borderTopWidth: horizontal ? undefined : borderWidth,
    borderTopLeftRadius: "tab",
    borderTopRightRadius: horizontal ? "tab" : 0,
    borderBottomLeftRadius: horizontal ? 0 : "tab",
    borderBottomRightRadius: 0,
    borderBottomColor: props.selected && horizontal ? "surface" : undefined,
    borderRightColor: props.selected && !horizontal ? "surface" : undefined,
    // Overlaps the content's border; without one, the tabs would jut past the
    // gaps between them.
    marginBottom: horizontal ? -borderWidth : undefined,
    marginRight: horizontal ? undefined : -borderWidth,
    zIndex: 2
  };
});

const TabsHeaderItemImpl = createStyledHOC(
  TabsHeaderItem,
  ({ children, value, ...rest }, forwardedRef) => {
    const {
      onInteraction,
      setState,
      state: { currentTab },
      size,
      orientation,
      tabStyle,
      variant,
      bordered
    } = TabsContext.useStyledContext();
    const themeName = useThemeName();
    const selected = currentTab === value;

    useLayoutEffect(() => {
      setState(next => ({ ...next, steps: [...next.steps, value] }));
    }, [setState, value]);

    // The selected label sits on the floating pill's `Container`.
    const foreground =
      tabStyle === "floating" && selected
        ? getContainerForeground(variant ?? "tertiary", themeName)
        : undefined;

    const heading = (
      <TabsHeaderItemHeading
        size={size}
        color={foreground ?? "group-hover:primary-active"}
        selected={selected}
        style={TABS_HEADING_STYLE}>
        {children}
      </TabsHeaderItemHeading>
    );

    return (
      <TabsHeaderItem
        ref={forwardedRef}
        group={true}
        size={size}
        orientation={orientation}
        tabStyle={tabStyle}
        bordered={bordered}
        selected={selected}
        {...rest}
        value={value}
        onInteraction={onInteraction}>
        {tabStyle === "fluid" ? (
          <View position="relative">
            {heading}
            {/* Clipped to the pill by `TabsFluidIndicator`. */}
            <TabsHeaderItemHeading
              data-fluid-overlay=""
              aria-hidden
              size={size}
              selected={selected}
              // On the pill, in its variant's foreground.
              color={
                getContainerForeground(getFluidVariant(variant), themeName) ??
                "primary"
              }
              position="absolute"
              top={0}
              right={0}
              bottom={0}
              left={0}
              pointerEvents="none"
              style={{ ...TABS_HEADING_STYLE, clipPath: "inset(100%)" }}>
              {children}
            </TabsHeaderItemHeading>
          </View>
        ) : (
          heading
        )}
      </TabsHeaderItem>
    );
  }
);

const TabsContentList = styled(View, {
  displayName: "TabsContent",
  context: TabsContext,

  position: "relative",
  // Clips the switching panels as they slide in and out (vertically only, so
  // a field's 7px focus ring isn't cut off at the sides). `clip`, unlike
  // `hidden`, doesn't turn the visible axis into a scroller.
  overflowX: "visible",
  overflowY: "clip",

  variants: {
    orientation: {
      horizontal: {
        width: "100%"
      },
      vertical: {
        flex: 1,
        minWidth: 0
      }
    },

    tabStyle: {
      underline: {},
      floating: {},
      // Styled by the `.resolve` below because it depends on `orientation`.
      tabbed: {},
      fluid: {}
    },

    bordered: {
      false: {
        borderWidth: 0
      }
    }
  } as const,

  defaultVariants: {
    orientation: "horizontal",
    tabStyle: "floating"
  }
}).resolve(props => {
  if (props.tabStyle !== "tabbed") {
    // Room for a field's ring above the first field and below the last.
    return { paddingVertical: 8, marginVertical: -8 };
  }

  const horizontal = props.orientation !== "vertical";

  return {
    backgroundColor: "surface",
    borderColor: "hairline",
    borderWidth: props.bordered === false ? 0 : 1,
    borderTopRightRadius: horizontal ? undefined : "tab",
    borderBottomLeftRadius: horizontal ? "tab" : undefined,
    borderBottomRightRadius: "tab"
  };
});

const TabsContentItem = createStyledHOC(
  TamaguiTabs.Content,
  ({ children, value, ...rest }: TamaguiTabsContentProps, forwardedRef) => {
    const {
      state: { currentTab }
    } = TabsContext.useStyledContext();

    // ponytail: native swaps content without the transition
    if (!isWeb) {
      return (
        <TamaguiTabs.Content ref={forwardedRef} {...rest} value={value}>
          {children}
        </TamaguiTabs.Content>
      );
    }

    return (
      <TransitionPanel active={currentTab === value} panelKey={value}>
        {/* Mounted while the panel animates out after another tab is
        selected. */}
        <TamaguiTabs.Content
          ref={forwardedRef}
          {...rest}
          value={value}
          forceMount>
          {children}
        </TamaguiTabs.Content>
      </TransitionPanel>
    );
  },
  {
    displayName: "TabsContentItem"
  }
);

export const Tabs = withStaticProperties(TabsFrameImpl, {
  Header: withStaticProperties(TabsHeaderListImpl, {
    Item: TabsHeaderItemImpl
  }),
  Content: withStaticProperties(TabsContentList, {
    Item: TabsContentItem
  })
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`Tabs.HeaderItem` is undefined on the server).
 */
export {
  TabsContentItem,
  TabsContentList,
  TabsHeaderItemImpl as TabsHeaderItem,
  TabsHeaderListImpl as TabsHeaderList
};

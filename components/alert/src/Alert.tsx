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
import type { CollapsibleProps } from "@cyclone-ui/collapsible";
import { Collapsible } from "@cyclone-ui/collapsible";
import type { ContainerProps } from "@cyclone-ui/container";
import { Container } from "@cyclone-ui/container";
import { HeadingMediumText } from "@cyclone-ui/heading-text";
import {
  AlertCircle,
  Close,
  getIconByTheme,
  ThemeableIcon
} from "@cyclone-ui/icons";
import { AnimatePresence } from "@tamagui/animate-presence";
import {
  createStyledContext,
  createStyledHOC,
  styled,
  Theme,
  useThemeName,
  View,
  withStaticProperties
} from "@tamagui/core";
import { XStack, YStack } from "@tamagui/stacks";
import type { GetProps } from "@tamagui/web";
import type { ReactNode } from "react";
import { Children, isValidElement, useState } from "react";

export type AlertType =
  "base" | "brand" | "danger" | "warning" | "info" | "success" | "discovery";

export interface AlertContextProps {
  type?: AlertType;
  hovered?: boolean;
  /** Starts the frame's exit animation; called by `Alert.Close`. */
  dismiss?: () => void;
}

export const AlertContext = createStyledContext<AlertContextProps, "type">(
  {
    type: undefined,
    hovered: false,
    dismiss: undefined
  } as AlertContextProps,
  {
    keys: ["type"]
  }
);

// `Button` is a styled HOC; v3 `styled()` only keeps style defaults for it, so
// the behavioral props (`variant`, `circular`, `tight`, …) are passed at the
// call site below.
const AlertClose = styled(Button, {
  displayName: "AlertTrigger",
  position: "relative"
});

const AlertCloseImpl = createStyledHOC(
  AlertClose,
  ({ children, onPress, ...props }, forwardedRef) => {
    const { dismiss } = AlertContext.useStyledContext();

    return (
      <XStack alignItems="center" flexBasis={50} marginRight="md">
        <AlertClose
          ref={forwardedRef}
          theme="base"
          variant="ghost"
          ghostOpacity={0.9}
          circular={true}
          tight={true}
          tooltip="Dismiss"
          {...props}
          onPress={event => {
            onPress?.(event);
            dismiss?.();
          }}
          padding="md"
          size="10xl"
          flexGrow={0}>
          {children || (
            <Button.Icon position="absolute" inset={0} justifyContent="center">
              <Close variant="bold" />
            </Button.Icon>
          )}
        </AlertClose>
      </XStack>
    );
  },
  {
    displayName: "Alert.Close"
  }
);

// Not `variant`: the alert owns its `floating` surface.
export type AlertFrameProps = Omit<ContainerProps, "variant"> &
  Omit<AlertContextProps, "dismiss"> & {
    /**
     * Called once `Alert.Close` was pressed and the exit animation has
     * finished. The alert stays hidden until it is remounted, so clear the
     * state that rendered it here.
     */
    onDismiss?: () => void;
  };

const AlertFrameImpl = ({
  children,
  theme,
  type,
  hovered = false,
  onDismiss,
  ...props
}: AlertFrameProps) => {
  const [dismissed, setDismissed] = useState(false);
  const hasClose = Children.toArray(children).some(
    child => isValidElement(child) && child.type === AlertCloseImpl
  );

  return (
    <AlertContext.Provider
      type={type}
      hovered={hovered}
      dismiss={() => setDismissed(true)}>
      <AnimatePresence onExitComplete={onDismiss}>
        {!dismissed && (
          <YStack
            key="alert"
            width="100%"
            // Fades and grows in on mount, and back out when dismissed. Naming
            // `exit` keeps `createComponent` off its `avoidReRenders` path, so
            // the exit timing is used.
            transition={{
              duration: "400ms",
              delay: "100ms",
              exit: "200ms ease-out"
            }}
            opacity="enter:0 exit:0"
            scale="enter:0.95 exit:0.95">
            <Container
              {...props}
              hovered={hovered}
              variant="floating"
              themeShallow={true}
              borderWidth={0}
              tight={true}
              overflow="hidden">
              <Theme name={type ?? theme}>
                <XStack
                  gap="3xl max-md:lg"
                  {...(hasClose
                    ? {
                        paddingLeft: "xs",
                        paddingRight: "md max-md:sm"
                      }
                    : {
                        paddingLeft: "md max-md:sm",
                        // Without the close button, mirror the icon-to-content
                        // gap so the content doesn't run into the edge.
                        paddingRight: "3xl max-md:lg"
                      })}>
                  {children}
                </XStack>
              </Theme>
            </Container>
          </YStack>
        )}
      </AnimatePresence>
    </AlertContext.Provider>
  );
};

AlertFrameImpl.displayName = "Alert";

const AlertIconBackground = styled(View, {
  displayName: "AlertIconBackground",
  theme: "base",
  padding: "xl",
  backgroundColor: "floating",
  borderRadius: 1000_000_000
});

const AlertIcon = createStyledHOC(
  ThemeableIcon,
  ({ children, ...props }, forwardedRef) => {
    const theme = useThemeName();
    const { type, hovered } = AlertContext.useStyledContext();
    const colorTheme = type || theme;

    return (
      <XStack position="relative" alignItems="center">
        <View
          theme={colorTheme}
          // Offset by its own width (not a fixed distance) so the stripe is
          // visible from the first frame and lands with the Message toast's
          // 400ms entrance, instead of popping in after the card settles.
          transition="400ms"
          x="enter:-100%"
          opacity="enter:0.6"
          position="absolute"
          display="block"
          height="100%"
          width="62%"
          backgroundColor="primary"
          zIndex="10"
        />

        <YStack zIndex="20" justifyContent="center" paddingLeft="3xl">
          <Theme name={type ?? "base"}>
            {/* Matches the frame's `floating` surface, including its hovered shade. */}
            <AlertIconBackground
              backgroundColor={hovered ? "floating-hovered" : "floating"}>
              <ThemeableIcon
                ref={forwardedRef}
                {...props}
                theme={colorTheme}
                {...(type ? { color: "primary" } : {})}
                size="10xl">
                {children || getIconByTheme({ theme: colorTheme }) || (
                  <AlertCircle animated={true} />
                )}
              </ThemeableIcon>
            </AlertIconBackground>
          </Theme>
        </YStack>
      </XStack>
    );
  },
  {
    displayName: "Alert.Icon"
  }
);

const AlertHeading = styled(HeadingMediumText, {
  displayName: "AlertHeading",
  color: "primary"
});

const HEADING_LABELS = {
  danger: "Danger",
  warning: "Warning",
  info: "Info",
  success: "Success",
  discovery: "Discovery"
};

// Matches on part of the name, like `getIconByTheme`, so it also accepts a full
// theme name. `base` and `brand` have no status to name.
const getDefaultHeading = (theme: string) =>
  Object.entries(HEADING_LABELS).find(([type]) => theme.includes(type))?.[1] ??
  "Notice";

const AlertHeadingImpl = createStyledHOC(
  AlertHeading,
  ({ children, ...props }, forwardedRef) => {
    const theme = useThemeName();
    const { type } = AlertContext.useStyledContext();

    return (
      <Theme name={type ?? "base"}>
        <AlertHeading ref={forwardedRef} {...props}>
          {children || getDefaultHeading(type ?? theme)}
        </AlertHeading>
      </Theme>
    );
  },
  {
    displayName: "Alert.Content.Heading"
  }
);

const AlertBody = styled(BodyText, {
  displayName: "Alert.Content.Body",
  fontSize: "md max-md:sm",
  lineHeight: "md max-md:sm"
});

const AlertBodyImpl = createStyledHOC(
  AlertBody,
  ({ children, ...props }, forwardedRef) => {
    return (
      <Theme name="base">
        <AlertBody ref={forwardedRef} {...props}>
          {children}
        </AlertBody>
      </Theme>
    );
  },
  {
    displayName: "Alert.Content.Body"
  }
);

const AlertContent = createStyledHOC(
  YStack,
  ({ children, ...props }, forwardedRef) => {
    // Only when the body comes first, so a heading inside a wrapper component
    // or fragment doesn't get a second one above it.
    const first = Children.toArray(children)[0];
    const missingHeading =
      isValidElement(first) && first.type === AlertBodyImpl;

    return (
      <YStack
        ref={forwardedRef}
        flex={1}
        gap="xxs"
        {...props}
        paddingVertical="3xl">
        {missingHeading && <AlertHeadingImpl />}
        {children}
      </YStack>
    );
  },
  {
    displayName: "Alert.Content"
  }
);

export type AlertDetailsProps = Omit<
  CollapsibleProps,
  "value" | "defaultValue" | "onValueChange"
> & {
  /** The toggle text. Defaults to "Show details" / "Hide details". */
  label?: ReactNode;
  /** Whether the details are shown (controlled). */
  value?: boolean;
  /** Whether the details start shown. */
  defaultValue?: boolean;
  onValueChange?: (value: boolean) => void;
};

// The `ring-offset` focus ring's outer edge. The Accordion clips its header
// (`overflow: hidden`), so the header is inset vertically by this much and a
// wrapper is pulled back out, keeping the spacing unchanged.
const DETAILS_RING_INSET = 7;

/**
 * A centered "Show details" toggle at the bottom of the alert. The details
 * expand above it, so the toggle stays at the bottom.
 */
const AlertDetails = ({
  children,
  label,
  value,
  defaultValue = false,
  onValueChange,
  ...props
}: AlertDetailsProps) => {
  const { type } = AlertContext.useStyledContext();
  const [open, setOpen] = useState(defaultValue);
  const isOpen = value ?? open;

  return (
    <View marginVertical={-DETAILS_RING_INSET}>
      <Collapsible
        theme={type ?? "base"}
        variant="ghost"
        borderless={true}
        direction="up"
        icon="toggle"
        {...props}
        value={isOpen}
        onValueChange={next => {
          setOpen(Boolean(next));
          onValueChange?.(Boolean(next));
        }}>
        <Collapsible.Header
          alignSelf="center"
          gap="xs"
          iconSize="2xl"
          marginVertical={DETAILS_RING_INSET}
          paddingVertical="lg">
          <Collapsible.Header.Heading fontSize="xs" lineHeight="xs">
            {label ?? (isOpen ? "Hide details" : "Show details")}
          </Collapsible.Header.Heading>
        </Collapsible.Header>
        {/* The wrapper's inset plus a 10px gap under the body text. */}
        <Collapsible.Content
          paddingTop={DETAILS_RING_INSET + 10}
          paddingBottom={0}>
          {/* A bare string needs a text node on native. */}
          {typeof children === "string" ? (
            <AlertBodyImpl>{children}</AlertBodyImpl>
          ) : (
            <Theme name="base">{children}</Theme>
          )}
        </Collapsible.Content>
      </Collapsible>
    </View>
  );
};

AlertDetails.displayName = "Alert.Content.Details";

export type AlertContentProps = GetProps<typeof AlertContent>;
export type AlertHeadingProps = GetProps<typeof AlertHeadingImpl>;
export type AlertBodyProps = GetProps<typeof AlertBodyImpl>;
export type AlertIconProps = GetProps<typeof AlertIcon>;

export type AlertProps = AlertFrameProps;

export const Alert = withStaticProperties(AlertFrameImpl, {
  Icon: AlertIcon,
  Content: withStaticProperties(AlertContent, {
    Heading: AlertHeadingImpl,
    Body: AlertBodyImpl,
    Details: AlertDetails
  }),
  Close: withStaticProperties(AlertCloseImpl, {
    Text: Button.Text,
    Icon: Button.Icon
  })
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`Alert.Icon` is undefined on the server).
 */
export {
  AlertBodyImpl as AlertBody,
  AlertCloseImpl as AlertClose,
  AlertContent,
  AlertDetails,
  AlertHeadingImpl as AlertHeading,
  AlertIcon
};
export const AlertCloseText = Button.Text;
export const AlertCloseIcon = Button.Icon;

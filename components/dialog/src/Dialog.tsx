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
  Container,
  containerVariants,
  useContainerForeground,
  useLayerZIndex
} from "@cyclone-ui/container";
import { HeadingLargeText } from "@cyclone-ui/heading-text";
import { Close } from "@cyclone-ui/icons";
import type { OverlayProps } from "@cyclone-ui/overlay";
import { Overlay } from "@cyclone-ui/overlay";
import type { GetProps } from "@tamagui/core";
import {
  createStyledContext,
  createStyledHOC,
  isWeb,
  styled,
  Theme
} from "@tamagui/core";
import type {
  DialogContentProps as TamaguiDialogContentProps,
  DialogOverlayProps as TamaguiDialogOverlayProps,
  DialogPortalProps as TamaguiDialogPortalProps,
  DialogProps as TamaguiDialogProps
} from "@tamagui/dialog";
import {
  Dialog as TamaguiDialog,
  DialogClose as TamaguiDialogClose,
  DialogContent as TamaguiDialogContent,
  DialogDescription as TamaguiDialogDescription,
  DialogOverlay as TamaguiDialogOverlay,
  DialogPortal as TamaguiDialogPortal,
  DialogPortalFrame as TamaguiDialogPortalFrame,
  DialogTitle as TamaguiDialogTitle,
  DialogTrigger as TamaguiDialogTrigger,
  useDialogContext as useTamaguiDialogContext
} from "@tamagui/dialog";
import { withStaticProperties } from "@tamagui/helpers";
import * as React from "react";
import { Modal } from "react-native";

/**
 * The surface of `Dialog.Container` (`variant` defaults to `elevated`), which
 * can also set its own along with the rest of `Container`'s props. `primary`
 * and `secondary` draw `Dialog.Heading` and `Dialog.Body` in `on-primary` /
 * `on-secondary`.
 */
export interface DialogContextProps extends ContainerSurfaceProps {
  theme: string;
  /**
   * Draws `Dialog.Overlay` under the dialog and closes the dialog on a click
   * outside it. When `false`, the page stays visible, outside clicks are
   * ignored, and `Dialog.Container` gets a close button in its top-right
   * corner (see its `closable`). Defaults to `true`.
   */
  overlay: boolean;
}

export const DialogContext = createStyledContext<
  DialogContextProps,
  "theme" | "overlay"
>(
  {
    theme: "base",
    overlay: true
  } as DialogContextProps,
  {
    // Not `variant`: `DialogHeading` would take it as `HeadingLargeText`'s own.
    keys: ["theme", "overlay"]
  }
);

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

const DialogHeading = styled(HeadingLargeText, {
  displayName: "DialogHeading",
  context: DialogContext,
  color: "primary"
});

const DialogHeadingImpl = createStyledHOC(
  DialogHeading,
  ({ children, ...props }, forwardedRef) => {
    // `on-primary` / `on-secondary` on a filled `Dialog.Container` variant.
    const foreground = useContainerForeground();

    return (
      <TamaguiDialogTitle render="span">
        <DialogHeading
          ref={forwardedRef}
          {...(foreground && { color: foreground })}
          {...props}>
          {children}
        </DialogHeading>
      </TamaguiDialogTitle>
    );
  },
  {
    displayName: "DialogHeading"
  }
);

const DialogBody = styled(BodyText, {
  displayName: "DialogBody",
  color: "ink"
});

const DialogBodyImpl = createStyledHOC(
  DialogBody,
  ({ children, ...props }, forwardedRef) => {
    const foreground = useContainerForeground();

    return (
      <TamaguiDialogDescription render="span">
        <DialogBody
          ref={forwardedRef}
          {...(foreground && { color: foreground })}
          {...props}>
          {children}
        </DialogBody>
      </TamaguiDialogDescription>
    );
  },
  {
    displayName: "DialogBody"
  }
);

// v2 applied `$max-sm={{ flexBasis: "100%" }}` on top of the caller's
// `flexBasis`; keep the caller's value as the base of the flat value.
const withFullBasisOnSmall = (flexBasis: unknown) =>
  flexBasis == null || flexBasis === ""
    ? "max-sm:100%"
    : `${typeof flexBasis === "number" ? `${flexBasis}px` : String(flexBasis)} max-sm:100%`;

const DialogAction = createStyledHOC(
  Button,
  ({ children, onPress, variant, flexBasis, ...props }, forwardedRef) => {
    // A primary button would vanish into a `primary` container.
    const onPrimary = useContainerForeground() === "on-primary";

    return (
      // Tamagui's close names its child "Dialog Close" unless an `aria-label`
      // is passed, even `undefined`, which leaves the name to the text.
      <TamaguiDialogClose
        onPress={onPress}
        asChild={true}
        aria-label={props["aria-label"]}>
        <Button
          ref={forwardedRef}
          {...props}
          variant={variant ?? (onPrimary ? "secondary" : "primary")}
          flexBasis={withFullBasisOnSmall(flexBasis)}>
          {children}
        </Button>
      </TamaguiDialogClose>
    );
  },
  {
    displayName: "Dialog"
  }
);

const DialogClose = createStyledHOC(
  Button,
  ({ children, onPress, variant, flexBasis, ...props }, forwardedRef) => {
    // An outlined button's primary border and text would vanish into a
    // `primary` container.
    const onPrimary = useContainerForeground() === "on-primary";

    return (
      // Tamagui's close names its child "Dialog Close" unless an `aria-label`
      // is passed, even `undefined`, which leaves the name to the text.
      <TamaguiDialogClose
        onPress={onPress}
        asChild={true}
        aria-label={props["aria-label"]}>
        <Button
          ref={forwardedRef}
          {...props}
          variant={variant ?? (onPrimary ? "tertiary" : "quaternary")}
          flexBasis={withFullBasisOnSmall(flexBasis)}>
          {children}
        </Button>
      </TamaguiDialogClose>
    );
  },
  {
    displayName: "Dialog"
  }
);

// Tamagui's `DialogOverlay` owns presence and pointer-event handling; the
// visual backdrop comes from the shared `Overlay` component.
const DialogOverlayFrame = styled(TamaguiDialogOverlay, {
  displayName: "DialogOverlay",
  context: DialogContext,
  transition: "200ms",
  variants: {
    overlay: {
      false: {
        display: "none"
      }
    }
  } as const,
  defaultVariants: {
    overlay: true
  }
});

const DialogOverlay = createStyledHOC(
  Overlay,
  (
    { forceMount, ...props }: OverlayProps & TamaguiDialogOverlayProps,
    forwardedRef
  ) => {
    const { onOpenChange } = useTamaguiDialogContext();

    return (
      <DialogOverlayFrame
        forceMount={forceMount}
        // On web, the content closes on a press outside it.
        {...(!isWeb && { onPress: () => onOpenChange(false) })}>
        <Overlay ref={forwardedRef} {...props} />
      </DialogOverlayFrame>
    );
  },
  {
    displayName: "DialogOverlay"
  }
);

const DialogFrame: React.FC<
  TamaguiDialogProps & Partial<DialogContextProps>
> = ({
  modal = true,
  children,
  theme = "base",
  overlay = true,
  variant,
  shadowStyle,
  accented,
  ...props
}) => {
  return (
    <DialogContext.Provider
      theme={theme}
      overlay={overlay}
      variant={variant}
      shadowStyle={shadowStyle}
      accented={accented}>
      <Theme name={theme}>
        <TamaguiDialog modal={modal} {...props}>
          {children}
        </TamaguiDialog>
      </Theme>
    </DialogContext.Provider>
  );
};

// Stacks the dialog above any dialog or sheet opened before it.
const DialogPortal = (props: TamaguiDialogPortalProps) => {
  const { open, hasPresentParts, onOpenChange } = useTamaguiDialogContext(
    props.scope
  );
  const zIndex = useLayerZIndex(open);

  if (!isWeb) {
    const { scope: _scope, forceMount: _forceMount, ...frameProps } = props;

    // Tamagui's native portal renders its content elsewhere in the React tree,
    // where the contexts around the dialog (its popover, form or select) are
    // missing. React Native's modal keeps them.
    // ponytail: phones only; a popover that isn't a sheet (wide screens) opens
    // behind this, and needs a portal host in here.
    return (
      <Modal
        transparent={true}
        visible={open || hasPresentParts}
        onRequestClose={() => onOpenChange(false)}>
        <TamaguiDialogPortalFrame
          pointerEvents={open ? "auto" : "none"}
          {...frameProps}
        />
      </Modal>
    );
  }

  return <TamaguiDialogPortal zIndex={zIndex} {...props} />;
};

// Inside `Container`, so it reads the filled variants' foreground.
const DialogCornerClose = () => {
  const foreground = useContainerForeground();

  return (
    <TamaguiDialogClose asChild={true} aria-label="Close">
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
        {...(foreground && { color: foreground })}>
        <Button.Icon>
          <Close variant="bold" color="currentColor" animated={true} />
        </Button.Icon>
      </Button>
    </TamaguiDialogClose>
  );
};

const DialogContainer = createStyledHOC(
  Container,
  (
    {
      children,
      variant: variantProp,
      shadowStyle,
      accented,
      maxWidth,
      // The content's focus and dismiss handlers, which `Container` would
      // drop.
      onOpenAutoFocus,
      onCloseAutoFocus,
      onEscapeKeyDown,
      onPointerDownOutside,
      onFocusOutside,
      onInteractOutside,
      closable: closableProp,
      ...props
    }: Omit<GetProps<typeof Container>, "variant"> &
      Omit<TamaguiDialogContentProps, "variant"> & {
        variant?: ContainerSurfaceVariant;
        /**
         * Renders an X button in the container's top-right corner that closes
         * the dialog. Defaults to `true` when the dialog has no `overlay`,
         * since clicking outside then no longer closes it.
         */
        closable?: boolean;
      },
    forwardedRef
  ) => {
    const context = DialogContext.useStyledContext();
    const variant = variantProp ?? context.variant ?? "elevated";
    // The transparent variants (`outlined`, `quaternary`).
    const transparent =
      containerVariants[variant].backgroundColor === "transparent";
    const closable = closableProp ?? !context.overlay;

    return (
      <TamaguiDialogContent
        onOpenAutoFocus={onOpenAutoFocus}
        onCloseAutoFocus={onCloseAutoFocus}
        onEscapeKeyDown={onEscapeKeyDown}
        onPointerDownOutside={onPointerDownOutside}
        onFocusOutside={onFocusOutside}
        onInteractOutside={event => {
          onInteractOutside?.(event);
          // Without an overlay, only a close button or Escape closes it.
          if (!context.overlay || isInOtherLayer(event)) {
            event.cancel();
          }
        }}
        // Behind a transparent variant, this opaque backing keeps the
        // content readable over the page, unlike `Button`'s `outlined`.
        backgroundColor={transparent ? "elevated" : "transparent"}
        borderWidth={0}
        width="95%"
        // On this frame: capping only the container would leave the rest of
        // the 95% as a transparent strip that swallows clicks meant to close.
        maxWidth={maxWidth}
        flexDirection="row"
        padding={0}
        margin="7xl"
        borderRadius={transparent ? "dialog" : 0}
        transition={{
          duration: "200ms",
          opacity: { duration: "200ms", spring: { overshootClamping: true } }
        }}
        x="enter:0 exit:0"
        y="enter:-20px exit:10px"
        opacity="enter:0 exit:0"
        scale="enter:0.9 exit:0.95"
        boxShadow="focus-visible:ring-offset">
        <Container
          ref={forwardedRef}
          overflow="hidden"
          themeShallow={true}
          borderRadius="dialog"
          {...props}
          variant={variant}
          shadowStyle={shadowStyle ?? context.shadowStyle}
          accented={accented ?? context.accented}>
          {children}
          {closable && <DialogCornerClose />}
        </Container>
      </TamaguiDialogContent>
    );
  },
  {
    displayName: "Dialog"
  }
);

export const Dialog = withStaticProperties(DialogFrame, {
  Trigger: TamaguiDialogTrigger,
  Portal: DialogPortal,
  Overlay: DialogOverlay,
  Container: DialogContainer,
  Heading: DialogHeadingImpl,
  Body: DialogBodyImpl,
  Close: withStaticProperties(DialogClose, {
    Text: Button.Text,
    Icon: Button.Icon
  }),
  Action: withStaticProperties(DialogAction, {
    Text: Button.Text,
    Icon: Button.Icon
  })
});

export type DialogProps = GetProps<typeof Dialog>;

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`Dialog.Trigger` is undefined on the server).
 */
export {
  DialogAction,
  DialogBodyImpl as DialogBody,
  DialogClose,
  DialogContainer,
  DialogHeadingImpl as DialogHeading,
  DialogOverlay,
  DialogPortal,
  TamaguiDialogTrigger as DialogTrigger
};
export const DialogCloseText = Button.Text;
export const DialogCloseIcon = Button.Icon;
export const DialogActionText = Button.Text;
export const DialogActionIcon = Button.Icon;

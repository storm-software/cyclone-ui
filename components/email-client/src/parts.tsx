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

import { AlertDialog } from "@cyclone-ui/alert-dialog";
import type { AvatarProps } from "@cyclone-ui/avatar";
import { Avatar, AVATAR_COLORS } from "@cyclone-ui/avatar";
import { BodyText } from "@cyclone-ui/body-text";
import type { ButtonProps } from "@cyclone-ui/button";
import { ActionButtons, Button } from "@cyclone-ui/button";
import { ColorSwatches, formatColor } from "@cyclone-ui/color-swatches";
import type { EmptyProps } from "@cyclone-ui/empty";
import { Empty } from "@cyclone-ui/empty";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import type { IconProps } from "@cyclone-ui/icons";
import {
  Archive,
  Email,
  EmailShield,
  File,
  Folder,
  Inbox,
  Outbox,
  Send,
  Trash
} from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { MobilePage, useMobilePage } from "@cyclone-ui/mobile-page";
import { Modal } from "@cyclone-ui/modal";
import type { ToggleProps } from "@cyclone-ui/toggle";
import { Toggle, ToggleText } from "@cyclone-ui/toggle";
import type { ToggleGroupItemProps } from "@cyclone-ui/toggle-group";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import { Tooltip } from "@cyclone-ui/tooltip";
import type { MediaQueryKey, ViewProps } from "@tamagui/core";
import { isWeb, Text, useMedia, View } from "@tamagui/core";
import type { ComponentType, ReactNode } from "react";
import {
  cloneElement,
  createContext,
  isValidElement,
  use,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import { useInEmailClient } from "./panels";
import { SecurityLevel } from "./types";
import { getLocalPart, parseAddress } from "./utils";

/** How long the pointer rests on an icon button before its tooltip shows. */
const TOOLTIP_DELAY = { open: 600 };

export interface EmailClientIconButtonProps extends ButtonProps {
  /** The tooltip and accessible name. */
  label: string;
}

/**
 * A small ghost icon button with a tooltip. Its child is the icon, which
 * `Button.Icon` sizes and colors.
 */
export const EmailClientIconButton = ({
  label,
  color,
  children,
  ...props
}: EmailClientIconButtonProps) => (
  <Button
    variant="ghost"
    ghostOpacity={0.9}
    size="sm"
    circular={true}
    flexGrow={0}
    tooltip={label}
    aria-label={label}
    {...props}>
    <Button.Icon>
      {color && isValidElement<IconProps>(children) ? (
        // `Button.Icon` keeps its own color, so a `Text` around the icon sets
        // this one at rest; the button's hover and press still brighten it.
        <Text
          display="flex"
          color={
            `${color} group-hover/button:primary group-press/button:primary` as never
          }>
          {/* The icon takes the wrapper's color, as `Button.Icon` would pass
              it its own. */}
          {/* eslint-disable-next-line react/no-clone-element */}
          {cloneElement(children, { size: 16, color: "currentColor" })}
        </Text>
      ) : (
        children
      )}
    </Button.Icon>
  </Button>
);

export interface EmailClientIconToggleProps extends Omit<
  ToggleProps,
  "children"
> {
  /** The tooltip and accessible name. */
  label: string;
  /** The icon, drawn at 16px like `Button.Icon`. */
  icon: ComponentType<IconProps>;
  /** The variant of the icon, such as "filled" or "regular". */
  iconVariant?: "filled" | "regular" | "bold";
}

/**
 * A small icon button that stays pressed, such as Bold or the agent panel
 * button: a borderless, round `Toggle` with a tooltip. The icon is subtle,
 * turns to ink on hover, and to its `filled` variant in `emphasis` on a filled
 * circle while pressed.
 */
export const EmailClientIconToggle = ({
  label,
  pressed,
  icon: Icon,
  iconVariant,
  ...props
}: EmailClientIconToggleProps) => (
  <Tooltip delay={TOOLTIP_DELAY} placement="top">
    <Tooltip.Trigger asChild={true} aria-expanded={undefined}>
      <Toggle
        aria-label={label}
        size="sm"
        borderless={true}
        hoveredBackgroundColor="surface-hovered"
        pressed={pressed}
        {...props}>
        <ToggleText display="flex" active={pressed}>
          <Icon
            aria-hidden={true}
            size={16}
            color="currentColor"
            variant={(iconVariant ?? pressed) ? "filled" : "regular"}
          />
        </ToggleText>
      </Toggle>
    </Tooltip.Trigger>
    <Tooltip.Content>
      <View paddingVertical="2xl" paddingHorizontal="3xl">
        <BodyText>{label}</BodyText>
      </View>
    </Tooltip.Content>
  </Tooltip>
);

export interface EmailClientToggleItemProps extends Omit<
  ToggleGroupItemProps,
  "children"
> {
  /** The tooltip and accessible name. */
  label: string;
  /** The icon, drawn at 16px. */
  icon: ComponentType<IconProps>;
  /** Text after the icon. Without it, the item is icon only. */
  text?: string;
}

/**
 * A `ToggleGroup.Item` with an icon (and optional text) that follows the
 * pressed state: subtle, ink on hover, `emphasis` while pressed. Icon-only
 * items show their label in a tooltip.
 */
export const EmailClientToggleItem = ({
  label,
  icon: Icon,
  text,
  ...props
}: EmailClientToggleItemProps) => {
  const item = (
    <ToggleGroup.Item aria-label={text ? undefined : label} {...props}>
      {(pressed: boolean) => (
        <>
          <ToggleText display="flex" active={pressed}>
            <Icon aria-hidden={true} size={16} color="currentColor" />
          </ToggleText>
          {text ? (
            <ToggleText textSize="sm" active={pressed}>
              {text}
            </ToggleText>
          ) : null}
        </>
      )}
    </ToggleGroup.Item>
  );

  return text ? (
    item
  ) : (
    <Tooltip delay={TOOLTIP_DELAY} placement="top">
      <Tooltip.Trigger asChild={true} aria-expanded={undefined}>
        {item}
      </Tooltip.Trigger>
      <Tooltip.Content>
        <View paddingVertical="2xl" paddingHorizontal="3xl">
          <BodyText>{label}</BodyText>
        </View>
      </Tooltip.Content>
    </Tooltip>
  );
};

/**
 * Focuses the first field (a text field or a select) of the content it is
 * rendered in, such as a dialog's or a dialog step's. A dialog focuses its
 * own frame when it opens, so `autoFocus` has no effect; this passive effect
 * runs after that.
 */
export const EmailClientFocusFirstField = () => {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    // On native it would open the keyboard over the dialog.
    if (!isWeb) {
      return;
    }
    ref.current?.parentElement
      ?.querySelector<HTMLElement>(
        'input:not([disabled]):not([type="hidden"]), textarea, [data-select-trigger]:not([disabled])'
      )
      ?.focus();
  }, []);

  return <View ref={ref as never} display="none" />;
};

export interface EmailClientChromeProps {
  /**
   * The color of the chrome: in the client, the sidebar, the header, the
   * list's page bar, the compose footer, and the agent panel's tabs and prompt
   * footer around the panes; on the mailboxes page, the page around the list.
   * A color token or a CSS color.
   *
   * @defaultValue "sunken"
   */
  chromeColor?: string;
  /**
   * Drawn behind the chrome, over `chromeColor`, such as a
   * `<TopographicBackground />` or an SVG. It fills the client (or the
   * mailboxes page), so one pattern runs through every chrome region; the
   * panes cover the rest.
   */
  chromeBackground?: ReactNode;
  /**
   * Fills the page edge to edge: drops the outer border and rounded corners,
   * for a full-screen layout. A media query key, such as `"max-sm"`, does so
   * only under that query, in CSS, so server-rendered HTML already matches.
   *
   * @defaultValue false
   */
  fullScreen?: boolean | MediaQueryKey;
}

/** The outer frame's rounded corners and border, for `fullScreen`. */
export const getFrameEdges = (fullScreen: boolean | MediaQueryKey) =>
  fullScreen === true
    ? { borderRadius: 0, borderWidth: 0 }
    : fullScreen
      ? {
          borderRadius: `container ${fullScreen}:0px`,
          borderWidth: `1px ${fullScreen}:0px`
        }
      : { borderRadius: "container", borderWidth: 1 };

/**
 * Draws a `chromeBackground` over its parent, which must be positioned and a
 * stacking context (`zIndex={0}`), so it paints under the parent's content.
 * Pass the parent's `borderRadius` when the parent doesn't clip its overflow.
 */
export const EmailClientChromeBackground = ({
  children,
  ...props
}: ViewProps) =>
  children ? (
    <View
      aria-hidden={true}
      position="absolute"
      inset={0}
      zIndex={-1}
      overflow="hidden"
      pointerEvents="none"
      {...props}>
      {children}
    </View>
  ) : null;

export interface EmailClientBarProps extends ViewProps {
  /**
   * Makes the bar the header of the `MobilePage` the pane is in, when the
   * pane is shown by itself: the page's Back button comes first, on the
   * `floating` color. Inside an `EmailClient`, its `Header` is the page's.
   */
  pageHeader?: boolean;
}

/** A bar of controls along the top of a pane, over a hairline. */
export const EmailClientBar = ({
  pageHeader = false,
  children,
  ...props
}: EmailClientBarProps) => {
  const page = useMobilePage();
  const inClient = useInEmailClient();
  const header = pageHeader && !!page && !inClient;

  return (
    <View
      flexDirection="row"
      alignItems="center"
      gap="lg"
      flexShrink={0}
      minHeight={60}
      paddingHorizontal="4xl"
      paddingVertical="lg"
      // A pane's own bar, over the client's chrome.
      backgroundColor={header ? "floating" : "canvas"}
      borderBottomWidth={1}
      borderBottomColor="hairline"
      {...props}>
      {header ? <MobilePage.BackButton /> : null}
      {children}
    </View>
  );
};

const FOLDER_ICONS: Record<string, typeof Folder> = {
  inbox: Inbox,
  sent: Send,
  draft: File,
  outbox: Outbox,
  archive: Archive,
  quarantine: EmailShield,
  trash: Trash
};

/** A folder's icon: a system folder's own, or a folder for a custom one. */
export const getFolderIcon = (id: string): typeof Folder =>
  FOLDER_ICONS[id.toLowerCase()] ?? Folder;

/** A pane's heading in its bar, such as "Inbox", with its icon before it. */
export const EmailClientBarTitle = ({
  icon: Icon,
  render = "h1",
  size = "lg",
  children
}: {
  icon: ComponentType<IconProps>;
  render?: "h1" | "h2";
  size?: "md" | "lg";
  children?: ReactNode;
}) => (
  <View flexDirection="row" alignItems="center" gap="xl" minWidth={0}>
    <Text display="flex" flexShrink={0} color="emphasis">
      <Icon
        aria-hidden={true}
        size={size === "lg" ? 20 : 18}
        color="currentColor"
      />
    </Text>
    <BodyText
      render={render}
      size={size}
      color="emphasis"
      fontWeight="600"
      numberOfLines={1}>
      {children}
    </BodyText>
  </View>
);

/** A thin vertical line between groups of buttons in a bar. */
export const EmailClientBarDivider = () => (
  <View
    aria-hidden={true}
    width={1}
    height={20}
    marginHorizontal="lg"
    alignSelf="center"
    backgroundColor="hairline"
  />
);

/**
 * A small rounded label, such as a thread's message count or "Draft", with
 * an optional icon before the text.
 */
export const EmailClientPill = ({
  icon: Icon,
  iconVariant = "regular",
  color = "ink",
  children,
  ...props
}: ViewProps & {
  icon?: ComponentType<IconProps>;
  iconVariant?: "regular" | "filled";
  color?: string;
}) => (
  <View
    flexShrink={0}
    minWidth={20}
    flexDirection="row"
    alignItems="center"
    justifyContent="center"
    gap="lg"
    paddingHorizontal="xl"
    paddingVertical="xs"
    borderRadius="tag"
    {...props}>
    {Icon ? (
      <Text display="flex" color={color}>
        <Icon
          aria-hidden={true}
          size={12}
          color="currentColor"
          variant={iconVariant}
        />
      </Text>
    ) : null}
    <BodyText size="xs" color={color} fontWeight="medium">
      {children}
    </BodyText>
  </View>
);

/** An uppercase label over a group, such as "Folders". */
export const EmailClientOverline = ({
  children,
  ...props
}: Omit<ViewProps, "children"> & { children: string }) => (
  <View {...props}>
    <BodyText
      size="xs"
      color="subtle"
      fontWeight="semibold"
      textTransform="uppercase"
      letterSpacing={1}>
      {children}
    </BodyText>
  </View>
);

export interface EmailClientEmptyStateProps extends EmptyProps {
  /** An icon component, drawn on a tile. */
  icon?: ComponentType<IconProps>;
  title: string;
  description?: ReactNode;
  /** A button under the description, such as Compose. */
  action?: ReactNode;
}

/**
 * An `Empty` for an empty pane: an icon, a title, a description and an action.
 * `children` follow the description.
 */
export const EmailClientEmptyState = ({
  icon: Icon,
  title,
  description,
  action,
  children,
  ...props
}: EmailClientEmptyStateProps) => (
  <Empty {...props}>
    <Empty.Header>
      {Icon ? (
        <Empty.Media variant="icon">
          <Icon animated={true} />
        </Empty.Media>
      ) : null}
      <Empty.Title>{title}</Empty.Title>
      {description ? (
        <Empty.Description>{description}</Empty.Description>
      ) : null}
      {children}
    </Empty.Header>
    {action ? <Empty.Content>{action}</Empty.Content> : null}
  </Empty>
);

export interface EmailClientConfirmProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The heading, such as "Delete Email". */
  title: string;
  /** What will happen, under the heading. */
  description: ReactNode;
  /** The confirm button's text, such as "Delete". */
  action: string;
  onConfirm: () => void | Promise<void>;
  /** Where focus goes once it closes; `event.cancel()` keeps the default. */
  onCloseAutoFocus?: (event: { cancel: () => void }) => void;
}

/**
 * A `danger` confirmation before something is deleted, discarded or cleared.
 * On large screens it is about 30% of the screen wide; on smaller ones it
 * spans the screen, inside a small margin.
 */
export const EmailClientConfirm = ({
  open,
  onOpenChange,
  title,
  description,
  action,
  onConfirm,
  onCloseAutoFocus
}: EmailClientConfirmProps) => {
  const wide = !(useMedia()["max-lg"] ?? false);

  return (
    <AlertDialog theme="danger" open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Container
        maxWidth={wide ? "30vw" : undefined}
        {...({ onCloseAutoFocus } as object)}>
        <AlertDialog.Container.Icon />
        <AlertDialog.Container.Content>
          <AlertDialog.Container.Content.Heading>
            {title}
          </AlertDialog.Container.Content.Heading>
          <AlertDialog.Container.Content.Body>
            {description}
          </AlertDialog.Container.Content.Body>
          <ActionButtons gap="xl" marginTop="xl">
            <ActionButtons.Secondary>
              <AlertDialog.Container.Close>
                <AlertDialog.Container.Close.Text>
                  Cancel
                </AlertDialog.Container.Close.Text>
              </AlertDialog.Container.Close>
            </ActionButtons.Secondary>
            <ActionButtons.Primary>
              <AlertDialog.Container.Action
                onPress={async () => {
                  await onConfirm();
                  onOpenChange(false);
                }}>
                <AlertDialog.Container.Action.Text>
                  {action}
                </AlertDialog.Container.Action.Text>
              </AlertDialog.Container.Action>
            </ActionButtons.Primary>
          </ActionButtons>
        </AlertDialog.Container.Content>
      </AlertDialog.Container>
    </AlertDialog>
  );
};

/** Picture URLs by lowercase address: the client's `pictures`. */
export const EmailClientPicturesContext = createContext<
  Readonly<Record<string, string>>
>({});

/** The client's `securityLevel`, the default of each `Thread`'s. */
export const EmailClientSecurityLevelContext = createContext<
  SecurityLevel | `${SecurityLevel}`
>(SecurityLevel.MEDIUM);

/** Looks up the picture of a mailbox (`Name <address>` or a bare address). */
export const useEmailClientPictures = () => {
  const pictures = use(EmailClientPicturesContext);

  return (mailbox: string): string | undefined =>
    pictures[parseAddress(mailbox).address.toLowerCase()];
};

export interface EmailClientAvatarProps extends Omit<
  AvatarProps,
  "name" | "details"
> {
  /** A mailbox, such as `Ada Lovelace <ada@example.com>` or a bare address. */
  mailbox: string;
}

/**
 * A person's avatar from their mailbox: their picture (the client's
 * `pictures`), else initials of the display name (or the address's local
 * part), and a details card with the address on hover.
 */
export const EmailClientAvatar = ({
  mailbox,
  ...props
}: EmailClientAvatarProps) => {
  const { name, address } = parseAddress(mailbox);
  const picture = useEmailClientPictures();

  return (
    <Avatar
      src={picture(mailbox)}
      name={name ?? getLocalPart(address)}
      details={{ items: [{ icon: Email, label: address }] }}
      {...props}
    />
  );
};

export interface EmailClientCreateFolderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Creates the folder; the dialog closes once it settles. */
  onCreate: (name: string, color?: string) => unknown;
}

/** The Create folder dialog: the folder's name and an icon color. */
export const EmailClientCreateFolderModal = ({
  open,
  onOpenChange,
  onCreate
}: EmailClientCreateFolderModalProps) => {
  const [color, setColor] = useState<string | null>(null);
  // Every opening starts without a color.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setColor(null);
    }
  }
  // The Form keeps its first onSubmit, so it reads the color from a ref.
  const colorRef = useRef(color);
  useEffect(() => {
    colorRef.current = color;
  });
  const formName = `email-client-folder-${useId()}`;
  // Opened without a trigger, focus would land on the page when it closes.
  const returnFocusRef = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (open && typeof document !== "undefined") {
      returnFocusRef.current = document.activeElement as HTMLElement | null;
    }
  }, [open]);

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <Modal.Frame
        onCloseAutoFocus={(event: { cancel: () => void }) => {
          if (returnFocusRef.current?.isConnected) {
            event.cancel();
            returnFocusRef.current.focus();
          }
        }}>
        <Modal.Content>
          <Modal.Header closable={true}>
            <Modal.Title>Create folder</Modal.Title>
          </Modal.Header>
          <EmailClientFocusFirstField />
          {/* React passes events up through portals: inside another form
              (such as the Create filter drawer's), this form's submit and
              reset would reach that one too. */}
          <View
            {...({
              onSubmit: (event: Event) => event.stopPropagation(),
              onReset: (event: Event) => event.stopPropagation()
            } as object)}>
            <Form
              name={formName}
              initialValues={{ folderName: "" }}
              onSubmit={async ({ get, atoms }) => {
                await onCreate(
                  String(get(atoms.values).folderName).trim(),
                  colorRef.current ?? undefined
                );
                onOpenChange(false);
              }}>
              <Field name="folderName" required={true}>
                <Field.Label>Folder name</Field.Label>
                <Input>
                  <Input.TextBox>
                    <Input.TextBox.Value placeholder="e.g. Projects" />
                  </Input.TextBox>
                </Input>
              </Field>
            </Form>
          </View>
          <View gap="lg">
            <BodyText size="sm" color="subtle">
              Color
            </BodyText>
            <ColorSwatches
              aria-label="Folder color"
              colors={AVATAR_COLORS}
              value={color}
              onChange={next => setColor(formatColor(next))}
            />
          </View>
        </Modal.Content>
        <Modal.Footer>
          <Modal.Footer.Actions.Secondary>
            <Button variant="quaternary" onPress={() => onOpenChange(false)}>
              <Button.Text>Cancel</Button.Text>
            </Button>
          </Modal.Footer.Actions.Secondary>
          <Modal.Footer.Actions.Primary>
            <Button
              variant="primary"
              type="submit"
              {...({ form: formName } as object)}>
              <Button.Text>Create</Button.Text>
            </Button>
          </Modal.Footer.Actions.Primary>
        </Modal.Footer>
      </Modal.Frame>
    </Modal>
  );
};

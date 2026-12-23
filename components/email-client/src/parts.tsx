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
import { Modal } from "@cyclone-ui/modal";
import type { ToggleProps } from "@cyclone-ui/toggle";
import { Toggle, ToggleText } from "@cyclone-ui/toggle";
import type { ToggleGroupItemProps } from "@cyclone-ui/toggle-group";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import { Tooltip } from "@cyclone-ui/tooltip";
import type { MediaQueryKey, ViewProps } from "@tamagui/core";
import { Text, useMedia, View } from "@tamagui/core";
import type {
  ComponentType,
  KeyboardEvent,
  PointerEvent,
  ReactNode
} from "react";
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
import { flushSync } from "react-dom";
import type { EmailClientPanel } from "./panels";
import { EMAIL_CLIENT_PANEL_WIDTHS } from "./panels";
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

/** A bar of controls along the top of a pane, over a hairline. */
export const EmailClientBar = (props: ViewProps) => (
  <View
    flexDirection="row"
    alignItems="center"
    gap="lg"
    flexShrink={0}
    minHeight={60}
    paddingHorizontal="4xl"
    paddingVertical="lg"
    // A pane's own bar, over the client's chrome.
    backgroundColor="canvas"
    borderBottomWidth={1}
    borderBottomColor="hairline"
    {...props}
  />
);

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

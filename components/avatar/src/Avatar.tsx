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
import { Account, AiGenerate2Alt, Camera } from "@cyclone-ui/icons";
import { Spinner } from "@cyclone-ui/spinner";
import { Avatar as TamaguiAvatar } from "@tamagui/avatar";
import type { GetProps, ViewProps } from "@tamagui/core";
import { isWeb, styled, View, withStaticProperties } from "@tamagui/core";
import type { ReactElement, ReactNode } from "react";
import {
  Children,
  createContext,
  isValidElement,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { AvatarCropModal } from "./AvatarCropModal";
import type { AvatarDetails } from "./AvatarDetailsCard";
import { AvatarDetailsCard } from "./AvatarDetailsCard";
import {
  getAvatarColor,
  getAvatarInitials,
  getAvatarTextColor
} from "./utilities";

export type {
  AvatarDetails,
  AvatarDetailsCardProps,
  AvatarDetailsCardTriggerProps,
  AvatarDetailsItem
} from "./AvatarDetailsCard";
// For other triggers of the same card, such as an @-mention of the person.
export { AvatarDetailsCard } from "./AvatarDetailsCard";

export type AvatarSize = "2xs" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl";

// Per size: the frame's `size` token (18, 24, 32, 42, 62, 92 and 132px), its
// corner radius when not circular, the initials' font size, the fallback and
// upload icons' `size` tokens, the status dot's `size` token (8, 8, 10, 12,
// 16, 20 and 26px), the transparent ring around the dot and an `AvatarGroup`'s
// ring, in pixels, the frame's width in pixels, which an `AvatarGroup`'s
// spacing is a fraction of, and, for `showName`, the name's and description's
// font sizes, the gap beside the frame and the AI icon's size in pixels.
const AVATAR_SIZES = {
  // Fits a pill in a small form control, such as a `MultiInput`'s.
  "2xs": {
    frame: "3xl",
    radius: "sm",
    text: "xxxs",
    icon: "lg",
    upload: "md",
    dot: "sm",
    ring: 1,
    px: 18,
    name: "sm",
    description: "xs",
    gap: "md",
    agentIcon: 14
  },
  xs: {
    frame: "6xl",
    radius: "sm",
    text: "xxxs",
    icon: "2xl",
    upload: "lg",
    dot: "sm",
    ring: 2,
    px: 24,
    name: "sm",
    description: "xs",
    gap: "lg",
    agentIcon: 14
  },
  sm: {
    frame: "8xl",
    radius: "md",
    text: "xxs",
    icon: "4xl",
    upload: "2xl",
    dot: "md",
    ring: 2,
    px: 32,
    name: "sm",
    description: "xs",
    gap: "xl",
    agentIcon: 16
  },
  md: {
    frame: "10xl",
    radius: "lg",
    text: "sm",
    icon: "7xl",
    upload: "4xl",
    dot: "lg",
    ring: 2,
    px: 42,
    name: "md",
    description: "sm",
    gap: "2xl",
    agentIcon: 18
  },
  lg: {
    frame: "13xl",
    radius: "xl",
    text: "xl",
    icon: "9xl",
    upload: "6xl",
    dot: "2xl",
    ring: 3,
    px: 62,
    name: "lg",
    description: "sm",
    gap: "3xl",
    agentIcon: 20
  },
  xl: {
    frame: "16xl",
    radius: "2xl",
    text: "3xl",
    icon: "12xl",
    upload: "8xl",
    dot: "4xl",
    ring: 4,
    px: 92,
    name: "xl",
    description: "md",
    gap: "4xl",
    agentIcon: 24
  },
  "2xl": {
    frame: "20xl",
    radius: "3xl",
    text: "4xl",
    icon: "14xl",
    upload: "10xl",
    dot: "7xl",
    ring: 5,
    px: 132,
    name: "2xl",
    description: "lg",
    gap: "5xl",
    agentIcon: 28
  }
} as const;

// How much of an avatar the next one in an `AvatarGroup` covers.
const AVATAR_GROUP_OVERLAP = { sm: 0.35, md: 0.2, lg: 0.1 } as const;

export type AvatarGroupSpacing = keyof typeof AVATAR_GROUP_OVERLAP;

// The size and shape an `AvatarGroup` gives its avatars and count.
const AvatarGroupContext = createContext<{
  size: AvatarSize;
  circular: boolean;
} | null>(null);

const STATUS_ORIGIN = { vertical: "bottom", horizontal: "right" } as const;

/**
 * Cuts the status dot and a transparent ring out of an avatar layer. The
 * `Badge`'s circular overlap insets the dot's center 14% from the corner.
 *
 * @param dot - The dot's `size` token.
 * @param ring - The ring's width, in pixels.
 * @returns A CSS `mask-image`.
 */
const getStatusMask = (dot: string, ring: number) => {
  const radius = `calc(var(--t-size-${dot}) / 2 + ${ring}px)`;

  return `radial-gradient(circle at 86% 86%, transparent ${radius}, #000 calc(${radius} + 0.5px))`;
};

const AvatarUploadButton = styled(View, {
  displayName: "AvatarUploadButton",
  render: "button",
  position: "absolute",
  inset: 0,
  zIndex: 2,
  alignItems: "center",
  justifyContent: "center",
  padding: 0,
  borderWidth: 0,
  // Lighter on touch screens, where it always covers the image.
  backgroundColor: "black/50 touchable:black/30",
  cursor: "pointer",
  // Shown on hover and keyboard focus, and always on touch screens.
  opacity: "0 hover:1 focus-visible:1 touchable:1",
  outlineStyle: "focus-visible:none",
  transition: "200ms",

  variants: {
    uploading: {
      true: {
        opacity: 1,
        cursor: "progress"
      }
    }
  } as const
});

export interface AvatarProps extends Omit<
  GetProps<typeof TamaguiAvatar>,
  "size" | "children" | "color"
> {
  /** Content laid over the avatar, under its status dot, such as an overlay button filling it. */
  children?: ReactNode;

  /**
   * Shows the `name` beside the avatar, sized to match it (with an AI icon for an `agent`). Hovering the name opens the `details` card too. The other props (such as margins) then go to the row of both.
   *
   * @defaultValue false
   */
  showName?: boolean;

  /** A second, muted line under the shown name, such as an email address or a role. */
  description?: ReactNode;

  /**
   * Called when the shown name is pressed, such as to open the person's profile. The name becomes a button, `emphasis-hovered` on hover. The avatar itself still opens the `details` card.
   */
  onClick?: () => void;

  /** The image URL. The fallback shows when it is missing or fails. */
  src?: string | null;

  /** The person's name: the image's alt text, and the source of the fallback initials. */
  name?: string;

  /**
   * The avatar's size. In an `AvatarGroup`, the group's size.
   *
   * @defaultValue "md"
   */
  size?: AvatarSize;

  /**
   * Round the avatar (and its crop window). `false` gives rounded corners. In an `AvatarGroup`, the group's shape.
   *
   * @defaultValue true
   */
  circular?: boolean;

  /** Replaces the default fallback (the `name` initials, or a person icon). */
  fallback?: ReactNode;

  /**
   * The fallback's background. `true` picks a color from the avatar palette by `name`, so the same name always gets the same color (without a `name` the fallback is `surface-active`). `false` gives `surface-active`. A color value, such as `"#14B8A6"` or a color token, is used as is (a palette color also gets its contrasting text color).
   *
   * @defaultValue true
   */
  color?: boolean | GetProps<typeof View>["backgroundColor"];

  /**
   * Shows a status dot (a `Badge` in this color, such as `"success"` for online) on the bottom-right edge, cut out of the avatar by a transparent ring.
   */
  status?: BadgeColor;

  /** Describes the status to screen readers (such as "Online"), since the dot itself is hidden from them. */
  statusLabel?: string;

  /**
   * Show an upload button on hover that picks an image, crops it, and passes the result to `onUpload`. Web only.
   *
   * @defaultValue false
   */
  editable?: boolean;

  /**
   * Called with the cropped, square image (at most 512px). The avatar shows it right away, and while a returned promise is pending it shows a spinner. A rejected promise restores the previous image.
   */
  onUpload?: (file: File) => void | Promise<void>;

  /**
   * Shows a card of details about the person (a status message, username, bio, facts and an action) when the avatar is hovered, focused or pressed. The avatar becomes a button that opens it, and `aria-hidden` is ignored. Not on an `editable` avatar, whose hover reveals the upload button.
   */
  details?: AvatarDetails;

  /**
   * Marks the avatar as an AI agent's: a `discovery` status dot (unless `status` is set, with "AI agent" as its `statusLabel`), and an AI icon in the top right corner of the `details` card.
   *
   * @defaultValue false
   */
  agent?: boolean;
}

/**
 * An image at a fixed size and shape, with a fallback of initials or an icon while it loads or when it is missing. An `editable` avatar uploads a new, cropped image, and one with `details` shows a card about the person on hover.
 */
export const Avatar = ({
  src,
  name,
  size: sizeProp,
  circular: circularProp,
  fallback,
  color: colorProp = true,
  status: statusProp,
  statusLabel: statusLabelProp,
  editable: editableProp = false,
  onUpload,
  details,
  agent = false,
  showName = false,
  description,
  onClick,
  children,
  ...props
}: AvatarProps) => {
  const group = use(AvatarGroupContext);
  const status = statusProp ?? (agent ? "discovery" : undefined);
  const statusLabel =
    statusLabelProp ?? (agent && !statusProp ? "AI agent" : undefined);
  const size = sizeProp ?? group?.size ?? "md";
  const circular = circularProp ?? group?.circular ?? true;
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string>();
  const [previewSrc, setPreviewSrc] = useState(src);
  const [failedSrc, setFailedSrc] = useState<string>();

  // A new `src` (such as the uploaded image's URL) replaces the preview.
  if (previewSrc !== src) {
    setPreviewSrc(src);
    setPreview(undefined);
  }

  // A server-rendered image can fail before hydration attaches `onError`.
  const imageRef = useCallback((element: unknown) => {
    const image = element as HTMLImageElement | null;
    if (image?.complete && image.naturalWidth === 0) {
      setFailedSrc(image.getAttribute("src") ?? undefined);
    }
  }, []);

  useEffect(
    () => (preview ? () => URL.revokeObjectURL(preview) : undefined),
    [preview]
  );

  const handleCrop = async (cropped: File) => {
    setFile(null);
    setPreview(URL.createObjectURL(cropped));
    setUploading(true);
    try {
      await onUpload?.(cropped);
    } catch {
      // The caller handled its own rejection; nothing awaits this one.
      setPreview(undefined);
    } finally {
      setUploading(false);
    }
  };

  const imageSrc = preview ?? src ?? undefined;
  const hasImage = Boolean(imageSrc) && imageSrc !== failedSrc;
  const sizes = AVATAR_SIZES[size];
  const initials = name ? getAvatarInitials(name) : "";
  const color =
    colorProp === true
      ? name
        ? getAvatarColor(name)
        : undefined
      : colorProp
        ? {
            background: colorProp,
            // Palette colors get their contrasting text. Others keep the
            // themed text; pass `fallback` if it doesn't contrast.
            color:
              typeof colorProp === "string"
                ? getAvatarTextColor(colorProp)
                : undefined
          }
        : undefined;
  const label = [name, status && statusLabel].filter(Boolean).join(", ");
  // ponytail: the upload uses a file input, so it is web only; native needs an
  // image picker.
  const editable = editableProp && isWeb;
  // An editable avatar's hover reveals its upload button instead.
  const card = editable ? undefined : details;
  const named = showName && Boolean(name);
  // A focusable trigger can't be hidden from screen readers.
  const unhide = card ? { "aria-hidden": undefined } : {};
  const trigger = (element: ReactElement, opens?: boolean) =>
    card ? (
      <AvatarDetailsCard.Trigger opens={opens}>
        {element}
      </AvatarDetailsCard.Trigger>
    ) : (
      element
    );
  // The layers clip themselves (and cut out the status ring), instead of the
  // frame, so the status dot can sit over the frame's edge.
  const layer = {
    borderRadius: circular ? "full" : sizes.radius,
    overflow: "hidden",
    ...(status ? { maskImage: getStatusMask(sizes.dot, sizes.ring) } : {})
  } as const;

  const avatar = (
    <TamaguiAvatar
      size={sizes.frame}
      circular={circular}
      // Spread, not `borderRadius={undefined}`, which would replace the
      // `circular` variant's radius.
      {...(circular ? {} : { borderRadius: sizes.radius })}
      overflow="visible"
      // Keeps the image's and the status dot's `zIndex` inside the avatar, so
      // an `AvatarGroup`'s next avatar (and its ring) paints over them.
      isolation="isolate"
      {...(card
        ? {
            render: "button",
            // Not a form's submit button. `type` is missing from View's props.
            type: "button",
            "aria-label": label || card.username || "Profile",
            padding: 0,
            borderWidth: 0,
            backgroundColor: "transparent",
            cursor: "pointer",
            outlineStyle: "focus-visible:solid",
            outlineWidth: "focus-visible:2px",
            outlineColor: "focus-visible:primary-active",
            outlineOffset: 2
          }
        : {})}
      {...(named
        ? // The name beside it reads it, unless the picture is a button or
          // has a status to tell.
          card || status
          ? {}
          : { "aria-hidden": true }
        : { ...props, ...unhide })}>
      <TamaguiAvatar.Image
        {...layer}
        ref={imageRef}
        src={imageSrc}
        alt={label}
        // Tamagui leaves a failed image showing the browser's broken-image
        // icon and alt text over the fallback.
        {...(hasImage ? {} : { display: "none" })}
        onLoadingStatusChange={status => {
          if (status === "error") {
            setFailedSrc(imageSrc);
          }
        }}
      />
      {/* Never behind a picture, whose transparent or antialiased edges would
          show its color. Tamagui only removes it on the `load` event, which a
          server-rendered image can fire before hydration. */}
      {!hasImage && (
        <TamaguiAvatar.Fallback
          {...layer}
          alignItems="center"
          justifyContent="center"
          backgroundColor={color?.background ?? "surface-active"}
          {...(label
            ? { role: "img", "aria-label": label }
            : { "aria-hidden": true })}>
          {fallback ??
            (initials ? (
              <BodyText
                render="span"
                size={sizes.text}
                color={color?.color ?? "ink"}
                fontWeight="semibold"
                aria-hidden={true}>
                {initials}
              </BodyText>
            ) : (
              <Account
                size={sizes.icon}
                color={color?.color ?? "subtle"}
                animated={false}
              />
            ))}
        </TamaguiAvatar.Fallback>
      )}
      {editable && (
        <>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            // Not the `hidden` attribute: global `input` styles can override it,
            // leaving the input in the tab order.
            style={{ display: "none" }}
            onChange={event => {
              const picked = event.target.files?.[0];
              // Lets the same file be picked again.
              event.target.value = "";
              if (picked) {
                setFile(picked);
              }
            }}
          />
          <AvatarUploadButton
            {...layer}
            // Not a form's submit button. `type` is missing from View's props.
            {...{ type: "button" }}
            aria-label="Upload image"
            aria-busy={uploading}
            disabled={uploading}
            uploading={uploading}
            onPress={() => inputRef.current?.click()}>
            {uploading ? (
              <Spinner size="small" color="white" />
            ) : (
              <Camera size={sizes.upload} color="white" animated={true} />
            )}
          </AvatarUploadButton>
          <AvatarCropModal
            file={file}
            circular={circular}
            onCancel={() => setFile(null)}
            onCrop={cropped => void handleCrop(cropped)}
          />
        </>
      )}
      {children}
      {status && (
        // Fills the frame, so the dot is placed on the frame's corner.
        <Badge
          variant="dot"
          color={status}
          overlap="circular"
          anchorOrigin={STATUS_ORIGIN}
          position="absolute"
          inset={0}
          width="100%"
          height="100%"
          zIndex={3}
          pointerEvents="none"
          slotProps={{ badge: { height: sizes.dot, minWidth: sizes.dot } }}
        />
      )}
    </TamaguiAvatar>
  );

  const content = named ? (
    <View
      flexDirection="row"
      alignItems="center"
      gap={sizes.gap}
      flexShrink={1}
      minWidth={0}
      {...props}
      {...unhide}>
      {trigger(avatar)}
      <View flexShrink={1} minWidth={0}>
        <View flexDirection="row" alignItems="center" gap="md" minWidth={0}>
          {trigger(
            <BodyText
              size={sizes.name}
              color={onClick ? "emphasis hover:emphasis-hovered" : "emphasis"}
              fontWeight="medium"
              textAlign="left"
              numberOfLines={1}
              flexShrink={1}
              {...(onClick
                ? {
                    render: "button",
                    // Not a form's submit button.
                    type: "button",
                    padding: 0,
                    borderWidth: 0,
                    borderRadius: "sm",
                    backgroundColor: "transparent",
                    cursor: "pointer",
                    outlineWidth: 0,
                    boxShadow: "focus-visible:ring-offset",
                    onPress: onClick
                  }
                : {
                    render: "span",
                    // The card's avatar button beside it reads the name.
                    ...(card && { "aria-hidden": true })
                  })}>
              {name}
            </BodyText>,
            // Its press opens the profile instead, or does nothing: the
            // avatar beside it is the card's button.
            false
          )}
          {agent && (
            <View
              theme="discovery"
              role="img"
              aria-label="AI agent"
              display="flex"
              flexShrink={0}>
              <AiGenerate2Alt
                aria-hidden={true}
                size={sizes.agentIcon}
                color="primary"
                animated={false}
              />
            </View>
          )}
        </View>
        {description != null && (
          <BodyText
            render="span"
            size={sizes.description}
            color="subtle"
            textAlign="left"
            numberOfLines={1}>
            {description}
          </BodyText>
        )}
      </View>
    </View>
  ) : (
    trigger(avatar)
  );

  return card ? (
    <AvatarDetailsCard
      details={card}
      name={name}
      agent={agent}
      avatar={
        // The name follows it in the card.
        <Avatar
          aria-hidden={true}
          src={src}
          name={name}
          size="xl"
          circular={circular}
          fallback={fallback}
          color={colorProp}
          status={status}
          statusLabel={statusLabel}
          agent={agent}
        />
      }>
      {content}
    </AvatarDetailsCard>
  ) : (
    content
  );
};

export interface AvatarGroupProps extends ViewProps {
  /**
   * The size of every avatar in the group (unless an avatar sets its own) and of the count.
   *
   * @defaultValue "md"
   */
  size?: AvatarSize;

  /**
   * Round the avatars and the count. `false` gives rounded corners.
   *
   * @defaultValue true
   */
  circular?: boolean;

  /**
   * The ring around each avatar that separates it from the one it overlaps. Use the color behind the group.
   *
   * @defaultValue "canvas"
   */
  ringColor?: GetProps<typeof View>["backgroundColor"];

  /**
   * The most items to show, the count included, as in MUI: past it, the group shows `max - 1` children and an `AvatarGroup.Count` of the rest, such as `+3`. At least 2.
   */
  max?: number;

  /**
   * How far apart the avatars are: `sm` overlaps them more, `lg` less.
   *
   * @defaultValue "md"
   */
  spacing?: AvatarGroupSpacing;

  /**
   * The spacing to animate to while the group is hovered or has keyboard focus, such as `"md"` to spread out a `"sm"` group. Without it the spacing doesn't change.
   */
  spacingOnHover?: AvatarGroupSpacing;
}

const AvatarGroupRoot = ({
  size = "md",
  circular = true,
  ringColor = "canvas",
  max,
  spacing = "md",
  spacingOnHover,
  children,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  ...props
}: AvatarGroupProps) => {
  const sizes = AVATAR_SIZES[size];
  const context = useMemo(() => ({ size, circular }), [size, circular]);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const overlap = Math.round(
    sizes.px *
      AVATAR_GROUP_OVERLAP[
        spacingOnHover && (hovered || focused) ? spacingOnHover : spacing
      ]
  );

  // eslint-disable-next-line react/no-children-to-array -- drops empty children, which would get a ring
  const items = Children.toArray(children).filter(isValidElement);
  // MUI's `max`: the count takes the last place, so it never stands in for
  // a single avatar.
  const shown =
    max === undefined || items.length <= max
      ? items.length
      : Math.max(max, 2) - 1;
  const rest = items.length - shown;

  return (
    <AvatarGroupContext.Provider value={context}>
      <View
        flexDirection="row"
        alignItems="center"
        // Keeps the raised `zIndex` below inside the group.
        isolation="isolate"
        onMouseEnter={event => {
          setHovered(true);
          onMouseEnter?.(event);
        }}
        onMouseLeave={event => {
          setHovered(false);
          onMouseLeave?.(event);
        }}
        // Keyboard focus only, so a clicked avatar doesn't hold it open.
        onFocus={event => {
          setFocused(
            isWeb &&
              (event.target as unknown as HTMLElement).matches(":focus-visible")
          );
          onFocus?.(event);
        }}
        onBlur={event => {
          const group = event.currentTarget as unknown as HTMLElement;
          if (
            !isWeb ||
            !(event.relatedTarget && group.contains(event.relatedTarget))
          ) {
            setFocused(false);
          }
          onBlur?.(event);
        }}
        {...props}>
        {[
          ...items.slice(0, shown),
          ...(rest > 0
            ? [
                <AvatarGroupCount
                  key="avatar-group-rest"
                  role="img"
                  aria-label={`${rest} more`}>
                  {`+${rest}`}
                </AvatarGroupCount>
              ]
            : [])
        ].map((child, index) => (
          <View
            key={child.key}
            // The ring: a band of `ringColor` around the child, outside its
            // box, so the group lays out as the avatars alone.
            position="relative"
            backgroundColor={ringColor}
            borderRadius={circular ? "full" : sizes.radius}
            padding={sizes.ring}
            marginTop={-sizes.ring}
            marginBottom={-sizes.ring}
            marginRight={-sizes.ring}
            marginLeft={-sizes.ring - (index === 0 ? 0 : overlap)}
            {...(spacingOnHover ? { transition: "200ms" } : {})}
            // A focused avatar (such as a button's) rises above the next one,
            // which would cover its focus ring. Not on native, where
            // `focus-within` makes the views in the child's button take its
            // presses.
            {...(isWeb && { zIndex: "focus-within:10" })}>
            {child}
          </View>
        ))}
      </View>
    </AvatarGroupContext.Provider>
  );
};

/**
 * The last item of an `AvatarGroup`, at its avatars' size: a count of the people left out, such as `+3`, or an icon.
 */
const AvatarGroupCount = ({ children, ...props }: ViewProps) => {
  const group = use(AvatarGroupContext);
  const sizes = AVATAR_SIZES[group?.size ?? "md"];

  return (
    <View
      width={sizes.frame}
      height={sizes.frame}
      borderRadius={group?.circular === false ? sizes.radius : "full"}
      alignItems="center"
      justifyContent="center"
      // A muted fill with readable `ink` in light and dark themes, where
      // `surface-active` is mid-grey in light ones.
      backgroundColor="floating-hovered"
      {...props}>
      {typeof children === "string" || typeof children === "number" ? (
        <BodyText render="span" size={sizes.text} color="ink">
          {children}
        </BodyText>
      ) : (
        children
      )}
    </View>
  );
};

/**
 * Avatars in a row, each overlapping the one before it with a ring in the color behind the group. End it with an `AvatarGroup.Count`, such as `+3`, for the people left out.
 */
// eslint-disable-next-line react-refresh/only-export-components
export const AvatarGroup = withStaticProperties(AvatarGroupRoot, {
  Count: AvatarGroupCount
});

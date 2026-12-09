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
import type { IconProps } from "@cyclone-ui/icons";
import { AiGenerate2Alt } from "@cyclone-ui/icons";
import { Popover } from "@cyclone-ui/popover";
import type { TamaguiElement } from "@tamagui/core";
import { Text, View, withStaticProperties } from "@tamagui/core";
import type { ComponentType, ReactElement, ReactNode, RefObject } from "react";
import { createContext, use, useId, useMemo, useRef, useState } from "react";

export interface AvatarDetailsItem {
  /** Shown before the label, such as `AccountGroup` from `@cyclone-ui/icons`. */
  icon?: ComponentType<IconProps>;
  /** A fact about the person, such as "Member of" and a link to a team. */
  label: ReactNode;
}

export interface AvatarDetails {
  /** An emoji before the status message, such as "🤖". */
  statusEmoji?: string;
  /** The person's status, in a row across the top of the card. */
  statusMessage?: string;
  /** The person's username or ID, in bold before the avatar's `name`. */
  username?: string;
  /** A short bio under the name. It can hold links. */
  description?: ReactNode;
  /** A control at the top right of the card, such as a Follow `Button`. */
  action?: ReactNode;
  /** Facts about the person, one per row, such as the teams they belong to. */
  items?: AvatarDetailsItem[];
}

// Waits a moment before opening, so a pointer crossing a row of avatars
// doesn't flash their cards, and lingers so it can cross the gap to the card.
const HOVER = { delay: { open: 300, close: 100 } };

const FOCUSABLE = "a[href], button:not([disabled])";

// Reading the flag clears it.
const take = (ref: RefObject<boolean>) => {
  const value = ref.current;
  ref.current = false;
  return value;
};

// The card's scope, which lets several triggers share it, such as an avatar
// and the name beside it.
const AvatarDetailsCardContext = createContext<{
  scope: string;
  open: boolean;
  onPress: (keyboard: boolean) => void;
} | null>(null);

export interface AvatarDetailsCardTriggerProps {
  /** The element that opens the card: a `<button>`, or text such as a name. */
  children: ReactElement;

  /**
   * Whether a press opens the card. `false` for a trigger whose press does
   * something else, such as a name that opens the person's profile, or
   * nothing. Hovering and focusing it still open the card.
   *
   * @defaultValue true
   */
  opens?: boolean;
}

/** An element in an `AvatarDetailsCard` that opens it. A card can have several. */
// eslint-disable-next-line react-refresh/only-export-components -- exported as AvatarDetailsCard.Trigger
const AvatarDetailsCardTrigger = ({
  children,
  opens = true
}: AvatarDetailsCardTriggerProps) => {
  const card = use(AvatarDetailsCardContext);
  if (!card) return children;

  return (
    <Popover.Trigger
      // Scoped: the popper then switches the card to the hovered or focused
      // trigger, and wires hover itself (it skips unscoped triggers).
      scope={card.scope}
      asChild={true}
      // A press opens rather than toggles: hovering already opened it.
      disablePressTrigger={true}
      // Tamagui tracks it only for the trigger it last saw hovered, focused
      // or pressed, so a touch-opened card read as closed. (The popper's
      // dialog role stamps it on every trigger, so even one that doesn't
      // open the card on press has it: focusing that one still opens it.)
      aria-expanded={card.open}
      {...(opens && {
        onPress: (event: unknown) => {
          // A keyboard (or screen reader) press is a click without a pointer.
          card.onPress(
            (event as { detail?: number } | undefined)?.detail === 0
          );
        }
      })}>
      {children}
    </Popover.Trigger>
  );
};

export interface AvatarDetailsCardProps {
  details: AvatarDetails;
  /** The person's name, after the username. */
  name?: string;
  /** The larger avatar at the top of the card. */
  avatar: ReactNode;
  /**
   * The card's triggers, each in an `AvatarDetailsCard.Trigger`: the avatar,
   * or another mention of the person, such as `@name` in a message, rendered
   * as a `<button>`.
   */
  children: ReactNode;
  /** Shows an AI icon in the top right corner: the person is an AI agent. */
  agent?: boolean;

  group?: string | true;
}

// eslint-disable-next-line react-refresh/only-export-components -- exported as AvatarDetailsCard
const AvatarDetailsCardFrame = ({
  details,
  name,
  avatar,
  children,
  agent = false,
  group
}: AvatarDetailsCardProps) => {
  const { statusEmoji, statusMessage, username, description, action, items } =
    details;
  const [open, setOpen] = useState(false);
  const bodyRef = useRef<TamaguiElement>(null);
  // A pressed card stays open when the pointer leaves (a touch ends with one).
  const pinnedRef = useRef(false);
  // Whether this open moves focus into the card.
  const focusOnOpenRef = useRef(false);
  // Whether the reader moved into the card with the keyboard.
  const enteredRef = useRef(false);
  const title = username ?? name;
  const scopeId = useId();
  const context = useMemo(
    () => ({
      scope: scopeId,
      open,
      onPress: (keyboard: boolean) => {
        if (keyboard) {
          enteredRef.current = true;
          const body = bodyRef.current as HTMLElement | null;
          if (open && body) {
            body.querySelector<HTMLElement>(FOCUSABLE)?.focus();
          } else {
            focusOnOpenRef.current = true;
          }
        }
        pinnedRef.current = true;
        setOpen(true);
      }
    }),
    [scopeId, open]
  );

  return (
    <Popover
      scope={scopeId}
      hoverable={HOVER}
      group={group}
      placement="bottom-start"
      // A small card fits a phone.
      shouldAdapt={false}
      open={open}
      onOpenChange={(next, via) => {
        // A press outside, `Escape` or focus leaving closes a pinned card.
        if (!next && via === "hover" && pinnedRef.current) return;
        if (!next) pinnedRef.current = false;
        setOpen(next);
      }}>
      <AvatarDetailsCardContext value={context}>
        {children}
      </AvatarDetailsCardContext>
      <Popover.Content
        scope={scopeId}
        hasArrow={true}
        padding={0}
        // Not a dialog that holds focus: hovering or focusing the avatar
        // leaves focus there, and only a keyboard press moves it in.
        trapFocus={false}
        onOpenAutoFocus={event => {
          if (!take(focusOnOpenRef)) event.cancel();
        }}
        // Return focus to the avatar only if the reader moved into the card
        // and focus didn't move on to something else.
        onCloseAutoFocus={event => {
          const active = globalThis.document?.activeElement;
          const body = bodyRef.current as HTMLElement | null;
          if (
            !take(enteredRef) ||
            (active && active !== document.body && !body?.contains(active))
          ) {
            event.cancel();
          }
        }}>
        <View
          ref={node => {
            bodyRef.current = node;
            // Names the card. `role="dialog"` is on the popper's outer element,
            // which `Popover.Content` props don't reach.
            const dialog = (node as HTMLElement | null)?.closest?.(
              '[role="dialog"]'
            );
            if (dialog && title) dialog.setAttribute("aria-label", title);
          }}
          width={320}
          maxWidth="100%">
          {(statusEmoji || statusMessage) && (
            <View
              flexDirection="row"
              alignItems="center"
              gap="lg"
              paddingHorizontal="3xl"
              paddingVertical="xl"
              borderWidth={1}
              borderColor="hairline"
              borderTopLeftRadius="popover"
              borderTopRightRadius="popover"
              backgroundColor="floating-hovered"
              transition="200ms">
              {statusEmoji && (
                <BodyText render="span" size="md" aria-hidden={true}>
                  {statusEmoji}
                </BodyText>
              )}
              <BodyText size="sm" color="emphasis" flexShrink={1}>
                {statusMessage}
              </BodyText>
            </View>
          )}
          <View padding="3xl" gap="xl">
            <View
              flexDirection="row"
              alignItems="flex-start"
              justifyContent="space-between"
              gap="xl">
              {avatar}
              <View flexDirection="row" alignItems="center" gap="lg">
                {agent && (
                  <View theme="discovery" role="img" aria-label="AI agent">
                    <AiGenerate2Alt
                      aria-hidden={true}
                      size={46}
                      color="primary"
                      animated={false}
                    />
                  </View>
                )}
                {action}
              </View>
            </View>
            {title && (
              <BodyText>
                <BodyText render="span" color="emphasis" fontWeight="semibold">
                  {title}
                </BodyText>
                {username && name && (
                  <BodyText render="span" color="subtle">
                    {` ${name}`}
                  </BodyText>
                )}
              </BodyText>
            )}
            {description ? <BodyText size="sm">{description}</BodyText> : null}
            {items && items.length > 0 && (
              <View
                render="ul"
                flexDirection="column"
                gap="md"
                margin={0}
                padding={0}>
                {items.map(({ icon: Icon, label }, index) => (
                  <View
                    // eslint-disable-next-line react/no-array-index-key -- Items have no ids.
                    key={index}
                    render="li"
                    flexDirection="row"
                    alignItems="center"
                    gap="lg">
                    {Icon && (
                      // The label says what the icon shows.
                      <Text display="flex" color="subtle" flexShrink={0}>
                        <Icon
                          aria-hidden={true}
                          size={16}
                          color="currentColor"
                          animated={false}
                        />
                      </Text>
                    )}
                    <BodyText size="sm" color="subtle" flexShrink={1}>
                      {label}
                    </BodyText>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      </Popover.Content>
    </Popover>
  );
};

/**
 * A hover card with details about a person. It opens when the avatar (or
 * another trigger) is hovered, focused with the keyboard or pressed (touch), and closes on
 * `Escape`, when the pointer leaves or when focus moves away. Pressing the
 * avatar with the keyboard moves focus into the card.
 */
export const AvatarDetailsCard = withStaticProperties(AvatarDetailsCardFrame, {
  Trigger: AvatarDetailsCardTrigger
});

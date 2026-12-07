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

import { Avatar } from "@cyclone-ui/avatar";
import { Badge } from "@cyclone-ui/badge";
import { BodyText } from "@cyclone-ui/body-text";
import { ContextMenu, getContextMenuSize } from "@cyclone-ui/context-menu";
import { Bell } from "@cyclone-ui/icons";
import type {
  NotificationItem,
  NotificationsProps
} from "@cyclone-ui/notifications";
import { Notifications } from "@cyclone-ui/notifications";
import { styled, View } from "@tamagui/core";
import { useControllableState } from "@tamagui/use-controllable-state";
import type { ReactNode } from "react";
import { useState } from "react";

export interface NavigationHeaderAccountProps {
  /** The signed-in user's name: the avatar's initials and the menu's heading. */
  name: string;
  /** A second line under the name in the menu, such as the email. */
  description?: ReactNode;
  /** The avatar image URL. */
  src?: string | null;
  /** Accessible name for the avatar button. @defaultValue "Account" */
  label?: string;
  /**
   * `ContextMenu.Item`s, such as Account and Sign out. Pressing an item with a
   * `value` closes the menu.
   */
  children?: ReactNode;
  /**
   * Adds a Notifications item to the menu, which opens the notification
   * center in its place, and a dot on the avatar while any are unread.
   */
  notifications?: NotificationsProps;
}

const AccountTrigger = styled(View, {
  render: "button",
  // Not typed on a styled View; keeps the trigger from submitting a form.
  ...({ type: "button" } as object),
  padding: 0,
  borderWidth: 0,
  borderRadius: "full",
  backgroundColor: "transparent",
  cursor: "pointer",
  opacity: "1 hover:0.85",
  outlineStyle: "focus-visible:solid",
  outlineWidth: "focus-visible:2px",
  outlineColor: "focus-visible:primary-active",
  outlineOffset: 2
});

/** The avatar button and its account menu, loaded with the header's slot. */
export const NavigationHeaderAccountMenu = ({
  name,
  description,
  src,
  label = "Account",
  children,
  notifications: notificationsProps
}: NavigationHeaderAccountProps) => {
  const [open, setOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  // Held here, so the avatar's dot follows uncontrolled notifications too.
  const [notifications = [], setNotifications] = useControllableState<
    NotificationItem[]
  >({
    prop: notificationsProps?.notifications,
    defaultProp: notificationsProps?.defaultNotifications ?? [],
    onChange: notificationsProps?.onNotificationsChange
  });
  const unread = notifications.filter(item => !item.read).length;
  const notificationsTitle = notificationsProps?.title ?? "Notifications";
  const { itemFramePaddingHorizontal, itemPaddingHorizontal } =
    getContextMenuSize();

  return (
    <ContextMenu
      open={open}
      onOpenChange={(next: boolean) => {
        setOpen(next);
        // Reopening shows the menu again.
        if (!next) {
          setShowNotifications(false);
        }
      }}
      placement="bottom-end"
      // Full-width rows under the name heading, which keeps its rule.
      separator={false}
      onValueChange={() => setOpen(false)}>
      <Badge
        variant="dot"
        color="error"
        overlap="circular"
        invisible={unread === 0}>
        <ContextMenu.Trigger asChild={true}>
          <AccountTrigger
            aria-label={
              unread > 0 ? `${label}, ${unread} unread notifications` : label
            }>
            <Avatar name={name} src={src} size="sm" aria-hidden={true} />
          </AccountTrigger>
        </ContextMenu.Trigger>
      </Badge>
      {showNotifications ? (
        <ContextMenu.Content paddingHorizontal={0} paddingVertical={0}>
          <Notifications
            borderWidth={0}
            width={440}
            maxWidth="100%"
            maxHeight={520}
            {...notificationsProps}
            notifications={notifications}
            onNotificationsChange={setNotifications}
          />
        </ContextMenu.Content>
      ) : (
        <ContextMenu.Content minWidth={260}>
          <View
            // Lines the name up with the items' icons.
            paddingHorizontal={
              itemFramePaddingHorizontal + itemPaddingHorizontal
            }
            paddingTop="md"
            paddingBottom="2xl"
            borderBottomWidth={1}
            borderBottomColor="hairline">
            <BodyText
              size="sm"
              color="emphasis"
              fontWeight="semibold"
              numberOfLines={1}>
              {name}
            </BodyText>
            {description ? (
              <BodyText size="xs" color="subtle" numberOfLines={1}>
                {description}
              </BodyText>
            ) : null}
          </View>
          {/* One list: the content's \`gap\` would space the Notifications
              item apart from \`children\`. */}
          <ContextMenu.Content.ScrollView>
            {notificationsProps && (
              <ContextMenu.Item
                aria-label={`${notificationsTitle}, ${unread} unread`}
                onPress={() => setShowNotifications(true)}>
                <ContextMenu.Item.Icon display="flex" alignItems="center">
                  <Bell size="2xl" color="currentColor" />
                </ContextMenu.Item.Icon>
                <ContextMenu.Item.Label>
                  {notificationsTitle}
                </ContextMenu.Item.Label>
                {unread > 0 && (
                  <ContextMenu.Item.Text fontVariant={["tabular-nums"]}>
                    {unread}
                  </ContextMenu.Item.Text>
                )}
              </ContextMenu.Item>
            )}
            {children}
          </ContextMenu.Content.ScrollView>
        </ContextMenu.Content>
      )}
    </ContextMenu>
  );
};

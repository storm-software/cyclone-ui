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
import { Empty } from "@cyclone-ui/empty";
import type { IconProps } from "@cyclone-ui/icons";
import {
  ArrowLeft,
  At,
  Bell,
  ChatRound,
  CheckAll,
  Close,
  Confirm,
  Git,
  PersonAdd,
  Security
} from "@cyclone-ui/icons";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { ToggleText } from "@cyclone-ui/toggle";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import type { ViewProps } from "@tamagui/core";
import { isWeb, Text, useMedia, View } from "@tamagui/core";
import { useControllableState } from "@tamagui/use-controllable-state";
import type { ComponentType, Ref } from "react";
import { useEffect, useState } from "react";
import type { NotificationDay } from "./utils";
import { formatNotificationTime, getNotificationDay } from "./utils";

/** The built-in kinds of notification, each with its own icon. */
export type NotificationType =
  "mention" | "review" | "reply" | "join" | "security";

export interface NotificationItem {
  id: string;
  /**
   * Picks the icon. A `mention` also shows under the Mentions filter. Other
   * values show a bell.
   */
  type?: NotificationType | (string & {});
  /** Replaces the type's icon. */
  icon?: ComponentType<IconProps>;
  /** Who did it, such as `Ana Reyes`, in bold. */
  actor: string;
  /** What they did, such as `mentioned you in`. */
  action: string;
  /** What they did it to, such as `Q3 rollout plan`, in bold. */
  target?: string;
  /** A line under the summary, such as the comment's text. */
  description?: string;
  /** When it happened. Picks the day group and the short time. */
  date: Date | string | number;
  read?: boolean;
}

export interface NotificationsProps extends Omit<ViewProps, "children"> {
  /** Forwarded to the root view (React 19 ref-as-prop). */
  ref?: Ref<any>;
  /** The notifications, newest first. Makes the list controlled. */
  notifications?: NotificationItem[];
  /** The initial notifications when uncontrolled. */
  defaultNotifications?: NotificationItem[];
  /**
   * Called with the new list when notifications are marked read or unread,
   * or dismissed.
   */
  onNotificationsChange?: (notifications: NotificationItem[]) => void;
  /**
   * Makes each notification a button, such as to open what it's about.
   * Pressing one also marks it read.
   */
  onSelect?: (notification: NotificationItem) => void;
  /** @defaultValue "Notifications" */
  title?: string;
  /**
   * Fills the page edge to edge: drops the rounded corners, for a full-screen
   * layout.
   *
   * @defaultValue false
   */
  fullScreen?: boolean;
  /** Shows a Back button in place of the bell, such as to return to a menu. */
  onBack?: () => void;
}

const TYPE_ICONS: Record<NotificationType, ComponentType<IconProps>> = {
  mention: At,
  review: Git,
  reply: ChatRound,
  join: PersonAdd,
  security: Security
};

type NotificationFilter = "all" | "unread" | "mentions";

const FILTERS: {
  value: NotificationFilter;
  label: string;
  match: (notification: NotificationItem) => boolean;
  empty: string;
}[] = [
  {
    value: "all",
    label: "All",
    match: () => true,
    empty: "New notifications will show up here."
  },
  {
    value: "unread",
    label: "Unread",
    match: notification => !notification.read,
    empty: "You've read every notification."
  },
  {
    value: "mentions",
    label: "Mentions",
    match: notification => notification.type === "mention",
    empty: "Nobody has mentioned you yet."
  }
];

const DAYS: NotificationDay[] = ["Today", "Yesterday", "Earlier"];

interface RowProps {
  notification: NotificationItem;
  now: Date;
  onToggleRead: () => void;
  onDismiss: () => void;
  onSelect?: () => void;
}

const Row = ({
  notification,
  now,
  onToggleRead,
  onDismiss,
  onSelect
}: RowProps) => {
  const { actor, action, target, description, read } = notification;
  const Icon =
    notification.icon ??
    TYPE_ICONS[notification.type as NotificationType] ??
    Bell;
  const date = new Date(notification.date);

  return (
    <View
      role="listitem"
      group="row"
      flexDirection="row"
      alignItems="flex-start"
      borderRadius="trigger"
      backgroundColor={
        // On native, `focus-within` makes the views in the row's buttons take
        // their presses.
        isWeb
          ? "transparent hover:floating-hovered focus-within:floating-hovered"
          : "transparent"
      }>
      <View
        flex={1}
        minWidth={0}
        flexDirection="row"
        alignItems="flex-start"
        gap="3xl"
        paddingVertical="xl"
        paddingLeft="3xl"
        borderRadius="trigger"
        {...(onSelect && {
          render: "button",
          role: "button",
          type: "button",
          cursor: "pointer",
          backgroundColor: "transparent",
          borderWidth: 0,
          outlineStyle: "solid",
          outlineColor: "primary",
          outlineOffset: -2,
          outlineWidth: "0px focus-visible:2px",
          onPress: onSelect
        })}>
        <View
          position="relative"
          width={28}
          height={20}
          flexShrink={0}
          alignItems="center"
          justifyContent="center">
          <Text
            display="flex"
            color={
              read
                ? "ink-inactive group-hover/row:ink-hovered group-focus-within/row:ink-hovered"
                : "ink group-hover/row:ink-hovered group-focus-within/row:ink-hovered"
            }>
            <Icon
              aria-hidden={true}
              size={16}
              color="currentColor"
              animated={false}
            />
          </Text>
          {read ? null : (
            <View
              theme="brand"
              role="img"
              aria-label="Unread"
              position="absolute"
              top={0}
              right={4}
              width={6}
              height={6}
              borderRadius="full"
              backgroundColor="primary"
            />
          )}
        </View>
        <View flex={1} minWidth={0} gap="xs">
          <BodyText
            size="sm"
            color={
              read
                ? "ink-inactive group-hover/row:ink-hovered group-focus-within/row:ink-hovered"
                : "ink group-hover/row:ink-hovered group-focus-within/row:ink-hovered"
            }
            textAlign="left">
            <BodyText
              render="strong"
              size="sm"
              color={
                read
                  ? "emphasis-inactive group-hover/row:emphasis-active group-focus-within/row:emphasis-active"
                  : "emphasis group-hover/row:emphasis-active group-focus-within/row:emphasis-active"
              }
              fontWeight={read ? "normal" : "medium"}>
              {actor}
            </BodyText>{" "}
            {action}
            {target ? (
              <>
                {" "}
                <BodyText
                  render="strong"
                  size="sm"
                  color={
                    read
                      ? "ink-inactive group-hover/row:ink-hovered group-focus-within/row:ink-hovered"
                      : "emphasis"
                  }
                  fontWeight={read ? "normal" : "medium"}>
                  {target}
                </BodyText>
              </>
            ) : null}
          </BodyText>
          {description ? (
            <BodyText
              size="sm"
              color={
                read
                  ? "subtle-inactive group-hover/row:subtle-hovered group-focus-within/row:subtle-hovered"
                  : "subtle group-hover/row:subtle-hovered group-focus-within/row:subtle-hovered"
              }
              numberOfLines={2}
              textAlign="left">
              {description}
            </BodyText>
          ) : null}
        </View>
      </View>
      {/* The actions set the column's width; the time sits over them and
          swaps with them on hover or keyboard focus. */}
      <View
        position="relative"
        flexShrink={0}
        // Touch screens can't hover, so both show: the time over the actions.
        flexDirection="row touchable:column"
        alignItems="touchable:flex-end"
        gap="xs"
        paddingVertical="lg"
        paddingHorizontal="xl">
        <BodyText
          render="time"
          {...({ dateTime: date.toISOString() } as object)}
          position="absolute touchable:relative"
          top="xl touchable:0"
          right="3xl touchable:0"
          size="xs"
          color="subtle"
          fontVariant={["tabular-nums"]}
          pointerEvents="none"
          opacity={
            "1 group-hover/row:0 group-focus-within/row:0 touchable:1" as never
          }>
          {formatNotificationTime(date, now)}
        </BodyText>
        <View
          flexDirection="row"
          gap="xs"
          opacity={
            "0 group-hover/row:1 group-focus-within/row:1 touchable:1" as never
          }>
          <Button
            variant="ghost"
            ghostOpacity={0.9}
            size="sm"
            circular={true}
            flexGrow={0}
            tooltip={read ? "Mark unread" : "Mark as read"}
            aria-label={read ? "Mark unread" : "Mark as read"}
            onPress={onToggleRead}>
            <Button.Icon>
              {read ? <Bell animated={true} /> : <Confirm animated={true} />}
            </Button.Icon>
          </Button>
          <Button
            variant="ghost"
            ghostOpacity={0.9}
            size="sm"
            circular={true}
            flexGrow={0}
            tooltip="Dismiss"
            aria-label="Dismiss notification"
            onPress={onDismiss}>
            <Button.Icon>
              <Close />
            </Button.Icon>
          </Button>
        </View>
      </View>
    </View>
  );
};

/** A small count after a label, such as the unread count by the title. */
const Count = ({ children, ...props }: ViewProps & { children: number }) => (
  <View
    alignItems="center"
    justifyContent="center"
    paddingVertical="md"
    paddingHorizontal="xl"
    borderRadius="md"
    borderWidth={1}
    borderColor="hairline"
    backgroundColor="secondary"
    {...props}>
    <BodyText
      size="sm"
      fontWeight="bold"
      color="emphasis"
      fontVariant={["tabular-nums"]}>
      {children}
    </BodyText>
  </View>
);

/**
 * A notification center: a header with the unread count and a Mark all read
 * button, All, Unread and Mentions filters with counts, and the notifications
 * grouped under Today, Yesterday and Earlier. Each shows its type's icon, who
 * did what to what, a description and a short time, which hover or keyboard
 * focus swaps for Mark as read (or unread) and Dismiss buttons. Unread ones
 * are bolder, with a dot on the icon.
 */
export const Notifications = ({
  notifications: notificationsProp,
  defaultNotifications,
  onNotificationsChange,
  onSelect,
  title = "Notifications",
  fullScreen = false,
  onBack,
  ...props
}: NotificationsProps) => {
  const [notifications = [], setNotifications] = useControllableState<
    NotificationItem[]
  >({
    prop: notificationsProp,
    defaultProp: defaultNotifications ?? [],
    onChange: onNotificationsChange
  });
  const [filter, setFilter] = useState<NotificationFilter>("all");
  // Small screens: Mark all read is an icon button, so the header fits.
  const compact = useMedia()["max-sm"];
  // Ticks each minute, so the times and day groups stay current while open.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);

    return () => clearInterval(id);
  }, []);

  const unreadCount = notifications.filter(item => !item.read).length;
  const active = FILTERS.find(item => item.value === filter) ?? FILTERS[0]!;
  const visible = notifications.filter(active.match);

  const update = (id: string, read: boolean) =>
    setNotifications(
      notifications.map(item => (item.id === id ? { ...item, read } : item))
    );

  return (
    <View
      flexDirection="column"
      minHeight={0}
      borderRadius={fullScreen ? 0 : "container"}
      backgroundColor="elevated"
      {...props}>
      <View
        render="header"
        flexDirection="row"
        alignItems="center"
        justifyContent="space-between"
        gap="3xl"
        flexShrink={0}
        paddingHorizontal="5xl"
        paddingVertical="4xl"
        borderTopLeftRadius={fullScreen ? 0 : "container"}
        borderTopRightRadius={fullScreen ? 0 : "container"}
        borderBottomWidth={1}
        borderBottomColor="hairline"
        backgroundColor="floating">
        <View flexDirection="row" alignItems="center" gap="2xl" minWidth={0}>
          {onBack ? (
            <Button
              aria-label="Back"
              tooltip="Back"
              variant="ghost"
              size="sm"
              circular={true}
              flexGrow={0}
              onPress={onBack}>
              <Button.Icon>
                <ArrowLeft color="currentColor" />
              </Button.Icon>
            </Button>
          ) : (
            <Bell
              aria-hidden={true}
              size={24}
              color="emphasis"
              variant="filled"
            />
          )}
          <BodyText
            render="h2"
            size="md"
            color="emphasis"
            fontWeight="medium"
            numberOfLines={1}>
            {title}
          </BodyText>
          {unreadCount > 0 ? (
            <Count aria-label={`${unreadCount} unread`}>{unreadCount}</Count>
          ) : null}
        </View>
        <Button
          variant="ghost"
          ghostOpacity={0.9}
          size="sm"
          flexGrow={0}
          {...(compact && {
            "aria-label": "Mark all read",
            tooltip: "Mark all read",
            circular: true
          })}
          disabled={unreadCount === 0}
          onPress={() =>
            setNotifications(
              notifications.map(item =>
                item.read ? item : { ...item, read: true }
              )
            )
          }>
          <Button.Icon>
            <CheckAll />
          </Button.Icon>
          {!compact && <Button.Text>Mark all read</Button.Text>}
        </Button>
      </View>
      <View flexShrink={0} paddingHorizontal="5xl" paddingTop="4xl">
        <ToggleGroup
          aria-label="Filter notifications"
          size="sm"
          allowEmpty={false}
          alignSelf="flex-start"
          value={filter}
          onValueChange={value => setFilter(value as NotificationFilter)}>
          {FILTERS.map(item => (
            <ToggleGroup.Item key={item.value} value={item.value}>
              {(pressed: boolean) => (
                <View flexDirection="row" alignItems="center" gap="lg">
                  <ToggleText textSize="sm" active={pressed}>
                    {item.label}
                  </ToggleText>
                  <ToggleText
                    textSize="sm"
                    active={pressed}
                    fontWeight="400"
                    opacity={0.7}
                    fontVariant={["tabular-nums"]}>
                    {notifications.filter(item.match).length}
                  </ToggleText>
                </View>
              )}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup>
      </View>
      <ScrollView size="lg" flexShrink={1} minHeight={0}>
        <View gap="4xl" paddingHorizontal="4xl" paddingVertical="4xl">
          {visible.length === 0 ? (
            <Empty>
              <Empty.Header>
                <Empty.Media variant="icon">
                  <Bell animated={true} />
                </Empty.Media>
                <Empty.Title>You're all caught up</Empty.Title>
                <Empty.Description>{active.empty}</Empty.Description>
              </Empty.Header>
            </Empty>
          ) : (
            DAYS.map(day => {
              const items = visible.filter(
                item => getNotificationDay(new Date(item.date), now) === day
              );

              return items.length > 0 ? (
                <View key={day} render="section" gap="xl">
                  <BodyText
                    render="h3"
                    size="xs"
                    color="subtle"
                    paddingHorizontal="3xl">
                    {day}
                  </BodyText>
                  <View role="list" aria-label={day}>
                    {items.map(item => (
                      <Row
                        key={item.id}
                        notification={item}
                        now={now}
                        onToggleRead={() => update(item.id, !item.read)}
                        onDismiss={() =>
                          setNotifications(
                            notifications.filter(other => other.id !== item.id)
                          )
                        }
                        onSelect={
                          onSelect
                            ? () => {
                                if (!item.read) {
                                  update(item.id, true);
                                }
                                onSelect(item);
                              }
                            : undefined
                        }
                      />
                    ))}
                  </View>
                </View>
              ) : null;
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
};

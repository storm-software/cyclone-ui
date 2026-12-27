---
title: Notifications
description: A notification center that groups the user's notifications by day, with All, Unread, and Mentions filters, a Mark all read button, and buttons to mark each one read or unread and to dismiss it.
documentType: reference
tags: [component, notifications, inbox, activity, block]
component:
  name: notifications
  package: "@cyclone-ui/notifications"
  stories:
    - title: Blocks/Notifications
      file: components/notifications/src/Notifications.stories.tsx
---

# Notifications

`Notifications` shows the user's notifications, newest first, under `Today`, `Yesterday`, and `Earlier`. Each one has an icon for its type, a summary of who did what to what, an optional description, and a short time such as `12m`, `5h`, `Yesterday`, or `3d`. Unread notifications are bolder and have a dot on the icon.

A header shows the unread count and a Mark all read button. The All, Unread, and Mentions filters show how many notifications each one holds. When the pointer is over a notification, or keyboard focus is in it, its time changes to a Mark as read (or Mark unread) button and a Dismiss button.

Use it on a page, in a [Popover](./popover.md) from a bell button, or in a [Drawer](./drawer.md).

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add notifications
pnpm install
```

- **Files:** `Notifications.tsx` and `utils.ts`. The CLI writes them to `<path>/notifications/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Button](./button.md), [Empty](./empty.md), [Icons](../icons/index.md), [Scroll View](./scroll-view.md), [Toggle](./toggle.md), and [Toggle Group](./toggle-group.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core` and `@tamagui/use-controllable-state`.

## Import

```tsx
import { Notifications } from "@cyclone-ui/notifications";
import type { NotificationItem } from "@cyclone-ui/notifications";
```

## Usage

Pass the notifications with `defaultNotifications` and the component keeps track of which are read and which are dismissed:

```tsx
const notifications: NotificationItem[] = [
  {
    id: "1",
    type: "mention",
    actor: "Ana Reyes",
    action: "mentioned you in",
    target: "Q3 rollout plan",
    description: "Can you confirm the migration window?",
    date: "2026-11-30T09:48:00Z"
  },
  {
    id: "2",
    type: "review",
    actor: "Wei Chen",
    action: "approved",
    target: "Billing usage meter",
    date: "2026-11-28T14:00:00Z",
    read: true
  }
];

<Notifications defaultNotifications={notifications} />;
```

To save changes on your server, control the list with `notifications` and `onNotificationsChange`. The callback receives the whole new list after a notification is marked read or unread, after Mark all read, and after a dismissal. Pass `onSelect` to make each notification a button, for example to open what it is about. Pressing a notification marks it read before `onSelect` is called.

```tsx
const [notifications, setNotifications] = useState(initialNotifications);

<Notifications
  notifications={notifications}
  onNotificationsChange={next => {
    setNotifications(next);
    void saveNotifications(next);
  }}
  onSelect={notification => router.push(`/activity/${notification.id}`)}
/>;
```

### In a popover

The header and filters stay in place, and the list scrolls when you give `Notifications` a `maxHeight`. On small screens a [Popover](./popover.md) opens as a bottom sheet.

```tsx
<Popover placement="bottom-end">
  <Badge badgeContent={unread} invisible={unread === 0} color="error">
    <Popover.Trigger asChild={true}>
      <Button variant="ghost" circular={true} aria-label="Notifications">
        <Button.Icon>
          <Bell />
        </Button.Icon>
      </Button>
    </Popover.Trigger>
  </Badge>
  <Popover.Content padding={0}>
    <Notifications
      width={440}
      maxWidth="100%"
      maxHeight={520}
      notifications={notifications}
      onNotificationsChange={setNotifications}
    />
  </Popover.Content>
</Popover>
```

### Types and icons

`type` picks the icon. A notification with another `type`, or none, shows a bell. Pass `icon` to use any icon from [Icons](../icons/index.md) instead.

| `type` | Icon | Example |
| --- | --- | --- |
| `mention` | `At` | Ana Reyes mentioned you in Q3 rollout plan. Also listed under the Mentions filter. |
| `review` | `Git` | Wei Chen requested review on Billing usage meter. |
| `reply` | `ChatRound` | Marco Silva replied in Onboarding checklist. |
| `join` | `PersonAdd` | Maya Brooks joined Cedar Labs. |
| `security` | `Security` | Halcyon signed in from a new device. |

### Times

`date` takes a `Date`, an ISO string, or a timestamp. The day groups and the short times use the user's local time and refresh every minute. `utils.ts` exports the functions that compute them, `getNotificationDay` and `formatNotificationTime`, which you can use elsewhere, for example in a notification toast.

## Anatomy

| Part | Renders | Purpose |
| --- | --- | --- |
| Header | A `<header>` with an `<h2>` title, the unread count, and a Mark all read [Button](./button.md) | Shows how many notifications are unread. The button is disabled when none are. |
| Filters | A [Toggle Group](./toggle-group.md) named "Filter notifications", with one item per filter and its count | Shows All, Unread, or Mentions. |
| Day group | A `<section>` with an `<h3>` (`Today`, `Yesterday`, or `Earlier`) and a list | Groups the notifications by calendar day. Empty groups are hidden. |
| Notification | A list item with the icon, the summary and description, and a `<time>` | One notification. With `onSelect`, the icon and text are a button. |
| Actions | Two ghost icon [Buttons](./button.md) with tooltips | Mark as read (or Mark unread) and Dismiss. |
| Empty state | A bell, "You're all caught up", and a line for the filter | Shows when the filter has no notifications. |

## Accessibility

- The unread count is labeled, for example "4 unread", and each unread notification includes an image named "Unread".
- The filter items are toggle buttons (`aria-pressed`) in a group named "Filter notifications".
- The Mark as read and Dismiss buttons have accessible names, and they appear when keyboard focus moves into the notification, not only on hover.
- Touch screens have no hover, so a notification's buttons stay hidden until focus moves into it, for example after a tap when `onSelect` is set. Mark all read is always visible.

## Examples

The examples are the stories in [`Notifications.stories.tsx`](../../../components/notifications/src/Notifications.stories.tsx).

| Stories | What they show |
| --- | --- |
| `Base` | Eight notifications over three days. The play function checks the filter counts, marks a notification read, presses one (which calls `onSelect` and marks it read), dismisses one, presses Mark all read, and checks the empty Unread filter. |
| `Keyboard` | The play function moves focus into a notification and checks that the time hides and Tab reaches its Mark as read button. |
| `Empty` | No notifications: the empty state, and a disabled Mark all read button. |
| `InPopover` | A bell [Button](./button.md) with a [Badge](./badge.md) count that opens the notifications in a [Popover](./popover.md). Mark all read clears the badge. |
| `FullScreen` | `fullScreen`: edge to edge, without the rounded corners. |
| `InMobilePage` | Inside a [Mobile Page](./mobile-page.md) on a phone: the page's Back button comes before the bell, and a `MobilePage.Footer` holds Show more. The play function presses Back. |

## Props

`Notifications` accepts the `View` props, such as `width`, `maxHeight`, and the border props, and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `notifications` | `NotificationItem[]` | None | The notifications, newest first. Setting it makes the list controlled. |
| `defaultNotifications` | `NotificationItem[]` | `[]` | The initial notifications when uncontrolled. |
| `onNotificationsChange` | `(notifications: NotificationItem[]) => void` | None | Called with the new list when notifications are marked read or unread, or dismissed. |
| `onSelect` | `(notification: NotificationItem) => void` | None | Makes each notification a button. Pressing one marks it read, then calls this. |
| `title` | `string` | `"Notifications"` | The heading. |
| `fullScreen` | `boolean` | `false` | Fills the page edge to edge, without the rounded corners. |
| `onBack` | `() => void` | None | Shows a Back button before the bell. Inside a [Mobile Page](./mobile-page.md) it defaults to the page's `onBack`. |

### NotificationItem

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | A unique id. |
| `type` | `"mention" \| "review" \| "reply" \| "join" \| "security" \| string` | No | Picks the icon. `mention` also lists it under the Mentions filter. |
| `icon` | `ComponentType<IconProps>` | No | Replaces the type's icon. |
| `actor` | `string` | Yes | Who did it, in bold. |
| `action` | `string` | Yes | What they did, such as `mentioned you in`. |
| `target` | `string` | No | What they did it to, in bold. |
| `description` | `string` | No | A line under the summary, up to two lines long. |
| `date` | `Date \| string \| number` | Yes | When it happened. |
| `read` | `boolean` | No | Whether the user has read it. |

## Related

- [Toast](./toast.md) for notifications that appear for a moment, and [Message](./message.md) for toast alerts.
- [Badge](./badge.md) for an unread count on a bell button.
- [Email Client](./email-client.md) for a full inbox.
- [Mobile Page](./mobile-page.md) for a phone screen whose header the notifications become.

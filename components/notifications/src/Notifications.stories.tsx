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

import { Badge } from "@cyclone-ui/badge";
import { Button } from "@cyclone-ui/button";
import { Bell } from "@cyclone-ui/icons";
import { MobilePage } from "@cyclone-ui/mobile-page";
import { Popover } from "@cyclone-ui/popover";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import type { NotificationItem, NotificationsProps } from "./Notifications";
import { Notifications } from "./Notifications";

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);

const daysAgo = (days: number, hour = 12) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 0, 0, 0);

  return date;
};

const NOTIFICATIONS: NotificationItem[] = [
  {
    id: "1",
    type: "mention",
    actor: "Ana Reyes",
    action: "mentioned you in",
    target: "Q3 rollout plan",
    description:
      "Can you confirm the migration window before we lock the schedule with Northwind?",
    date: minutesAgo(12)
  },
  {
    id: "2",
    type: "review",
    actor: "Wei Chen",
    action: "requested review on",
    target: "Billing usage meter",
    description:
      "14 files changed across the metering service and the invoice job.",
    date: minutesAgo(48)
  },
  {
    id: "3",
    type: "reply",
    actor: "Marco Silva",
    action: "replied in",
    target: "Onboarding checklist",
    description:
      "Moved the workspace step ahead of the invite step. Looks cleaner.",
    date: minutesAgo(120)
  },
  {
    id: "4",
    type: "join",
    actor: "Maya Brooks",
    action: "joined",
    target: "Cedar Labs",
    description: "Invited by you as an editor.",
    date: minutesAgo(300)
  },
  {
    id: "5",
    type: "security",
    actor: "Halcyon",
    action: "signed in from a new device on",
    target: "macOS, Lisbon",
    description:
      "If this was not you, revoke the session and rotate your keys.",
    date: daysAgo(1, 18),
    read: true
  },
  {
    id: "6",
    type: "mention",
    actor: "Sofia Alvarez",
    action: "mentioned you in",
    target: "Retention teardown",
    description:
      "Pulled your cohort chart into the summary. Shout if that is stale.",
    date: daysAgo(1, 10),
    read: true
  },
  {
    id: "7",
    type: "reply",
    actor: "Marco Silva",
    action: "resolved your comment in",
    target: "Meridian import",
    date: daysAgo(2),
    read: true
  },
  {
    id: "8",
    type: "review",
    actor: "Ana Reyes",
    action: "approved",
    target: "Sidebar density pass",
    date: daysAgo(3),
    read: true
  }
];

const meta: Meta<NotificationsProps> = {
  title: "Blocks/Notifications",
  component: Notifications,
  tags: ["autodocs"],
  args: {
    defaultNotifications: NOTIFICATIONS,
    onNotificationsChange: fn(),
    onSelect: fn(),
    borderWidth: 1,
    borderColor: "hairline",
    borderRadius: "card"
  },
  decorators: [
    (Story, { args }) =>
      args.fullScreen ? (
        <Story />
      ) : (
        <View padding="xl" maxWidth={800} width="100%" alignSelf="center">
          <Story />
        </View>
      )
  ]
} satisfies Meta<NotificationsProps>;

export default meta;
type Story = StoryObj<NotificationsProps>;

export const Base: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const filter = (name: RegExp) => canvas.getByRole("button", { name });

    await expect(canvas.getByLabelText("4 unread")).toBeVisible();
    await expect(canvas.getAllByRole("listitem")).toHaveLength(8);

    // Unread shows the four unread; Mentions shows both mentions.
    await userEvent.click(filter(/^Unread 4$/));
    await expect(canvas.getAllByRole("listitem")).toHaveLength(4);
    await userEvent.click(filter(/^Mentions 2$/));
    await expect(canvas.getAllByRole("listitem")).toHaveLength(2);
    await userEvent.click(filter(/^All 8$/));

    // Marking one read drops the count; the button turns to Mark unread.
    const [first] = canvas.getAllByRole("listitem");
    await userEvent.click(
      within(first!).getByRole("button", { name: "Mark as read" })
    );
    await expect(canvas.getByLabelText("3 unread")).toBeVisible();
    await expect(
      within(first!).getByRole("button", { name: "Mark unread" })
    ).toBeInTheDocument();

    // Pressing a notification selects it and marks it read.
    await userEvent.click(
      canvas.getByRole("button", { name: /Wei Chen requested review/ })
    );
    await expect(args.onSelect).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "2" })
    );
    await expect(canvas.getByLabelText("2 unread")).toBeVisible();

    // Dismissing removes it.
    await userEvent.click(
      within(canvas.getAllByRole("listitem")[0]!).getByRole("button", {
        name: "Dismiss notification"
      })
    );
    await expect(canvas.getAllByRole("listitem")).toHaveLength(7);
    await expect(canvas.queryByText("Ana Reyes")).not.toBeNull();
    await expect(canvas.queryByText("Q3 rollout plan")).toBeNull();

    // Mark all read clears the count and disables itself.
    const markAll = canvas.getByRole("button", { name: "Mark all read" });
    await userEvent.click(markAll);
    await expect(canvas.queryByLabelText(/^\d+ unread$/)).toBeNull();
    await expect(markAll).toBeDisabled();
    await expect(args.onNotificationsChange).toHaveBeenLastCalledWith(
      expect.arrayContaining([expect.objectContaining({ read: true })])
    );

    // The unread filter is now empty.
    await userEvent.click(filter(/^Unread 0$/));
    await expect(canvas.getByText("You're all caught up")).toBeVisible();
  }
};

export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [first] = canvas.getAllByRole("listitem");
    const time = first!.querySelector("time")!;

    // The time swaps for the row's buttons while focus is in the row.
    await expect(getComputedStyle(time).opacity).toBe("1");
    canvas.getByRole("button", { name: /Ana Reyes mentioned you/ }).focus();
    await waitFor(async () => expect(getComputedStyle(time).opacity).toBe("0"));
    await userEvent.tab();
    await expect(
      within(first!).getByRole("button", { name: "Mark as read" })
    ).toHaveFocus();
  }
};

export const Empty: Story = {
  args: {
    defaultNotifications: []
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("You're all caught up")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Mark all read" })
    ).toBeDisabled();
  }
};

const BellMenu = (args: NotificationsProps) => {
  const [notifications, setNotifications] = useState(NOTIFICATIONS);
  const unread = notifications.filter(item => !item.read).length;

  return (
    <Popover placement="bottom-end">
      <View alignSelf="flex-end">
        <Badge
          badgeContent={unread}
          invisible={unread === 0}
          color="error"
          overlap="circular">
          <Popover.Trigger asChild={true}>
            <Button
              variant="ghost"
              circular={true}
              flexGrow={0}
              aria-label={`Notifications, ${unread} unread`}>
              <Button.Icon>
                <Bell />
              </Button.Icon>
            </Button>
          </Popover.Trigger>
        </Badge>
      </View>
      <Popover.Content padding={0}>
        <Notifications
          {...args}
          borderWidth={0}
          width={440}
          maxWidth="100%"
          maxHeight={520}
          notifications={notifications}
          onNotificationsChange={next => {
            setNotifications(next);
            args.onNotificationsChange?.(next);
          }}
        />
      </Popover.Content>
    </Popover>
  );
};

export const InPopover: Story = {
  render: args => <BellMenu {...args} />,
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", {
        name: "Notifications, 4 unread"
      })
    );
    // The popover is portalled outside the canvas.
    const markAll = await screen.findByRole("button", {
      name: "Mark all read"
    });
    await userEvent.click(markAll);
    await waitFor(async () =>
      expect(
        within(canvasElement).getByRole("button", {
          name: "Notifications, 0 unread"
        })
      ).toBeInTheDocument()
    );
  }
};

/**
 * `fullScreen`: edge to edge, without the outer border and rounded corners,
 * such as a notifications page on a phone.
 */
export const FullScreen: Story = {
  args: { fullScreen: true },
  parameters: { layout: "fullscreen" }
};

const back = fn();

/**
 * Inside a `MobilePage` its header is the page's: the page's Back button
 * comes before the bell, under the status bar in the same color.
 */
export const InMobilePage: Story = {
  args: {
    fullScreen: true,
    borderWidth: 0,
    borderRadius: 0
  },
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "mobile2" } },
  render: args => (
    <View height="100dvh">
      <MobilePage onBack={back} insets={{ top: 32, bottom: 24 }}>
        <Notifications {...args} flex={1} />
        <MobilePage.Footer>
          <Button variant="tertiary">
            <Button.Text>Show more</Button.Text>
          </Button>
        </MobilePage.Footer>
      </MobilePage>
    </View>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("heading", { name: "Notifications" })
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Back" }));
    await expect(back).toHaveBeenCalledOnce();
  }
};

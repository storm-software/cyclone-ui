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

import { Download, Share } from "@cyclone-ui/icons";
import { MobilePage } from "@cyclone-ui/mobile-page";
import { TopographicBackground } from "@cyclone-ui/topographic-background";
import type { UserPickerUser } from "@cyclone-ui/user-picker";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import type { ScheduleEvent, ScheduleProps } from "./Schedule";
import { Schedule } from "./Schedule";
import { addDays, getScheduleDays } from "./utils";

// This week's Monday, so the current time line shows.
const monday = getScheduleDays(new Date(), "week")[0]!;

const at = (day: number, time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  const date = addDays(monday, day);
  date.setHours(hours!, minutes, 0, 0);

  return date;
};

const EVENTS: ScheduleEvent[] = [
  { id: "1", title: "Standup", start: at(0, "09:00"), end: at(0, "09:30") },
  {
    id: "2",
    title: "Roadmap shaping",
    start: at(0, "11:00"),
    end: at(0, "12:30"),
    attendees: ["nadia@example.com", "Owen Park <owen@example.com>"],
    link: "https://meet.example.com/roadmap",
    notes: "Bring the top three bets for next quarter.",
    attachments: [
      {
        id: 1,
        name: "roadmap.svg",
        status: "uploaded",
        size: 18_432,
        mimeType: "image/svg+xml",
        uri: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Crect width='400' height='400' fill='%23424264'/%3E%3C/svg%3E"
      }
    ]
  },
  {
    id: "3",
    title: "1:1 with Nadia",
    start: at(1, "10:00"),
    end: at(1, "11:00")
  },
  { id: "4", title: "Vendor call", start: at(1, "10:30"), end: at(1, "11:30") },
  {
    id: "5",
    title: "Design critique",
    start: at(1, "14:00"),
    end: at(1, "16:00")
  },
  {
    id: "6",
    title: "Mobile QA handoff",
    start: at(2, "09:30"),
    end: at(2, "10:30")
  },
  {
    id: "7",
    title: "All-hands",
    start: at(2, "13:00"),
    end: at(2, "14:00"),
    theme: "discovery"
  },
  {
    id: "8",
    title: "Hiring panel",
    start: at(3, "11:00"),
    end: at(3, "12:00")
  },
  {
    id: "9",
    title: "Platform retro",
    start: at(3, "15:00"),
    end: at(3, "16:00")
  },
  {
    id: "10",
    title: "Focus block",
    start: at(4, "09:00"),
    end: at(4, "12:00")
  },
  {
    id: "11",
    title: "Customer demo",
    start: at(4, "14:00"),
    end: at(4, "15:00")
  },
  { id: "12", title: "Check-in", start: at(2, "11:00"), end: at(2, "11:15") }
];

const USERS: UserPickerUser[] = [
  { name: "Nadia Haddad", email: "nadia@example.com" },
  { name: "Owen Park", email: "owen@example.com" },
  { name: "Priya Shah", email: "priya@example.com" },
  { name: "Marcus Bell", email: "marcus@example.com" }
];

const meta: Meta<ScheduleProps> = {
  title: "Blocks/Schedule",
  component: Schedule,
  tags: ["autodocs"],
  args: {
    defaultEvents: EVENTS,
    defaultDate: monday,
    users: USERS,
    onEventsChange: fn(),
    onEventPress: fn()
  },
  decorators: [
    (Story, { args }) =>
      args.fullScreen ? (
        <Story />
      ) : (
        <View padding="xl" maxWidth={1200} width="100%" alignSelf="center">
          <Story />
        </View>
      )
  ]
} satisfies Meta<ScheduleProps>;

export default meta;
type Story = StoryObj<ScheduleProps>;

export const Base: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const title = canvas.getByRole("heading", { level: 2 });
    const week = title.textContent;

    // Overlapping events share the column side by side.
    const oneOnOne = canvas.getByRole("button", { name: /^1:1 with Nadia/ });
    const vendor = canvas.getByRole("button", { name: /^Vendor call/ });
    await expect(oneOnOne.getBoundingClientRect().right).toBeLessThanOrEqual(
      vendor.getBoundingClientRect().left
    );
    // Too short for a line of text, an event shows none but keeps its name.
    const checkIn = canvas.getByRole("button", { name: /^Check-in, 11:00/ });
    await expect(checkIn.textContent).toBe("");
    // Pressing an event opens its details drawer.
    await userEvent.click(vendor);
    await expect(args.onEventPress).toHaveBeenCalledWith(EVENTS[3]);
    await screen.findByRole("dialog", { name: "Vendor call" });
    await userEvent.keyboard("{Escape}");
    await waitFor(async () =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );

    // Pages a week on and back.
    await userEvent.click(canvas.getByRole("button", { name: "Next week" }));
    await expect(title.textContent).not.toBe(week);
    await userEvent.click(canvas.getByRole("button", { name: "Today" }));
    await expect(title.textContent).toBe(week);

    // The New appointment form adds an event on the day it starts with.
    await userEvent.click(canvas.getByRole("button", { name: "New" }));
    const dialog = await screen.findByRole("dialog");
    const name = within(dialog).getAllByRole("textbox")[0]!;
    await waitFor(async () => expect(name).toHaveFocus());
    await userEvent.type(name, "Launch review");

    // Attendees suggests people by name.
    await userEvent.type(within(dialog).getByRole("combobox"), "pri");
    await userEvent.click(
      await screen.findByRole("option", { name: /Priya Shah/ })
    );

    // A duration moves Ends from Starts (9:00 AM).
    const duration = within(dialog).getByRole("group", { name: "Duration" });
    await expect(
      within(duration).getByRole("button", { name: "1 hour" })
    ).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(
      within(duration).getByRole("button", { name: "2 hours" })
    );
    await waitFor(async () =>
      expect(
        dialog.querySelector<HTMLInputElement>('input[name="end"]')!.value
      ).toBe("11:00\u00A0AM")
    );

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Create appointment" })
    );
    await expect(
      await canvas.findByRole("button", { name: /^Launch review/ })
    ).toBeVisible();
    const added = (args.onEventsChange as ReturnType<typeof fn>).mock
      .lastCall![0] as ScheduleEvent[];
    const launch = added.find(event => event.title === "Launch review")!;
    await expect(
      new Date(launch.end).getTime() - new Date(launch.start).getTime()
    ).toBe(2 * 60 * 60 * 1000);
    await expect(launch.attendees).toEqual(["priya@example.com"]);
  }
};

// Pressing an event opens its details in a drawer, which edits and removes
// it.
export const Details: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: /^Roadmap shaping/ })
    );
    await expect(args.onEventPress).toHaveBeenCalledTimes(1);

    const drawer = await screen.findByRole("dialog", {
      name: "Roadmap shaping"
    });
    // The content fades in.
    await waitFor(async () =>
      expect(within(drawer).getByText("Nadia Haddad, Owen Park")).toBeVisible()
    );
    await expect(
      within(drawer).getByRole("link", {
        name: "https://meet.example.com/roadmap"
      })
    ).toHaveAttribute("href", "https://meet.example.com/roadmap");

    // Attachments open in the file viewer, in the drawer's place.
    await userEvent.click(
      within(drawer).getByRole("button", { name: "Open roadmap.svg" })
    );
    const viewer = await screen.findByRole("dialog", { name: /roadmap\.svg/ });
    await waitFor(async () => expect(drawer).not.toBeInTheDocument(), {
      timeout: 5000
    });
    await userEvent.click(
      within(viewer).getByRole("button", { name: "Close" })
    );
    const reopened = await screen.findByRole(
      "dialog",
      { name: "Roadmap shaping" },
      { timeout: 5000 }
    );
    await waitFor(
      async () => expect(getComputedStyle(reopened).pointerEvents).toBe("auto"),
      { timeout: 5000 }
    );

    // Edit opens the form in the drawer's place, with the event's values.
    // Saving updates the block and brings the drawer back.
    await userEvent.click(
      within(reopened).getByRole("button", { name: "Edit" })
    );
    const form = await screen.findByRole("dialog", {
      name: "Edit appointment"
    });
    const name = within(form).getAllByRole("textbox")[0]!;
    await waitFor(async () => expect(name).toHaveFocus());
    await expect(name).toHaveValue("Roadmap shaping");
    await userEvent.clear(name);
    await userEvent.type(name, "Roadmap review");
    await userEvent.click(
      within(form).getByRole("button", { name: "Save changes" })
    );
    await expect(
      await canvas.findByRole("button", { name: /^Roadmap review, 11:00/ })
    ).toBeVisible();
    const edited = await screen.findByRole("dialog", {
      name: "Roadmap review"
    });

    // Remove asks first, also in the drawer's place.
    await userEvent.click(
      within(edited).getByRole("button", { name: "Remove" })
    );
    const confirm = await screen.findByRole("dialog", {
      name: "Remove this appointment?"
    });
    await userEvent.click(
      within(confirm).getByRole("button", { name: "Remove" })
    );
    await waitFor(async () =>
      expect(
        canvas.queryByRole("button", { name: /^Roadmap review/ })
      ).not.toBeInTheDocument()
    );
    await expect(args.onEventsChange).toHaveBeenLastCalledWith(
      expect.not.arrayContaining([expect.objectContaining({ id: "2" })])
    );
  }
};

export const Day: Story = {
  args: {
    defaultView: "day"
  }
};

export const Weekends: Story = {
  args: {
    weekends: true
  }
};

// A shorter rail fits without scrolling.
export const WorkingHours: Story = {
  args: {
    startHour: 8,
    endHour: 18
  }
};

export const Empty: Story = {
  args: {
    defaultEvents: []
  }
};

// The header over a topographic map, around the grid.
export const ChromeBackground: Story = {
  args: {
    chromeBackground: <TopographicBackground variant="dark" />
  },
  play: async ({ canvasElement }) => {
    // The header is transparent over the schedule's background.
    await expect(
      getComputedStyle(canvasElement.querySelector("header")!).backgroundColor
    ).toBe("rgba(0, 0, 0, 0)");
  }
};

export const ChromeColor: Story = {
  args: {
    chromeColor: "sunken"
  }
};

const onExport = fn();
const onShare = fn();

/** Custom header actions, passed as children, before the Day/Week switch. */
export const HeaderActions: Story = {
  render: args => (
    <Schedule {...args}>
      <Schedule.HeaderAction label="Export" onPress={onExport}>
        <Download />
      </Schedule.HeaderAction>
      <Schedule.HeaderAction label="Share" onPress={onShare}>
        <Share />
      </Schedule.HeaderAction>
    </Schedule>
  ),
  play: async ({ canvasElement }) => {
    const header = within(canvasElement.querySelector("header")!);

    onExport.mockClear();
    await userEvent.click(header.getByRole("button", { name: "Export" }));
    await expect(onExport).toHaveBeenCalledTimes(1);
    await expect(header.getByRole("button", { name: "Share" })).toBeVisible();
  }
};

/**
 * `fullScreen`: edge to edge, without the outer border and rounded corners,
 * for a page that is all calendar.
 */
export const FullScreen: Story = {
  args: { fullScreen: true },
  parameters: { layout: "fullscreen" }
};

const back = fn();
const fullDate = (day: Date) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: "full" }).format(day);

/**
 * Directly inside a `MobilePage` on a phone: the header is one row that
 * starts with the page's Back button, the view starts on Day, and the week's
 * days above the grid pick the day.
 */
export const InMobilePage: Story = {
  args: { fullScreen: true },
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "mobile2" } },
  render: args => (
    <View height="100dvh">
      <MobilePage onBack={back} insets={{ top: 32, bottom: 24 }}>
        <Schedule {...args} flex={1} />
      </MobilePage>
    </View>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const day = (offset: number) =>
      canvas.getByRole("button", { name: fullDate(addDays(monday, offset)) });
    const middle = (name: string) => {
      const box = (
        canvas.getByRole("button", { name }) as unknown as {
          getBoundingClientRect: () => { top: number; height: number };
        }
      ).getBoundingClientRect();

      return Math.round(box.top + box.height / 2);
    };

    // A phone starts on Day view, with the date picked among the weekdays.
    await waitFor(async () =>
      expect(day(0)).toHaveAttribute("aria-pressed", "true")
    );
    // The header is one row.
    await expect(middle("Back")).toBe(middle("New"));

    // The weekdays pick the day.
    await userEvent.click(day(2));
    await expect(day(2)).toHaveAttribute("aria-pressed", "true");
    await expect(day(0)).toHaveAttribute("aria-pressed", "false");

    // The buttons at their ends page the week.
    await userEvent.click(canvas.getByRole("button", { name: "Next week" }));
    await expect(day(9)).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(
      canvas.getByRole("button", { name: "Previous week" })
    );

    // One button names the view and switches it.
    await userEvent.click(canvas.getByRole("button", { name: "Day view" }));
    await expect(
      canvas.getByRole("button", { name: "Week view" })
    ).toBeVisible();
    await expect(day(2)).toHaveAttribute("aria-pressed", "false");

    await userEvent.click(canvas.getByRole("button", { name: "Back" }));
    await expect(back).toHaveBeenCalledOnce();
  }
};

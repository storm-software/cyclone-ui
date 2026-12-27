---
title: Schedule
description: A large week calendar with an hour rail, Day and Week views, a New button that opens the New appointment form in a modal, and a details drawer that edits or removes an event.
documentType: reference
tags: [component, schedule, calendar, events, block]
component:
  name: schedule
  package: "@cyclone-ui/schedule"
  stories:
    - title: Blocks/Schedule
      file: components/schedule/src/Schedule.stories.tsx
---

# Schedule

`Schedule` shows a week, Monday to Friday, as a timeline with an hour rail down the left side. Each event is a block sized to its start and end times. Events that overlap sit side by side in their day's column. A line marks the current time on today's column.

The header has Previous and Next buttons, a Today button, the dates shown, a Day and Week switch, and a New button. New opens the New appointment form in a [Modal](./modal.md): a name, attendees, the date with start and end times, a duration, up to three attachments, a meeting link, and notes. Submitting the form adds the event.

Pressing an event opens its details in a [Drawer](./drawer.md). Edit opens the same form to change the event, and Remove asks in an [Alert Dialog](./alert-dialog.md) before it removes the event.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add schedule
pnpm install
```

- **Files:** `Schedule.tsx`, `ScheduleEventDrawer.tsx`, `ScheduleEventModal.tsx` and `utils.ts`. The CLI writes them to `<path>/schedule/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Alert Dialog](./alert-dialog.md), [Attachment](./attachment.md), [Body Text](./body-text.md), [Button](./button.md), [Date Picker](./date-picker.md), [Drawer](./drawer.md), [Field](./field.md), [File Picker](./file-picker.md), [File Viewer Dialog](./file-viewer-dialog.md), [Form](./form.md), [Icons](../icons/index.md), [Input](./input.md), [Mobile Page](./mobile-page.md), [Modal](./modal.md), [Scroll View](./scroll-view.md), [Tag Picker](./tag-picker.md), [Text Area](./text-area.md), [Time Picker](./time-picker.md), [Toggle](./toggle.md), and [Toggle Group](./toggle-group.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core` and `@tamagui/use-controllable-state`.

## Import

```tsx
import { Schedule } from "@cyclone-ui/schedule";
import type { ScheduleEvent } from "@cyclone-ui/schedule";
```

## Usage

Pass the events with `defaultEvents`. The component adds, edits, and removes them through its forms:

```tsx
const events: ScheduleEvent[] = [
  {
    id: "1",
    title: "Standup",
    start: "2026-06-08T09:00:00",
    end: "2026-06-08T09:30:00"
  },
  {
    id: "2",
    title: "All-hands",
    start: "2026-06-10T13:00:00",
    end: "2026-06-10T14:00:00",
    theme: "discovery"
  }
];

<Schedule defaultEvents={events} defaultDate="2026-06-08" />;
```

To save events on your server, control them with `events` and `onEventsChange`. The callback receives the whole new list after an event is added, edited, or removed. `onEventPress` is called when an event is pressed, as its details drawer opens.

```tsx
const [events, setEvents] = useState(initialEvents);

<Schedule
  events={events}
  onEventsChange={next => {
    setEvents(next);
    void saveEvents(next);
  }}
  onEventPress={event => trackEventOpened(event.id)}
/>;
```

### Views and dates

The Week view shows Monday to Friday, or Monday to Sunday with `weekends`. Pressing a day's header opens it in the Day view. In the Day view, Previous and Next skip Saturday and Sunday unless `weekends` is set. Control the date with `date` and `onDateChange`, and the view with `view` and `onViewChange`.

The rail runs from `startHour` (0) to `endHour` (24), so the whole day from 12:00 AM to 11:59 PM is there. Events outside those hours are cut to them or hidden. The schedule is at most 720px tall (set `height` or `maxHeight` to change it), and the grid scrolls under the day headers, opening at `scrollToHour` (8). On narrow screens, start in the Day view with `defaultView="day"`.

### Event colors

Each event block uses its `theme`'s `secondary` color, `brand` by default. Pass another theme, such as `discovery` or `danger`, to set an event apart.

### Chrome

`chromeColor` (`elevated` by default) colors the header. `chromeBackground` is drawn behind it, over `chromeColor`, such as a [Topographic Background](./topographic-background.md). The grid stays on `surface`. These match the props of [Email Client](./email-client.md).

```tsx
<Schedule
  defaultEvents={events}
  chromeBackground={<TopographicBackground />}
/>
```

### The New appointment form

`ScheduleEventModal` is the form on its own. Its child is the button that opens it, or control it with `open` and `onOpenChange`. `onSave` receives the `ScheduleEvent`. Name, Date, Starts, and Ends are required, and Ends must be after Starts.

Duration sets Ends from Starts: 15, 30, or 45 minutes, 1 hour, 90 minutes, 2 or 3 hours, a half day (4 hours), or a full day (8 hours). The selected duration follows Starts and Ends, and shows Custom when they match none of these. A duration that would end after midnight is disabled.

Pass an `event` to make it the Edit appointment form. The form starts with the event's values, and saving keeps its `id` and `theme`.

```tsx
<ScheduleEventModal defaultDate={selectedDay} onSave={addEvent}>
  <Button variant="primary">
    <Button.Text>New</Button.Text>
  </Button>
</ScheduleEventModal>
```

### Event details

`ScheduleEventDrawer` is the details drawer on its own: the event's name, date and times, attendees, meeting link, notes, and attachments. Attachments show as [Attachment](./attachment.md) chips that open in a [File Viewer Dialog](./file-viewer-dialog.md). Only `http` and `https` meeting links are links. Edit, Remove, and the file viewer take the drawer's place while their dialog is open, and the drawer comes back when the form is saved or the dialog is closed. `onSave` receives the edited event, and `onRemove` receives the event after the removal is confirmed.

```tsx
<ScheduleEventDrawer
  event={selected}
  open={open}
  onOpenChange={setOpen}
  onSave={updateEvent}
  onRemove={removeEvent}
/>
```

### Header actions

Add your own header buttons as children. `Schedule.HeaderAction` is a small ghost icon button with a tooltip, named by its `label`, and it takes the [Button](./button.md) props. In React Server Components, import `ScheduleHeaderAction` instead, because `Schedule.HeaderAction` is undefined on the server. Children show before the Day/Week switch.

```tsx
<Schedule defaultEvents={events}>
  <Schedule.HeaderAction label="Export" onPress={exportCalendar}>
    <Download />
  </Schedule.HeaderAction>
</Schedule>
```

`utils.ts` exports the date and layout functions the component uses: `getScheduleDays`, `stepScheduleDate`, `formatScheduleRange`, `formatScheduleMonth`, and `layoutScheduleDay`.

### On a phone

Under the `sm` breakpoint the schedule changes to fit:

- The header is one row: the month, Today, a button that names the view and switches it, and New as an icon.
- The view starts on Day, unless you set `view` or `defaultView`.
- The week's days stay above the grid in both views. In the Day view they pick the day, and the one shown is underlined. A Saturday or Sunday that is shown is among them, even without `weekends`. Previous week and Next week sit at the ends of that row.

Directly inside a [Mobile Page](./mobile-page.md), the header is the page's header: it takes the page's `floating` color and starts with the Back button and a calendar icon. Give the schedule `fullScreen` and `flex={1}`. The `InMobilePage` story shows it.

## Anatomy

| Part | Renders | Purpose |
| --- | --- | --- |
| Header | A `<header>` with Previous, Next, and Today [Buttons](./button.md), an `<h2>` with the dates, any `Schedule.HeaderAction` children, a [Toggle Group](./toggle-group.md) named "View", and the New button | Moves between weeks or days, switches the view, and opens the New appointment form. |
| Day headers | The weekday and date of each day; today's date is highlighted | In the Week view, each one is a button that opens that day. They stay in place while the grid scrolls. |
| Hour rail | The hour labels down the left side | Shows the time of each grid line. |
| Day column | A group named with the full date | Holds the day's events. |
| Event | A button with the title and the start time | One event. Pressing it opens the details drawer. |
| Current time | A line with a dot | Marks the current time on today's column. |
| New appointment form | A [Modal](./modal.md) with a [Form](./form.md) | Adds an event, or edits one as the Edit appointment form. |
| Details drawer | A [Drawer](./drawer.md) (size `sm`) with Remove and Edit buttons | Shows an event, and opens the Edit appointment form or the removal confirmation. |
| Removal confirmation | An [Alert Dialog](./alert-dialog.md) with the `danger` theme | Asks before an event is removed. |

## Accessibility

- The dates in the header are in a polite live region, so screen readers announce them after Previous, Next, or Today.
- Previous and Next are named for the view, for example "Previous week", and the day headers in the Week view are buttons named with the full date.
- On a phone the day headers are buttons in both views, pressed (`aria-pressed`) for the day shown, and the view button is named for the view it shows, such as "Day view".
- Each day column is a group named with its full date. Each event is a button named with its title and its start and end times. Enter or Space opens its details drawer.
- When the New or Edit appointment form opens, focus moves to the Name field. A field with an error shows its message after it loses focus or when the form is submitted.
- The Duration presets are a toggle group named "Duration".
- When the details drawer closes, focus returns to the event that opened it.

## Examples

The examples are the stories in [`Schedule.stories.tsx`](../../../components/schedule/src/Schedule.stories.tsx).

| Stories | What they show |
| --- | --- |
| `Base` | This week's events. The play function checks that overlapping events sit side by side, presses an event (which calls `onEventPress` and opens its drawer), moves to the next week and back with Today, and adds an event with the New appointment form, using the 2 hours duration. |
| `Details` | The same events. The play function opens an event's drawer, renames it with the Edit appointment form, and removes it after the confirmation. |
| `Day` | The Day view. |
| `Weekends` | The Week view with Saturday and Sunday. |
| `WorkingHours` | Hours 8 to 18, short enough not to scroll. |
| `Empty` | No events. |
| `ChromeBackground` | A [Topographic Background](./topographic-background.md) behind the header. |
| `ChromeColor` | The header on `sunken`. |
| `HeaderActions` | Export and Share `Schedule.HeaderAction` children. The play function presses Export. |
| `FullScreen` | `fullScreen`: edge to edge, without the outer border and rounded corners. |
| `InMobilePage` | Inside a [Mobile Page](./mobile-page.md) on a phone. The play function checks the one-row header and the Day view, picks a day, pages the week, switches the view, and presses Back. |

## Props

`Schedule` accepts the `View` props, such as `width`, `height`, and the border props, and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `events` | `ScheduleEvent[]` | None | The events. Setting it makes the schedule controlled. |
| `defaultEvents` | `ScheduleEvent[]` | `[]` | The initial events when uncontrolled. |
| `onEventsChange` | `(events: ScheduleEvent[]) => void` | None | Called with the new list when an event is added, edited, or removed. |
| `date` | `Date \| string \| number` | None | The day shown, or a day in the week shown. Setting it makes the date controlled. |
| `defaultDate` | `Date \| string \| number` | Today | The initial date when uncontrolled. |
| `onDateChange` | `(date: Date) => void` | None | Called with the new date. |
| `view` | `"day" \| "week"` | None | Setting it makes the view controlled. |
| `defaultView` | `"day" \| "week"` | `"week"`, or `"day"` on a phone | The initial view when uncontrolled. |
| `onViewChange` | `(view: "day" \| "week") => void` | None | Called with the new view. |
| `startHour` | `number` | `0` | The first hour on the rail. |
| `endHour` | `number` | `24` | The hour the day ends, after the last one on the rail. |
| `scrollToHour` | `number` | `8` | The hour the grid first scrolls to, when the rail is taller than the schedule. |
| `weekends` | `boolean` | `false` | Shows Saturday and Sunday. |
| `onEventPress` | `(event: ScheduleEvent) => void` | None | Called when an event is pressed, as its details drawer opens. |
| `locale` | `string` | The browser's | The locale for dates and times. |
| `chromeColor` | `string` | `"elevated"` | The header's color. A color token or a CSS color. Inside a [Mobile Page](./mobile-page.md) it defaults to `floating`, the page's header color. |
| `chromeBackground` | `ReactNode` | None | Drawn behind the header, over `chromeColor`. |
| `children` | `ReactNode` | None | Custom header actions, such as `Schedule.HeaderAction`s, before the Day/Week switch. |
| `fullScreen` | `boolean` | `false` | Fills the page edge to edge, without the outer border and rounded corners. |

### ScheduleEvent

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | A unique id. |
| `title` | `string` | Yes | The event's name. |
| `start` | `Date \| string \| number` | Yes | When it starts. |
| `end` | `Date \| string \| number` | Yes | When it ends. |
| `theme` | `string` | No | The block's theme, `brand` by default. |
| `attendees` | `string[]` | No | Who is invited. |
| `link` | `string` | No | Where to meet, such as a video call link. |
| `notes` | `string` | No | What to read before joining. |
| `attachments` | `ClientFileResult[]` | No | The agenda or brief. |

### ScheduleEventModal

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | None | The button that opens the form, unless `open` controls it. |
| `open` | `boolean` | None | Whether the form is open. Setting it makes the form controlled. |
| `onOpenChange` | `(open: boolean) => void` | None | Called when the form opens or closes. |
| `defaultDate` | `Date \| string \| number` | Today | The date the form starts with. |
| `event` | `ScheduleEvent` | None | The event to edit. The form starts with its values, and saving keeps its `id` and `theme`. |
| `onSave` | `(event: ScheduleEvent) => void` | Required | Called with the new event, or the edited one, when the form is saved. |

### ScheduleEventDrawer

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `event` | `ScheduleEvent` | None | The event to show. |
| `open` | `boolean` | Required | Whether the drawer is open. |
| `onOpenChange` | `(open: boolean) => void` | Required | Called when the drawer opens or closes. |
| `onSave` | `(event: ScheduleEvent) => void` | Required | Called with the edited event when the Edit appointment form is saved. |
| `onRemove` | `(event: ScheduleEvent) => void` | Required | Called with the event once its removal is confirmed. |
| `locale` | `string` | The browser's | The locale for its date and times. |

## Related

- [Calendar](./calendar.md) and [Date Picker](./date-picker.md) for choosing a date.
- [Timeline](./timeline.md) for a list of events in order.
- [Modal](./modal.md) for other forms in a dialog.
- [Drawer](./drawer.md) and [Alert Dialog](./alert-dialog.md), which show and confirm the removal of an event.

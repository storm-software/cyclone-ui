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

export type ScheduleView = "day" | "week";

/** Anything `new Date()` takes: a `Date`, an ISO string or a timestamp. */
export type ScheduleDateInput = Date | string | number;

export const startOfDay = (date: ScheduleDateInput) => {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);

  return day;
};

export const addDays = (date: ScheduleDateInput, days: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);

  return next;
};

export const isSameDay = (a: ScheduleDateInput, b: ScheduleDateInput) =>
  new Date(a).toDateString() === new Date(b).toDateString();

const isWeekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6;

/**
 * The days a view shows: the date itself, or the Monday-first week around it
 * (Monday to Friday, or to Sunday with `weekends`).
 */
export const getScheduleDays = (
  date: ScheduleDateInput,
  view: ScheduleView,
  weekends = false
) => {
  const day = startOfDay(date);
  if (view === "day") {
    return [day];
  }

  const monday = addDays(day, -((day.getDay() + 6) % 7));

  return Array.from({ length: weekends ? 7 : 5 }, (_, index) =>
    addDays(monday, index)
  );
};

/**
 * The date one page before (`-1`) or after (`1`): a week, or a day, skipping
 * Saturday and Sunday unless `weekends`.
 */
export const stepScheduleDate = (
  date: ScheduleDateInput,
  view: ScheduleView,
  direction: 1 | -1,
  weekends = false
) => {
  if (view === "week") {
    return addDays(date, 7 * direction);
  }

  let next = addDays(date, direction);
  if (weekends) {
    return next;
  }
  while (isWeekend(next)) {
    next = addDays(next, direction);
  }

  return next;
};

/** `formatRange`, or both ends where the engine (Hermes) doesn't have it. */
export const formatDateRange = (
  format: Intl.DateTimeFormat,
  start: Date,
  end: Date
) =>
  typeof format.formatRange === "function"
    ? format.formatRange(start, end)
    : `${format.format(start)} – ${format.format(end)}`;

/** The header's title for the days shown, such as `8 – 12 June 2026`. */
export const formatScheduleRange = (days: Date[], locale?: string) =>
  days.length === 1
    ? new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(days[0])
    : formatDateRange(
        new Intl.DateTimeFormat(locale, {
          day: "numeric",
          month: "long",
          year: "numeric"
        }),
        days[0]!,
        days.at(-1)!
      );

/** The month, or months, the days are in, such as `Jun 2026`. */
export const formatScheduleMonth = (days: Date[], locale?: string) => {
  const format = new Intl.DateTimeFormat(locale, {
    month: "short",
    year: "numeric"
  });
  const start = format.format(days[0]);
  const end = format.format(days.at(-1));

  return start === end ? start : `${start} – ${end}`;
};

export interface ScheduleEventLayout<TEvent> {
  event: TEvent;
  /** Where the event starts, as a fraction of the day's hours. */
  top: number;
  /** How long the event is, as a fraction of the day's hours. */
  height: number;
  /** The event's column among the events it overlaps. */
  lane: number;
  /** How many columns the events it overlaps share. */
  lanes: number;
}

/**
 * Places a day's events between `startHour` and `endHour`, cut to that range.
 * Overlapping events sit side by side: each takes the first column free when
 * it starts, and every event in an overlapping run shares that run's column
 * count.
 */
export const layoutScheduleDay = <
  TEvent extends { start: ScheduleDateInput; end: ScheduleDateInput }
>(
  events: TEvent[],
  day: ScheduleDateInput,
  startHour: number,
  endHour: number
): ScheduleEventLayout<TEvent>[] => {
  const from = new Date(day).setHours(startHour, 0, 0, 0);
  const to = new Date(day).setHours(endHour, 0, 0, 0);
  const items = events
    .map(event => ({
      event,
      start: Math.max(new Date(event.start).getTime(), from),
      end: Math.min(new Date(event.end).getTime(), to)
    }))
    .filter(item => item.end > item.start)
    .sort((a, b) => a.start - b.start || b.end - a.end);

  const placed: ScheduleEventLayout<TEvent>[] = [];
  let run: ScheduleEventLayout<TEvent>[] = [];
  let laneEnds: number[] = [];
  let runEnd = -Infinity;

  for (const item of items) {
    if (item.start >= runEnd) {
      run.forEach(layout => (layout.lanes = laneEnds.length));
      run = [];
      laneEnds = [];
    }

    let lane = laneEnds.findIndex(end => end <= item.start);
    if (lane === -1) {
      lane = laneEnds.length;
    }
    laneEnds[lane] = item.end;
    runEnd = Math.max(runEnd, item.end);

    const layout = {
      event: item.event,
      top: (item.start - from) / (to - from),
      height: (item.end - item.start) / (to - from),
      lane,
      lanes: 1
    };
    run.push(layout);
    placed.push(layout);
  }
  run.forEach(layout => (layout.lanes = laneEnds.length));

  return placed;
};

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

import {
  formatScheduleMonth,
  getScheduleDays,
  layoutScheduleDay,
  stepScheduleDate
} from "./utils";

const at = (time: string) => new Date(`2026-06-10T${time}:00`);
const event = (id: string, start: string, end: string) => ({
  id,
  start: at(start),
  end: at(end)
});

describe("getScheduleDays", () => {
  it("shows Monday to Friday around a date", () => {
    const days = getScheduleDays(at("12:00"), "week");
    expect(days.map(day => day.getDate())).toEqual([8, 9, 10, 11, 12]);
    expect(getScheduleDays(at("12:00"), "week", true)).toHaveLength(7);
    // Sunday belongs to the week that started the Monday before.
    expect(getScheduleDays("2026-06-14T09:00:00", "week")[0]!.getDate()).toBe(
      8
    );
  });
});

describe("formatScheduleMonth", () => {
  it("names the month, or both months of a week across two", () => {
    expect(
      formatScheduleMonth(getScheduleDays(at("12:00"), "week"), "en-US")
    ).toBe("Jun 2026");
    expect(
      formatScheduleMonth(
        getScheduleDays("2026-06-30T09:00:00", "week"),
        "en-US"
      )
    ).toBe("Jun 2026 – Jul 2026");
  });
});

describe("stepScheduleDate", () => {
  it("skips the weekend a day at a time", () => {
    const friday = new Date("2026-06-12T09:00:00");
    expect(stepScheduleDate(friday, "day", 1).getDate()).toBe(15);
    expect(stepScheduleDate(friday, "day", 1, true).getDate()).toBe(13);
    expect(stepScheduleDate(friday, "week", -1).getDate()).toBe(5);
  });
});

describe("layoutScheduleDay", () => {
  it("places events as fractions of the hours", () => {
    const [standup] = layoutScheduleDay(
      [event("standup", "09:00", "09:30")],
      at("00:00"),
      8,
      18
    );
    expect(standup).toMatchObject({
      top: 0.1,
      height: 0.05,
      lane: 0,
      lanes: 1
    });
  });

  it("puts overlapping events side by side", () => {
    const layouts = layoutScheduleDay(
      [
        event("one-on-one", "10:00", "11:00"),
        event("vendor", "10:30", "11:30"),
        event("pairing", "11:00", "11:15"),
        event("lunch", "11:30", "12:30")
      ],
      at("00:00"),
      8,
      18
    );
    const byId = Object.fromEntries(
      layouts.map(layout => [layout.event.id, layout])
    );
    expect(byId["one-on-one"]).toMatchObject({ lane: 0, lanes: 2 });
    expect(byId.vendor).toMatchObject({ lane: 1, lanes: 2 });
    // Starts as the first one ends: its column, still in the same run.
    expect(byId.pairing).toMatchObject({ lane: 0, lanes: 2 });
    // Starts as the run ends, so it gets the whole column.
    expect(byId.lunch).toMatchObject({ lane: 0, lanes: 1 });
  });

  it("cuts events to the hours and drops the ones outside", () => {
    const layouts = layoutScheduleDay(
      [event("early", "06:00", "09:00"), event("night", "19:00", "20:00")],
      at("00:00"),
      8,
      18
    );
    expect(layouts).toHaveLength(1);
    expect(layouts[0]).toMatchObject({ top: 0, height: 0.1 });
  });
});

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

const MINUTE = 60_000;

/**
 * A 24-hour time, such as `09:04`, with the date in front (`Dec 6, 09:04`)
 * when it isn't on `now`'s day.
 */
export const formatIncidentTime = (date: Date, now = new Date()) => {
  const time = date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });

  return date.toDateString() === now.toDateString()
    ? time
    : `${date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric"
      })}, ${time}`;
};

/** A short duration: `<1m`, `37m`, `1h 04m` or `2d 3h`. */
export const formatIncidentDuration = (ms: number) => {
  const minutes = Math.floor(Math.max(ms, 0) / MINUTE);
  if (minutes < 1) return "<1m";
  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);

  return hours < 24
    ? `${hours}h ${String(minutes % 60).padStart(2, "0")}m`
    : `${Math.floor(hours / 24)}d ${hours % 24}h`;
};

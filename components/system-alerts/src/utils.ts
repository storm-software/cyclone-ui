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

/** A short duration: `<1m`, `37m`, `1h 04m` or `2d 3h`. */
export const formatAlertDuration = (ms: number) => {
  const minutes = Math.floor(Math.max(ms, 0) / MINUTE);
  if (minutes < 1) return "<1m";
  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);

  return hours < 24
    ? `${hours}h ${String(minutes % 60).padStart(2, "0")}m`
    : `${Math.floor(hours / 24)}d ${hours % 24}h`;
};

/**
 * A 24-hour time, such as `14:02`, with the date in front (`Dec 6, 14:02`)
 * when it isn't on `now`'s day.
 */
export const formatAlertTime = (date: Date, now = new Date()) => {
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

/**
 * Whether a sample crosses the threshold: above it by default, or below it
 * for rules such as a cache hit ratio under 90%.
 */
export const isAlertBreach = (
  value: number,
  threshold: number | undefined,
  direction: "above" | "below" = "above"
) =>
  threshold !== undefined &&
  (direction === "above" ? value > threshold : value < threshold);

/** Whether `text` is in the alert's title, service or condition, ignoring case. */
export const matchesAlertQuery = (
  alert: { title: string; service: string; condition?: string },
  text: string
) => {
  const query = text.trim().toLowerCase();

  return (
    !query ||
    [alert.title, alert.service, alert.condition].some(field =>
      field?.toLowerCase().includes(query)
    )
  );
};

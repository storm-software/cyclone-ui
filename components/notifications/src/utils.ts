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

export type NotificationDay = "Today" | "Yesterday" | "Earlier";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** Whole calendar days from `date` to `now`, in local time. */
const daysAgo = (date: Date, now: Date) =>
  Math.round((startOfDay(now) - startOfDay(date)) / (24 * HOUR));

/** The group a notification sits under: `Today`, `Yesterday` or `Earlier`. */
export const getNotificationDay = (
  date: Date,
  now = new Date()
): NotificationDay => {
  const days = daysAgo(date, now);

  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : "Earlier";
};

/**
 * A short time for a notification: `now`, `12m` and `5h` today, `Yesterday`,
 * `3d` within a week, and a date (`Nov 2`) before that.
 */
export const formatNotificationTime = (date: Date, now = new Date()) => {
  const days = daysAgo(date, now);
  if (days <= 0) {
    const elapsed = Math.max(now.getTime() - date.getTime(), 0);

    return elapsed < MINUTE
      ? "now"
      : elapsed < HOUR
        ? `${Math.floor(elapsed / MINUTE)}m`
        : `${Math.floor(elapsed / HOUR)}h`;
  }

  return days === 1
    ? "Yesterday"
    : days < 7
      ? `${days}d`
      : date.toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          ...(date.getFullYear() !== now.getFullYear() && {
            year: "numeric"
          })
        });
};

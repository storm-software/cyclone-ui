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

/** Formats a date as its month and year, such as `Jan 2020`. */
export const formatMonthYear = (date: Date) =>
  date.toLocaleDateString("en-US", { month: "short", year: "numeric" });

const plural = (count: number, unit: string) =>
  `${count} ${unit}${count === 1 ? "" : "s"}`;

/**
 * The whole months from `start` to `end`, such as `4 yrs 11 mos`; at least
 * `1 mo`.
 */
export const formatTenure = (start: Date, end: Date) => {
  const months = Math.max(
    1,
    (end.getFullYear() - start.getFullYear()) * 12 +
      end.getMonth() -
      start.getMonth()
  );
  const years = Math.floor(months / 12);
  const rest = months % 12;

  return [years && plural(years, "yr"), rest && plural(rest, "mo")]
    .filter(Boolean)
    .join(" ");
};

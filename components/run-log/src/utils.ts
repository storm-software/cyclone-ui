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

// Whole tenths of a second, so 59.96s rounds to 1:00.0, not 0:60.0.
const toTenths = (ms: number) => Math.max(0, Math.round(ms / 100));

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * A duration in seconds with one decimal under a minute (`9.8s`), and in
 * minutes and whole seconds from then on (`2m 05s`).
 */
export const formatRunDuration = (ms: number) => {
  const tenths = toTenths(ms);

  return tenths < 600
    ? `${(tenths / 10).toFixed(1)}s`
    : `${Math.floor(tenths / 600)}m ${pad(Math.floor((tenths % 600) / 10))}s`;
};

/** A time since the run started, as a stopwatch reads it: `0:05.2`. */
export const formatRunTime = (ms: number) => {
  const tenths = toTenths(ms);

  return `${Math.floor(tenths / 600)}:${pad(Math.floor((tenths % 600) / 10))}.${tenths % 10}`;
};

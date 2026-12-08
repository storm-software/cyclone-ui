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

import type { HeartbeatStatus } from "@cyclone-ui/heartbeat-chart";

/** The system's overall health, from each service's latest tick. */
export type SystemStatusLevel =
  "operational" | "degraded" | "partial-outage" | "major-outage" | "unknown";

interface Tick {
  status: HeartbeatStatus;
  uptime?: number;
}

/**
 * The average uptime of the ticks with data, as a percentage. A tick without
 * `uptime` counts as 100%, or 0% when it is `down`. `undefined` when no tick
 * has data.
 */
export const getUptime = (ticks: readonly Tick[]) => {
  const measured = ticks.filter(tick => tick.status !== "none");
  if (measured.length === 0) return undefined;

  return (
    measured.reduce(
      (sum, tick) => sum + (tick.uptime ?? (tick.status === "down" ? 0 : 100)),
      0
    ) / measured.length
  );
};

/**
 * An uptime such as `99.94%`, cut (not rounded) to `digits` decimals, so a
 * service that was ever down never reads `100%`.
 */
export const formatUptime = (value: number, digits = 2) => {
  const scale = 10 ** digits;

  return `${(Math.floor(value * scale) / scale).toLocaleString(undefined, {
    maximumFractionDigits: digits
  })}%`;
};

/**
 * `major-outage` when every service is down, `partial-outage` when some are,
 * `degraded` when any is degraded, `unknown` when none has data, and
 * `operational` otherwise.
 */
export const getSystemStatusLevel = (
  latest: readonly HeartbeatStatus[]
): SystemStatusLevel => {
  const down = latest.filter(status => status === "down").length;

  return latest.every(status => status === "none")
    ? "unknown"
    : down > 0 && down === latest.length
      ? "major-outage"
      : down > 0
        ? "partial-outage"
        : latest.includes("degraded")
          ? "degraded"
          : "operational";
};

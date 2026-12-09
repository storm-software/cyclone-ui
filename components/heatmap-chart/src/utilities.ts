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

// Pure date, grid and layout math for the heatmap. All dates are UTC
// midnights, so a daylight saving change never adds or drops a day.

export const DAY_MS = 86_400_000;
export const DAYS_PER_WEEK = 7;
const TRAILING_YEAR_DAYS = 365; // default range: the trailing year, like GitHub

/** Levels a single-color series is split into, by opacity. */
export const SINGLE_COLOR_LEVELS = 4;

const MIN_CELL_SIZE = 4; // cells never fit smaller than this
const FALLBACK_CELL_SIZE = 12; // used before the container has a size
export const DAY_LABEL_WIDTH = 32;
export const MONTH_LABEL_HEIGHT = 22;
export const EDGE_PADDING = 2; // keeps the outer cells' hover ring inside the plot
const MIN_MONTH_LABEL_COLUMNS = 3; // a month label is dropped when the next is closer

/** One day of data. `date` is an ISO calendar date (`YYYY-MM-DD`). */
export interface HeatmapDatum {
  date: string;
  value: number;
}

/**
 * The calendar window: a year (`2025`), a month (`"2025-03"`) or an
 * inclusive pair of ISO dates. Omitted, it is the 365 days that end on the
 * latest date in the data (or today, with no data).
 */
export type HeatmapRange = number | string | [string, string];

export type HeatmapWeekStart = "sunday" | "monday";

/**
 * How values map to levels when no `thresholds` are given. `quantile` spreads
 * the non-zero days evenly across the levels (like GitHub), so a few huge days
 * don't wash out the rest; `linear` splits the min to max span evenly.
 */
export type HeatmapScale = "quantile" | "linear";

export interface HeatmapRangeBounds {
  start: number; // inclusive UTC midnight
  end: number; // inclusive UTC midnight
}

export interface HeatmapGridCell {
  date: string; // ISO calendar date
  value: number; // 0 for days missing from the data
  level: number; // 0 = empty, 1..levels = ramp intensity
  column: number; // week column, 0-based from the range start
  row: number; // weekday row, 0-based from the week start
}

export interface HeatmapGrid {
  cells: HeatmapGridCell[];
  weeks: number; // number of week columns
  levels: number; // number of non-empty levels
  monthTicks: { column: number; month: number }[]; // month labels, thinned so they never overlap
  range: HeatmapRangeBounds;
}

export function parseIsoDate(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return Number.NaN;
  return Date.UTC(year, month - 1, day);
}

export const toIsoDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function resolveRange(
  range: HeatmapRange | undefined,
  data: HeatmapDatum[]
): HeatmapRangeBounds {
  if (typeof range === "number") {
    return { start: Date.UTC(range, 0, 1), end: Date.UTC(range, 11, 31) };
  }
  if (typeof range === "string") {
    const [year, month] = range.split("-").map(Number);
    if (year && month) {
      return {
        start: Date.UTC(year, month - 1, 1),
        end: Date.UTC(year, month, 0)
      };
    }
    if (year) {
      return { start: Date.UTC(year, 0, 1), end: Date.UTC(year, 11, 31) };
    }
  }
  if (Array.isArray(range)) {
    const start = parseIsoDate(range[0]);
    const end = parseIsoDate(range[1]);
    if (!Number.isNaN(start) && !Number.isNaN(end) && start <= end) {
      return { start, end };
    }
  }

  let latest = Number.NEGATIVE_INFINITY;
  for (const datum of data) {
    const ms = parseIsoDate(datum.date);
    if (ms > latest) latest = ms;
  }
  const now = new Date();
  const end = Number.isFinite(latest)
    ? latest
    : Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());

  return { start: end - (TRAILING_YEAR_DAYS - 1) * DAY_MS, end };
}

/** Ascending level boundaries that split the non-zero values into `levels`. */
export function computeThresholds(
  values: number[],
  levels: number,
  scale: HeatmapScale
): number[] {
  const cuts = levels - 1;
  if (cuts <= 0) return [];
  const nonZero = values.filter(value => value > 0).sort((a, b) => a - b);
  if (nonZero.length === 0) {
    return Array.from({ length: cuts }, (_, index) => index + 1);
  }

  const min = nonZero[0]!;
  const max = nonZero.at(-1)!;
  if (scale === "linear") {
    if (max === min) return Array.from({ length: cuts }, () => max + 1);
    return Array.from(
      { length: cuts },
      (_, index) => min + ((max - min) * (index + 1)) / levels
    );
  }

  return Array.from({ length: cuts }, (_, index) => {
    const position = ((index + 1) / levels) * (nonZero.length - 1);
    const lower = Math.floor(position);
    const upper = Math.min(nonZero.length - 1, lower + 1);

    return (
      nonZero[lower]! +
      (nonZero[upper]! - nonZero[lower]!) * (position - lower)
    );
  });
}

export function levelOf(value: number, thresholds: number[]): number {
  if (value <= 0) return 0;
  return 1 + thresholds.filter(threshold => value >= threshold).length;
}

/**
 * Every day in the range, in order, with its value, level and place in the
 * grid. Values on the same date are summed; days outside the range are
 * dropped.
 */
export function buildGrid(
  data: HeatmapDatum[],
  range: HeatmapRangeBounds,
  weekStart: HeatmapWeekStart,
  levels: number,
  scale: HeatmapScale,
  thresholds?: number[]
): HeatmapGrid {
  const valueByDate = new Map<string, number>();
  for (const datum of data) {
    const ms = parseIsoDate(datum.date);
    if (Number.isNaN(ms) || ms < range.start || ms > range.end) continue;
    const date = toIsoDate(ms);
    valueByDate.set(date, (valueByDate.get(date) ?? 0) + datum.value);
  }

  const cuts = thresholds?.length
    ? [...thresholds].sort((a, b) => a - b)
    : computeThresholds([...valueByDate.values()], levels, scale);

  const firstDay = weekStart === "monday" ? 1 : 0;
  const startOffset =
    (new Date(range.start).getUTCDay() - firstDay + DAYS_PER_WEEK) %
    DAYS_PER_WEEK;
  const days = Math.round((range.end - range.start) / DAY_MS) + 1;

  const cells: HeatmapGridCell[] = [];
  const monthStarts: HeatmapGrid["monthTicks"] = [];
  for (let index = 0; index < days; index++) {
    const day = new Date(range.start + index * DAY_MS);
    const date = toIsoDate(day.getTime());
    const value = valueByDate.get(date) ?? 0;
    const column = Math.floor((index + startOffset) / DAYS_PER_WEEK);
    cells.push({
      date,
      value,
      level: levelOf(value, cuts),
      column,
      row: (index + startOffset) % DAYS_PER_WEEK
    });
    // The first day names its month too, so a window that opens mid-month
    // still starts with a label, like GitHub.
    if (index === 0 || day.getUTCDate() === 1) {
      monthStarts.push({ column, month: day.getUTCMonth() });
    }
  }

  return {
    cells,
    weeks: Math.ceil((days + startOffset) / DAYS_PER_WEEK),
    levels: cuts.length + 1,
    // Two labels a few columns apart would overlap: keep the later one.
    monthTicks: monthStarts.filter(
      (tick, index) =>
        index === monthStarts.length - 1 ||
        monthStarts[index + 1]!.column - tick.column >= MIN_MONTH_LABEL_COLUMNS
    ),
    range
  };
}

/**
 * The CSS color of a non-empty level. Several colors form the ramp, lightest
 * first; a single color is ramped by opacity.
 */
export function getLevelColor(
  dataKey: string,
  level: number,
  levels: number,
  colorsCount: number
): string {
  if (colorsCount <= 1) {
    const percent = Math.round((level / levels) * 100);

    return percent >= 100
      ? `var(--color-${dataKey}-0)`
      : `color-mix(in oklab, var(--color-${dataKey}-0) ${percent}%, transparent)`;
  }
  const index =
    levels <= 1
      ? colorsCount - 1
      : Math.round(((level - 1) / (levels - 1)) * (colorsCount - 1));

  return `var(--color-${dataKey}-${Math.max(0, Math.min(colorsCount - 1, index))})`;
}

export interface HeatmapLayout {
  cellSize: number; // pixels per week column and weekday row
  gridTop: number; // y of the first row's top edge
  xDomain: [number, number]; // week columns across the plot, in cells
  yDomain: [number, number]; // weekday rows down the plot, in cells
}

/**
 * Sizes square cells to the plot (fit the width, capped by the height) and
 * returns axis domains measured in cells, so Recharts' linear scales place
 * every cell. The seven rows are centered vertically.
 */
export function computeLayout(
  chartWidth: number,
  chartHeight: number,
  weeks: number,
  fixedCellSize: number | undefined,
  hasDayLabels: boolean,
  hasMonthLabels: boolean
): HeatmapLayout {
  const plotWidth = Math.max(
    0,
    chartWidth - 2 * EDGE_PADDING - (hasDayLabels ? DAY_LABEL_WIDTH : 0)
  );
  const plotHeight = Math.max(
    0,
    chartHeight - 2 * EDGE_PADDING - (hasMonthLabels ? MONTH_LABEL_HEIGHT : 0)
  );

  let cellSize = fixedCellSize ?? FALLBACK_CELL_SIZE;
  if (fixedCellSize === undefined && plotWidth > 0 && weeks > 0) {
    const fitHeight =
      plotHeight > 0
        ? Math.floor(plotHeight / DAYS_PER_WEEK)
        : Number.POSITIVE_INFINITY;
    cellSize = Math.max(
      MIN_CELL_SIZE,
      Math.min(Math.floor(plotWidth / weeks), fitHeight)
    );
  }

  // Whole pixels keep the cells crisp.
  const rowOffset =
    Math.floor(Math.max(0, plotHeight - cellSize * DAYS_PER_WEEK) / 2) /
    cellSize;

  return {
    cellSize,
    gridTop:
      EDGE_PADDING +
      (hasMonthLabels ? MONTH_LABEL_HEIGHT : 0) +
      rowOffset * cellSize,
    xDomain: [-0.5, (plotWidth > 0 ? plotWidth / cellSize : weeks) - 0.5],
    yDomain: [
      -0.5 - rowOffset,
      (plotHeight > 0 ? plotHeight / cellSize : DAYS_PER_WEEK) - 0.5 - rowOffset
    ]
  };
}

/** The day index a key moves focus to: rows are weekdays, columns weeks. */
export function getKeyTarget(
  key: string,
  index: number,
  count: number
): number | null {
  const target = {
    ArrowUp: index - 1,
    ArrowDown: index + 1,
    ArrowLeft: index - DAYS_PER_WEEK,
    ArrowRight: index + DAYS_PER_WEEK,
    Home: 0,
    End: count - 1
  }[key];

  return target === undefined ? null : Math.max(0, Math.min(count - 1, target));
}

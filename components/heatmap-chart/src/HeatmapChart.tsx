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

"use client";

import { BodyText } from "@cyclone-ui/body-text";
import type {
  ChartConfig,
  ChartContainerProps,
  TooltipRoundness,
  TooltipVariant
} from "@cyclone-ui/chart";
import {
  ChartContainer,
  ChartTooltip,
  getColorsCount,
  LoadingIndicator
} from "@cyclone-ui/chart";
import { useNonce } from "@cyclone-ui/helpers/nonce";
import { getTokens, getVariable, View } from "@tamagui/core";
import { motion, useReducedMotion } from "motion/react";
import type {
  ComponentProps,
  CSSProperties,
  FC,
  KeyboardEvent,
  MouseEvent,
  ReactNode
} from "react";
import {
  Children,
  createContext,
  isValidElement,
  memo,
  use,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore
} from "react";
import type {
  ScatterShapeProps,
  XAxisTickContentProps,
  YAxisTickContentProps
} from "recharts";
import {
  Scatter,
  ScatterChart,
  useChartHeight,
  useChartWidth,
  XAxis,
  YAxis
} from "recharts";
import type {
  HeatmapDatum,
  HeatmapGrid,
  HeatmapGridCell,
  HeatmapLayout,
  HeatmapRange,
  HeatmapScale,
  HeatmapWeekStart
} from "./utilities";
import {
  buildGrid,
  computeLayout,
  DAY_LABEL_WIDTH,
  DAY_MS,
  DAYS_PER_WEEK,
  EDGE_PADDING,
  getKeyTarget,
  getLevelColor,
  MONTH_LABEL_HEIGHT,
  parseIsoDate,
  resolveRange,
  SINGLE_COLOR_LEVELS
} from "./utilities";

export type {
  HeatmapDatum,
  HeatmapRange,
  HeatmapScale,
  HeatmapWeekStart
} from "./utilities";

const INTRO_COLUMN_STAGGER = 14; // milliseconds between one week column and the next
const INTRO_CELL_GROW = 320; // milliseconds for one cell to scale up and fade in
const INTRO_HIDDEN = { opacity: 0, scale: 0.4 }; // a cell opens from a dot
const INTRO_SHOWN = { opacity: 1, scale: 1 };
const LOADING_ANIMATION_DURATION = 2000; // shimmer loop, in milliseconds
const LOADING_CELL_FLOOR = 0.07; // skeleton fill outside the sweep
const LOADING_CELL_PEAK = 0.22; // skeleton fill inside the sweep
const LOADING_SHIMMER_BAND = 0.22; // sweep half-width, as a fraction of the width

const CELL_DIM_OPACITY = 0.55; // cells outside the selection: soft, so the ramp still reads
const HOVER_RING_WIDTH = 1;
const SELECTED_RING_WIDTH = 1.5;
const LABEL_MARGIN = 8; // gap between the month labels' baseline and the grid
const LEGEND_HEIGHT = 15;
// The default aspect ratio fits the grid exactly at this chart width.
const REFERENCE_WIDTH = 640;

// Module-level so the margin keeps its identity: a new object makes Recharts
// recompute the layout and re-render every cell.
const CHART_MARGIN = {
  top: EDGE_PADDING,
  right: EDGE_PADDING,
  bottom: EDGE_PADDING,
  left: EDGE_PADDING
};

const EMPTY_FILL = "color-mix(in oklab, var(--ink) 8%, transparent)";

const HEATMAP_STYLES = `
.cyclone-heatmap-cell { fill: ${EMPTY_FILL}; stroke: transparent; transition: fill-opacity 200ms ease, stroke 200ms ease; }
.cyclone-heatmap-cell:hover { stroke: color-mix(in oklab, var(--ink) 60%, transparent); }
.cyclone-heatmap-cell[data-selected] { stroke: color-mix(in oklab, var(--ink) 90%, transparent); }
.cyclone-heatmap-cell[role="button"] { cursor: pointer; outline: none; }
.cyclone-heatmap-cell[role="button"]:focus-visible { stroke: var(--primary-active); stroke-width: 2px; }
`;

// `background`, not `backgroundColor`: Tamagui would parse the color-mix()
// words as tokens.
const FROSTED_GLASS_STYLE: CSSProperties = {
  background: "color-mix(in oklab, var(--elevated) 70%, transparent)",
  backdropFilter: "blur(4px)"
};

const DEFAULT_DAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];
const DEFAULT_MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec"
];

const DAY_TICKS = Array.from({ length: DAYS_PER_WEEK }, (_, row) => row);

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC"
});

/** Formats an ISO date as "Mar 3, 2026", read as a calendar date (UTC). */
const formatDate = (date: string) => {
  const ms = parseIsoDate(date);

  return Number.isNaN(ms) ? date : DATE_FORMAT.format(ms);
};

const formatValue = (value: number) => value.toLocaleString();

export type HeatmapAnimationType = "none" | "default";

/**
 * `variable` follows the hovered cell; `fixed` pins the tooltip to the top of
 * the chart and tracks only the cell's x position.
 */
export type HeatmapTooltipPosition = "fixed" | "variable";

export interface HeatmapSelection {
  date: string;
  value: number;
}

export type HeatmapChartProps = Omit<
  ChartContainerProps,
  "config" | "children" | "footer" | "animation"
> & {
  /**
   * One entry per day that has a value. Days missing from it are empty. Keep
   * the array stable between renders (module level, state or `useMemo`): a
   * new array remounts every cell, which drops keyboard focus.
   */
  data: HeatmapDatum[];
  /** The label and color ramp of the series that `<HeatmapChart.Cell dataKey>` names. */
  config: ChartConfig;
  /** The composed parts: `Cell`, `MonthLabel`, `DayLabel`, `Tooltip` and `Legend`. */
  children: ReactNode;
  /** Escape hatch for the raw Recharts `ScatterChart` that draws the grid. */
  chartProps?: Omit<
    ComponentProps<typeof ScatterChart>,
    "data" | "children" | "margin"
  >;
  /** The calendar window. Defaults to the 365 days ending on the latest date in `data`. */
  range?: HeatmapRange;
  /** The day in each column's top row. */
  weekStart?: HeatmapWeekStart;
  /** A fixed cell size in pixels. Omitted, square cells fit the width, capped by the height. */
  cellSize?: number;
  /** How values map to levels when there are no `thresholds`. */
  scale?: HeatmapScale;
  /** Ascending level boundaries: `n` thresholds make `n + 1` levels. */
  thresholds?: number[];
  /** The date selected on the first render. */
  defaultSelectedDate?: string | null;
  /** Called with the selected day, or `null` when it is cleared. Needs `<HeatmapChart.Cell isClickable>`. */
  onSelectionChange?: (selection: HeatmapSelection | null) => void;
  /** Shows the animated loading skeleton. */
  isLoading?: boolean;
  /** Master switch for the intro sweep; `false` renders the cells at once. */
  animation?: boolean;
  /** `default` reveals the cells column by column. The OS "reduce motion" setting turns it off. */
  animationType?: HeatmapAnimationType;
};

export interface HeatmapCellProps {
  /** The config key whose colors form the ramp: the first is the lightest level. A single color is ramped by opacity. */
  dataKey: string;
  /** Corner radius of each cell, in pixels. */
  radius?: number;
  /** Space between cells, in pixels. */
  gap?: number;
  /** Lets a click, `Enter` or `Space` select a day; the arrow keys, `Home` and `End` move between days. */
  isClickable?: boolean;
}

/** Configures the cells. Renders nothing itself; the chart reads its props. */
const Cell: FC<HeatmapCellProps> = () => null;

export interface HeatmapMonthLabelProps {
  /** Twelve month names, January first. */
  labels?: string[];
}

/** Shows the month names above the grid. Renders nothing itself. */
const MonthLabel: FC<HeatmapMonthLabelProps> = () => null;

export interface HeatmapDayLabelProps {
  /** Seven day names, Sunday first whatever the `weekStart`. An empty string hides that row's label. */
  labels?: string[];
}

/** Shows the weekday names beside the grid. Renders nothing itself. */
const DayLabel: FC<HeatmapDayLabelProps> = () => null;

export interface HeatmapLegendProps {
  /** The side of the chart the ramp sits on. */
  align?: "left" | "right";
  /** The text before the ramp. */
  lessLabel?: string;
  /** The text after the ramp. */
  moreLabel?: string;
}

/** Shows the "Less → More" ramp under the grid. Renders nothing itself. */
const Legend: FC<HeatmapLegendProps> = () => null;

interface CellSlot {
  dataKey: string;
  radius: number;
  gap: number;
  isClickable: boolean;
}

function collectSlots(children: ReactNode) {
  let cell: HeatmapCellProps = { dataKey: "" };
  let monthLabels: string[] | undefined;
  let dayLabels: string[] | undefined;
  let legend: HeatmapLegendProps | undefined;

  Children.forEach(children, child => {
    if (!isValidElement(child)) return;
    if (child.type === Cell) {
      cell = child.props as HeatmapCellProps;
    } else if (child.type === MonthLabel) {
      monthLabels =
        (child.props as HeatmapMonthLabelProps).labels ?? DEFAULT_MONTH_LABELS;
    } else if (child.type === DayLabel) {
      dayLabels =
        (child.props as HeatmapDayLabelProps).labels ?? DEFAULT_DAY_LABELS;
    } else if (child.type === Legend) {
      legend = child.props as HeatmapLegendProps;
    }
  });

  return { cell, monthLabels, dayLabels, legend };
}

/**
 * Selection and keyboard state, kept outside React state on purpose. Recharts
 * re-renders every scatter symbol when `<Scatter>` gets new props, so a
 * selection in React state would rebuild all ~365 cells on each click. Each
 * cell subscribes to its own status instead.
 */
interface HeatmapStore {
  getSelected: () => string | null;
  subscribe: (listener: () => void) => () => void;
  toggle: (date: string, value: number) => void;
  setOnSelectionChange: (
    callback: HeatmapChartProps["onSelectionChange"]
  ) => void;
  /** The day that last had keyboard focus: the grid's single Tab stop. */
  getTabStop: () => string | null;
  setTabStop: (date: string | null) => void;
}

function createHeatmapStore(initialSelected: string | null): HeatmapStore {
  let selected = initialSelected;
  let tabStop: string | null = null;
  let onSelectionChange: HeatmapChartProps["onSelectionChange"];
  const listeners = new Set<() => void>();
  const notify = () => {
    for (const listener of listeners) listener();
  };

  return {
    getSelected: () => selected,
    subscribe: listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    toggle: (date, value) => {
      selected = selected === date ? null : date;
      notify();
      onSelectionChange?.(selected === null ? null : { date, value });
    },
    getTabStop: () => tabStop,
    setTabStop: date => {
      if (tabStop === date) return;
      tabStop = date;
      notify();
    },
    setOnSelectionChange: callback => {
      onSelectionChange = callback;
    }
  };
}

type CellStatus = "idle" | "selected" | "dimmed";

/** The cell's look relative to the selection; re-renders only when it changes. */
function useCellStatus(store: HeatmapStore, date: string): CellStatus {
  const getStatus = (): CellStatus => {
    const selected = store.getSelected();
    if (selected === null) return "idle";
    return selected === date ? "selected" : "dimmed";
  };

  return useSyncExternalStore(store.subscribe, getStatus, getStatus);
}

/**
 * Whether the cell is the grid's single Tab stop: the day that last had
 * focus, else the selected day, else the latest day. A stored day with no
 * cell is skipped, so the grid always stays reachable by keyboard.
 */
function useIsTabStop(
  store: HeatmapStore,
  date: string,
  isLast: boolean,
  hasDate: (date: string) => boolean
): boolean {
  const getIsTabStop = () => {
    const tabStop = store.getTabStop();
    const selected = store.getSelected();
    const stop =
      tabStop !== null && hasDate(tabStop)
        ? tabStop
        : selected !== null && hasDate(selected)
          ? selected
          : null;

    return stop === null ? isLast : stop === date;
  };

  return useSyncExternalStore(store.subscribe, getIsTabStop, getIsTabStop);
}

interface HeatmapChartContextValue {
  config: ChartConfig;
  cell: CellSlot;
  grid: HeatmapGrid;
  colorsCount: number;
  fixedCellSize: number | undefined;
  hasDayLabels: boolean;
  hasMonthLabels: boolean;
  weekStart: HeatmapWeekStart;
  isLoading: boolean;
  /** When the intro started: `null` before the first layout, `0` for none. */
  introStartedAt: number | null;
  store: HeatmapStore;
}

const HeatmapChartContext = createContext<HeatmapChartContextValue | null>(
  null
);

function useHeatmapChart() {
  const context = use(HeatmapChartContext);

  if (!context) {
    throw new Error(
      "HeatmapChart parts (<HeatmapChart.Tooltip />, …) must be used within <HeatmapChart />"
    );
  }

  return context;
}

/**
 * A GitHub-style calendar heatmap: one square per day, weeks as columns, and
 * the color from the config's ramp. The root owns the date window, the value
 * to level mapping, the selection and the loading skeleton; `Cell`,
 * `MonthLabel`, `DayLabel`, `Tooltip` and `Legend` are composed as children.
 * The grid is a Recharts scatter on two axes measured in cells, so the cells
 * stay square at any size. Without a `height`, the chart takes an aspect
 * ratio that fits the grid.
 */
export function HeatmapChart({
  data,
  config,
  children,
  chartProps,
  range,
  weekStart = "sunday",
  cellSize,
  scale = "quantile",
  thresholds,
  defaultSelectedDate = null,
  onSelectionChange,
  isLoading = false,
  animation = true,
  animationType = "default",
  ...props
}: HeatmapChartProps) {
  const nonce = useNonce();
  const chartId = useId().replace(/:/g, "");
  const shouldReduceMotion = useReducedMotion();
  const [store] = useState(() => createHeatmapStore(defaultSelectedDate));

  const { cell: cellProps, monthLabels, dayLabels, legend } =
    collectSlots(children);
  // `children` is a new tree on every parent render, so the cell slot is
  // keyed on its values: a new object would re-render every cell.
  const {
    dataKey,
    radius = 2,
    gap = 3,
    isClickable = false
  } = cellProps;
  const cell = useMemo(
    () => ({ dataKey, radius, gap, isClickable }),
    [dataKey, radius, gap, isClickable]
  );

  const colorsCount = getColorsCount(config[dataKey]);
  const grid = useMemo(
    () =>
      buildGrid(
        data,
        resolveRange(range, data),
        weekStart,
        colorsCount > 1 ? colorsCount : SINGLE_COLOR_LEVELS,
        scale,
        thresholds
      ),
    [data, range, weekStart, colorsCount, scale, thresholds]
  );

  useEffect(() => {
    store.setOnSelectionChange(onSelectionChange);
  }, [store, onSelectionChange]);

  // The intro is anchored to this clock rather than to mount: Recharts keys
  // each cell by its position, so every layout change remounts them all. It
  // starts again after each loading state.
  const [introStartedAt, setIntroStartedAt] = useState<number | null>(null);
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect, react/set-state-in-effect -- The start time must be stamped before paint, after hydration.
    if (!isLoading) setIntroStartedAt(Date.now());
  }, [isLoading]);

  const revealEnabled =
    animation && animationType !== "none" && !shouldReduceMotion;
  const hasDayLabels = dayLabels !== undefined;
  const hasMonthLabels = monthLabels !== undefined;

  const contextValue = useMemo<HeatmapChartContextValue>(
    () => ({
      config,
      cell,
      grid,
      colorsCount,
      fixedCellSize: cellSize,
      hasDayLabels,
      hasMonthLabels,
      weekStart,
      isLoading,
      introStartedAt: revealEnabled ? introStartedAt : 0,
      store
    }),
    [
      config,
      cell,
      grid,
      colorsCount,
      cellSize,
      hasDayLabels,
      hasMonthLabels,
      weekStart,
      isLoading,
      revealEnabled,
      introStartedAt,
      store
    ]
  );

  // Without a `height`, the box fits the grid: exactly with a fixed cell
  // size, else at the reference width (close enough at others).
  const labelsWidth = 2 * EDGE_PADDING + (hasDayLabels ? DAY_LABEL_WIDTH : 0);
  const labelsHeight =
    2 * EDGE_PADDING +
    (hasMonthLabels ? MONTH_LABEL_HEIGHT : 0) +
    (legend ? LEGEND_HEIGHT : 0);

  return (
    <HeatmapChartContext value={contextValue}>
      <ChartContainer
        config={config}
        {...(cellSize === undefined
          ? {
              aspectRatio:
                REFERENCE_WIDTH /
                (labelsHeight +
                  (DAYS_PER_WEEK * (REFERENCE_WIDTH - labelsWidth)) /
                    grid.weeks)
            }
          : { height: labelsHeight + DAYS_PER_WEEK * cellSize })}
        footer={legend && !isLoading && <HeatmapLegend {...legend} />}
        {...props}>
        <style nonce={nonce}>{HEATMAP_STYLES}</style>
        <LoadingIndicator isLoading={isLoading} />
        <ScatterChart id={chartId} margin={CHART_MARGIN} {...chartProps}>
          <HeatmapPlot
            monthLabels={monthLabels}
            dayLabels={dayLabels}
            shimmerId={`${chartId}-heatmap-shimmer`}
            animateShimmer={!shouldReduceMotion}
          />
          {children}
        </ScatterChart>
      </ChartContainer>
    </HeatmapChartContext>
  );
}

interface HeatmapPlotProps {
  monthLabels: string[] | undefined;
  dayLabels: string[] | undefined;
  shimmerId: string;
  animateShimmer: boolean;
}

/**
 * Everything drawn inside the Recharts tree: the axes, the cells and the
 * loading gradient. `<Scatter>` is memoized on what moves the cells, since
 * Recharts re-renders every symbol when it gets new props.
 */
const HeatmapPlot = memo(
  ({ monthLabels, dayLabels, shimmerId, animateShimmer }: HeatmapPlotProps) => {
    const {
      config,
      cell,
      grid,
      colorsCount,
      fixedCellSize,
      hasDayLabels,
      hasMonthLabels,
      isLoading,
      introStartedAt,
      store
    } = useHeatmapChart();
    const width = useChartWidth() ?? 0;
    const height = useChartHeight() ?? 0;
    const layout = useMemo(
      () =>
        computeLayout(
          width,
          height,
          grid.weeks,
          fixedCellSize,
          hasDayLabels,
          hasMonthLabels
        ),
      [width, height, grid.weeks, fixedCellSize, hasDayLabels, hasMonthLabels]
    );

    const gap = Math.min(cell.gap, layout.cellSize - 1);
    const size = Math.max(1, layout.cellSize - gap);
    const radius = Math.min(cell.radius, size / 2);
    const { dataKey, isClickable } = cell;
    const { cells, levels, range } = grid;
    const configLabel = config[dataKey]?.label;
    const seriesLabel = typeof configLabel === "string" ? configLabel : dataKey;

    // Cells are consecutive days, so a day's index is its offset from the start.
    const navigate = useCallback(
      (date: string, key: string) => {
        const index = Math.round((parseIsoDate(date) - range.start) / DAY_MS);
        const target = getKeyTarget(key, index, cells.length);

        return target === null ? undefined : cells[target]?.date;
      },
      [cells, range.start]
    );
    const lastDate = cells.at(-1)?.date;
    const dates = useMemo(() => new Set(cells.map(day => day.date)), [cells]);
    const hasDate = useCallback((date: string) => dates.has(date), [dates]);

    const renderCell = useCallback(
      ({ cx, cy, payload }: ScatterShapeProps) => {
        const day = payload as HeatmapGridCell | undefined;
        if (isLoading) {
          return (
            <LoadingCell
              cx={cx}
              cy={cy}
              size={size}
              radius={radius}
              gradientId={shimmerId}
            />
          );
        }
        if (!day) return <g />;

        return (
          <HeatmapCell
            cx={cx}
            cy={cy}
            size={size}
            radius={radius}
            date={day.date}
            value={day.value}
            column={day.column}
            fill={
              day.level === 0
                ? undefined
                : getLevelColor(dataKey, day.level, levels, colorsCount)
            }
            isClickable={isClickable}
            isLast={day.date === lastDate}
            hasDate={hasDate}
            seriesLabel={seriesLabel}
            navigate={navigate}
            introStartedAt={introStartedAt}
            store={store}
          />
        );
      },
      [
        isLoading,
        size,
        radius,
        shimmerId,
        dataKey,
        levels,
        colorsCount,
        isClickable,
        lastDate,
        hasDate,
        seriesLabel,
        navigate,
        introStartedAt,
        store
      ]
    );

    const scatter = useMemo(
      () => (
        <Scatter data={cells} isAnimationActive={false} shape={renderCell} />
      ),
      [cells, renderCell]
    );

    return (
      <>
        <HeatmapAxes
          layout={layout}
          monthLabels={monthLabels}
          dayLabels={dayLabels}
        />
        {isLoading && (
          <ShimmerGradient
            id={shimmerId}
            width={width}
            animated={animateShimmer}
          />
        )}
        {scatter}
      </>
    );
  }
);

HeatmapPlot.displayName = "HeatmapPlot";

interface HeatmapAxesProps {
  layout: HeatmapLayout;
  monthLabels: string[] | undefined;
  dayLabels: string[] | undefined;
}

/**
 * The two numeric axes that place the grid, measured in cells. They double as
 * the month labels (top) and weekday labels (left).
 */
function HeatmapAxes({ layout, monthLabels, dayLabels }: HeatmapAxesProps) {
  const { grid, weekStart } = useHeatmapChart();
  const firstDay = weekStart === "monday" ? 1 : 0;

  const monthByColumn = useMemo(
    () => new Map(grid.monthTicks.map(tick => [tick.column, tick.month])),
    [grid.monthTicks]
  );
  const monthTicks = useMemo(
    () => grid.monthTicks.map(tick => tick.column),
    [grid.monthTicks]
  );

  return (
    <>
      <XAxis
        type="number"
        dataKey="column"
        orientation="top"
        domain={layout.xDomain}
        allowDataOverflow
        allowDecimals
        ticks={monthTicks}
        interval={0}
        hide={monthLabels === undefined}
        height={MONTH_LABEL_HEIGHT}
        axisLine={false}
        tickLine={false}
        tickMargin={0}
        tick={(props: XAxisTickContentProps) => {
          const month = monthByColumn.get(Number(props.payload.value));
          if (month === undefined) return <g />;
          // The rows are centered in the plot, so the labels follow the
          // grid's top edge instead of the axis line.
          return (
            <text
              x={Number(props.x) - layout.cellSize / 2}
              y={layout.gridTop - LABEL_MARGIN}
              textAnchor="start"
              fontSize={11}
              fill="var(--subtle)">
              {monthLabels?.[month] ?? DEFAULT_MONTH_LABELS[month]}
            </text>
          );
        }}
      />
      <YAxis
        type="number"
        dataKey="row"
        reversed
        domain={layout.yDomain}
        allowDataOverflow
        allowDecimals
        ticks={DAY_TICKS}
        interval={0}
        hide={dayLabels === undefined}
        width={DAY_LABEL_WIDTH}
        axisLine={false}
        tickLine={false}
        tickMargin={0}
        tick={(props: YAxisTickContentProps) => {
          const row = Number(props.payload.value);
          const label = dayLabels?.[(row + firstDay) % DAYS_PER_WEEK];
          if (!label) return <g />;
          return (
            <text
              x={Number(props.x)}
              y={Number(props.y)}
              textAnchor="end"
              dominantBaseline="central"
              fontSize={10}
              fill="var(--subtle)">
              {label}
            </text>
          );
        }}
      />
    </>
  );
}

interface CellGeometry {
  cx: number | undefined;
  cy: number | undefined;
  size: number; // side of the painted square, gap removed
  radius: number;
}

interface HeatmapCellViewProps extends CellGeometry {
  date: string;
  value: number;
  column: number; // drives the intro stagger
  fill: string | undefined; // level color, or undefined for an empty day
  isClickable: boolean;
  isLast: boolean; // the latest day: the default Tab stop
  hasDate: (date: string) => boolean;
  seriesLabel: string; // read out with the value, such as "Contributions"
  navigate: (date: string, key: string) => string | undefined;
  introStartedAt: number | null;
  store: HeatmapStore;
}

/**
 * One cell's intro, or `null` once it has finished (or with no intro). A cell
 * remounted mid-intro resumes from where it should be.
 */
function getCellIntro(column: number, introStartedAt: number | null) {
  if (introStartedAt === 0) return null;
  const startMs = column * INTRO_COLUMN_STAGGER;
  const endMs = startMs + INTRO_CELL_GROW;
  const elapsed = introStartedAt === null ? 0 : Date.now() - introStartedAt;
  if (elapsed >= endMs) return null;
  const progress = Math.max(0, elapsed - startMs) / INTRO_CELL_GROW;

  return {
    initial: {
      opacity: progress,
      scale: INTRO_HIDDEN.scale + (1 - INTRO_HIDDEN.scale) * progress
    },
    // Hidden until the clock starts, so the first frame doesn't flash.
    animate: introStartedAt === null ? INTRO_HIDDEN : INTRO_SHOWN,
    transition: {
      delay: Math.max(0, startMs - elapsed) / 1000,
      duration: (endMs - Math.max(elapsed, startMs)) / 1000,
      ease: "easeOut" as const
    }
  };
}

/**
 * One day. Memoized on primitive props, because Recharts re-runs the shape
 * function on every hover; the selection comes from the store, so a click
 * only re-renders the cells whose status flips. Clickable cells are toggle
 * buttons behind a single Tab stop.
 */
const HeatmapCell = memo(
  ({
    cx,
    cy,
    size,
    radius,
    date,
    value,
    column,
    fill,
    isClickable,
    isLast,
    hasDate,
    seriesLabel,
    navigate,
    introStartedAt,
    store
  }: HeatmapCellViewProps) => {
    const status = useCellStatus(store, date);
    const isTabStop = useIsTabStop(store, date, isLast, hasDate);

    if (cx === undefined || cy === undefined) return null;

    const selected = status === "selected";
    const intro = getCellIntro(column, introStartedAt);

    const handleKeyDown = (event: KeyboardEvent<SVGRectElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        store.toggle(date, value);
        return;
      }
      const target = navigate(date, event.key);
      if (target === undefined) return;
      // Keep the key from scrolling the page or reaching Recharts' keyboard layer.
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.ownerSVGElement
        ?.querySelector<SVGRectElement>(`[data-date="${target}"]`)
        ?.focus();
    };

    return (
      <motion.rect
        className="cyclone-heatmap-cell"
        x={cx - size / 2}
        y={cy - size / 2}
        width={size}
        height={size}
        rx={radius}
        ry={radius}
        style={{ fill, originX: 0.5, originY: 0.5 }}
        fillOpacity={status === "dimmed" ? CELL_DIM_OPACITY : 1}
        strokeWidth={selected ? SELECTED_RING_WIDTH : HOVER_RING_WIDTH}
        data-selected={selected || undefined}
        initial={intro?.initial ?? false}
        animate={intro?.animate ?? INTRO_SHOWN}
        transition={intro?.transition}
        {...(isClickable && {
          "data-date": date,
          role: "button",
          "aria-pressed": selected,
          "aria-label": `${formatDate(date)}: ${formatValue(value)} ${seriesLabel}`,
          tabIndex: isTabStop ? 0 : -1,
          // A click doesn't focus an SVG cell by itself; focus it so the
          // arrow keys carry on from here.
          onClick: (event: MouseEvent<SVGRectElement>) => {
            event.currentTarget.focus({ preventScroll: true });
            store.toggle(date, value);
          },
          onKeyDown: handleKeyDown,
          onFocus: () => store.setTabStop(date)
        })}
      />
    );
  }
);

HeatmapCell.displayName = "HeatmapCell";

interface LoadingCellProps extends CellGeometry {
  gradientId: string;
}

/** A skeleton cell, painted by the shared shimmer. */
const LoadingCell = memo(
  ({ cx, cy, size, radius, gradientId }: LoadingCellProps) => {
    if (cx === undefined || cy === undefined) return null;

    return (
      <rect
        x={cx - size / 2}
        y={cy - size / 2}
        width={size}
        height={size}
        rx={radius}
        ry={radius}
        fill={`url(#${gradientId})`}
        pointerEvents="none"
      />
    );
  }
);

LoadingCell.displayName = "LoadingCell";

/**
 * One gradient for every skeleton cell, in chart pixels, so a whole column
 * lights up as the band passes. The sweep is a native SVG animation.
 */
function ShimmerGradient({
  id,
  width,
  animated
}: {
  id: string;
  width: number;
  animated: boolean;
}) {
  const stops: [number, number][] = [
    [0, LOADING_CELL_FLOOR],
    [0.5 - LOADING_SHIMMER_BAND, LOADING_CELL_FLOOR],
    [0.5, LOADING_CELL_PEAK],
    [0.5 + LOADING_SHIMMER_BAND, LOADING_CELL_FLOOR],
    [1, LOADING_CELL_FLOOR]
  ];

  return (
    <defs>
      <linearGradient
        id={id}
        gradientUnits="userSpaceOnUse"
        x1={0}
        y1={0}
        x2={width}
        y2={0}
        gradientTransform="skewX(-20)">
        {stops.map(([offset, opacity]) => (
          <stop
            key={offset}
            offset={offset}
            stopColor="var(--ink)"
            stopOpacity={opacity}
          />
        ))}
        {animated && width > 0 && (
          <animateTransform
            attributeName="gradientTransform"
            type="translate"
            additive="sum"
            from={`${-width} 0`}
            to={`${width} 0`}
            dur={`${LOADING_ANIMATION_DURATION}ms`}
            repeatCount="indefinite"
          />
        )}
      </linearGradient>
    </defs>
  );
}

export interface HeatmapTooltipProps {
  /** The tooltip surface. */
  variant?: TooltipVariant;
  /** Corner radius; defaults to the `tooltip` radius token. */
  roundness?: TooltipRoundness;
  /** `variable` follows the hovered cell; `fixed` pins the tooltip to the top. */
  position?: HeatmapTooltipPosition;
  /** Formats the hovered day for the title. Defaults to "Mar 3, 2026" (en-US, UTC). */
  dateFormatter?: (date: string) => string;
  /** Formats the hovered day's value. */
  valueFormatter?: (value: number) => string;
}

/** The hover tooltip. It is hidden while the chart is loading. */
function Tooltip({
  variant = "default",
  roundness,
  position = "variable",
  dateFormatter = formatDate,
  valueFormatter = formatValue
}: HeatmapTooltipProps) {
  const { isLoading } = useHeatmapChart();

  if (isLoading) return null;

  return (
    <ChartTooltip
      cursor={false}
      position={position === "fixed" ? { y: 0 } : undefined}
      content={
        <HeatmapTooltipContent
          variant={variant}
          roundness={roundness}
          dateFormatter={dateFormatter}
          valueFormatter={valueFormatter}
        />
      }
    />
  );
}

interface HeatmapTooltipContentProps {
  active?: boolean;
  payload?: readonly { payload?: unknown }[];
  variant: TooltipVariant;
  roundness?: TooltipRoundness;
  dateFormatter: (date: string) => string;
  valueFormatter: (value: number) => string;
}

/**
 * The hovered day: its date as the title, then the series label and value
 * beside a swatch of the day's color. A scatter's payload has one entry per
 * axis, so the day is read off the first one.
 */
function HeatmapTooltipContent({
  active,
  payload,
  variant,
  roundness,
  dateFormatter,
  valueFormatter
}: HeatmapTooltipContentProps) {
  const { config, cell, grid, colorsCount } = useHeatmapChart();
  const item = payload?.[0]?.payload as HeatmapGridCell | undefined;

  if (!active || !item) {
    // Keeps a non-zero box so the tooltip doesn't animate in from 0,0
    return <View padding="4xl" />;
  }

  return (
    <View
      minWidth={128}
      gap="xl"
      paddingHorizontal="2xl"
      paddingVertical="xl"
      borderWidth={1}
      borderColor="hairline"
      borderRadius={roundness ?? "tooltip"}
      boxShadow={getVariable(getTokens().shadow?.xl)}
      {...(variant === "frosted-glass"
        ? { style: FROSTED_GLASS_STYLE }
        : { backgroundColor: "elevated" })}>
      <BodyText size="xxs" fontWeight="medium" color="ink">
        {dateFormatter(item.date)}
      </BodyText>
      <View flexDirection="row" alignItems="center" gap="xl">
        <View
          width={10}
          height={10}
          flexShrink={0}
          borderRadius="xs"
          style={{
            background:
              item.level === 0
                ? EMPTY_FILL
                : getLevelColor(cell.dataKey, item.level, grid.levels, colorsCount)
          }}
        />
        <View
          flex={1}
          flexDirection="row"
          justifyContent="space-between"
          alignItems="center"
          gap="4xl">
          <BodyText size="xxs" color="subtle">
            {config[cell.dataKey]?.label ?? cell.dataKey}
          </BodyText>
          <BodyText
            size="xxs"
            fontFamily="code"
            fontWeight="medium"
            color="ink"
            style={{ fontVariantNumeric: "tabular-nums" }}>
            {valueFormatter(item.value)}
          </BodyText>
        </View>
      </View>
    </View>
  );
}

/** The "Less → More" ramp under the grid: the empty swatch, then each level. */
function HeatmapLegend({
  align = "right",
  lessLabel = "Less",
  moreLabel = "More"
}: HeatmapLegendProps) {
  const { cell, grid, colorsCount } = useHeatmapChart();
  const swatch = (background: string, key: number) => (
    <View
      key={key}
      width={10}
      height={10}
      flexShrink={0}
      borderRadius={Math.min(cell.radius, 5)}
      style={{ background }}
    />
  );

  return (
    <View
      flexDirection="row"
      alignItems="center"
      justifyContent={align === "left" ? "flex-start" : "flex-end"}
      gap="md"
      paddingTop="md">
      <BodyText size="xxs" color="subtle" marginRight="xs">
        {lessLabel}
      </BodyText>
      {swatch(EMPTY_FILL, 0)}
      {Array.from({ length: grid.levels }, (_, index) =>
        swatch(
          getLevelColor(cell.dataKey, index + 1, grid.levels, colorsCount),
          index + 1
        )
      )}
      <BodyText size="xxs" color="subtle" marginLeft="xs">
        {moreLabel}
      </BodyText>
    </View>
  );
}

HeatmapChart.Cell = Cell;
HeatmapChart.MonthLabel = MonthLabel;
HeatmapChart.DayLabel = DayLabel;
HeatmapChart.Tooltip = Tooltip;
HeatmapChart.Legend = Legend;

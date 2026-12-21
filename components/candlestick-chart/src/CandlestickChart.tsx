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
  ChartAnimationType,
  ChartConfig,
  ChartContainerProps
} from "@cyclone-ui/chart";
import {
  ChartBrush,
  ChartBrushView,
  ChartContainer,
  ChartRevealMask,
  ChartTooltip,
  getSeriesBackground,
  LoadingIndicator,
  useChartBrush,
  useChartBrushSlot
} from "@cyclone-ui/chart";
import { useNonce } from "@cyclone-ui/helpers/nonce";
import {
  getConfig,
  getTokens,
  getVariable,
  getVariableValue,
  View
} from "@tamagui/core";
import { XStack, YStack } from "@tamagui/stacks";
import { useReducedMotion } from "motion/react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import {
  createContext,
  isValidElement,
  use,
  useEffect,
  useId,
  useMemo,
  useState
} from "react";
import type { TooltipContentProps } from "recharts";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  DefaultZIndexes,
  Line as RechartsLine,
  XAxis as RechartsXAxis,
  YAxis as RechartsYAxis,
  useActiveTooltipCoordinate,
  useActiveTooltipLabel,
  useChartWidth,
  usePlotArea,
  useYAxisInverseScale,
  ZIndexLayer
} from "recharts";
import type {
  NameType,
  ValueType
} from "recharts/types/component/DefaultTooltipContent";

type CurveType = ComponentProps<typeof RechartsLine>["type"];

const STROKE_WIDTH = 2;
const VOLUME_AXIS_ID = "volume";
const DEFAULT_VOLUME_RATIO = 0.2; // share of the plot height the volume bars take
const BADGE_FONT_SIZE = 11;

/**
 * Colors and labels every chart starts from. `up` and `down` color rising
 * and falling candles; the rest label the tooltip rows, and `close` also
 * colors the zoom brush.
 */
const DEFAULT_CONFIG: ChartConfig = {
  up: { colors: ["data-green-emphasis"] },
  down: { colors: ["data-red-emphasis"] },
  open: { label: "Open" },
  high: { label: "High" },
  low: { label: "Low" },
  close: { label: "Close", colors: ["data-neutral-emphasis"] },
  volume: { label: "Volume" }
};

const PRICE_KEYS = ["open", "high", "low", "close"] as const;

const defaultFormatValue = (value: number) =>
  value.toLocaleString(undefined, {
    // Keeps small prices (1.5413) as precise as large ones (182.43)
    maximumFractionDigits: 2,
    maximumSignificantDigits: 5,
    roundingPriority: "morePrecision"
  });

const defaultFormatLabel = (label: string | number) => String(label);

const percentFormat = new Intl.NumberFormat(undefined, {
  style: "percent",
  signDisplay: "exceptZero",
  maximumFractionDigits: 2
});

const volumeFormat = new Intl.NumberFormat(undefined, {
  notation: "compact",
  maximumFractionDigits: 1
});

/** The price fields every data row needs. */
export interface CandlestickDatum {
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

// The candle bar spans each row's low to high; the shape draws the body
const getRange = (row: CandlestickDatum) => [row.low, row.high];

const isRising = (row: CandlestickDatum) => row.close >= row.open;

const getDirectionColor = (row: CandlestickDatum) =>
  `var(--color-${isRising(row) ? "up" : "down"}-0)`;

// ─────────────────────────────────────────────────────────────────────────────
// Shared context
// ─────────────────────────────────────────────────────────────────────────────

interface CandlestickChartContextValue {
  config: ChartConfig;
  xDataKey: string;
  formatValue: (value: number) => string;
  formatLabel: (label: string | number) => string;
  isLoading: boolean;
  revealClassName?: string; // masks a series with the one-shot intro wipe
  volumeRatio: number; // 0 without a <Volume />
  priceFloor: number | "auto"; // lowest price-axis value; leaves room for <Volume />
  yAxisSide: "left" | "right" | null; // null while the price axis is hidden
}

const CandlestickChartContext =
  createContext<CandlestickChartContextValue | null>(null);

function useCandlestickChart() {
  const context = use(CandlestickChartContext);

  if (!context) {
    throw new Error(
      "Candlestick chart parts (<Candles />, <XAxis />, <Crosshair />, …) must be used within <CandlestickChart />"
    );
  }

  return context;
}

// ─────────────────────────────────────────────────────────────────────────────
// Root container
// ─────────────────────────────────────────────────────────────────────────────

export type CandlestickChartProps<
  TData extends CandlestickDatum & Record<string, unknown>
> = Omit<ChartContainerProps, "config" | "children" | "footer"> & {
  data: TData[];
  xDataKey: keyof TData & string; // category key — the dates or times of the candles
  config?: ChartConfig; // merged over the default `up`/`down` colors and row labels
  children: ReactNode; // composed parts — <Candles />, <Volume />, <XAxis />, …
  formatValue?: (value: number) => string; // prices in the tooltip and crosshair
  formatLabel?: (label: string | number) => string; // x values in the tooltip and crosshair
  animationType?: ChartAnimationType; // intro wipe direction
  barCategoryGap?: number | string; // gap between candles
  isLoading?: boolean; // hides the series behind a loading indicator
  chartProps?: ComponentProps<typeof ComposedChart>; // escape hatch for the raw Recharts chart
};

/**
 * A candlestick chart for open, high, low and close prices. The root owns the
 * data, the price domain and the optional zoom brush; candles, volume,
 * overlay lines, axes, crosshair and tooltip are composed as children.
 */
export function CandlestickChart<
  TData extends CandlestickDatum & Record<string, unknown>
>({
  data,
  xDataKey,
  config,
  children,
  formatValue = defaultFormatValue,
  formatLabel = defaultFormatLabel,
  animationType = "left-to-right",
  barCategoryGap = "25%",
  isLoading = false,
  chartProps,
  ...props
}: CandlestickChartProps<TData>) {
  const nonce = useNonce();
  const chartId = useId().replace(/[^\w-]/g, "");
  const shouldReduceMotion = useReducedMotion();
  const { visibleData, brushProps } = useChartBrush({ data });
  const { brush, chartChildren } = useChartBrushSlot(children);
  const mergedConfig = useMemo(
    () => ({ ...DEFAULT_CONFIG, ...config }),
    [config]
  );

  // The price axis and volume bars share the plot, so the root reads both
  const parts = chartChildren.filter(isValidElement);
  const hasXAxis = parts.some(child => child.type === XAxis);
  const yAxis = parts.find(child => child.type === YAxis) as
    ReactElement<ComponentProps<typeof RechartsYAxis>> | undefined;
  const volume = parts.find(child => child.type === Volume) as
    ReactElement<CandlestickVolumeProps> | undefined;

  const displayData = brush && !isLoading ? visibleData : data;
  const volumeRatio = volume
    ? (volume.props.heightRatio ?? DEFAULT_VOLUME_RATIO)
    : 0;

  const yAxisSide =
    !yAxis || yAxis.props.hide ? null : (yAxis.props.orientation ?? "right");
  const revealType = shouldReduceMotion ? "none" : animationType;

  const contextValue = useMemo<CandlestickChartContextValue>(
    () => ({
      config: mergedConfig,
      xDataKey,
      formatValue,
      formatLabel,
      isLoading,
      revealClassName: revealType === "none" ? undefined : `${chartId}-reveal`,
      volumeRatio,
      priceFloor: getPriceFloor(displayData, volumeRatio),
      yAxisSide
    }),
    [
      mergedConfig,
      xDataKey,
      formatValue,
      formatLabel,
      isLoading,
      revealType,
      chartId,
      volumeRatio,
      displayData,
      yAxisSide
    ]
  );

  return (
    <CandlestickChartContext value={contextValue}>
      <ChartContainer
        config={mergedConfig}
        footer={
          brush &&
          !isLoading && (
            <ChartBrushView
              data={data}
              chartConfig={mergedConfig}
              dataKeys={["close"]}
              xDataKey={xDataKey}
              variant="area"
              curveType="monotone"
              height={brush.height}
              formatLabel={brush.formatLabel}
              skipStyle
              style={{ marginTop: 4 }}
              {...brushProps}
              onChange={range => {
                brushProps.onChange(range);
                brush.onChange?.(range);
              }}
            />
          )
        }
        {...props}>
        <LoadingIndicator isLoading={isLoading} />
        <ComposedChart
          id={chartId}
          accessibilityLayer
          data={displayData}
          barCategoryGap={barCategoryGap}
          {...chartProps}>
          {chartChildren}
          {/* Hidden stand-ins: the x axis names the tooltip and crosshair
              dates, and candles need a price axis that doesn't start at zero */}
          {!hasXAxis && <XAxis hide />}
          {!yAxis && <YAxis hide />}
          {revealType !== "none" && (
            <defs>
              <ChartRevealMask id={chartId} type={revealType} />
              <style nonce={nonce}>
                {`.${chartId}-reveal { mask: url(#${chartId}-reveal-mask); }`}
              </style>
            </defs>
          )}
        </ComposedChart>
      </ChartContainer>
    </CandlestickChartContext>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Series
// ─────────────────────────────────────────────────────────────────────────────

// Props Recharts passes to a bar's custom shape renderer
interface BarShapeProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: CandlestickDatum;
}

export interface CandlestickCandlesProps {
  glow?: boolean; // soft neon glow in each candle's color
  radius?: number; // corner radius of the candle bodies
  maxBarSize?: number; // widest a candle gets when there are few of them
  barProps?: Omit<ComponentProps<typeof Bar>, "dataKey" | "ref">; // escape hatch for raw Recharts Bar props
}

/**
 * The candles: a thin wick from low to high and a body from open to close,
 * colored by the `up` and `down` config entries.
 */
function Candles({
  glow = false,
  radius = 1,
  maxBarSize = 16,
  barProps
}: CandlestickCandlesProps) {
  const nonce = useNonce();
  const { isLoading, revealClassName } = useCandlestickChart();
  const id = useId().replace(/[^\w-]/g, "");

  if (isLoading) return null;

  return (
    <>
      <Bar
        dataKey={getRange}
        className={[glow && `${id}-glow`, revealClassName]
          .filter(Boolean)
          .join(" ")}
        maxBarSize={maxBarSize}
        // The candles reveal through the chart's intro wipe instead
        isAnimationActive={false}
        legendType="none"
        shape={(props: unknown) => (
          <Candle {...(props as BarShapeProps)} radius={radius} />
        )}
        {...barProps}
      />
      {glow && (
        <defs>
          <GlowFilter id={id} />
          <style nonce={nonce}>
            {`.${id}-glow { filter: url(#${id}-glow-filter); }`}
          </style>
        </defs>
      )}
    </>
  );
}

// One candle; the bar's box spans low → high, so open and close are placed
// by interpolating within it.
const Candle = ({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  payload,
  radius
}: BarShapeProps & { radius: number }) => {
  if (!payload) return null;

  const { open, high, low, close } = payload;
  const top = Math.min(y, y + height);
  const span = Math.abs(height);
  const pixelsPerValue = high === low ? 0 : span / (high - low);
  const bodyTop = top + (high - Math.max(open, close)) * pixelsPerValue;
  // A candle that closes at its open still gets a visible 1px body
  const bodyHeight = Math.max(1, Math.abs(close - open) * pixelsPerValue);
  const wickWidth = width > 6 ? 1.5 : 1;
  const fill = getDirectionColor(payload);

  return (
    <g>
      <rect
        x={x + (width - wickWidth) / 2}
        y={top}
        width={wickWidth}
        height={Math.max(span, 1)}
        fill={fill}
      />
      <rect
        x={x}
        y={bodyTop}
        width={Math.max(width, 1)}
        height={bodyHeight}
        rx={Math.min(radius, width / 2)}
        fill={fill}
      />
    </g>
  );
};

export interface CandlestickVolumeProps {
  heightRatio?: number; // share of the plot height the tallest bar takes
  opacity?: number; // fill opacity of the bars
}

/**
 * Volume bars along the bottom of the plot, tinted by the candle direction
 * (or in the `volume` config color, when one is set). The price axis leaves
 * room for them.
 */
function Volume({
  heightRatio = DEFAULT_VOLUME_RATIO,
  opacity = 0.3
}: CandlestickVolumeProps) {
  const { config, xDataKey, isLoading, revealClassName } =
    useCandlestickChart();

  if (isLoading) return null;

  const hasVolumeColor = Boolean(config.volume?.colors?.length);

  return (
    <>
      {/* Own hidden axes, so the bars overlay the candles instead of sitting beside them */}
      <RechartsXAxis xAxisId={VOLUME_AXIS_ID} dataKey={xDataKey} hide />
      <RechartsYAxis
        yAxisId={VOLUME_AXIS_ID}
        domain={[0, (dataMax: number) => dataMax / heightRatio]}
        hide
      />
      <Bar
        xAxisId={VOLUME_AXIS_ID}
        yAxisId={VOLUME_AXIS_ID}
        dataKey="volume"
        className={revealClassName}
        isAnimationActive={false}
        legendType="none"
        tooltipType="none"
        shape={(props: unknown) => {
          const {
            x = 0,
            y = 0,
            width = 0,
            height = 0,
            payload
          } = props as BarShapeProps;

          return (
            <rect
              x={x}
              y={y}
              width={Math.max(width, 1)}
              height={Math.max(height, 0)}
              rx={1}
              fill={
                hasVolumeColor || !payload
                  ? "var(--color-volume-0)"
                  : getDirectionColor(payload)
              }
              fillOpacity={opacity}
            />
          );
        }}
      />
    </>
  );
}

export interface CandlestickLineProps {
  dataKey: string; // series key — must exist on the data and config
  curveType?: CurveType;
  strokeVariant?: "solid" | "dashed";
  lineProps?: Omit<ComponentProps<typeof RechartsLine>, "ref">; // escape hatch for raw Recharts Line props
}

/**
 * An overlay line on the price axis, such as a moving average. Rows without
 * a value (the first days of an average) leave a gap.
 */
function Line({
  dataKey,
  curveType = "monotone",
  strokeVariant = "solid",
  lineProps
}: CandlestickLineProps) {
  const { isLoading, revealClassName } = useCandlestickChart();

  if (isLoading) return null;

  return (
    <RechartsLine
      type={curveType}
      dataKey={dataKey}
      className={revealClassName}
      stroke={`var(--color-${dataKey}-0)`}
      strokeWidth={STROKE_WIDTH}
      strokeDasharray={strokeVariant === "dashed" ? "5 5" : undefined}
      dot={false}
      activeDot={false}
      isAnimationActive={false}
      {...lineProps}
    />
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Axes and grid
// ─────────────────────────────────────────────────────────────────────────────

/** The category axis; reads its `dataKey` from the chart's `xDataKey`. */
function XAxis({
  tickLine = false,
  axisLine = false,
  tickMargin = 8,
  minTickGap = 24,
  ...props
}: ComponentProps<typeof RechartsXAxis>) {
  const { xDataKey, isLoading } = useCandlestickChart();

  if (isLoading) return null;

  return (
    <RechartsXAxis
      dataKey={xDataKey}
      tickLine={tickLine}
      axisLine={axisLine}
      tickMargin={tickMargin}
      minTickGap={minTickGap}
      {...props}
    />
  );
}

/**
 * The price axis, on the right by default. Its domain hugs the price range
 * (leaving room for <Volume />) instead of starting at zero.
 */
function YAxis({
  orientation = "right",
  tickLine = false,
  axisLine = false,
  tickMargin = 8,
  width = "auto",
  ...props
}: ComponentProps<typeof RechartsYAxis>) {
  const { isLoading, priceFloor } = useCandlestickChart();
  const fontsReady = useFontsReady();

  return (
    <RechartsYAxis
      // Recharts sizes an "auto" axis once, often from the fallback font;
      // remounting once web fonts load keeps long labels from clipping
      key={String(fontsReady)}
      // An "auto" end keeps Recharts' round tick values
      domain={[priceFloor, "auto"]}
      orientation={orientation}
      tickLine={tickLine}
      axisLine={axisLine}
      tickMargin={tickMargin}
      width={width}
      {...props}
      hide={isLoading || props.hide}
    />
  );
}

// Flips to true once the document's web fonts have loaded
function useFontsReady() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    // Component tsconfigs have no DOM lib
    void (
      globalThis as { document?: { fonts?: { ready: Promise<unknown> } } }
    ).document?.fonts?.ready.then(() => {
      if (active) setReady(true);
    });

    return () => {
      active = false;
    };
  }, []);

  return ready;
}

/**
 * The price-axis floor that leaves the bottom `volumeRatio` of the plot to the
 * volume bars, or `"auto"` without them.
 */
const getPriceFloor = (
  rows: CandlestickDatum[],
  volumeRatio: number
): number | "auto" => {
  if (!volumeRatio || rows.length === 0) return "auto";

  const low = rows.reduce((min, row) => Math.min(min, row.low), Infinity);
  const high = rows.reduce((max, row) => Math.max(max, row.high), -Infinity);

  return low - ((high - low) * volumeRatio) / (1 - volumeRatio);
};

/** Background grid lines; horizontal dashed lines by default. */
function Grid({
  vertical = false,
  strokeDasharray = "3 3",
  ...props
}: ComponentProps<typeof CartesianGrid>) {
  return (
    <CartesianGrid
      vertical={vertical}
      strokeDasharray={strokeDasharray}
      {...props}
    />
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Hover parts
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Crosshair lines through the hovered candle and the pointer, with the
 * pointer's price on the price axis and the candle's date on the x axis.
 */
function Crosshair() {
  const { formatValue, formatLabel, isLoading, yAxisSide } =
    useCandlestickChart();
  const coordinate = useActiveTooltipCoordinate();
  const label = useActiveTooltipLabel();
  const plot = usePlotArea();
  const invertY = useYAxisInverseScale();
  const chartWidth = useChartWidth() ?? 0;

  if (isLoading || !coordinate || !plot) return null;

  const bottom = plot.y + plot.height;
  const right = plot.x + plot.width;
  // Keyboard navigation has no pointer, so only the vertical line shows
  const showPrice =
    invertY !== undefined && coordinate.y >= plot.y && coordinate.y <= bottom;

  return (
    // Above the axis tick labels, so the badges cover the ticks beneath them
    <ZIndexLayer zIndex={DefaultZIndexes.label + 1}>
      <g pointerEvents="none">
        <line
          x1={coordinate.x}
          x2={coordinate.x}
          y1={plot.y}
          y2={bottom}
          stroke="var(--primary)"
          strokeDasharray="3 3"
        />
        {showPrice && (
          <>
            <line
              x1={plot.x}
              x2={right}
              y1={coordinate.y}
              y2={coordinate.y}
              stroke="var(--primary)"
              strokeDasharray="3 3"
            />
            <AxisBadge
              x={yAxisSide === "left" ? plot.x : right}
              y={coordinate.y}
              // Sits over the axis labels, or inside the plot without an axis
              align={yAxisSide === "right" ? "start" : "end"}
              chartWidth={chartWidth}
              text={formatValue(Number(invertY(coordinate.y)))}
            />
          </>
        )}
        {label !== undefined && (
          <AxisBadge
            x={coordinate.x}
            // Centered on the tick labels (tick size 6 + XAxis tickMargin 8)
            y={bottom + 18}
            align="middle"
            chartWidth={chartWidth}
            text={formatLabel(label)}
          />
        )}
      </g>
    </ZIndexLayer>
  );
}

// A filled label pinned to an axis
const AxisBadge = ({
  x,
  y,
  align,
  chartWidth,
  text
}: {
  x: number;
  y: number;
  align: "start" | "middle" | "end";
  chartWidth: number; // keeps the badge inside the chart's edges
  text: string;
}) => {
  const fontFamily = String(getVariableValue(getConfig().fonts.code?.family));
  // ponytail: width estimated from the monospace code font (~0.62em per glyph);
  // measure with getComputedTextLength if a proportional font is ever used
  const width = text.length * BADGE_FONT_SIZE * 0.64 + 14;
  const height = BADGE_FONT_SIZE + 8;
  const anchored =
    align === "start" ? x : align === "end" ? x - width : x - width / 2;
  const left = Math.max(0, Math.min(anchored, chartWidth - width));

  return (
    <g>
      <rect
        x={left}
        y={y - height / 2}
        width={width}
        height={height}
        rx={4}
        fill="var(--primary)"
      />
      <text
        x={left + width / 2}
        y={y}
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--on-primary)"
        fontFamily={fontFamily}
        fontSize={BADGE_FONT_SIZE}>
        {text}
      </text>
    </g>
  );
};

export interface CandlestickTooltipProps {
  defaultIndex?: number; // data index shown with no hover
  cursor?: boolean; // Recharts' own hover line — <Crosshair /> usually replaces it
}

/**
 * The hover tooltip: the candle's date, change, open, high, low and close,
 * plus its volume and any overlay line values.
 */
function Tooltip({ defaultIndex, cursor = false }: CandlestickTooltipProps) {
  const { isLoading } = useCandlestickChart();

  if (isLoading) return null;

  return (
    <ChartTooltip
      defaultIndex={defaultIndex}
      cursor={cursor}
      content={props => <TooltipContent {...props} />}
    />
  );
}

const TooltipContent = ({
  active,
  payload,
  label
}: TooltipContentProps<ValueType, NameType>) => {
  const { config, formatValue, formatLabel } = useCandlestickChart();
  // Every entry carries the hovered row; the candles always add one
  const row = payload?.[0]?.payload as CandlestickDatum | undefined;

  if (!active || !row) {
    // Keeps a non-zero box so the tooltip doesn't animate in from 0,0
    return <View padding="4xl" />;
  }

  const change = row.open === 0 ? 0 : (row.close - row.open) / row.open;
  // Overlay lines; the candles (function key) and volume read from the row
  const lines = payload.filter(
    item =>
      typeof item.dataKey === "string" &&
      item.dataKey !== "volume" &&
      typeof item.value === "number"
  );

  return (
    <YStack
      minWidth={160}
      gap="xl"
      paddingHorizontal="2xl"
      paddingVertical="xl"
      borderWidth={1}
      borderColor="hairline"
      borderRadius="tooltip"
      backgroundColor="elevated"
      boxShadow={getVariable(getTokens().shadow?.xl)}>
      <XStack justifyContent="space-between" alignItems="center" gap="4xl">
        <BodyText size="xxs" fontWeight="medium" color="ink">
          {label === undefined ? "" : formatLabel(label)}
        </BodyText>
        <BodyText
          size="xxs"
          fontFamily="code"
          fontWeight="medium"
          style={{ color: getDirectionColor(row) }}>
          {percentFormat.format(change)}
        </BodyText>
      </XStack>
      <YStack gap="md">
        {PRICE_KEYS.map(key => (
          <TooltipRow
            key={key}
            label={config[key]?.label ?? key}
            value={formatValue(row[key])}
          />
        ))}
        {row.volume !== undefined && (
          <TooltipRow
            label={config.volume?.label ?? "volume"}
            value={volumeFormat.format(row.volume)}
          />
        )}
        {lines.map(item => {
          const dataKey = String(item.dataKey);

          return (
            <TooltipRow
              key={dataKey}
              label={config[dataKey]?.label ?? item.name ?? dataKey}
              value={formatValue(Number(item.value))}
              indicator={dataKey}
            />
          );
        })}
      </YStack>
    </YStack>
  );
};

const TooltipRow = ({
  label,
  value,
  indicator
}: {
  label: ReactNode;
  value: string;
  indicator?: string; // series key whose color marks the row
}) => (
  <XStack alignItems="center" justifyContent="space-between" gap="4xl">
    <XStack alignItems="center" gap="lg">
      {indicator && (
        <View
          width={4}
          height={12}
          borderRadius="xs"
          style={getSeriesBackground(indicator, 1)}
        />
      )}
      <BodyText size="xxs" color="subtle">
        {label}
      </BodyText>
    </XStack>
    <BodyText size="xxs" fontFamily="code" fontWeight="medium" color="ink">
      {value}
    </BodyText>
  </XStack>
);

// ─────────────────────────────────────────────────────────────────────────────
// Style definitions
// ─────────────────────────────────────────────────────────────────────────────

/** Soft outer glow: the blurred candles under the originals. */
const GlowFilter = ({ id }: { id: string }) => (
  <filter id={`${id}-glow-filter`} x="-10%" y="-20%" width="120%" height="140%">
    <feGaussianBlur in="SourceGraphic" stdDeviation={6} result="blur" />
    <feColorMatrix
      in="blur"
      type="matrix"
      values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.8 0"
      result="glow"
    />
    <feMerge>
      <feMergeNode in="glow" />
      <feMergeNode in="SourceGraphic" />
    </feMerge>
  </filter>
);

// Every part hangs off the root, so one import covers the whole chart.
CandlestickChart.Candles = Candles;
CandlestickChart.Volume = Volume;
CandlestickChart.Line = Line;
CandlestickChart.XAxis = XAxis;
CandlestickChart.YAxis = YAxis;
CandlestickChart.Grid = Grid;
CandlestickChart.Crosshair = Crosshair;
CandlestickChart.Tooltip = Tooltip;
CandlestickChart.Brush = ChartBrush;

/** Direct references for composing chart parts from React Server Components. */
export {
  ChartBrush as CandlestickChartBrush,
  Candles as CandlestickChartCandles,
  Crosshair as CandlestickChartCrosshair,
  Grid as CandlestickChartGrid,
  Line as CandlestickChartLine,
  Tooltip as CandlestickChartTooltip,
  Volume as CandlestickChartVolume,
  XAxis as CandlestickChartXAxis,
  YAxis as CandlestickChartYAxis
};

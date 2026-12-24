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

// cspell:ignore horz behaviour

import { BodyText } from "@cyclone-ui/body-text";
import type { ChartColor, ChartConfig } from "@cyclone-ui/chart";
import { CHART_DATA_COLORS, LoadingIndicator } from "@cyclone-ui/chart";
import {
  getConfig,
  getTokens,
  getVariable,
  getVariableValue,
  isWeb,
  useTheme,
  View
} from "@tamagui/core";
import type { YStackProps } from "@tamagui/stacks";
import { XStack, YStack } from "@tamagui/stacks";
import type {
  ChartOptions,
  CustomColorParser,
  DeepPartial,
  IChartApi,
  ISeriesApi,
  MouseEventParams,
  PriceScaleOptions,
  Rgba,
  SeriesDataItemTypeMap,
  SeriesDefinition,
  SeriesPartialOptionsMap,
  SeriesType
} from "lightweight-charts";
import {
  ColorType,
  createChart,
  CrosshairMode,
  LineStyle
} from "lightweight-charts";
import type { ReactNode, Ref } from "react";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useImperativeHandle,
  useState
} from "react";

/**
 * Colors and labels every chart starts from. `up` and `down` color rising and
 * falling candles, bars and baseline areas; the rest label the tooltip's price
 * rows.
 */
const DEFAULT_CONFIG: ChartConfig = {
  up: { colors: ["data-green-emphasis"] },
  down: { colors: ["data-red-emphasis"] },
  open: { label: "Open" },
  high: { label: "High" },
  low: { label: "Low" },
  close: { label: "Close" }
};

const PRICE_KEYS = ["open", "high", "low", "close"] as const;
const LINE_WIDTH = 2;

const percentFormat = new Intl.NumberFormat(undefined, {
  style: "percent",
  signDisplay: "exceptZero",
  maximumFractionDigits: 2
});

// Charts torn down by their root, so series and tooltips skip their own cleanup
const removedCharts = new WeakSet<IChartApi>();
// Each series' React key and config key, for the tooltip's rows
const seriesInfo = new WeakMap<
  ISeriesApi<SeriesType>,
  { id: number; dataKey?: string }
>();
let nextSeriesId = 0;

let colorContext: CanvasRenderingContext2D | null = null;

/**
 * Reads any color the browser can paint (the theme's `oklch()` values,
 * `color-mix()`, …) back as sRGB. Lightweight Charts only parses sRGB syntaxes
 * itself.
 */
const parseCssColor: CustomColorParser = color => {
  if (!CSS.supports("color", color)) return null;

  colorContext ??= document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true });
  if (!colorContext) return null;

  colorContext.clearRect(0, 0, 1, 1);
  colorContext.fillStyle = color;
  colorContext.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 0] = colorContext.getImageData(
    0,
    0,
    1,
    1
  ).data;

  return [r, g, b, a / 255] as Rgba;
};

const withAlpha = (color: string, alpha: number) =>
  `color-mix(in srgb, ${color} ${alpha * 100}%, transparent)`;

/**
 * A theme key, color token or CSS color as a color value; the canvas can't
 * follow CSS variables. A `key/NN` suffix sets the opacity, as in Tamagui.
 */
const resolveColor = (
  color: ChartColor,
  theme: ReturnType<typeof useTheme>
): string => {
  const [, key = color, opacity] = /^([\w-]+)\/(\d+)$/.exec(color) ?? [];
  const value = String(
    (theme[key as keyof typeof theme] as { val?: unknown } | undefined)?.val ??
      getVariableValue(key, "color")
  );

  return opacity ? withAlpha(value, Number(opacity) / 100) : value;
};

/** Cyclone's chart chrome: theme text, dashed hairline grid and crosshair. */
const getChartTheme = (
  colors: {
    text: string;
    line: string;
    crosshair: string;
  },
  attributionLogo: boolean
): DeepPartial<ChartOptions> => {
  const { family, size } = getConfig().fonts.body ?? {};
  const crosshairLine = {
    color: colors.crosshair,
    style: LineStyle.Dashed,
    labelBackgroundColor: colors.crosshair
  };

  return {
    layout: {
      background: { type: ColorType.Solid, color: "transparent" },
      textColor: colors.text,
      fontFamily: String(getVariableValue(family)),
      fontSize: Number(getVariableValue(size?.xxs ?? 12)),
      panes: {
        separatorColor: colors.line,
        separatorHoverColor: withAlpha(colors.line, 0.5)
      },
      attributionLogo
    },
    grid: {
      vertLines: { visible: false },
      horzLines: { color: colors.line, style: LineStyle.Dashed }
    },
    crosshair: {
      mode: CrosshairMode.Normal,
      vertLine: crosshairLine,
      horzLine: crosshairLine
    },
    leftPriceScale: { borderVisible: false },
    rightPriceScale: { borderVisible: false },
    timeScale: { borderVisible: false }
  };
};

/** The built-in series' colors, from the series color and `up`/`down`. */
const getSeriesTheme = (
  type: SeriesType,
  color: string,
  up: string,
  down: string
): SeriesPartialOptionsMap[SeriesType] => {
  switch (type) {
    case "Candlestick":
      return {
        upColor: up,
        downColor: down,
        borderUpColor: up,
        borderDownColor: down,
        wickUpColor: up,
        wickDownColor: down
      };
    case "Bar":
      return { upColor: up, downColor: down };
    case "Line":
      return { color, lineWidth: LINE_WIDTH };
    case "Area":
      return {
        lineColor: color,
        topColor: withAlpha(color, 0.4),
        bottomColor: withAlpha(color, 0),
        lineWidth: LINE_WIDTH
      };
    case "Baseline":
      return {
        topLineColor: up,
        topFillColor1: withAlpha(up, 0.28),
        topFillColor2: withAlpha(up, 0.05),
        bottomLineColor: down,
        bottomFillColor1: withAlpha(down, 0.05),
        bottomFillColor2: withAlpha(down, 0.28),
        lineWidth: LINE_WIDTH
      };
    case "Histogram":
      return { color };
    case "Custom":
      // Custom series draw themselves
      return {};
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// Shared context
// ─────────────────────────────────────────────────────────────────────────────

interface TradingViewChartContextValue {
  chart: IChartApi | null; // null until the chart mounts
  config: ChartConfig;
  getColor: (key?: string) => string; // a config key's resolved color
}

const TradingViewChartContext =
  createContext<TradingViewChartContextValue | null>(null);

/**
 * The chart's Lightweight Charts API (`chart` is null until it mounts), for
 * parts beyond the built-in ones: panes, markers, price lines, primitives.
 */
export function useTradingViewChart() {
  const context = use(TradingViewChartContext);

  if (!context) {
    throw new Error(
      "Trading view chart parts (<Series />, <Tooltip />, …) must be used within <TradingViewChart />"
    );
  }

  return context;
}

// Flips to true once the document's web fonts have loaded, so the canvas
// measures and draws text in them
function useFontsReady() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isWeb) return;

    let active = true;
    void document.fonts.ready.then(() => {
      if (active) setReady(true);
    });

    return () => {
      active = false;
    };
  }, []);

  return ready;
}

// ─────────────────────────────────────────────────────────────────────────────
// Root container
// ─────────────────────────────────────────────────────────────────────────────

export type TradingViewChartProps = Omit<YStackProps, "children"> & {
  /** Series colors and labels, merged over the default `up`/`down` colors and price labels. A `key/NN` color sets its opacity. */
  config?: ChartConfig;
  /** Lightweight Charts chart options, applied over the Cyclone theme. Keep the object stable between renders. */
  options?: DeepPartial<ChartOptions>;
  /** Hides the series behind a loading indicator. */
  isLoading?: boolean;
  /** The composed parts: `<Series />`, `<Tooltip />` and your own `useTradingViewChart` parts. */
  children?: ReactNode;
  /**
   * Whether to show the TradingView attribution logo.
   *
   * @defaultValue true
   */
  attributionLogo?: boolean;
};

/**
 * A [Lightweight Charts](https://tradingview.github.io/lightweight-charts/)
 * chart drawn in Cyclone's chart style. The root owns the chart and its
 * themed chrome; series and the tooltip are composed as children. Series
 * colors come from `config` theme keys, as in the other Cyclone charts.
 */
export function TradingViewChart({
  config,
  options,
  isLoading = false,
  attributionLogo = true,
  children,
  ...props
}: TradingViewChartProps) {
  const theme = useTheme();
  const fontsReady = useFontsReady();
  const [chart, setChart] = useState<IChartApi | null>(null);
  const mergedConfig = { ...DEFAULT_CONFIG, ...config };
  const keys = Object.keys(config ?? {});
  const text = resolveColor("subtle", theme);
  const line = resolveColor("hairline", theme);
  const crosshair = resolveColor("primary", theme);

  // A callback ref, so the chart is created once its element and fonts are ready
  const hostRef = useCallback(
    (host: HTMLDivElement | null) => {
      if (!host || !fontsReady) return;

      const instance = createChart(host, {
        autoSize: true,
        // Only takes effect at creation
        layout: { colorParsers: [parseCssColor] }
      });
      setChart(instance);

      return () => {
        removedCharts.add(instance);
        instance.remove();
        setChart(null);
      };
    },
    [fontsReady]
  );

  useEffect(() => {
    if (!chart) return;

    chart.applyOptions(
      getChartTheme({ text, line, crosshair }, attributionLogo)
    );
    // Merged over the theme by Lightweight Charts itself
    if (options) chart.applyOptions(options);
  }, [chart, text, line, crosshair, options, attributionLogo]);

  const getColor = (key?: string) => {
    const index = key ? keys.indexOf(key) : -1;

    return resolveColor(
      (key && mergedConfig[key]?.colors?.[0]) ||
        CHART_DATA_COLORS[Math.max(index, 0) % CHART_DATA_COLORS.length]!,
      theme
    );
  };

  if (!isWeb) {
    // Lightweight Charts draws on a browser canvas.
    return <BodyText color="subtle">Charts only show on the web.</BodyText>;
  }

  return (
    // eslint-disable-next-line react/no-unstable-context-value
    <TradingViewChartContext value={{ chart, config: mergedConfig, getColor }}>
      <YStack
        role="img"
        position="relative"
        width="100%"
        aspectRatio={16 / 9}
        {...props}>
        <div ref={hostRef} style={{ position: "absolute", inset: 0 }} />
        <LoadingIndicator isLoading={isLoading} />
        {!isLoading && children}
      </YStack>
    </TradingViewChartContext>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Series
// ─────────────────────────────────────────────────────────────────────────────

export interface TradingViewChartSeriesProps<T extends SeriesType> {
  /** A Lightweight Charts series type, such as `CandlestickSeries`. */
  type: SeriesDefinition<T>;
  /** Rows in ascending time order. Keep the array stable between renders; setting it refits the time scale. */
  data: SeriesDataItemTypeMap[T][];
  /** The `config` key that colors and labels the series. */
  dataKey?: string;
  /** Lightweight Charts series options, applied over the theme colors. */
  options?: SeriesPartialOptionsMap[T];
  /** Options of the series' price scale, such as `scaleMargins`. */
  priceScale?: DeepPartial<PriceScaleOptions>;
  /** The pane to draw in; a new index adds a pane below. */
  paneIndex?: number;
  /** The series API, for markers, price lines and live `update` calls. */
  ref?: Ref<ISeriesApi<T> | null>;
}

/**
 * A series of any Lightweight Charts type. Built-in types take their colors
 * from `config`: candlestick, bar and baseline series from `up` and `down`,
 * the rest from the `dataKey` entry or the data palette.
 */
function Series<T extends SeriesType>({
  type,
  data,
  dataKey,
  options,
  priceScale,
  paneIndex,
  ref
}: TradingViewChartSeriesProps<T>) {
  const { chart, getColor } = useTradingViewChart();
  const [series, setSeries] = useState<ISeriesApi<T> | null>(null);
  const color = getColor(dataKey);
  const up = getColor("up");
  const down = getColor("down");

  useImperativeHandle<ISeriesApi<T> | null, ISeriesApi<T> | null>(
    ref,
    () => series,
    [series]
  );

  useEffect(() => {
    if (!chart) return;

    const instance = chart.addSeries(type, {}, paneIndex);
    seriesInfo.set(instance, { id: nextSeriesId++, dataKey });
    // eslint-disable-next-line react-hooks/set-state-in-effect, react/set-state-in-effect -- The series lives in the chart, an external system.
    setSeries(instance);

    return () => {
      if (!removedCharts.has(chart)) chart.removeSeries(instance);
      setSeries(null);
    };
  }, [chart, type, paneIndex, dataKey]);

  useEffect(() => {
    if (!series) return;

    series.applyOptions({
      ...getSeriesTheme(type.type, color, up, down),
      ...options
    });
    if (priceScale) series.priceScale().applyOptions(priceScale);
  }, [series, type, color, up, down, options, priceScale]);

  useEffect(() => {
    if (!series) return;

    series.setData(data);
    chart?.timeScale().fitContent();
  }, [chart, series, data]);

  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Tooltip
// ─────────────────────────────────────────────────────────────────────────────

const TOOLTIP_OFFSET = 16;

/**
 * The hover tooltip: the hovered time, then each series' value (open, high,
 * low and close for candlestick and bar series). It follows the crosshair
 * across the chart and flips to the pointer's left on the right half.
 */
function Tooltip() {
  const { chart } = useTradingViewChart();
  const [hover, setHover] = useState<MouseEventParams | null>(null);

  useEffect(() => {
    if (!chart) return;

    chart.subscribeCrosshairMove(setHover);

    return () => {
      if (!removedCharts.has(chart)) chart.unsubscribeCrosshairMove(setHover);
    };
  }, [chart]);

  if (!chart || !hover?.point || hover.time === undefined) return null;

  const items = [...hover.seriesData].filter(
    ([, item]) => "value" in item || "close" in item
  );
  if (items.length === 0) return null;

  const width = chart.chartElement().clientWidth;
  const flip = hover.point.x > width / 2;
  const behaviour = chart.horzBehaviour();

  return (
    <YStack
      position="absolute"
      top={8}
      {...(flip
        ? { right: width - hover.point.x + TOOLTIP_OFFSET }
        : { left: hover.point.x + TOOLTIP_OFFSET })}
      zIndex={30}
      pointerEvents="none"
      minWidth={160}
      gap="xl"
      paddingHorizontal="2xl"
      paddingVertical="xl"
      borderWidth={1}
      borderColor="hairline"
      borderRadius="tooltip"
      backgroundColor="elevated"
      boxShadow={getVariable(getTokens().shadow?.xl)}>
      <BodyText size="xxs" fontWeight="medium" color="ink">
        {behaviour.formatHorzItem(
          behaviour.convertHorzItemToInternal(hover.time)
        )}
      </BodyText>
      {items.map(([series, item]) => (
        <TooltipSeries
          key={seriesInfo.get(series)?.id}
          series={series}
          item={item}
        />
      ))}
    </YStack>
  );
}

// One series' rows: open, high, low and close with the change, or its value
const TooltipSeries = ({
  series,
  item
}: {
  series: ISeriesApi<SeriesType>;
  item: MouseEventParams["seriesData"] extends Map<unknown, infer V>
    ? V
    : never;
}) => {
  const { config, getColor } = useTradingViewChart();
  const dataKey = seriesInfo.get(series)?.dataKey;
  const formatter = series.priceFormatter();

  if ("close" in item) {
    const { open, close } = item;
    const change = open === 0 ? 0 : (close - open) / open;

    return (
      <YStack gap="md">
        {dataKey && (
          <XStack justifyContent="space-between" gap="4xl">
            <BodyText size="xxs" fontWeight="medium" color="ink">
              {config[dataKey]?.label ?? dataKey}
            </BodyText>
            <BodyText
              size="xxs"
              fontFamily="code"
              fontWeight="medium"
              style={{ color: getColor(close >= open ? "up" : "down") }}>
              {percentFormat.format(change)}
            </BodyText>
          </XStack>
        )}
        {PRICE_KEYS.map(key => (
          <TooltipRow
            key={key}
            label={config[key]?.label ?? key}
            value={formatter.format(item[key])}
          />
        ))}
      </YStack>
    );
  }

  // Whitespace rows and custom series data have no single value
  if (!("value" in item)) return null;

  return (
    <TooltipRow
      label={(dataKey && config[dataKey]?.label) ?? dataKey ?? "Value"}
      value={formatter.format(item.value)}
      color={getColor(dataKey)}
    />
  );
};

const TooltipRow = ({
  label,
  value,
  color
}: {
  label: ReactNode;
  value: string;
  color?: string; // marks the row with the series color
}) => (
  <XStack alignItems="center" justifyContent="space-between" gap="4xl">
    <XStack alignItems="center" gap="lg">
      {color && (
        <View
          width={4}
          height={12}
          borderRadius="xs"
          style={{ background: color }}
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

// Every part hangs off the root, so one import covers the whole chart.
TradingViewChart.Series = Series;
TradingViewChart.Tooltip = Tooltip;

/** Direct references for composing chart parts from React Server Components. */
export { Series as TradingViewChartSeries, Tooltip as TradingViewChartTooltip };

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
import {
  createDataTableExpandColumn,
  DataTable,
  DataTableHeader
} from "@cyclone-ui/data-table";
import type { IconProps } from "@cyclone-ui/icons";
import { Alert, Close, Confirm } from "@cyclone-ui/icons";
import { TableCellText } from "@cyclone-ui/table";
import { ToggleText } from "@cyclone-ui/toggle";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import type { ViewProps } from "@tamagui/core";
import { Text, useMedia, View } from "@tamagui/core";
import type {
  ColumnDef,
  ColumnFiltersState,
  HeaderContext,
  Row
} from "@tanstack/react-table";
import type { ComponentType, ReactNode } from "react";
import { useMemo, useState } from "react";

/**
 * How a request ended: `capped` stopped at the output token limit, and
 * `error` failed.
 */
export type AIUsageStatus = "completed" | "capped" | "error";

export interface AIUsageRequest {
  /** The request's ID, such as `req_8f2183`, shown in its details. */
  id: string;
  /** When the request was made. */
  date: Date | string | number;
  /** The endpoint called, such as `/v1/messages`. */
  endpoint: string;
  /** The model that served it. */
  model: string;
  /**
   * Shown before the model's name, such as its logo from `@cyclone-ui/icons`
   * (`Claude`, `OpenAI`, `Gemini`), which is painted in its brand color.
   */
  modelIcon?: ComponentType<IconProps>;
  /** @defaultValue "completed" */
  status?: AIUsageStatus;
  /**
   * Says what happened, such as `Upstream timeout`. The status's label (such
   * as `Completed`) by default.
   */
  statusText?: string;
  inputTokens: number;
  outputTokens: number;
  /** How long the request took, in milliseconds. */
  latency: number;
  /** What the request cost, in US dollars. */
  cost: number;
}

export interface AIUsageListProps extends Omit<ViewProps, "children"> {
  /** The requests, newest first. */
  requests: AIUsageRequest[];
  /** @defaultValue "Request log" */
  title?: string;
}

const STATUS_LABELS: Record<AIUsageStatus, string> = {
  completed: "Completed",
  capped: "Truncated at max tokens",
  error: "Failed"
};

const STATUS_ICONS: Record<AIUsageStatus, ReactNode> = {
  completed: <Confirm size={14} color="currentColor" animated={true} />,
  capped: <Alert size={14} color="currentColor" animated={true} />,
  error: <Close size={14} color="currentColor" animated={true} />
};

type AIUsageFilter = "all" | "capped" | "error";

const FILTERS: { value: AIUsageFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "capped", label: "Capped" },
  { value: "error", label: "Errors" }
];

const time = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23"
});
// Two significant digits under 100: 3.9K, 14K, 187K.
const compact = new Intl.NumberFormat("en-US", { notation: "compact" });
// Four decimals: a request often costs a fraction of a cent.
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 4,
  maximumFractionDigits: 4
});
const seconds = (ms: number, digits: number) =>
  `${(ms / 1000).toFixed(digits)}s`;

// Text colors that follow the hovered row.
const SUBTLE = "subtle group-hover/row:subtle-hovered";
const INK = "ink group-hover/row:ink-hovered";

// Decorative: the model's name follows it.
const ModelIcon = ({
  icon: Icon,
  size = 14,
  color
}: {
  icon?: ComponentType<IconProps>;
  size?: number;
  color: typeof SUBTLE | "ink";
}) =>
  Icon ? (
    <Text display="flex" color={color}>
      <Icon
        aria-hidden={true}
        size={size}
        color="currentColor"
        brandColor={true}
        animated={false}
        variant="filled"
      />
    </Text>
  ) : null;

// Columns hidden on small screens; the request cell shows the time and model.
const COMPACT_HIDDEN = {
  time: false,
  model: false,
  tokens: false,
  latency: false
};

// Lines the first column (and the details) up with its header, which has
// more padding than the cells.
const FIRST_COLUMN_INSET = "xl";

// Numbers line up on the right edge of their column.
const End = ({ children }: { children: ReactNode }) => (
  <View width="100%" alignItems="flex-end">
    {children}
  </View>
);

// Over the numbers, on the right edge of their column.
const EndHeader = (props: HeaderContext<AIUsageRequest, unknown>) => (
  // Takes back the header's own right padding (`3xl`), which the cells don't
  // have. Not `width="100%"`, which would keep the margin from widening it.
  <View flexGrow={1} alignItems="flex-end" marginRight={-13}>
    <DataTableHeader {...props} />
  </View>
);

// The columns that filter by a list of their values. The others hold a
// different value in nearly every row.
const FILTERED = {
  request: (request: AIUsageRequest) => request.endpoint,
  model: (request: AIUsageRequest) => request.model
};

const StatusIcon = ({ status }: { status: AIUsageStatus }) => (
  <Text
    display="flex"
    theme={
      status === "capped"
        ? "warning"
        : status === "error"
          ? "danger"
          : status === "completed"
            ? "success"
            : "subtle"
    }
    color="primary">
    {STATUS_ICONS[status]}
  </Text>
);

const getColumns = (compactLayout: boolean): ColumnDef<AIUsageRequest>[] => [
  {
    id: "time",
    accessorFn: request => new Date(request.date).getTime(),
    enableColumnFilter: false,
    header: DataTableHeader,
    cell: ({ row }) => (
      <TableCellText
        color={SUBTLE}
        fontVariant={["tabular-nums"]}
        marginLeft={FIRST_COLUMN_INSET}>
        {time.format(new Date(row.original.date))}
      </TableCellText>
    )
  },
  {
    id: "request",
    meta: { grow: true },
    accessorFn: FILTERED.request,
    header: DataTableHeader,
    cell: ({ row: { original } }) => {
      const status = original.status ?? "completed";

      return (
        <View
          flexDirection="row"
          alignItems="center"
          gap="xl"
          {...(compactLayout && { marginLeft: FIRST_COLUMN_INSET })}>
          <View
            role="img"
            aria-label={original.statusText ?? STATUS_LABELS[status]}>
            <StatusIcon status={status} />
          </View>
          <View>
            <TableCellText color={INK} fontFamily="code" fontWeight="400">
              {original.endpoint}
            </TableCellText>
            {compactLayout && (
              <View flexDirection="row" alignItems="center" gap="md">
                <TableCellText
                  size="xxs"
                  color={SUBTLE}
                  fontVariant={["tabular-nums"]}>
                  {`${time.format(new Date(original.date))} ·`}
                </TableCellText>
                <ModelIcon color={SUBTLE} icon={original.modelIcon} size={12} />
                <TableCellText size="xxs" color={SUBTLE}>
                  {original.model}
                </TableCellText>
              </View>
            )}
          </View>
        </View>
      );
    }
  },
  {
    id: "model",
    accessorFn: FILTERED.model,
    header: DataTableHeader,
    cell: ({ row: { original } }) => (
      <View flexDirection="row" alignItems="center" gap="lg">
        <ModelIcon color={SUBTLE} icon={original.modelIcon} />
        <TableCellText color={SUBTLE}>{original.model}</TableCellText>
      </View>
    )
  },
  {
    id: "tokens",
    accessorFn: request => request.inputTokens + request.outputTokens,
    enableColumnFilter: false,
    header: EndHeader,
    cell: ({ getValue }) => (
      <End>
        <TableCellText color={SUBTLE} fontVariant={["tabular-nums"]}>
          {compact.format(getValue<number>())}
        </TableCellText>
      </End>
    )
  },
  {
    id: "latency",
    accessorFn: request => request.latency,
    enableColumnFilter: false,
    header: EndHeader,
    cell: ({ row }) => (
      <End>
        <TableCellText color={SUBTLE} fontVariant={["tabular-nums"]}>
          {seconds(row.original.latency, 1)}
        </TableCellText>
      </End>
    )
  },
  {
    id: "cost",
    accessorFn: request => request.cost,
    enableColumnFilter: false,
    header: EndHeader,
    cell: ({ row }) => (
      <End>
        <TableCellText
          color={INK}
          fontWeight="600"
          fontVariant={["tabular-nums"]}>
          {usd.format(row.original.cost)}
        </TableCellText>
      </End>
    )
  },
  createDataTableExpandColumn<AIUsageRequest>()
];

const Detail = ({
  label,
  children
}: {
  label: string;
  children: ReactNode;
}) => (
  <View gap="sm" minWidth={0}>
    <BodyText size="xxs" color="subtle">
      {label}
    </BodyText>
    {children}
  </View>
);

const renderDetails = ({ original }: Row<AIUsageRequest>) => (
  <View
    display="grid"
    gridTemplateColumns="repeat(3, minmax(0, 1fr)) max-sm:repeat(2, minmax(0, 1fr))"
    rowGap="4xl"
    columnGap="3xl"
    marginLeft={FIRST_COLUMN_INSET}
    paddingBottom="lg">
    <Detail label="Request ID">
      {/* Nested, so the line box (and baseline) matches the other details. */}
      <BodyText size="xs" color="ink">
        <Text fontFamily="code" fontWeight="400">
          {original.id}
        </Text>
      </BodyText>
    </Detail>
    <Detail label="Model">
      <View flexDirection="row" alignItems="center" gap="lg">
        <ModelIcon icon={original.modelIcon} color="ink" />
        <BodyText size="xs" color="ink">
          {original.model}
        </BodyText>
      </View>
    </Detail>
    <Detail label="Status">
      <BodyText size="xs" color="ink">
        {original.statusText ?? STATUS_LABELS[original.status ?? "completed"]}
      </BodyText>
    </Detail>
    <Detail label="Input tokens">
      <BodyText size="xs" color="ink" fontVariant={["tabular-nums"]}>
        {compact.format(original.inputTokens)}
      </BodyText>
    </Detail>
    <Detail label="Output tokens">
      <BodyText size="xs" color="ink" fontVariant={["tabular-nums"]}>
        {compact.format(original.outputTokens)}
      </BodyText>
    </Detail>
    <Detail label="Latency">
      <BodyText size="xs" color="ink" fontVariant={["tabular-nums"]}>
        {seconds(original.latency, 2)}
      </BodyText>
    </Detail>
  </View>
);

/**
 * A log of AI API requests: each row shows the request's time, status,
 * endpoint, model, tokens, latency and cost, and expands to show its ID,
 * status and token split. Every column sorts, and the endpoint and model
 * columns filter. The header totals the shown requests' cost, and All, Capped
 * and Errors filters narrow the list.
 */
export function AIUsageList({
  requests,
  title = "Request log",
  ...props
}: AIUsageListProps) {
  const [filter, setFilter] = useState<AIUsageFilter>("all");
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  // One request open at a time.
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const compactLayout = Boolean(
    (useMedia() as Record<string, boolean>)["max-sm"]
  );
  const columns = useMemo(() => getColumns(compactLayout), [compactLayout]);

  const data = useMemo(
    () =>
      filter === "all"
        ? requests
        : requests.filter(request => request.status === filter),
    [filter, requests]
  );
  // The rows left by the column filters, whose values are the unchecked ones.
  const visible = data.filter(request =>
    columnFilters.every(
      ({ id, value }) =>
        !(value as string[]).includes(
          FILTERED[id as keyof typeof FILTERED](request)
        )
    )
  );
  const billed = visible.reduce((total, request) => total + request.cost, 0);

  return (
    <View gap="3xl" {...props}>
      <View
        flexDirection="row"
        flexWrap="wrap"
        alignItems="flex-end"
        justifyContent="space-between"
        gap="2xl">
        <View gap="xs">
          <BodyText render="h2" size="md" color="emphasis" fontWeight="medium">
            {title}
          </BodyText>
          <View flexDirection="row" gap="2xl">
            <BodyText size="sm" color="subtle">
              {`Last ${visible.length} ${visible.length === 1 ? "call" : "calls"}`}
            </BodyText>
            <BodyText size="sm" color="subtle" fontVariant={["tabular-nums"]}>
              {`${usd.format(billed)} billed`}
            </BodyText>
          </View>
        </View>
        <ToggleGroup
          aria-label="Filter requests"
          size="sm"
          allowEmpty={false}
          value={filter}
          onValueChange={value => setFilter(value as AIUsageFilter)}>
          {FILTERS.map(item => (
            <ToggleGroup.Item key={item.value} value={item.value}>
              {(pressed: boolean) => (
                <ToggleText textSize="sm" active={pressed}>
                  {item.label}
                </ToggleText>
              )}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup>
      </View>
      <DataTable<AIUsageRequest>
        pageSize={false}
        renderExpandedRow={renderDetails}
        options={{
          data,
          columns,
          getRowId: request => request.id,
          state: {
            expanded: expandedId ? { [expandedId]: true } : {},
            columnVisibility: compactLayout ? COMPACT_HIDDEN : {},
            columnFilters
          },
          onColumnFiltersChange: setColumnFilters,
          onExpandedChange: updater => {
            const current = expandedId ? { [expandedId]: true } : {};
            const next = (
              typeof updater === "function" ? updater(current) : updater
            ) as Record<string, boolean>;

            setExpandedId(
              Object.keys(next).find(id => next[id] && id !== expandedId) ??
                null
            );
          }
        }}
      />
    </View>
  );
}

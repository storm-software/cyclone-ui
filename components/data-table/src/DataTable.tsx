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
import type { ButtonProps } from "@cyclone-ui/button";
import { Button } from "@cyclone-ui/button";
import { Checkbox } from "@cyclone-ui/checkbox";
import { ContextMenu } from "@cyclone-ui/context-menu";
import { Empty } from "@cyclone-ui/empty";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import { HeadingExtraSmallText } from "@cyclone-ui/heading-text";
import { useNonce } from "@cyclone-ui/helpers/nonce";
import {
  ChevronRight,
  Close,
  DotsVertical,
  FilterAlt,
  SortAscending,
  SortDescending
} from "@cyclone-ui/icons";
import { Pagination } from "@cyclone-ui/pagination";
import { Popover } from "@cyclone-ui/popover";
import {
  SCROLL_VIEW_CLASS_NAME,
  SCROLL_VIEW_STYLES,
  ScrollView
} from "@cyclone-ui/scroll-view";
import { SearchInput } from "@cyclone-ui/search-input";
import { Select } from "@cyclone-ui/select";
import type { CallbackContext, FieldAtoms } from "@cyclone-ui/state/form";
import type { TableProps } from "@cyclone-ui/table";
import { Table, useTableContext } from "@cyclone-ui/table";
import { matchSorter } from "@stryke/helpers/match-sorter";
import { titleCase } from "@stryke/string-format/title-case";
import { isNumber } from "@stryke/type-checks/is-number";
import type { SelectOption } from "@stryke/types/form";
import type {
  ColorTokens,
  TamaguiElement,
  ThemeName,
  ThemeTokens
} from "@tamagui/core";
import {
  createStyledContext,
  getTokens,
  getVariableValue,
  isWeb,
  useTheme,
  View
} from "@tamagui/core";
import { withStaticProperties } from "@tamagui/helpers";
import { XStack, YStack } from "@tamagui/stacks";
import type {
  CellContext,
  Column,
  ColumnDef,
  ColumnFiltersState,
  ColumnOrderState,
  HeaderContext,
  OnChangeFn,
  PaginationState,
  Table as ReactTable,
  Row,
  RowData,
  RowSelectionState,
  SortingState,
  TableOptions
} from "@tanstack/react-table";
import {
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { Dispatch, Key, ReactNode, SetStateAction } from "react";
import {
  cloneElement,
  forwardRef,
  Fragment,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";

declare module "@tanstack/react-table" {
  // Type parameters must match `@tanstack/table-core`'s declaration exactly.
  // eslint-disable-next-line unused-imports/no-unused-vars, ts/no-unused-vars -- Module augmentation must retain the upstream type parameter names.
  interface ColumnMeta<TData extends RowData, TValue> {
    facetFn?: (data: TData) => string;

    /**
     * Gives this column the table's spare width, instead of the last column.
     */
    grow?: boolean;

    /**
     * Tints the column, header included, with this color, such as
     * `data-blue-emphasis`.
     */
    color?: DataTableColor;
  }
}

// Filter values are facet keys, so rows whose accessor values differ but
// share a facet (e.g. same `userName`) are filtered together.
const getFacetKey = <TData extends RowData>(
  value: any,
  facetFn?: (data: TData) => string
) => String(facetFn?.(value) ?? value);

const getDefaultFilterFn =
  <TData extends RowData>(facetFn?: (data: TData) => string) =>
  (row: Row<TData>, columnId: string, filterValues: string[] = []) =>
    !filterValues.includes(getFacetKey(row.getValue(columnId), facetFn));

export interface DataTableContextProps {
  sorting: SortingState;
  setSorting: Dispatch<SetStateAction<SortingState>>;
  columnFilters: ColumnFiltersState;
  setColumnFilters: Dispatch<SetStateAction<ColumnFiltersState>>;
  pagination: PaginationState;
  setPagination: Dispatch<SetStateAction<PaginationState>>;
  selectedRows: Row<any>[];
}

export const DataTableContext = createStyledContext<DataTableContextProps>({
  sorting: [] as SortingState,
  setSorting: () => {},
  columnFilters: [] as ColumnFiltersState,
  setColumnFilters: () => {},
  pagination: { pageIndex: 0, pageSize: 10 },
  setPagination: () => {},
  selectedRows: [] as Row<any>[]
} as const);

export type DataTableOptions<TData = any> = Partial<TableOptions<TData>> &
  Omit<TableOptions<TData>, "getCoreRowModel">;

export interface DataTableRowAction {
  value: string;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;

  /**
   * Colors the item's text and icon with this theme, such as `danger` for a
   * destructive action like Delete.
   */
  theme?: ThemeName;
}

export type DataTableVariant = "standard" | "card";

export type DataTableColor = ColorTokens | ThemeTokens;

export type DataTableColorPattern = "lines" | "solid";

export interface DataTableProps<TData extends RowData> extends TableProps {
  options: DataTableOptions<TData>;
  pageSize?: number | null | false;
  resizable?: boolean;

  /**
   * Lets columns be reordered by dragging their header onto another header.
   * The selection and actions columns stay pinned to the edges.
   */
  reorderable?: boolean;

  /**
   * `standard` divides rows with hairlines; `card` draws the header, each row
   * and the pagination footer as separate rounded cards.
   */
  variant?: DataTableVariant;

  /**
   * Keeps the header in view while the rows scroll under it. The table then
   * scrolls inside `maxHeight` (`80vh` by default, 480px on native).
   */
  stickyHeader?: boolean;

  /**
   * Fills the header and the pagination footer with the `surface` color. On by
   * default with `stickyHeader`, where `false` makes the header see-through and
   * rows can flash behind it while they scroll. Cards are always filled.
   */
  solidHeaderFooter?: boolean;

  /**
   * Tints a row with the returned color, such as `data-red-emphasis`. Tint a
   * column with its `meta.color`.
   */
  getRowColor?: (row: Row<TData>) => DataTableColor | undefined;

  /**
   * How row and column colors are drawn: `lines` is a faint wash with diagonal
   * lines that lean one way for rows and the other for columns, `solid` is the
   * wash alone. Native always draws `solid`.
   */
  colorPattern?: DataTableColorPattern;

  /**
   * Adds a trailing column whose button opens a menu of these actions, or of
   * the actions returned for each row. Rows without any actions show no button.
   */
  rowActions?:
    DataTableRowAction[] | ((row: Row<TData>) => DataTableRowAction[]);

  /**
   * Called with the selected action's `value` and its row.
   */
  onRowAction?: (value: string, row: Row<TData>) => void;

  /**
   * Makes rows expandable: renders a row's details in a full-width row under
   * it. A leading column gets a button that expands and collapses each row,
   * and clicking the row does too. Put `createDataTableExpandColumn()` in
   * `options.columns` to place that column yourself, and pass
   * `options.getRowCanExpand` to limit which rows expand.
   */
  renderExpandedRow?: (row: Row<TData>) => ReactNode;

  /**
   * Actions (`DataTable.SelectionAction`) shown in the bar above the column
   * headers while rows are selected.
   */
  children?: ReactNode;
}

const SELECTION_COLUMN_ID = "__selection";
const ACTIONS_COLUMN_ID = "__actions";
const EXPAND_COLUMN_ID = "__expand";
const UTILITY_COLUMN_IDS = new Set([
  SELECTION_COLUMN_ID,
  ACTIONS_COLUMN_ID,
  EXPAND_COLUMN_ID
]);

// A row click toggles its details, except on a control inside it.
const ROW_CONTROL_SELECTOR =
  'a, button, input, label, select, textarea, [role="button"], [role="checkbox"]';

// Not `surface-active`: it is mid-grey in light mode, which hides muted text.
const SELECTED_BACKGROUND = "ink-active/8";

// Cards are drawn on the cells: a `tr` can't be rounded.
const getCardCellProps = (index: number, count: number) => ({
  backgroundColor: "surface",
  borderBottomWidth: 0,
  ...(index === 0
    ? { borderTopLeftRadius: "card", borderBottomLeftRadius: "card" }
    : {}),
  ...(index === count - 1
    ? { borderTopRightRadius: "card", borderBottomRightRadius: "card" }
    : {})
});

// `color` is a CSS color. Drawn as an image, so it lies over the hover and
// selection backgrounds instead of replacing them.
const TINT_PATTERNS: Record<
  DataTableColorPattern,
  (color: string, angle: number) => string
> = {
  lines: (color, angle) =>
    `repeating-linear-gradient(${angle}deg, ${fade(color, 22)} 0 1px, ${fade(color, 7)} 1px 7px)`,
  solid: color => `linear-gradient(${fade(color, 12)}, ${fade(color, 12)})`
};

const TINT_ANGLES = { row: 45, column: -45 } as const;

const fade = (color: string, percent: number) =>
  `color-mix(in oklab, ${color} ${percent}%, transparent)`;

/** Props that tint a row or a column's cell. */
const useTint = (pattern: DataTableColorPattern) => {
  const theme = useTheme() as Record<string, unknown>;

  return (
    axis: keyof typeof TINT_ANGLES,
    color: DataTableColor | undefined
  ): { style?: { backgroundImage: string }; backgroundColor?: any } => {
    if (!color) {
      return {};
    }
    if (!isWeb) {
      return { backgroundColor: `${color}/12` };
    }

    const name = String(color);
    const cssColor = theme[name]
      ? `var(--${name})`
      : String(
          getVariableValue(
            (getTokens().color as Record<string, any>)[name] ?? name
          )
        );

    return {
      style: {
        backgroundImage: TINT_PATTERNS[pattern](cssColor, TINT_ANGLES[axis])
      }
    };
  };
};

const getSelectionColumn = <TData extends RowData>(): ColumnDef<TData> => ({
  id: SELECTION_COLUMN_ID,
  size: 56,
  enableColumnFilter: false,
  enableResizing: false,
  enableSorting: false,
  header: ({ table }) => {
    const pageRows = table.getRowModel().rows;
    const hasSelectableRows = pageRows.some(row => row.getCanSelect());
    const checked = table.getIsAllPageRowsSelected()
      ? true
      : table.getIsSomePageRowsSelected()
        ? "indeterminate"
        : false;

    return (
      <View width="100%" alignItems="center" justifyContent="center">
        <Checkbox
          name="data-table-select-all"
          size="sm"
          aria-label="Select all rows on this page"
          checked={checked}
          disabled={!hasSelectableRows}
          onCheckedChange={nextChecked =>
            table.toggleAllPageRowsSelected(nextChecked === true)
          }
        />
      </View>
    );
  },
  cell: ({ row }) => (
    <View width="100%" alignItems="center" justifyContent="center">
      <Checkbox
        name={`data-table-select-row-${row.id}`}
        size="sm"
        aria-label={`Select row ${row.index + 1}`}
        checked={row.getIsSelected()}
        disabled={!row.getCanSelect()}
        onCheckedChange={checked => row.toggleSelected(checked === true)}
      />
    </View>
  )
});

const DataTableRowActions = <TData extends RowData>({
  row,
  actions,
  onAction
}: {
  row: Row<TData>;
  actions: DataTableRowAction[];
  onAction?: (value: string, row: Row<TData>) => void;
}) => {
  const [open, setOpen] = useState(false);

  if (actions.length === 0) {
    return null;
  }

  return (
    <View width="100%" alignItems="flex-end" justifyContent="center">
      <ContextMenu
        open={open}
        onOpenChange={setOpen}
        placement="bottom-end"
        onValueChange={(value: any) => {
          setOpen(false);
          onAction?.(value, row);
        }}>
        <ContextMenu.Trigger asChild={true}>
          <Button
            theme="base"
            variant="ghost"
            ghostOpacity={0.4}
            circular={true}
            tight={true}
            color="primary"
            size="6xl"
            padding="lg"
            aria-label={`Actions for row ${row.index + 1}`}
            tooltip="Show row actions">
            <Button.Icon>
              <DotsVertical size="2xl" />
            </Button.Icon>
          </Button>
        </ContextMenu.Trigger>
        <ContextMenu.Content>
          {actions.map(action => (
            <ContextMenu.Item
              key={action.value}
              aria-label={action.label}
              value={action.value}
              disabled={action.disabled}
              theme={action.theme}>
              {action.icon && (
                // Flex centers an SVG, which would otherwise sit on the baseline.
                <ContextMenu.Item.Icon display="flex" alignItems="center">
                  {/* Icons default to black; follow the item's text color. */}
                  {isValidElement<{ color?: string }>(action.icon)
                    ? cloneElement(action.icon, {
                        color: action.icon.props.color ?? "currentColor"
                      })
                    : action.icon}
                </ContextMenu.Item.Icon>
              )}
              <ContextMenu.Item.Label>{action.label}</ContextMenu.Item.Label>
            </ContextMenu.Item>
          ))}
        </ContextMenu.Content>
      </ContextMenu>
    </View>
  );
};

const DataTableExpandButton = <TData extends RowData>({
  row,
  column
}: CellContext<TData, unknown>) => {
  const expanded = row.getIsExpanded();

  return row.getCanExpand() ? (
    // The last column fills the table's spare width: keep the button at its end.
    <View
      width="100%"
      alignItems={column.getIsLastColumn() ? "flex-end" : "center"}
      justifyContent="center">
      <Button
        theme="base"
        variant="ghost"
        circular={true}
        tight={true}
        size="6xl"
        padding="lg"
        aria-expanded={expanded}
        aria-label={`${expanded ? "Collapse" : "Expand"} row ${row.index + 1}`}
        onPress={() => row.toggleExpanded()}>
        <View transition="200ms" rotate={expanded ? "90deg" : "0deg"}>
          <Button.Icon>
            <ChevronRight size="2xl" />
          </Button.Icon>
        </View>
      </Button>
    </View>
  ) : null;
};

/**
 * The column of expand buttons for a data table with `renderExpandedRow`. The
 * table adds it as its first column; include it in `options.columns` to put
 * it somewhere else, such as last.
 */
export const createDataTableExpandColumn = <
  TData extends RowData
>(): ColumnDef<TData> => ({
  id: EXPAND_COLUMN_ID,
  size: 56,
  enableColumnFilter: false,
  enableResizing: false,
  enableSorting: false,
  header: () => null,
  cell: DataTableExpandButton
});

const getActionsColumn = <TData extends RowData>(
  rowActions: NonNullable<DataTableProps<TData>["rowActions"]>,
  onRowAction: DataTableProps<TData>["onRowAction"]
): ColumnDef<TData> => ({
  id: ACTIONS_COLUMN_ID,
  size: 56,
  enableColumnFilter: false,
  enableResizing: false,
  enableSorting: false,
  header: () => null,
  cell: ({ row }) => (
    <DataTableRowActions
      row={row}
      actions={typeof rowActions === "function" ? rowActions(row) : rowActions}
      onAction={onRowAction}
    />
  )
});

interface ContentSizedCell {
  dataset: { columnId?: string };
  getBoundingClientRect: () => { width: number };
  scrollWidth: number;
  style: { width: string };
}

interface ContentSizedTableElement {
  querySelectorAll: (selector: string) => ArrayLike<ContentSizedCell>;
  style: {
    maxWidth: string;
    minWidth: string;
    tableLayout: string;
    width: string;
  };
}

interface ContentResizeObserver {
  disconnect: () => void;
  observe: (element: ContentSizedCell) => void;
}

type ContentResizeObserverConstructor = new (
  callback: () => void
) => ContentResizeObserver;

const useContentSizedColumns = (enabled: boolean, growColumnId?: string) => {
  const tableRef = useRef<ContentSizedTableElement | null>(null);

  const measureColumns = useCallback(() => {
    if (!enabled) {
      return;
    }

    const tableElement = tableRef.current;

    if (!tableElement?.querySelectorAll) {
      return;
    }

    const cells = Array.from(tableElement.querySelectorAll("[data-column-id]"));
    const headerCells = Array.from(
      tableElement.querySelectorAll("thead [data-column-id]")
    );

    tableElement.style.width = "max-content";
    tableElement.style.minWidth = "0px";
    tableElement.style.maxWidth = "none";
    tableElement.style.tableLayout = "auto";

    cells.forEach(cell => {
      cell.style.width = "auto";
    });

    const widths = cells.reduce((result, cell) => {
      const columnId = cell.dataset.columnId;

      if (columnId) {
        result.set(
          columnId,
          // Not `scrollWidth`, which rounds: a cell 149.4px wide would get
          // 149px and wrap its text.
          Math.max(
            result.get(columnId) ?? 0,
            Math.ceil(cell.getBoundingClientRect().width)
          )
        );
      }

      return result;
    }, new Map<string, number>());

    const fillColumnId = growColumnId ?? headerCells.at(-1)?.dataset.columnId;
    const intrinsicTableWidth = headerCells.reduce((width, cell) => {
      const columnId = cell.dataset.columnId;

      return width + (columnId ? (widths.get(columnId) ?? 0) : 0);
    }, 0);

    cells.forEach(cell => {
      const columnId = cell.dataset.columnId;
      const width = columnId ? widths.get(columnId) : undefined;

      if (width && columnId !== fillColumnId) {
        cell.style.width = `${width}px`;
      }
    });

    tableElement.style.width = "100%";
    tableElement.style.minWidth = `${intrinsicTableWidth}px`;
    tableElement.style.tableLayout = "fixed";
  }, [enabled, growColumnId]);

  useLayoutEffect(measureColumns);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const tableElement = tableRef.current;
    // `unknown` first: intersecting with `typeof globalThis` would keep the
    // DOM `ResizeObserver`, whose `observe` only takes a DOM `Element`.
    const ResizeObserverImpl = (
      globalThis as unknown as {
        ResizeObserver?: ContentResizeObserverConstructor;
      }
    ).ResizeObserver;

    if (!tableElement?.querySelectorAll || !ResizeObserverImpl) {
      return;
    }

    let animationFrame: number | undefined;
    const observer = new ResizeObserverImpl(() => {
      if (animationFrame !== undefined) {
        cancelAnimationFrame(animationFrame);
      }

      animationFrame = requestAnimationFrame(measureColumns);
    });

    animationFrame = requestAnimationFrame(measureColumns);

    Array.from(tableElement.querySelectorAll("[data-column-id] *")).forEach(
      element => observer.observe(element)
    );

    return () => {
      observer.disconnect();

      if (animationFrame !== undefined) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, [enabled, measureColumns]);

  return tableRef;
};

interface WrappingRowElement {
  children: ArrayLike<{ offsetHeight: number; offsetTop: number }>;
}

/** Whether a wrapping row's items take more than one line. Web only. */
const useWrapped = () => {
  const rowRef = useRef<WrappingRowElement | null>(null);
  // ponytail: native can't measure this way and is nearly always a phone, where
  // the rows wrap, so it counts as wrapped.
  const [wrapped, setWrapped] = useState(!isWeb);

  useLayoutEffect(() => {
    const row = rowRef.current;
    const ResizeObserverImpl = (
      globalThis as unknown as {
        ResizeObserver?: new (callback: () => void) => {
          disconnect: () => void;
          observe: (element: unknown) => void;
        };
      }
    ).ResizeObserver;

    if (!row?.children || !ResizeObserverImpl) {
      return;
    }

    const measure = () => {
      const items = Array.from(row.children);
      const first = items[0];
      const last = items.at(-1);

      setWrapped(
        !!first &&
          !!last &&
          last.offsetTop >= first.offsetTop + first.offsetHeight
      );
    };
    const observer = new ResizeObserverImpl(measure);

    measure();
    // The items too: their text changes with the page and the filters.
    [row, ...Array.from(row.children)].forEach(element =>
      observer.observe(element)
    );

    return () => observer.disconnect();
  });

  return [rowRef, wrapped] as const;
};

const useInitialContentSizedColumns = <TData extends RowData>(
  tableRef: { current: ContentSizedTableElement | null },
  table: ReactTable<TData>,
  enabled: boolean
) => {
  const measuredColumnsRef = useRef<string | undefined>(undefined);
  const columnIds = table
    .getVisibleLeafColumns()
    .map(column => column.id)
    .join("\0");

  useLayoutEffect(() => {
    const tableElement = tableRef.current;

    if (
      !enabled ||
      measuredColumnsRef.current === columnIds ||
      !tableElement?.querySelectorAll
    ) {
      return;
    }

    measuredColumnsRef.current = columnIds;

    const columnWidthPadding = getVariableValue(getTokens().space.xl);

    const widths = Array.from(
      tableElement.querySelectorAll("[data-column-id]")
    ).reduce((result, cell) => {
      const columnId = cell.dataset.columnId;

      if (columnId) {
        result.set(
          columnId,
          Math.max(result.get(columnId) ?? 0, Math.ceil(cell.scrollWidth))
        );
      }

      return result;
    }, new Map<string, number>());

    table.setColumnSizing(current => {
      const next = { ...current };
      let changed = false;

      table.getVisibleLeafColumns().forEach(column => {
        const measuredWidth = widths.get(column.id);
        const initialWidth = measuredWidth
          ? measuredWidth + columnWidthPadding
          : undefined;

        if (
          initialWidth &&
          current[column.id] === undefined &&
          initialWidth > column.getSize()
        ) {
          next[column.id] = initialWidth;
          changed = true;
        }
      });

      return changed ? next : current;
    });
  }, [columnIds, enabled, table, tableRef]);
};

// Room above the table, inside the scroll container that would clip it, for
// header buttons taller than their row. Taken back with a negative margin.
const HEADER_OVERFLOW = 6;

// Hides the rows that scrolled past the sticky header, which can be
// see-through. `shift` is how far the header moves before it sticks.
// ponytail: browsers scroll before this runs, so rows can flash behind a
// see-through header; `solidHeaderFooter` covers them.
const clipScrolledRows = (event: any, shift: number) => {
  const hidden = event.currentTarget.scrollTop - shift;

  event.currentTarget.querySelector("tbody").style.clipPath =
    hidden > 0 ? `inset(${hidden}px -100vmax -100vmax)` : "";
};

/**
 * Scrolls a table that is wider than its container sideways, and one taller
 * than `maxHeight` vertically (on native, the body does that itself).
 */
const TableScroller = ({
  maxHeight,
  headerOverflow,
  headerShift,
  children
}: {
  maxHeight?: DataTableProps<any>["maxHeight"];
  headerOverflow: number;
  headerShift: number;
  children: ReactNode;
}) => {
  const nonce = useNonce();

  return isWeb ? (
    <View
      maxWidth="100%"
      marginTop={-headerOverflow}
      overflowX="auto"
      className={SCROLL_VIEW_CLASS_NAME}
      {...(maxHeight === undefined
        ? { overflowY: "hidden" }
        : {
            maxHeight,
            onScroll: (event: any) => clipScrolledRows(event, headerShift),
            overflowY: "auto",
            style: {
              // Keeps the sticky header's z-index inside the table.
              isolation: "isolate",
              // Rows focused by keyboard stop below the sticky header.
              scrollPaddingTop: 96
            } as any
          })}>
      <style nonce={nonce}>{SCROLL_VIEW_STYLES}</style>
      {children}
    </View>
  ) : (
    <ScrollView
      horizontal={true}
      size="lg"
      contentContainerStyle={{ flexGrow: 1 }}>
      {children}
    </ScrollView>
  );
};

function DataTableImpl<TData extends RowData>({
  options,
  pageSize = 100,
  resizable = false,
  reorderable = false,
  variant = "standard",
  stickyHeader = false,
  solidHeaderFooter = stickyHeader,
  getRowColor,
  colorPattern = "lines",
  rowActions,
  onRowAction,
  renderExpandedRow,
  children,
  ...rest
}: DataTableProps<TData>) {
  // Native has no table layout to line the columns up, so each takes its size.
  const fixedColumns = resizable || !isWeb;
  const card = variant === "card";
  const cardGap = Number(getVariableValue(getTokens().space["2xl"]));
  // A solid header is tall enough for its buttons, and sticks to the very top so
  // that no rows show above it.
  const headerOverflow = solidHeaderFooter ? 0 : HEADER_OVERFLOW;
  const headerShift = solidHeaderFooter && card ? cardGap : 0;
  const getTint = useTint(colorPattern);

  // Margins (and their `m*` shorthands) space the whole data table,
  // pagination included, not just the scrolling table.
  const margins: Record<string, unknown> = {};
  const tableProps: Record<string, unknown> = {};
  Object.entries(rest).forEach(([key, value]) => {
    (/^m(?:argin|[belrstxy]?$)/.test(key) ? margins : tableProps)[key] = value;
  });

  let maxHeight: DataTableProps<TData>["maxHeight"];
  if (stickyHeader) {
    // Native has no `vh`.
    maxHeight = rest.maxHeight ?? (isWeb ? "80vh" : 480);
    delete tableProps.maxHeight;
  }

  const data = options.data;
  const [ownSorting, setSorting] = useState<SortingState>([]);
  const [ownColumnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  // The headers read these from the context, so it needs the controlled ones.
  const sorting = options.state?.sorting ?? ownSorting;
  const columnFilters = options.state?.columnFilters ?? ownColumnFilters;
  const [columnOrder, setColumnOrder] = useState<ColumnOrderState>(
    () => options.initialState?.columnOrder ?? []
  );
  const [draggedColumn, setDraggedColumn] = useState<string | null>(null);
  const [dropColumn, setDropColumn] = useState<string | null>(null);
  const [hoveredResizer, setHoveredResizer] = useState<string | null>(null);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize:
      isNumber(pageSize) && pageSize > 0
        ? Math.min(pageSize, data.length)
        : Math.min(100, data.length)
  });
  const rowSelectionEnabled =
    options.enableRowSelection !== undefined &&
    options.enableRowSelection !== false;

  const expandable = Boolean(renderExpandedRow);
  const columns = useMemo(
    () => [
      ...(rowSelectionEnabled ? [getSelectionColumn<TData>()] : []),
      ...(expandable &&
      !options.columns.some(column => column.id === EXPAND_COLUMN_ID)
        ? [createDataTableExpandColumn<TData>()]
        : []),
      ...options.columns.map(column => ({
        filterFn: getDefaultFilterFn<TData>(column.meta?.facetFn),
        ...column
      })),
      ...(rowActions ? [getActionsColumn(rowActions, onRowAction)] : [])
    ],
    [options.columns, rowSelectionEnabled, expandable, rowActions, onRowAction]
  );

  const handleRowSelectionChange = useCallback<OnChangeFn<RowSelectionState>>(
    updater => {
      setRowSelection(updater);
      options.onRowSelectionChange?.(updater);
    },
    [options.onRowSelectionChange]
  );

  // const columnHelper = useMemo(() => createColumnHelper<TData>(), []);

  const table = useReactTable<TData>({
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    // Without a page size every row shows: there are no controls to page.
    getPaginationRowModel: pageSize ? getPaginationRowModel() : undefined,
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    onColumnFiltersChange: setColumnFilters,
    onSortingChange: setSorting,
    onColumnOrderChange: setColumnOrder,
    onPaginationChange: setPagination,
    manualPagination: false,
    columnResizeMode: "onChange",
    getRowCanExpand: () => expandable,
    ...options,
    state: {
      sorting,
      columnFilters,
      columnOrder,
      pagination,
      rowSelection,
      ...options.state
    },
    onRowSelectionChange: handleRowSelectionChange,
    enableRowSelection: rowSelectionEnabled
      ? options.enableRowSelection
      : false,
    enableColumnResizing: resizable,
    columns,
    data
  });

  const growColumnId = table
    .getVisibleLeafColumns()
    .find(column => column.columnDef.meta?.grow)?.id;
  const tableRef = useContentSizedColumns(!resizable, growColumnId);
  useInitialContentSizedColumns(tableRef, table, resizable && isWeb);
  // A native cell is a flex item: in a table narrower than its container the
  // `grow` column takes the rest, or every data column its share of it.
  const getColumnStyle = (column: Column<TData>) => {
    const width = column.getSize();
    const grows = growColumnId
      ? column.id === growColumnId
      : !UTILITY_COLUMN_IDS.has(column.id);

    return (isWeb ? { width } : { width, flexGrow: grows ? width : 0 }) as any;
  };

  const getCellTintProps = (column: Column<TData>) => {
    const { style, ...tint } = getTint("column", column.columnDef.meta?.color);

    return {
      ...tint,
      style: {
        ...style,
        ...(fixedColumns ? getColumnStyle(column) : undefined)
      }
    };
  };

  const leafColumnIds = table.getVisibleLeafColumns().map(column => column.id);
  const isReorderable = (column: Column<TData>) =>
    reorderable &&
    column.columns.length === 0 &&
    !UTILITY_COLUMN_IDS.has(column.id);

  const handleColumnDragEnd = () => {
    setDraggedColumn(null);
    setDropColumn(null);
  };

  const handleColumnDrop = (targetId: string) => {
    if (draggedColumn && draggedColumn !== targetId) {
      table.setColumnOrder(() => {
        const ids = table.getAllLeafColumns().map(column => column.id);
        const next = ids.filter(id => id !== draggedColumn);
        // Taking the target's old index lands the column past it in the
        // direction it was dragged.
        next.splice(ids.indexOf(targetId), 0, draggedColumn);

        return next;
      });
    }

    handleColumnDragEnd();
  };

  const headerGroups = table.getHeaderGroups();
  const tableRows = table.getRowModel().rows;
  const pageCount = table.getPageCount();
  const selectedRows = table.getSelectedRowModel().rows;
  const columnCount = table.getVisibleLeafColumns().length;
  // Details start under the first data column, past the selection and expand
  // columns, like the row's own content.
  const detailOffset = Math.max(
    0,
    table
      .getVisibleLeafColumns()
      .findIndex(
        column =>
          column.id !== SELECTION_COLUMN_ID && column.id !== EXPAND_COLUMN_ID
      )
  );

  // Native has no sticky position: the rows scroll in their own view instead.
  const scrollBody = (body: ReactNode) =>
    stickyHeader && !isWeb ? (
      <ScrollView size="lg" maxHeight={maxHeight} nestedScrollEnabled={true}>
        {body}
      </ScrollView>
    ) : (
      body
    );

  return (
    <DataTableContext.Provider
      sorting={sorting}
      setSorting={setSorting}
      columnFilters={columnFilters}
      setColumnFilters={setColumnFilters}
      pagination={pagination}
      setPagination={setPagination}
      selectedRows={selectedRows}>
      <YStack {...margins}>
        {/* Columns never shrink below their content; a table wider than its
            container scrolls sideways instead of overflowing it. The scrollbar
            is the themed one from `ScrollView`. */}
        <TableScroller
          maxHeight={maxHeight}
          headerOverflow={headerOverflow}
          headerShift={headerShift}>
          <Table
            ref={tableRef as any}
            {...(isWeb
              ? { width: resizable ? table.getTotalSize() : "100%" }
              : { minWidth: table.getTotalSize(), flexGrow: 1 })}
            maxWidth="none"
            alignCells={{ x: "start", y: "center" }}
            alignHeaderCells={{ x: "start", y: "center" }}
            {...{ sizing: "content" }}
            // Clipping would cut off header buttons, and hold the sticky header.
            {...(isWeb
              ? { overflow: "visible", marginTop: headerOverflow }
              : {})}
            {...tableProps}
            style={
              [
                rest.style,
                {
                  borderCollapse: "separate",
                  borderSpacing: card ? `0 ${cardGap}px` : 0
                },
                resizable
                  ? {
                      tableLayout: "fixed",
                      width: table.getTotalSize()
                    }
                  : undefined
              ] as any
            }>
            {/* Fixed layout sizes columns from the first row, which is the
              full-width selection bar while rows are selected. */}
            {isWeb && (
              <colgroup>
                {table.getVisibleLeafColumns().map(column => (
                  <col
                    key={column.id}
                    data-column-id={column.id}
                    style={resizable ? { width: column.getSize() } : undefined}
                  />
                ))}
              </colgroup>
            )}
            <Table.Header
              {...(stickyHeader && isWeb
                ? {
                    position: "sticky",
                    // Where it starts, unless it closes the gap above.
                    top: headerOverflow + (card ? cardGap : 0) - headerShift,
                    zIndex: "20"
                  }
                : {})}>
              {selectedRows.length > 0 && (
                <Table.Row header={true}>
                  <Table.Cell
                    paddingVertical="lg"
                    {...(card ? getCardCellProps(0, 1) : {})}
                    // After the spread, which also sets it (TS2783 otherwise).
                    borderBottomWidth={0}
                    backgroundColor="floating"
                    {...({ colSpan: columnCount } as any)}>
                    <XStack
                      flexGrow={1}
                      // Zero intrinsic width so the spanning bar doesn't widen
                      // the columns under it (it still fills the cell).
                      width={0}
                      minWidth="100%"
                      alignItems="center"
                      justifyContent="space-between"
                      gap="xl"
                      paddingHorizontal="xl">
                      <HeadingExtraSmallText
                        fontWeight="medium"
                        aria-live="polite">{`${selectedRows.length} selected`}</HeadingExtraSmallText>
                      <XStack alignItems="center" gap="xl max-md:md">
                        {children}
                        <Button
                          theme="base"
                          variant="ghost"
                          circular={true}
                          tight={true}
                          size="6xl"
                          padding="lg"
                          marginLeft="4xl max-md:lg"
                          aria-label="Clear selection"
                          tooltip="Clear selection"
                          onPress={() => table.resetRowSelection(true)}>
                          <Button.Icon>
                            <Close variant="bold" size="2xl" animated={true} />
                          </Button.Icon>
                        </Button>
                      </XStack>
                    </XStack>
                  </Table.Cell>
                </Table.Row>
              )}
              {headerGroups.map(headerGroup => {
                return (
                  <Table.Row key={headerGroup.id} header={true}>
                    {headerGroup.headers.map((header, index) => (
                      <Table.HeaderCell
                        key={header.id}
                        position="relative"
                        edgePadding={
                          index === 0 &&
                          index === headerGroup.headers.length - 1
                            ? "both"
                            : index === 0
                              ? "start"
                              : index === headerGroup.headers.length - 1
                                ? "end"
                                : undefined
                        }
                        {...(card
                          ? getCardCellProps(index, headerGroup.headers.length)
                          : solidHeaderFooter
                            ? { backgroundColor: "surface" }
                            : {})}
                        {...(solidHeaderFooter
                          ? { paddingVertical: "2xl" }
                          : {})}
                        // Match the body cells so the checkboxes line up.
                        {...(header.column.id === SELECTION_COLUMN_ID
                          ? { paddingLeft: "xl", paddingRight: "xl" }
                          : {})}
                        {...(isReorderable(header.column)
                          ? ({
                              cursor: "grab",
                              ...(draggedColumn === header.column.id
                                ? { opacity: 0.5 }
                                : {}),
                              draggable: true,
                              onDragStart: (event: any) => {
                                event.dataTransfer.effectAllowed = "move";
                                // Firefox won't start a drag without data.
                                event.dataTransfer.setData(
                                  "text/plain",
                                  header.column.id
                                );
                                setDraggedColumn(header.column.id);
                              },
                              onDragOver: (event: any) => {
                                // Ignore drags that didn't start on a header.
                                if (draggedColumn) {
                                  event.preventDefault();
                                  setDropColumn(header.column.id);
                                }
                              },
                              onDrop: (event: any) => {
                                event.preventDefault();
                                handleColumnDrop(header.column.id);
                              },
                              onDragEnd: handleColumnDragEnd
                            } as any)
                          : {})}
                        {...getCellTintProps(header.column)}
                        {...({
                          colSpan: header.colSpan,
                          ...(header.colSpan === 1
                            ? { "data-column-id": header.column.id }
                            : {})
                        } as any)}
                        group="header">
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                        {resizable && header.column.getCanResize() && (
                          <View
                            role="separator"
                            aria-label={`Resize ${header.column.id} column`}
                            aria-orientation="vertical"
                            position="absolute"
                            top={0}
                            right={0}
                            bottom={0}
                            width="2xl"
                            zIndex="20"
                            cursor="col-resize"
                            userSelect="none"
                            // Web-only CSS property that is not a Tamagui style prop.
                            style={{ touchAction: "none" } as any}
                            data-column-resizer={header.column.id}
                            onDoubleClick={() => header.column.resetSize()}
                            onMouseEnter={() => setHoveredResizer(header.id)}
                            onMouseLeave={() => setHoveredResizer(null)}
                            onMouseDown={(event: any) => {
                              // Keeps a draggable header from starting a drag.
                              event.preventDefault();
                              header.getResizeHandler()(event);
                            }}
                            onTouchStart={header.getResizeHandler()}>
                            <View
                              position="absolute"
                              top="xl"
                              left="50%"
                              marginLeft={-1}
                              bottom="xl"
                              borderWidth={0}
                              borderRightWidth={1}
                              borderStyle="dashed"
                              borderRightColor={
                                header.column.getIsResizing()
                                  ? "subtle"
                                  : hoveredResizer === header.id
                                    ? "subtle"
                                    : "transparent"
                              }
                            />
                          </View>
                        )}
                        {draggedColumn &&
                          dropColumn === header.column.id &&
                          dropColumn !== draggedColumn && (
                            <View
                              position="absolute"
                              top="xl"
                              bottom="xl"
                              {...(leafColumnIds.indexOf(draggedColumn) <
                              leafColumnIds.indexOf(dropColumn)
                                ? { right: 0 }
                                : { left: 0 })}
                              borderWidth={0}
                              borderLeftWidth={1}
                              borderStyle="dashed"
                              borderLeftColor="subtle"
                              pointerEvents="none"
                            />
                          )}
                      </Table.HeaderCell>
                    ))}
                  </Table.Row>
                );
              })}
            </Table.Header>
            {scrollBody(
              <Table.Body>
                {tableRows.map(row => {
                  const cells = row.getVisibleCells();
                  const canExpand = expandable && row.getCanExpand();
                  const expanded = canExpand && row.getIsExpanded();
                  const detailCells = detailOffset > 0 ? 2 : 1;
                  const selected = row.getIsSelected();
                  const rowColor = getRowColor?.(row);
                  // Drawn on the row, not its cells, so the lines run unbroken
                  // across it. A row can't be rounded, so a card is clipped.
                  const rowTint = rowColor
                    ? {
                        ...(card
                          ? {
                              backgroundColor: selected
                                ? SELECTED_BACKGROUND
                                : "surface hover:surface-hovered"
                            }
                          : {}),
                        ...(isWeb || !selected ? getTint("row", rowColor) : {})
                      }
                    : {};
                  if (card && rowTint.style) {
                    Object.assign(rowTint.style, {
                      clipPath: `inset(0 round ${getVariableValue(getTokens().radius.card)}px)`
                    });
                  }
                  const cardCellBackground = rowColor
                    ? { backgroundColor: "transparent" }
                    : {};

                  return (
                    <Fragment key={row.id}>
                      <Table.Row
                        aria-selected={row.getIsSelected()}
                        // An explicit `undefined` would wipe the row's hover background.
                        // Cards paint the cells instead; a row background would show
                        // square behind their rounded corners.
                        {...(card
                          ? { backgroundColor: "transparent" }
                          : row.getIsSelected()
                            ? { backgroundColor: SELECTED_BACKGROUND }
                            : expanded
                              ? { backgroundColor: "surface" }
                              : {})}
                        {...rowTint}
                        // Native rows expand with their toggle: the check below
                        // needs the DOM.
                        {...(canExpand && isWeb
                          ? {
                              cursor: "pointer",
                              onClick: (event: any) => {
                                // Also skips clicks in portaled menus, whose
                                // React events bubble through the row.
                                if (
                                  event.currentTarget.contains(event.target) &&
                                  !event.target.closest(ROW_CONTROL_SELECTOR)
                                ) {
                                  row.toggleExpanded();
                                }
                              }
                            }
                          : {})}>
                        {cells.map((cell, index) => (
                          <Table.Cell
                            key={cell.id}
                            {...(card
                              ? {
                                  ...getCardCellProps(index, cells.length),
                                  transition: "200ms",
                                  backgroundColor: row.getIsSelected()
                                    ? SELECTED_BACKGROUND
                                    : "surface group-hover/row:surface-hovered",
                                  ...cardCellBackground
                                }
                              : expanded
                                ? { borderBottomWidth: 0 }
                                : {})}
                            {...getCellTintProps(cell.column)}
                            {...({ "data-column-id": cell.column.id } as any)}>
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </Table.Cell>
                        ))}
                      </Table.Row>
                      {expanded && (
                        <Table.Row
                          backgroundColor={
                            card
                              ? "transparent"
                              : row.getIsSelected()
                                ? SELECTED_BACKGROUND
                                : "surface"
                          }
                          {...rowTint}>
                          {detailOffset > 0 && (
                            <Table.Cell
                              {...(card
                                ? {
                                    ...getCardCellProps(0, detailCells),
                                    ...cardCellBackground
                                  }
                                : {})}
                              {...({ colSpan: detailOffset } as any)}
                            />
                          )}
                          <Table.Cell
                            {...(card
                              ? {
                                  ...getCardCellProps(
                                    detailCells - 1,
                                    detailCells
                                  ),
                                  ...cardCellBackground
                                }
                              : // Close under the row it belongs to.
                                { paddingTop: 0 })}
                            {...({
                              colSpan: columnCount - detailOffset
                            } as any)}>
                            {/* Zero intrinsic width so long details wrap instead
                              of widening the columns above (it still fills the
                              cell). */}
                            <View width={0} minWidth="100%">
                              {renderExpandedRow?.(row)}
                            </View>
                          </Table.Cell>
                        </Table.Row>
                      )}
                    </Fragment>
                  );
                })}
                {tableRows.length === 0 && (
                  <Table.Row>
                    <Table.Cell
                      {...(card ? getCardCellProps(0, 1) : {})}
                      {...({ colSpan: columnCount } as any)}>
                      <Empty>
                        <Empty.Header>
                          <Empty.Title>No data to display</Empty.Title>
                        </Empty.Header>
                      </Empty>
                    </Table.Cell>
                  </Table.Row>
                )}
              </Table.Body>
            )}
          </Table>
        </TableScroller>
        {/* Outside the scroll container so its scrollbar sits between the rows
            and the pagination, and the pagination stays in view. */}
        {pageSize && (
          <View
            paddingHorizontal="xl"
            {...(card
              ? { ...getCardCellProps(0, 1), paddingVertical: "xl" }
              : solidHeaderFooter
                ? {
                    backgroundColor: "surface",
                    paddingVertical: "xl",
                    borderWidth: 0,
                    borderTopWidth: 1,
                    borderStyle: "solid",
                    borderColor: "hairline"
                  }
                : { paddingTop: "3xl", paddingBottom: "xl" })}
            // A resizable table can be narrower than its container.
            maxWidth={resizable ? table.getTotalSize() : undefined}>
            <DataTablePagination
              setPageIndex={table.setPageIndex}
              nextPage={table.nextPage}
              previousPage={table.previousPage}
              firstPage={table.firstPage}
              lastPage={table.lastPage}
              totalCount={data.length}
              unfilteredCount={table.getFilteredRowModel().rows.length}
              pageIndex={pagination.pageIndex}
              pageSize={pagination.pageSize}
              pageCount={pageCount}
            />
          </View>
        )}
      </YStack>
    </DataTableContext.Provider>
  );
}

export interface DataTableSelectionActionProps<TData extends RowData> {
  icon?: ReactNode;
  children: ReactNode;
  disabled?: boolean;

  /**
   * Colors the icon and label with this theme, such as `danger` for Delete.
   */
  theme?: ThemeName;

  /** Icon and label color. Defaults to the variant's color (`primary`). */
  color?: string;

  /**
   * Called with the selected rows (across every page) when pressed.
   */
  onAction: (rows: Row<TData>[]) => void;
}

export function DataTableSelectionAction<TData extends RowData>({
  icon,
  children,
  disabled,
  theme = "base",
  color,
  onAction
}: DataTableSelectionActionProps<TData>) {
  const { selectedRows } = DataTableContext.useStyledContext();

  return (
    <Button
      theme={theme}
      color={color}
      variant="quaternary"
      size="sm"
      disabled={disabled}
      onPress={() => onAction(selectedRows)}>
      {icon && <Button.Icon>{icon}</Button.Icon>}
      <Button.Text>{children}</Button.Text>
    </Button>
  );
}

export const DataTable = withStaticProperties(DataTableImpl, {
  SelectionAction: DataTableSelectionAction
});

export interface DataTableCellProps<
  TData extends RowData,
  TValue = any
> extends CellContext<TData, TValue> {
  value?: string;
}

export type DataTableHeaderProps<
  TData extends RowData,
  TValue = any
> = HeaderContext<TData, TValue>;

export const DataTableCell = <TData extends RowData, TValue = any>(
  props: DataTableCellProps<TData, TValue>
) => {
  const value = props.value ? props.value : props.renderValue();

  return (
    <BodyText
      size="xs"
      transition="200ms"
      color="ink group-hover/row:ink-active">
      {value}
    </BodyText>
  );
};

const SEARCH_FIELD_NAME = "__search";
const SELECT_ALL_FIELD_NAME = "__selectAll";

// Rows are measured once mounted; this only sizes the scrollbar beforehand.
const FILTER_ROW_ESTIMATED_HEIGHT = 20;

const DataTableHeaderFilterFields = <_TData extends RowData, _TValue = any>({
  valuesMap = new Map(),
  onSearchChange,
  onFilterChange,
  filterValues,
  selectAll
}: {
  valuesMap: Map<string, { value: any; count: number }>;
  onSearchChange: (context: CallbackContext<FieldAtoms<string>>) => void;
  onFilterChange: (name: string, checked: boolean) => void;
  filterValues: any[];
  selectAll: boolean | "indeterminate";
}) => {
  const [searchResults, setSearchResults] = useState(
    useMemo(() => Array.from(valuesMap.keys()), [valuesMap])
  );
  const intrinsicFilterLabels = useMemo(
    () =>
      Array.from(valuesMap.entries())
        .map(([value, { count }]) => `${value} (${count})`)
        .join("\n"),
    [valuesMap]
  );

  // A column can have thousands of values, so only the visible rows mount.
  const scrollRef = useRef<
    | (HTMLElement & {
        scrollTo: (options: { y: number; animated: boolean }) => void;
      })
    | null
  >(null);
  const virtualizer = useVirtualizer({
    enabled: isWeb,
    count: searchResults.length,
    getScrollElement: () => scrollRef.current,
    // Tamagui's web ScrollView replaces the element's `scrollTo` with React
    // Native's `{ x, y, animated }` one, which read the default `{ top }` as a
    // smooth scroll to 0 on every measurement correction.
    scrollToFn: (offset, { adjustments = 0, behavior }) =>
      scrollRef.current?.scrollTo({
        y: offset + adjustments,
        animated: behavior === "smooth"
      }),
    getItemKey: index => searchResults[index]!,
    estimateSize: () => FILTER_ROW_ESTIMATED_HEIGHT,
    gap: getVariableValue(getTokens().space.xl),
    overscan: 10
  });
  // TanStack Virtual measures and listens to a browser element.
  // ponytail: native renders every value; use a `FlatList` if columns with
  // thousands of distinct values open slowly there.
  const rows: { key: Key; index: number; start?: number }[] = isWeb
    ? virtualizer.getVirtualItems()
    : searchResults.map((key, index) => ({ key, index }));

  const handleSearchChange = useCallback(
    (context: CallbackContext<FieldAtoms<string>>) => {
      const { get, atoms } = context;
      onSearchChange(context);

      const keys = Array.from(valuesMap.keys());
      const value = get(atoms.value);

      setSearchResults(!value ? keys : matchSorter(keys, value));
    },
    [onSearchChange, valuesMap]
  );

  const handleFilterChange = useCallback(
    (name: string, checked: boolean | "indeterminate") => {
      onFilterChange(name, checked === true);
    },
    [onFilterChange]
  );

  return (
    <View width="max-content" minWidth="100%" maxWidth="100%">
      <HeadingExtraSmallText
        aria-hidden={true}
        height={0}
        overflow="hidden"
        opacity={0}
        pointerEvents="none"
        paddingRight="9xl"
        maxWidth="100%"
        whiteSpace="pre">
        {intrinsicFilterLabels}
      </HeadingExtraSmallText>

      <YStack gap="2xl">
        <View marginHorizontal="xl" marginTop="lg">
          <Field
            name={SEARCH_FIELD_NAME}
            size="sm"
            onChange={handleSearchChange}>
            <SearchInput>
              <SearchInput.TextBox placeholder="Filter..." />
            </SearchInput>
          </Field>
        </View>

        <Popover.Content.ScrollView
          ref={scrollRef as any}
          size="lg"
          maxHeight="30xl">
          <YStack
            gap="xl"
            width="100%"
            minWidth="28xl"
            paddingHorizontal="xl"
            paddingTop="0"
            paddingBottom="2xl">
            <Field name={SELECT_ALL_FIELD_NAME}>
              <XStack gap="xl" alignItems="center" justifyContent="flex-start">
                <Checkbox
                  size="sm"
                  checked={selectAll}
                  onCheckedChange={checked =>
                    handleFilterChange(SELECT_ALL_FIELD_NAME, checked)
                  }
                />
                <Field.Label>{"(Select All)"}</Field.Label>
              </XStack>
            </Field>

            {searchResults.length > 0 && (
              <View
                position="relative"
                width="100%"
                {...(isWeb
                  ? { height: virtualizer.getTotalSize() }
                  : { gap: "xl" })}>
                {rows.map(virtualItem => {
                  const searchResult = searchResults[virtualItem.index]!;

                  return (
                    <View
                      key={virtualItem.key}
                      width="100%"
                      {...(isWeb && {
                        ref: virtualizer.measureElement as any,
                        "data-index": virtualItem.index,
                        position: "absolute",
                        top: virtualItem.start,
                        left: 0
                      })}>
                      <Field name={searchResult}>
                        <XStack
                          gap="xl"
                          alignItems="center"
                          justifyContent="flex-start">
                          <Checkbox
                            size="sm"
                            checked={!filterValues.includes(searchResult)}
                            onCheckedChange={checked =>
                              handleFilterChange(searchResult, checked)
                            }
                          />
                          <Field.Label>{`${searchResult} (${valuesMap.get(searchResult)?.count ?? 0})`}</Field.Label>
                        </XStack>
                      </Field>
                    </View>
                  );
                })}
              </View>
            )}
          </YStack>
        </Popover.Content.ScrollView>
      </YStack>
    </View>
  );
};

const DataTableFilterButton = forwardRef<TamaguiElement, ButtonProps>(
  (props, ref) => (
    <Button
      ref={ref}
      theme="base"
      variant="ghost"
      circular={true}
      tight={true}
      size="6xl"
      padding="lg"
      {...props}>
      <Button.Icon>
        <FilterAlt size="2xl" />
      </Button.Icon>
    </Button>
  )
);

DataTableFilterButton.displayName = "DataTableFilterButton";

const DataTableHeaderFilter = <TData extends RowData, TValue = any>({
  column,
  filterValues,
  defaultOpen,
  takeFocus
}: {
  column: Column<TData, TValue>;
  filterValues: any[];
  defaultOpen: boolean;
  takeFocus: boolean;
}) => {
  const [currentSearch, setCurrentSearch] = useState("");
  const triggerRef = useRef<TamaguiElement>(null);

  // The plain button that had focus is gone: focus the one in its place, which
  // the popover also gives focus back to when it closes.
  useLayoutEffect(() => {
    if (takeFocus) {
      (triggerRef.current as { focus?: () => void } | null)?.focus?.();
    }
  }, [takeFocus]);

  const {
    setFilterValue,
    id,
    columnDef: { meta }
  } = column;

  // Unique per table: forms are scoped by name, and column ids repeat across
  // tables on the same page.
  const filterFormName = `${id}_filter-${useId()}`;

  const valuesMap = useMemo<Map<string, { value: any; count: number }>>(() => {
    // A column without an accessor (buttons, links) has no unique values:
    // TanStack reads `undefined.length` for it once there are rows.
    if (!column.getCanFilter()) {
      return new Map();
    }
    const facetedUniqueValues = column.getFacetedUniqueValues();

    return Array.from(facetedUniqueValues.keys())
      .slice(0, 5000)
      .reduce((ret, value) => {
        const key = getFacetKey(value, meta?.facetFn);
        ret.set(key, {
          value,
          count: (ret.get(key)?.count ?? 0) + facetedUniqueValues.get(value)
        });

        return ret;
      }, new Map());
  }, [column, meta]);

  const selectAll =
    filterValues.length === 0
      ? true
      : filterValues.length === valuesMap.size
        ? false
        : "indeterminate";

  const handleFilterChange = useCallback(
    (name: string, checked: boolean) => {
      if (name === SELECT_ALL_FIELD_NAME) {
        setFilterValue(checked ? [] : Array.from(valuesMap.keys()));
        return;
      }

      if (!valuesMap.has(name)) {
        return;
      }

      setFilterValue((current: unknown) => {
        const filterValues = (current ?? []) as string[];

        return checked
          ? filterValues.filter(filterValue => filterValue !== name)
          : filterValues.includes(name)
            ? filterValues
            : [...filterValues, name];
      });
    },
    [setFilterValue, valuesMap]
  );

  const handleSearchChange = useCallback(
    ({ get, set: _set, atoms }: CallbackContext<FieldAtoms<string>>) => {
      setCurrentSearch(get(atoms.value));
    },
    []
  );

  const initialValues = useMemo<Record<string, any>>(
    () => ({
      [SEARCH_FIELD_NAME]: currentSearch,
      [SELECT_ALL_FIELD_NAME]: selectAll,
      ...Object.fromEntries(
        Array.from(valuesMap.keys(), key => [key, !filterValues.includes(key)])
      )
    }),
    [currentSearch, filterValues, selectAll, valuesMap]
  );

  return (
    <Popover allowFlip={true} defaultOpen={defaultOpen}>
      <Popover.Trigger asChild={true}>
        <DataTableFilterButton ref={triggerRef} tooltip="Filter" />
      </Popover.Trigger>

      <Popover.Content
        width="max-content"
        minWidth="30xl"
        maxWidth="90vw"
        padding="xl">
        <Form name={filterFormName} initialValues={initialValues}>
          <DataTableHeaderFilterFields
            valuesMap={valuesMap}
            onSearchChange={handleSearchChange}
            onFilterChange={handleFilterChange}
            filterValues={filterValues}
            selectAll={selectAll}
          />
        </Form>
      </Popover.Content>
    </Popover>
  );
};

export const DataTableHeader = <TData extends RowData, TValue = any>({
  column,
  ..._props
}: DataTableHeaderProps<TData, TValue>) => {
  const { sorting, columnFilters } = DataTableContext.useStyledContext();
  const { uppercase } = useTableContext();
  const headingColor = uppercase
    ? "subtle group-hover/header:emphasis"
    : "emphasis group-hover/header:emphasis-hovered";
  const { toggleSorting, clearSorting, id } = column;

  const isSorted = column.getIsSorted();
  const sortIndex = column.getSortIndex();
  const desc = sorting.find(sort => sort.id === id)?.desc;

  const handleSorting = useCallback(() => {
    if (desc === false) {
      clearSorting();
    } else {
      toggleSorting(!desc, true);
    }
  }, [toggleSorting, clearSorting, desc]);

  // From the context, not `column.getFilterValue()`: the column is the same
  // object after filtering, so React Compiler would keep the first answer.
  const filterValues = (columnFilters.find(filter => filter.id === id)?.value ??
    []) as any[];

  // A popover, a form and a tooltip in every header made up most of a table's
  // render, so they mount once the filter is wanted: hovering the header
  // or tabbing to the button readies them, and a tap mounts them open.
  const [filter, setFilter] = useState<"idle" | "hover" | "focus" | "press">(
    "idle"
  );

  return (
    <XStack
      group={"header"}
      // Mouse only: a tap also enters, and swapping the button under it would
      // lose the tap. Nor under the keyboard's focus.
      onPointerEnter={(event: any) => {
        if (
          filter === "idle" &&
          event.pointerType === "mouse" &&
          !event.currentTarget.matches(":focus-within")
        ) {
          setFilter("hover");
        }
      }}
      flexGrow={1}
      gap="3xl"
      justifyContent="space-between"
      alignItems="center"
      // Static so the filter button anchors to the header cell's edge.
      position="static"
      // Reserves room for the absolutely positioned filter button.
      paddingRight={column.getCanFilter() ? "8xl" : "3xl"}>
      <XStack
        gap="xl"
        flexShrink={0}
        // Centers title against the taller sort icon (row default stretch pins text to top).
        alignItems="center"
        cursor="pointer"
        onPress={handleSorting}>
        <Table.HeaderText transition="200ms" color={headingColor}>
          {titleCase(id)}
        </Table.HeaderText>
        {isSorted && !desc && (
          <XStack gap="xxs" alignItems="center">
            <SortAscending size="4xl" color={headingColor} animated={true} />
            <Table.HeaderText
              transition="200ms"
              fontWeight={600}
              color={headingColor}>
              {sortIndex + 1}
            </Table.HeaderText>
          </XStack>
        )}
        {isSorted && desc && (
          <XStack gap="xxs" alignItems="center">
            <SortDescending size="4xl" color={headingColor} animated={true} />
            <Table.HeaderText
              transition="200ms"
              fontWeight={600}
              color={headingColor}>
              {sortIndex + 1}
            </Table.HeaderText>
          </XStack>
        )}
      </XStack>

      {column.getCanFilter() && (
        <View
          transition="200ms"
          position="absolute"
          // Lifts the icon, whose lines read low beside cap text.
          top={0}
          bottom={3}
          right="4xl"
          justifyContent="center"
          // Touch screens can't hover the header to reveal it.
          opacity={`${filterValues.length > 0 ? 1 : 0} group-hover/header:1 touchable:1`}>
          {filter === "idle" ? (
            <DataTableFilterButton
              aria-label="Filter"
              aria-haspopup="dialog"
              aria-expanded={false}
              // Keyboard focus only: a tap focuses too, and would be lost.
              onFocus={(event: any) => {
                if (event.currentTarget.matches?.(":focus-visible")) {
                  setFilter("focus");
                }
              }}
              onPress={() => setFilter("press")}
            />
          ) : (
            <DataTableHeaderFilter
              column={column}
              filterValues={filterValues}
              defaultOpen={filter === "press"}
              takeFocus={filter !== "hover"}
            />
          )}
        </View>
      )}
    </XStack>
  );
};

export type DataTablePaginationProps<TData extends RowData> = Pick<
  ReactTable<TData>,
  "setPageIndex" | "nextPage" | "previousPage" | "firstPage" | "lastPage"
> &
  Pick<PaginationState, "pageIndex" | "pageSize"> & {
    pageCount: number;
    totalCount: number;
    unfilteredCount: number;
  };

export function DataTablePagination<TData extends RowData>({
  setPageIndex,
  nextPage,
  previousPage,
  firstPage,
  lastPage,
  totalCount,
  unfilteredCount,
  pageIndex,
  pageSize,
  pageCount,
  ..._props
}: DataTablePaginationProps<TData>) {
  const { setPagination } = DataTableContext.useStyledContext();
  // Forms are scoped by name: a shared name makes every table on the page
  // share (and overwrite) one page-size value.
  const formName = `pageSizing-${useId()}`;

  const handlePageSizeChange = useCallback(
    ({ get, atoms }: CallbackContext<FieldAtoms<number>>) => {
      const pageSize = get(atoms.value);

      // The field also reports its initial value as it mounts; a new object for
      // the same size would render the whole table a second time.
      setPagination(state =>
        state.pageSize === pageSize ? state : { ...state, pageSize }
      );
    },
    [setPagination]
  );

  const pageSizes = useMemo(() => {
    const result = [] as SelectOption<number>[];
    if (unfilteredCount >= 5) {
      result.push({
        index: result.length,
        name: "5",
        value: 5,
        selected: false,
        disabled: false
      });
    }
    if (unfilteredCount >= 10) {
      result.push({
        index: result.length,
        name: "10",
        value: 10,
        selected: false,
        disabled: false
      });
    }
    if (unfilteredCount >= 25) {
      result.push({
        index: result.length,
        name: "25",
        value: 25,
        selected: false,
        disabled: false
      });
    }
    if (unfilteredCount >= 50) {
      result.push({
        index: result.length,
        name: "50",
        value: 50,
        selected: false,
        disabled: false
      });
    }
    if (unfilteredCount >= 100) {
      result.push({
        index: result.length,
        name: "100",
        value: 100,
        selected: false,
        disabled: false
      });
    }
    if (unfilteredCount >= 500) {
      result.push({
        index: result.length,
        name: "500",
        value: 500,
        selected: false,
        disabled: false
      });
    }
    if (unfilteredCount >= 1000) {
      result.push({
        index: result.length,
        name: "1000",
        value: 1000,
        selected: false,
        disabled: false
      });
    }

    result.push({
      index: result.length,
      name: String(unfilteredCount),
      value: unfilteredCount,
      selected: false,
      disabled: false
    });

    result.sort((a, b) => a.value - b.value);

    return result;
  }, [unfilteredCount]);

  const [rowRef, wrapped] = useWrapped();

  return (
    <XStack
      ref={rowRef as never}
      group="header"
      flexGrow={1}
      flexWrap="wrap"
      justifyContent={wrapped ? "center" : "flex-start"}
      alignItems="center"
      gap="xl"
      paddingHorizontal="xl">
      {/* Up to five rows, the only size to choose is all of them. */}
      {totalCount > 5 && (
        <View width="30xl" flexShrink={0}>
          <Form
            name={formName}
            initialValues={{
              pageSize
            }}>
            <View width="30xl">
              <Field
                name="pageSize"
                items={pageSizes}
                size="sm"
                onChange={handlePageSizeChange}>
                <XStack alignItems="center" gap="3xl">
                  <Field.Label
                    variant="above"
                    flexShrink={0}
                    fontWeight="medium">
                    Per page:
                  </Field.Label>
                  <View width="18xl" flexShrink={0}>
                    <Select />
                  </View>
                </XStack>
              </Field>
            </View>
          </Form>
        </View>
      )}

      <YStack gap="xs" justifyContent="center">
        <HeadingExtraSmallText fontWeight="medium">
          {`${unfilteredCount > 0 ? pageIndex * pageSize + 1 : 0}-${Math.min((pageIndex + 1) * pageSize, unfilteredCount)} of ${unfilteredCount} ${unfilteredCount === 1 ? "row" : "rows"}`}
        </HeadingExtraSmallText>
        {unfilteredCount !== totalCount && (
          <XStack justifyContent="space-between" alignItems="center" gap="xl">
            <HeadingExtraSmallText fontWeight="medium">
              Filtering:
            </HeadingExtraSmallText>
            <HeadingExtraSmallText>
              {`${totalCount - unfilteredCount} ${totalCount - unfilteredCount === 1 ? "row" : "rows"}`}
            </HeadingExtraSmallText>
          </XStack>
        )}
      </YStack>

      {pageCount > 1 && (
        <View marginLeft={wrapped ? undefined : "auto"}>
          <Pagination
            hideText={true}
            size="sm"
            buttonWidth="9xl"
            pageIndex={pageIndex}
            pageCount={pageCount}
            setPageIndex={setPageIndex}
            onNext={nextPage}
            onPrevious={previousPage}
            onFirst={firstPage}
            onLast={lastPage}
          />
        </View>
      )}
    </XStack>
  );
}

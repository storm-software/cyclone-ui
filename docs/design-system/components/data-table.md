---
title: Data Table
description: Reference for the DataTable component, a TanStack Table grid with sorting, filtering, pagination, optional row selection, and expandable rows.
documentType: reference
tags: [component, table, data]
component:
  name: data-table
  package: "@cyclone-ui/data-table"
  stories:
    - title: Tables/DataTable
      file: components/data-table/src/DataTable.stories.tsx
    - title: Tables/DataTable Cells
      file: components/data-table/src/DataTableCells.stories.tsx
---

# Data Table

`DataTable` displays a large, interactive data set. It is built on TanStack Table and the Cyclone [Table](./table.md).

You pass table options (`columns` and `data`). The grid adds sorting, faceted column filtering, client-side pagination, optional row-selection checkboxes, expandable rows, and optional resizable columns.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add data-table
pnpm install
```

- **Files:** `DataTable.tsx` and `DataTableCells.tsx`. The CLI writes them to `<path>/data-table/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Avatar](./avatar.md), [Badge](./badge.md), [Body Text](./body-text.md), [Button](./button.md), [Checkbox](./checkbox.md), [Container](./container.md), [Context Menu](./context-menu.md), [Dialog](./dialog.md), [Empty](./empty.md), [Field](./field.md), [Form](./form.md), [Heading Text](./heading-text.md), [Icons](../icons/index.md), [Input](./input.md), [Link](./link.md), [Link Text](./link-text.md), [Modal](./modal.md), [Next Button](./next-button.md), [Overlay](./overlay.md), [Pagination](./pagination.md), [Popover](./popover.md), [Previous Button](./previous-button.md), [Progress](./progress.md), [Ripple Animation](./ripple-animation.md), [Scroll View](./scroll-view.md), [Search Input](./search-input.md), [Select](./select.md), [Sheet](./sheet.md), [Slider](./slider.md), [Spinner](./spinner.md), [Table](./table.md), [Tooltip](./tooltip.md), and [Validation Text](./validation-text.md). Imports between copied components become relative paths.
- **Adds to `package.json`:** `@stryke/helpers`, `@stryke/string-format`, `@stryke/type-checks`, `@stryke/types`, `@tamagui/core`, `@tamagui/helpers`, `@tamagui/stacks`, `@tanstack/react-table`, `@tanstack/react-virtual`, and `@tanstack/table-core`.

## Import

```tsx
import {
  createDataTableViewColumn,
  DataTable,
  DataTableAvatarCell,
  DataTableCell,
  DataTableCopyCell,
  DataTableHeader,
  DataTableViewButton
} from "@cyclone-ui/data-table";
```

## Usage

```tsx
import { createColumnHelper } from "@tanstack/react-table";

const columnHelper = createColumnHelper<Person>();

const columns = [
  columnHelper.accessor("name", { header: DataTableHeader, cell: DataTableCell }),
  columnHelper.accessor("role", { header: DataTableHeader, cell: DataTableCell })
];

<DataTable
  pageSize={25}
  options={{
    data: rows,
    columns
  }}
/>
```

`options` is a TanStack `TableOptions` object. You can omit `getCoreRowModel`. The grid supplies it.

Set `DataTableHeader` as a column `header` to get the sort control and the filter popover. Without it, the column has no sort or filter controls.

Set `enableRowSelection` on `options` to add a checkbox column. The value `false` leaves the column out. Any other value, including `true` and a row predicate, adds it.

The grid shows the current `options.data`. Pass a new array to change the rows, and set `options.getRowId` so selection and expanded rows follow their data rather than their index.

### Expandable rows

Pass `renderExpandedRow` to give each row details. The grid adds a leading column with a chevron button ("Expand row N" or "Collapse row N", with `aria-expanded`), and clicking anywhere else in the row toggles it too, except on a control such as a checkbox, a button, or a link. The details render in a full-width row under the row, starting under the first data column.

```tsx
<DataTable
  options={{ data: runs, columns, getRowId: run => run.id }}
  renderExpandedRow={({ original }) => (
    <BodyText size="sm" color="subtle">
      {original.summary}
    </BodyText>
  )}
/>
```

Rows expand independently. `options.getRowCanExpand` limits which rows expand, `options.initialState.expanded` opens rows on the first render, and `options.state.expanded` with `options.onExpandedChange` controls them, for example to keep one row open at a time. To put the chevron column somewhere else, such as last, add `createDataTableExpandColumn()` to `options.columns` yourself.

### Sticky header

Set `stickyHeader` to keep the header (and the selection bar) in view while the rows scroll under it. The table then scrolls inside `maxHeight`, which defaults to `80vh` (480 pixels on native, where `maxHeight` must be a number and applies to the rows). The pagination footer stays below the scrolling area.

```tsx
<DataTable stickyHeader={true} maxHeight={480} options={{ data, columns }} />
```

A sticky header fills the header and the pagination footer with the `surface` color, which covers the rows that scroll under it. Set `solidHeaderFooter={false}` to make them see-through instead; rows can then flash behind the header while they scroll. Set `solidHeaderFooter` without `stickyHeader` to fill them in a table that doesn't scroll.

### Row and column colors

Return a color from `getRowColor` to tint a row, and set `meta.color` on a column to tint it, header included. Colors are theme or color tokens, such as `data-red-emphasis`.

```tsx
<DataTable
  getRowColor={row => (row.original.overdue ? "data-red-emphasis" : undefined)}
  options={{
    data,
    columns: [
      { accessorKey: "total", header: DataTableHeader, meta: { color: "data-blue-emphasis" } }
    ]
  }}
/>
```

The default `colorPattern`, `lines`, draws a faint wash with diagonal lines that lean one way for rows and the other way for columns, so they cross where a tinted row meets a tinted column. `solid` draws the wash alone. Native always draws `solid`. Color alone does not reach screen readers, so also show its meaning in a cell.

## Anatomy

```tsx
<DataTable
  options={{
    data,
    columns: [{ accessorKey: "role", header: DataTableHeader, cell: DataTableCell }],
    enableRowSelection: true
  }}
  rowActions={actions}>
  <DataTable.SelectionAction onAction={rows => exportRows(rows)}>
    Export
  </DataTable.SelectionAction>
</DataTable>
```

| Part | Renders | Purpose |
| --- | --- | --- |
| `DataTable` | A Tamagui `YStack` around a [Table](./table.md) (`<table>`) with `sizing="content"`, a `<colgroup>`, `Table.Header`, `Table.Body`, and `Table.Footer`. Each body row sets `aria-selected`. With no rows, the body shows "No data to display". | Owns the TanStack table and its sorting, filter, column order, pagination, and selection state. |
| Selection bar | A header `Table.Row` with one `Table.Cell` that spans every column. It holds the "N selected" count (`aria-live="polite"`), the selection actions, and a "Clear selection" `Button`. | Acts on the selected rows. It shows only while rows are selected. |
| `DataTable.SelectionAction` | A Cyclone `Button` (`theme="base"`, `size="sm"`) with an optional `Button.Icon` and a `Button.Text` | One action in the selection bar. |
| Selection column | A select-all `Checkbox` in the header ("Select all rows on this page") and one `Checkbox` per row ("Select row N") | Added when `enableRowSelection` is set. |
| Actions column | A circular ghost `Button` ("Actions for row N", tooltip "Show row actions") that opens a `ContextMenu` of the row actions | Added when `rowActions` is set. |
| Expand column | A circular ghost `Button` ("Expand row N" or "Collapse row N", `aria-expanded`) with a chevron that turns down when the row is open | Added when `renderExpandedRow` is set, unless `options.columns` already holds `createDataTableExpandColumn()`. |
| Details row | A `Table.Row` under an open row, with one `Table.Cell` spanning the data columns (and an empty cell under the selection and expand columns before them) | Holds what `renderExpandedRow` returns. |
| `DataTableHeader` | A Tamagui `XStack` with the column title and sort marker, and a filter `Button` that opens a `Popover`. The popover holds a `Form` with a `SearchInput` and a virtualized list of `Checkbox` fields. | Header content for one column. Set it as the column `header`. |
| `DataTableCell` | A `BodyText` | Cell content. Set it as the column `cell`. |
| Column resizer | A Tamagui `View` with `role="separator"` and `aria-orientation="vertical"` on the right edge of each header cell | Added when `resizable` is set. Double-click resets the column size. |
| `DataTablePagination` | A Tamagui `XStack` with a "Per page" `Select` field, the row range text, and a `Pagination` control when there is more than one page | The footer. The grid renders it in a `Table.Footer` row. |

`DataTableSelectionAction` is also exported by name. It is the same component as `DataTable.SelectionAction`.

## Examples

The examples are the stories in [`DataTable.stories.tsx`](../../../components/data-table/src/DataTable.stories.tsx). Each story shows 13 people in four columns (user with a `DataTableAvatarCell` whose avatar opens a `details` card, age, status, and role). Every column uses `DataTableHeader`, and the user column has a `facetFn` that filters by user name.

| Stories | What they show |
| --- | --- |
| `Base` | The default grid. The default page size shows all 13 rows. |
| `Brand`, `Discovery`, `Error`, `Warning`, `Info`, `Success` | The `brand`, `discovery`, `danger`, `warning`, `info`, and `success` themes. |
| `Resizable` | `resizable` columns. |
| `Reorderable` | `reorderable` and `resizable` columns with row selection and 5 rows per page. The play function drags the role header onto the user header. |
| `RowSelection` | `enableRowSelection` with 5 rows per page. The play function filters out `@john`, which three rows share, and checks the filter count. |
| `SelectionActions` | Hold and Export `DataTable.SelectionAction` buttons. The play function selects two rows, presses Export, and clears the selection. |
| `Pagination` | 65 rows (the data five times) with 5 rows per page. |
| `Card` | `variant="card"` with row selection and 5 rows per page. |
| `RowActions` | A `rowActions` function with Approve, Decline, and Send Message. Approve is disabled for active rows. The play function picks Decline on row 2 and checks `onRowAction`. |
| `ManyFilterValues` | 3,000 rows with unique user names. The filter list mounts only the rows in view. |
| `ExpandableRows` | `renderExpandedRow` with a summary and tags, and 5 rows per page. The play function expands row 2 with its button, expands row 3 by clicking its name, and collapses row 3. |
| `ExpandableCards` | `variant="card"` with row selection and row 2 open (`initialState.expanded`). The details are their own card under the row. |
| `ExpandColumnLast` | `createDataTableExpandColumn()` at the end of `options.columns`, so the chevrons sit on the right edge. |
| `StickyHeader` | `stickyHeader` with a `maxHeight` of 360. The play function scrolls the rows and checks that the header stays in place. |
| `SolidHeaderFooter` | `solidHeaderFooter` without a sticky header, and 5 rows per page. |
| `SeeThroughStickyHeader` | The `StickyHeader` table with `solidHeaderFooter={false}`. |
| `Colors`, `SolidColors` | Two tinted rows (`getRowColor`) and a tinted role column (`meta.color`), with each `colorPattern`. |
| `ColoredCards` | The same colors with `variant="card"` and `stickyHeader`. |

The helper cells have their own stories in [`DataTableCells.stories.tsx`](../../../components/data-table/src/DataTableCells.stories.tsx), with five customers.

| Stories | What they show |
| --- | --- |
| `AllCells` | Every helper cell, including the [Table cells](./table.md#cells), and a View column. The play function presses View on row 2 and checks the details panel under the grid. |
| `ViewButtons` | View columns with the default button, an icon-only button, a link (`href`), and an Edit label and icon. The play function checks the link's `href` and the icon-only button's `onView` call. |
| `CopyCell` | Copyable IDs and emails (the email cell shows only the name). The play function stubs the clipboard, copies an ID, and waits for the button to reset. |
| `AvatarCell` | Avatar cells with and without a description, a status dot with a `details` card, the initials fallback, and a square `md` avatar. |

## Props

### DataTable

`DataTable` also accepts [Table](./table.md) props. The grid sets `sizing="content"`, start-aligned header and body cells, and a `100%` width. Your props override them.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `DataTableOptions<TData>` | - | TanStack table options, including `columns` and `data`. Required. |
| `pageSize` | `number \| null \| false` | `100` | Rows per page. A positive number is capped at the row count. With `null` or `false`, the table shows every row and no pagination footer. |
| `resizable` | `boolean` | `false` | Lets the user drag column edges. The table then uses a fixed layout and the sum of column sizes as its width. |
| `reorderable` | `boolean` | `false` | Lets the user drag a header onto another header. The selection and actions columns stay at the edges. |
| `variant` | `"standard" \| "card"` | `"standard"` | `standard` divides rows with hairlines. `card` draws the header, each row, and the pagination footer as separate rounded cards. |
| `stickyHeader` | `boolean` | `false` | Keeps the header in view while the rows scroll inside `maxHeight` (default `80vh`). See [Sticky header](#sticky-header). |
| `solidHeaderFooter` | `boolean` | The value of `stickyHeader` | Fills the header and the pagination footer with the `surface` color. The `card` variant is always filled. |
| `getRowColor` | `(row: Row<TData>) => DataTableColor \| undefined` | - | Tints a row with the returned color. See [Row and column colors](#row-and-column-colors). |
| `colorPattern` | `"lines" \| "solid"` | `"lines"` | How row and column colors are drawn. |
| `rowActions` | `DataTableRowAction[] \| ((row: Row<TData>) => DataTableRowAction[])` | - | A trailing actions column. An array, or a function that returns actions for one row. |
| `onRowAction` | `(value: string, row: Row<TData>) => void` | - | Called with the action `value` and the row. |
| `renderExpandedRow` | `(row: Row<TData>) => ReactNode` | - | Makes rows expandable and renders an open row's details in a full-width row under it. See [Expandable rows](#expandable-rows). |
| `children` | `ReactNode` | - | `DataTable.SelectionAction` elements for the selection bar. |

A row action has `value`, `label`, an optional `icon`, an optional `disabled` flag, and an optional `theme` that colors its text and icon, such as `danger` for a destructive action.

The grid holds the sorting, filter, column order, pagination, and row selection state, and TanStack holds the expanded state. Values in `options.state` override it. The grid also calls `options.onRowSelectionChange`.

A column's `meta.facetFn` maps a cell value to the key that the filter uses. Rows with the same key filter together. A column without its own `filterFn` gets a filter that hides the unchecked keys.

Columns are as wide as their content, and the last column takes the table's spare width. Set `meta.grow` on a column to give the spare width to it instead, for example a long text column when the last column is a button.

`createDataTableExpandColumn()` returns the expand column's definition (id `__expand`), for placing it yourself in `options.columns`. When the column is last, its button sits at the right edge.

### DataTable.SelectionAction

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | - | The button label. Required. |
| `onAction` | `(rows: Row<TData>[]) => void` | - | Called with the selected rows (across every page) on press. Required. |
| `icon` | `ReactNode` | - | An icon before the label. |
| `disabled` | `boolean` | - | Disables the button. |

### DataTableHeader and DataTableCell

`DataTableHeader` takes the TanStack header context, so you can set it directly as a column `header`. It shows the column `id` in title case. Press the title to sort. The order goes from descending to ascending to none. Each sorted column adds to the sort, and its header shows its sort position. When the column can filter, a filter button shows on hover, or all the time while a filter is set. The filter popover lists up to 5,000 values, each with its row count, plus a search box and a "(Select All)" checkbox.

`DataTableCell` takes the TanStack cell context and an optional `value` string. It shows `value` when set, and the cell's `renderValue()` when not.

### Helper cells

These render the content of a cell. Use them in a column's `cell`. For statuses, yes/no values, numbers, dates, progress, and tags, use the [Table cells](./table.md#cells).

```tsx
const columns = [
  columnHelper.accessor("name", {
    header: DataTableHeader,
    cell: ({ row }) => (
      <DataTableAvatarCell
        name={row.original.name}
        description={row.original.email}
        src={row.original.avatar}
      />
    )
  }),
  columnHelper.accessor("id", {
    header: DataTableHeader,
    cell: info => <DataTableCopyCell value={info.getValue()} />
  }),
  createDataTableViewColumn<Customer>({
    onView: customer => setSelected(customer)
  })
];
```

| Component | Props | What it shows |
| --- | --- | --- |
| `DataTableAvatarCell` | `name` (required), `description`, and [Avatar](./avatar.md) props (`src`, `size` default `"sm"`, `status`, `details`, and so on) | An avatar beside the name and an optional muted second line. The avatar is hidden from screen readers, which read the name beside it, unless `details` makes it a button that opens a card about the person. |
| `DataTableCopyCell` | `value`, `children` | The value (or `children`) and a button that copies `value` to the clipboard. The button shows a check for 2 seconds after a copy. It uses the web clipboard, so it does nothing on native. |
| `DataTableViewButton` | `row` (required), `onView`, `href`, `label` (default `"View"`), `icon` (default an eye), `iconOnly` (default `false`), and [Button](./button.md) props | A ghost button that opens a row's detail view. It calls `onView(row.original, row)`. `href` (a string, or a function of the row's data and the row) renders it as a link. Screen readers hear the label with the row number, such as "View row 2". With `iconOnly`, it is a round icon button with the label as its tooltip. |
| `createDataTableViewColumn` | The `DataTableViewButton` props except `row`, plus `id` (default `"view"`) | A column definition with a `DataTableViewButton` in each row and no header, sorting, filtering, or resizing. Change `label` and `icon` for other row buttons, such as Edit. |

### DataTablePagination

| Prop | Type | Description |
| --- | --- | --- |
| `pageIndex`, `pageSize`, `pageCount` | `number` | The current page, the rows per page, and the number of pages. |
| `totalCount` | `number` | All rows. |
| `unfilteredCount` | `number` | The rows that pass the filters. The range text and the page size options use it. |
| `setPageIndex`, `nextPage`, `previousPage`, `firstPage`, `lastPage` | TanStack table methods | Move between pages. |

The "Per page" options are 5, 10, 25, 50, 100, 500, and 1000 (each one only when there are at least that many rows), plus the row count. When filters hide rows, the footer also shows how many.

Sorting, column filters, pagination state, and the selected rows are also available from `DataTableContext`.

## Related

- [Table](./table.md)
- [Pagination](./pagination.md)

## Source

- [`components/data-table/src/DataTable.tsx`](../../../components/data-table/src/DataTable.tsx)
- [`components/data-table/src/DataTable.stories.tsx`](../../../components/data-table/src/DataTable.stories.tsx) (title: `Tables/DataTable`)
- [`components/data-table/src/DataTableCells.tsx`](../../../components/data-table/src/DataTableCells.tsx)
- [`components/data-table/src/DataTableCells.stories.tsx`](../../../components/data-table/src/DataTableCells.stories.tsx) (title: `Tables/DataTable Cells`)

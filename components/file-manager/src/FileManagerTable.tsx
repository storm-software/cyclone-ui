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

import type { DataTableRowAction } from "@cyclone-ui/data-table";
import { DataTable, DataTableHeader } from "@cyclone-ui/data-table";
import type { FilePreviewKind } from "@cyclone-ui/file-viewer-dialog";
import { getFilePreviewKind } from "@cyclone-ui/file-viewer-dialog";
import type { IconComponent } from "@cyclone-ui/icons";
import { Download, getFileIcon, Trash } from "@cyclone-ui/icons";
import { TableCellText } from "@cyclone-ui/table";
import { prettyBytes } from "@stryke/string-format/pretty-bytes";
import type { ViewProps } from "@tamagui/core";
import { Text, useMedia, View } from "@tamagui/core";
import type { ColumnDef, Row, RowSelectionState } from "@tanstack/react-table";
import { useCallback, useMemo } from "react";
import type { FileManagerObject } from "./types";
import { getFileManagerFileType, getFileManagerName } from "./utils";

/** Tints a file's icon tile by the kind of file it is. */
export const KIND_THEMES: Partial<Record<FilePreviewKind, string>> = {
  image: "discovery",
  video: "danger",
  audio: "warning",
  pdf: "danger",
  office: "info",
  text: "success"
};

export const fileManagerDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric"
});

/** A file's (or folder's) icon on a tinted, rounded tile. */
export const FileManagerIconTile = ({
  icon: Icon,
  theme,
  size = 28,
  ...props
}: Omit<ViewProps, "children" | "theme"> & {
  icon: IconComponent;
  theme?: string;
  size?: number;
}) => (
  <View
    theme={theme}
    alignItems="center"
    justifyContent="center"
    flexShrink={0}
    width={size}
    height={size}
    borderRadius="md"
    backgroundColor="primary/10"
    {...props}>
    <Text display="flex" color="primary">
      <Icon
        aria-hidden={true}
        size={Math.round(size * 0.55)}
        color="currentColor"
        animated={false}
      />
    </Text>
  </View>
);

const FileName = ({
  file,
  compact,
  onOpen
}: {
  file: FileManagerObject;
  /** Shows the size and date under the name, for small screens. */
  compact: boolean;
  onOpen?: (file: FileManagerObject) => void;
}) => {
  const name = getFileManagerName(file.key);
  const kind = getFilePreviewKind(name, file.httpMetadata?.contentType);
  const label = (
    <TableCellText
      color={
        onOpen
          ? "emphasis group-hover/name:primary group-focus-visible/name:primary"
          : "emphasis"
      }
      fontWeight="500"
      overflow="hidden"
      textOverflow="ellipsis"
      textAlign="left">
      {name}
    </TableCellText>
  );
  const content = (
    <>
      <FileManagerIconTile
        icon={getFileIcon(name)}
        theme={KIND_THEMES[kind]}
      />
      {compact ? (
        <View minWidth={0} alignItems="flex-start">
          {label}
          <TableCellText
            size="xxs"
            color="subtle"
            fontVariant={["tabular-nums"]}>
            {`${prettyBytes(file.size)} · ${fileManagerDate.format(new Date(file.uploaded))}`}
          </TableCellText>
        </View>
      ) : (
        label
      )}
    </>
  );

  return onOpen ? (
    <View
      render="button"
      role="button"
      {...({ type: "button" } as object)}
      group="name"
      aria-label={`Open ${name}`}
      flexDirection="row"
      alignItems="center"
      gap="2xl"
      maxWidth="100%"
      minWidth={0}
      padding={0}
      borderWidth={0}
      borderRadius="sm"
      backgroundColor="transparent"
      cursor="pointer"
      outlineStyle="solid"
      outlineColor="primary"
      outlineOffset={2}
      outlineWidth="0px focus-visible:2px"
      onPress={() => onOpen(file)}>
      {content}
    </View>
  ) : (
    <View flexDirection="row" alignItems="center" gap="2xl" minWidth={0}>
      {content}
    </View>
  );
};

const getColumns = (
  compact: boolean,
  onOpen?: (file: FileManagerObject) => void
): ColumnDef<FileManagerObject>[] => [
  {
    id: "name",
    accessorFn: file => getFileManagerName(file.key),
    header: DataTableHeader,
    enableColumnFilter: false,
    meta: { grow: true },
    cell: ({ row }) => (
      <FileName file={row.original} compact={compact} onOpen={onOpen} />
    )
  },
  {
    id: "type",
    accessorFn: file => getFileManagerFileType(file.key),
    header: DataTableHeader,
    enableColumnFilter: false,
    cell: ({ getValue }) => (
      <TableCellText color="subtle">{getValue<string>()}</TableCellText>
    )
  },
  {
    id: "size",
    accessorKey: "size",
    header: DataTableHeader,
    enableColumnFilter: false,
    cell: ({ row }) => (
      <TableCellText color="subtle" fontVariant={["tabular-nums"]}>
        {prettyBytes(row.original.size)}
      </TableCellText>
    )
  },
  {
    id: "modified",
    accessorFn: file => new Date(file.uploaded).getTime(),
    header: DataTableHeader,
    enableColumnFilter: false,
    cell: ({ row }) => {
      const uploaded = new Date(row.original.uploaded);

      return (
        <TableCellText
          render="time"
          {...({ dateTime: uploaded.toISOString() } as object)}
          color="subtle"
          fontVariant={["tabular-nums"]}>
          {fileManagerDate.format(uploaded)}
        </TableCellText>
      );
    }
  }
];

// On small screens the size and date move under the name, which gets the room.
const COMPACT_HIDDEN = { type: false, size: false, modified: false };

export interface FileManagerTableProps {
  files: FileManagerObject[];
  /** The selected files, by key. */
  selection: RowSelectionState;
  onSelectionChange: (selection: RowSelectionState) => void;
  /** Makes each file's name a button that opens it. */
  onOpen?: (file: FileManagerObject) => void;
  /** Adds Download to each file's menu. */
  onDownload?: (file: FileManagerObject) => void;
  /**
   * Adds Delete to each file's menu, and checkboxes to select files and
   * delete them together.
   */
  onDelete?: (files: FileManagerObject[]) => void;
}

/**
 * The open folder's files: each one's type icon, name, type, size and upload
 * date, sorted by pressing a column's header.
 */
export const FileManagerTable = ({
  files,
  selection,
  onSelectionChange,
  onOpen,
  onDownload,
  onDelete
}: FileManagerTableProps) => {
  const compactLayout = Boolean(
    (useMedia() as Record<string, boolean>)["max-sm"]
  );
  const columns = useMemo(
    () => getColumns(compactLayout, onOpen),
    [compactLayout, onOpen]
  );
  const rowActions = useMemo<DataTableRowAction[]>(
    () => [
      ...(onDownload
        ? [{ value: "download", label: "Download", icon: <Download animated={true} /> }]
        : []),
      ...(onDelete
        ? [
            {
              value: "delete",
              label: "Delete",
              icon: <Trash animated={true} />,
              theme: "danger"
            }
          ]
        : [])
    ],
    [onDownload, onDelete]
  );
  // Stable, as the table rebuilds its columns (remounting each row's open
  // menu) whenever this changes.
  const onRowAction = useCallback(
    (value: string, row: Row<FileManagerObject>) => {
      if (value === "download") {
        onDownload?.(row.original);
      } else if (value === "delete") {
        onDelete?.([row.original]);
      }
    },
    [onDownload, onDelete]
  );

  return (
    <DataTable<FileManagerObject>
      pageSize={false}
      rowActions={rowActions.length > 0 ? rowActions : undefined}
      onRowAction={onRowAction}
      options={{
        data: files,
        columns,
        getRowId: file => file.key,
        enableRowSelection: Boolean(onDelete),
        state: {
          rowSelection: selection,
          columnVisibility: compactLayout ? COMPACT_HIDDEN : {}
        },
        onRowSelectionChange: updater =>
          onSelectionChange(
            typeof updater === "function" ? updater(selection) : updater
          )
      }}>
      {onDelete ? (
        <DataTable.SelectionAction<FileManagerObject>
          theme="danger"
          color="primary"
          icon={<Trash />}
          onAction={rows => onDelete(rows.map(row => row.original))}>
          Delete
        </DataTable.SelectionAction>
      ) : null}
    </DataTable>
  );
};

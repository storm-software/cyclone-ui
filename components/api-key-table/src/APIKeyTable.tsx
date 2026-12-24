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
import { Button } from "@cyclone-ui/button";
import { CopyButton } from "@cyclone-ui/copy-button";
import type { DataTableRowAction } from "@cyclone-ui/data-table";
import { DataTable } from "@cyclone-ui/data-table";
import {
  Key,
  Lock,
  Plus,
  Server,
  Trash,
  Update,
  Watch,
  WatchOff
} from "@cyclone-ui/icons";
import {
  Table,
  TableCellText,
  TableDateCell,
  TableEmptyCell,
  TableTagsCell
} from "@cyclone-ui/table";
import type { ThemeName, ViewProps } from "@tamagui/core";
import { Text, View } from "@tamagui/core";
import { useControllableState } from "@tamagui/use-controllable-state";
import type { ColumnDef, Row } from "@tanstack/react-table";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import { useMemo, useState } from "react";
import { getAPIKeyScopeTheme, maskAPIKey } from "./utils";

/**
 * `service` keys never show their full value: their row has no reveal or
 * copy button.
 */
export type APIKeyType = "api" | "service";

export interface APIKey {
  id: string;
  /** The key's name, such as `Billing worker`. */
  name: string;
  /** Where the key is used, such as `Production`, shown under its name. */
  environment?: string;
  /** @defaultValue "api" */
  type?: APIKeyType;
  /**
   * The key. A service key only needs its prefix and last four characters
   * (such as `cyc_svc_7d2e`), since it's never shown in full: keep its
   * secret on the server.
   */
  value: string;
  /** What the key can do, such as `Read & write`. */
  scope?: string;
  /** When the key was created (or last rotated). */
  createdAt: Date | string | number;
  /** When the key was last used; `null` shows Never. */
  lastUsedAt?: Date | string | number | null;
}

export interface APIKeyTableProps extends Omit<ViewProps, "children"> {
  keys: APIKey[];
  /** @defaultValue "API keys" */
  title?: string;
  /** Shown under the title. */
  description?: ReactNode;
  /** Shows a Create key button in the header. */
  onCreate?: () => void;
  /**
   * Adds Rotate to each row's actions menu. Once it resolves (with `keys`
   * holding the new value), an API key's row reveals it.
   */
  onRotate?: (key: APIKey) => void | Promise<void>;
  /** Adds Revoke to each row's actions menu. */
  onRevoke?: (key: APIKey) => void;
  /**
   * Color themes for the scope tags, by scope. Other scopes are colored by
   * what they allow: `danger` for admin, `warning` for write and `info` for
   * read; the rest keep the surrounding theme.
   */
  scopeThemes?: Record<string, ThemeName>;
  /**
   * Fills the page edge to edge: drops the outer border and rounded corners,
   * for a full-screen layout.
   *
   * @defaultValue false
   */
  fullScreen?: boolean;
}

// For icons inside a `Button.Icon`, which colors them like the button's text
// (`currentColor` there would miss it, e.g. on a `primary` button).
const BUTTON_ICON_PROPS = {
  "aria-hidden": true,
  size: 16,
  animated: false
} as const;

const ICON_PROPS = { ...BUTTON_ICON_PROPS, color: "currentColor" } as const;

// Lines the first column up with its header, which has more padding.
const FIRST_COLUMN_INSET = "xl";

// In a View: a `th` centers its text.
const HeaderText = ({ children }: { children: string }) => (
  <View width="100%" alignItems="flex-start">
    <Table.HeaderText color="subtle">{children}</Table.HeaderText>
  </View>
);

// The small ghost buttons inside the key field, like `DataTableCopyCell`'s.
const FIELD_BUTTON_PROPS = {
  theme: "base",
  variant: "ghost",
  ghostOpacity: 0.4,
  circular: true,
  tight: true,
  size: "6xl",
  padding: "lg",
  color: "subtle",
  flexGrow: 0
} as const;

export type APIKeyNameCellProps = Pick<APIKey, "name" | "environment" | "type">;

/**
 * A key's name, with its environment (and, for a service key, "Service key")
 * under it, after a key or server icon.
 */
export const APIKeyNameCell = ({
  name,
  environment,
  type = "api"
}: APIKeyNameCellProps) => {
  const description = [environment, type === "service" && "Service key"]
    .filter(Boolean)
    .join(" · ");

  return (
    <View flexDirection="row" alignItems="center" gap="2xl">
      <Text display="flex" color="subtle">
        {type === "service" ? (
          <Server {...ICON_PROPS} />
        ) : (
          <Key {...ICON_PROPS} />
        )}
      </Text>
      <View>
        <TableCellText>{name}</TableCellText>
        {description && (
          <TableCellText size="xxs" color="subtle">
            {description}
          </TableCellText>
        )}
      </View>
    </View>
  );
};

export interface APIKeyValueCellProps {
  /** The key, or for a key that can't be revealed, a preview of it. */
  value: string;
  /**
   * Whether the key can be revealed and copied. Without it the key stays
   * masked, with a lock instead of the buttons.
   *
   * @defaultValue true
   */
  revealable?: boolean;
  /** Shows the full key. Makes the cell controlled. */
  revealed?: boolean;
  /** @defaultValue false */
  defaultRevealed?: boolean;
  onRevealedChange?: (revealed: boolean) => void;
}

/**
 * A key in a monospace field, masked to its prefix and last four characters,
 * with buttons to reveal and copy it (or a lock, when it can't be revealed).
 */
export const APIKeyValueCell = ({
  value,
  revealable = true,
  revealed: revealedProp,
  defaultRevealed = false,
  onRevealedChange
}: APIKeyValueCellProps) => {
  const [revealed, setRevealed] = useControllableState({
    prop: revealedProp,
    defaultProp: defaultRevealed,
    onChange: onRevealedChange
  });
  const shown = revealable && revealed;

  return (
    <View
      flexDirection="row"
      alignItems="center"
      gap="sm"
      // Fills the column, so every key's field is as wide as the widest one.
      flexGrow={1}
      paddingLeft="2xl"
      paddingRight="sm"
      paddingVertical="xs"
      borderRadius="control"
      borderWidth={1}
      borderColor={shown ? "hairline-active" : "hairline"}
      backgroundColor="sunken">
      <TableCellText
        fontFamily="code"
        fontWeight="400"
        {...(shown
          ? {}
          : {
              role: "img",
              "aria-label": `Hidden key ending in ${value.slice(-4)}`
            })}>
        {shown ? value : maskAPIKey(value)}
      </TableCellText>
      {revealable ? (
        <>
          <Button
            {...FIELD_BUTTON_PROPS}
            aria-label={shown ? "Hide key" : "Reveal key"}
            aria-pressed={shown}
            onPress={() => setRevealed(!shown)}>
            <Button.Icon>
              {shown ? (
                <WatchOff {...BUTTON_ICON_PROPS} animated={true} />
              ) : (
                <Watch {...BUTTON_ICON_PROPS} animated={true} />
              )}
            </Button.Icon>
          </Button>
          <CopyButton
            {...FIELD_BUTTON_PROPS}
            value={value}
            aria-label="Copy key"
          />
        </>
      ) : (
        <View
          role="img"
          aria-label="Service keys can't be revealed or copied"
          padding="lg"
          // At the field's end, under the copy buttons of the rows around it.
          marginLeft="auto">
          <Text display="flex" color="subtle">
            <Lock {...ICON_PROPS} />
          </Text>
        </View>
      )}
    </View>
  );
};

type RevealedKeys = Record<string, boolean>;

const reveal = (id: string, revealed: boolean) => (current: RevealedKeys) => ({
  ...current,
  [id]: revealed
});

const getColumns = (
  revealed: RevealedKeys,
  setRevealed: Dispatch<SetStateAction<RevealedKeys>>,
  scopeThemes?: Record<string, ThemeName>
): ColumnDef<APIKey>[] => [
  {
    id: "name",
    // The sizes only apply on native, which has no table layout.
    size: 200,
    header: () => <HeaderText>Name</HeaderText>,
    cell: ({ row: { original } }) => (
      <View marginLeft={FIRST_COLUMN_INSET}>
        <APIKeyNameCell {...original} />
      </View>
    )
  },
  {
    id: "key",
    size: 300,
    header: () => <HeaderText>Key</HeaderText>,
    cell: ({ row: { original } }) => (
      <APIKeyValueCell
        value={original.value}
        revealable={original.type !== "service"}
        revealed={revealed[original.id] ?? false}
        onRevealedChange={next => setRevealed(reveal(original.id, next))}
      />
    )
  },
  {
    id: "scope",
    header: () => <HeaderText>Scope</HeaderText>,
    cell: ({ row: { original } }) => {
      const theme =
        original.scope && getAPIKeyScopeTheme(original.scope, scopeThemes);

      return (
        <TableTagsCell
          tags={original.scope ? [original.scope] : null}
          themes={theme ? { [original.scope!]: theme } : undefined}
        />
      );
    }
  },
  {
    id: "created",
    header: () => <HeaderText>Created</HeaderText>,
    cell: ({ row: { original } }) => (
      <TableDateCell value={original.createdAt} color="subtle" />
    )
  },
  {
    id: "lastUsed",
    header: () => <HeaderText>Last used</HeaderText>,
    cell: ({ row: { original } }) =>
      original.lastUsedAt == null ? (
        <TableEmptyCell>Never</TableEmptyCell>
      ) : (
        <TableDateCell
          value={original.lastUsedAt}
          relative={true}
          color="subtle"
        />
      )
  }
];

/**
 * A table for managing API keys: each row shows the key's name and
 * environment, its masked value (with buttons to reveal and copy it), scope,
 * creation date and last use, and a menu with Rotate and Revoke. Service keys
 * stay masked, with no reveal or copy button. The header has a Create key
 * button and the footer counts the keys.
 */
export function APIKeyTable({
  keys,
  title = "API keys",
  description,
  onCreate,
  onRotate,
  onRevoke,
  scopeThemes,
  fullScreen = false,
  ...props
}: APIKeyTableProps) {
  const [revealed, setRevealed] = useState<RevealedKeys>({});
  const columns = useMemo(
    () => getColumns(revealed, setRevealed, scopeThemes),
    [revealed, scopeThemes]
  );
  const rowActions: DataTableRowAction[] = [
    ...(onRotate
      ? [
          {
            value: "rotate",
            label: "Rotate",
            icon: <Update {...ICON_PROPS} animated={true} />
          }
        ]
      : []),
    ...(onRevoke
      ? [
          {
            value: "revoke",
            label: "Revoke",
            icon: <Trash {...ICON_PROPS} animated={true} />,
            theme: "danger"
          }
        ]
      : [])
  ];

  const handleRowAction = (action: string, { original }: Row<APIKey>) => {
    if (action === "revoke") {
      onRevoke?.(original);
    } else if (action === "rotate" && onRotate) {
      void Promise.resolve(onRotate(original)).then(() => {
        // Show a rotated API key's new value, ready to copy.
        if (original.type !== "service") {
          setRevealed(reveal(original.id, true));
        }
      });
    }
  };

  return (
    <View
      borderWidth={fullScreen ? 0 : 1}
      borderColor="hairline"
      borderRadius={fullScreen ? 0 : "container"}
      overflow="hidden"
      {...props}>
      <View
        flexDirection="row"
        flexWrap="wrap"
        alignItems="center"
        justifyContent="space-between"
        gap="2xl"
        padding="4xl"
        borderBottomWidth={1}
        borderColor="hairline">
        <View gap="xs" flexShrink={1}>
          <BodyText render="h2" size="md" color="emphasis" fontWeight="medium">
            {title}
          </BodyText>
          {description != null && (
            <BodyText size="sm" color="subtle">
              {description}
            </BodyText>
          )}
        </View>
        {onCreate && (
          <Button variant="primary" size="sm" flexGrow={0} onPress={onCreate}>
            <Button.Icon>
              <Plus {...BUTTON_ICON_PROPS} variant="bold" />
            </Button.Icon>
            <Button.Text>Create key</Button.Text>
          </Button>
        )}
      </View>
      <DataTable<APIKey>
        aria-label={title}
        pageSize={false}
        // Tucks the last row's divider under the footer's border.
        marginBottom={-1}
        {...(rowActions.length > 0 && {
          rowActions,
          onRowAction: handleRowAction
        })}
        options={{
          data: keys,
          columns,
          getRowId: key => key.id
        }}
      />
      <View
        flexDirection="row"
        flexWrap="wrap"
        gap="3xl"
        paddingHorizontal="4xl"
        paddingVertical="2xl"
        borderTopWidth={1}
        borderColor="hairline">
        <BodyText size="xs" color="subtle" fontVariant={["tabular-nums"]}>
          {`${keys.length} ${keys.length === 1 ? "key" : "keys"}`}
        </BodyText>
        {onRevoke && (
          <BodyText size="xs" color="subtle">
            Revoking takes effect immediately
          </BodyText>
        )}
      </View>
    </View>
  );
}

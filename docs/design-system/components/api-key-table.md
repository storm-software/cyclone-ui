---
title: API Key Table
description: A table for managing API keys, with masked keys that reveal and copy, service keys that never show in full, and a menu to rotate or revoke each key.
documentType: reference
tags: [component, api-keys, table, data-table, integrations, block]
component:
  name: api-key-table
  package: "@cyclone-ui/api-key-table"
  stories:
    - title: Blocks/APIKeyTable
      file: components/api-key-table/src/APIKeyTable.stories.tsx
---

# API Key Table

`APIKeyTable` lists a workspace's API keys in a [Data Table](./data-table.md). Each row shows the key's name and environment, its value masked to its prefix and last four characters (such as `cyc_live_••••••••a5d3`), its scope, when it was created, and when it was last used. Buttons in the key field reveal the full key and copy it.

Service keys (`type: "service"`) stay masked: their field shows a lock instead of the buttons, so the full key never needs to reach the browser. Pass only a preview, such as `cyc_svc_7d2e`, as their `value`.

The last column opens a menu with Rotate and Revoke. The header has a Create key button, and the footer counts the keys.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add api-key-table
pnpm install
```

- **Files:** `APIKeyTable.tsx` and `utils.ts`. The CLI writes them to `<path>/api-key-table/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Button](./button.md), Copy Button, [Data Table](./data-table.md), [Icons](../icons/index.md), and [Table](./table.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core`, `@tamagui/use-controllable-state`, and `@tanstack/react-table`.

## Import

```tsx
import { APIKeyTable } from "@cyclone-ui/api-key-table"
```

## Usage

```tsx
<APIKeyTable
  keys={keys}
  description="Keys inherit the permissions of the workspace they belong to."
  onCreate={async () => setKeys(await createKey())}
  onRotate={async key => setKeys(await rotateKey(key.id))}
  onRevoke={async key => setKeys(await revokeKey(key.id))}
/>
```

The table doesn't keep its own copy of the keys: update `keys` after each call. Once the promise `onRotate` returns resolves, an API key's row reveals its new value, ready to copy. Without `onCreate`, `onRotate`, and `onRevoke`, the table only lists the keys.

`APIKeyNameCell` and `APIKeyValueCell` are exported for your own `DataTable` columns. `maskAPIKey` masks a key the same way the table does, and `getAPIKeyScopeTheme` picks a scope's color.

## Anatomy

| Part                        | Renders                                                              | Purpose                                                                                                              |
| --------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Header                      | An `<h2>`, the `description`, and a Create key [Button](./button.md) | The button shows when `onCreate` is set.                                                                             |
| Name cell                   | A key (or server) icon, the name, and the environment                | Service keys add "Service key" after the environment.                                                                |
| Key cell                    | A monospace field, a reveal toggle, and a Copy Button                | The field fills the column, so every key's field is the same width. Service keys show a lock instead of the buttons. |
| Scope cell                  | A pill                                                               | Shows `scope`, colored by what it allows (see `scopeThemes`).                                                        |
| Created and Last used cells | A date, and a relative time or Never                                 |                                                                                                                      |
| Actions cell                | The [Data Table](./data-table.md) row actions button and menu        | Rotate and Revoke (in the `danger` theme), when `onRotate` and `onRevoke` are set.                                   |
| Footer                      | The key count and "Revoking takes effect immediately"                | The note shows when `onRevoke` is set.                                                                               |

## Accessibility

- A masked key is an image named "Hidden key ending in a5d3", so screen readers don't read out the dots.
- The reveal button is a toggle: its name changes between "Reveal key" and "Hide key", and it sets `aria-pressed`.
- The lock on a service key is named "Service keys can't be revealed or copied".
- Each row's menu button is named "Actions for row N".

## Examples

The examples are the stories in [`APIKeyTable.stories.tsx`](../../../components/api-key-table/src/APIKeyTable.stories.tsx).

| Stories    | What they show                                                                                                                                                                                                                                                  |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Base`     | Four API keys and two service keys. The play function reveals and hides a key, checks that service keys have no reveal or copy button, rotates an API key (which reveals the new value) and a service key (which stays masked), revokes a key, and creates one. |
| `ReadOnly` | No callbacks: no Create key button, no actions menus, and no footer note.                                                                                                                                                                                       |
| `FullScreen` | `fullScreen`: edge to edge, without the outer border and rounded corners.                                                                                                                                                                                       |

## Props

`APIKeyTable` accepts the `View` props, such as `maxWidth`, and adds these props:

| Prop          | Type                                     | Default      | Description                                                                                                                                                                                          |
| ------------- | ---------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `keys`        | `APIKey[]`                               | Required     | The keys, in the order shown.                                                                                                                                                                        |
| `title`       | `string`                                 | `"API keys"` | The heading.                                                                                                                                                                                         |
| `description` | `ReactNode`                              | None         | Shown under the title.                                                                                                                                                                               |
| `onCreate`    | `() => void`                             | None         | Shows a Create key button in the header.                                                                                                                                                             |
| `onRotate`    | `(key: APIKey) => void \| Promise<void>` | None         | Adds Rotate to each row's menu. An API key's row reveals its new value once the promise resolves.                                                                                                    |
| `onRevoke`    | `(key: APIKey) => void`                  | None         | Adds Revoke to each row's menu.                                                                                                                                                                      |
| `scopeThemes` | `Record<string, ThemeName>`              | None         | Color themes for the scope tags, by scope. Without one, a scope is colored by what it allows: `danger` for admin, `warning` for write, and `info` for read. Other scopes keep the surrounding theme. |
| `fullScreen`  | `boolean`                                | `false`      | Fills the page edge to edge, without the outer border and rounded corners.                                                                                                                           |

### Types

| Type     | Fields                                                                                                                                                                                                                                       |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `APIKey` | `id`, `name`, `value`, and `createdAt` (required); `environment`; `type`, `"api"` (the default) or `"service"`; `scope`; and `lastUsedAt`, where `null` shows Never. A service key's `value` only needs its prefix and last four characters. |

## Related

- [Data Table](./data-table.md) for the table, its row actions menu, and its cells.
- Copy Button for the copy feedback.
- [OAuth Consent](./oauth-consent.md) for another integrations block.

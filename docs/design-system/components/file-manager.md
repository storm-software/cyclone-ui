---
title: File Manager
description: A drive explorer for a remote Cloudflare R2 bucket, with a folder tree, a storage meter, folder cards, a sortable file table, uploads by button or drag and drop, previews, downloads, and deletes.
documentType: reference
tags: [component, file-manager, files, r2, storage, block]
component:
  name: file-manager
  package: "@cyclone-ui/file-manager"
  stories:
    - title: Blocks/FileManager
      file: components/file-manager/src/FileManager.stories.tsx
---

# File Manager

`FileManager` is a drive explorer for a remote [Cloudflare R2](https://developers.cloudflare.com/r2/) bucket. It fills the space you give it with two columns:

- A sidebar with the bucket's name, a folder tree that starts at All files, and an optional storage meter. Each folder's subfolders load the first time it opens, and the branch down to the open folder opens as you move around.
- The open folder: a toolbar with a search box and New folder and Upload buttons, the folder's path, its subfolders as cards, and its files in a [Data Table](./data-table.md).

The file table shows each file's type icon, name, type, size, and upload date. Press a column's header to sort by it. Pressing a file's name previews it in the [File Viewer Dialog](./file-viewer-dialog.md), and each row's menu downloads or deletes the file. Select rows to delete several files together. Every delete asks first.

Files upload from the Upload button or by dropping them on the folder. Dropped folders keep their paths. When an upload would replace a file of the same name, the file manager asks first, and a tray in the corner shows how much of each upload is sent and how it ended. R2 lists up to 1,000 files at a time, so a longer folder ends with a Load more button.

On small screens the sidebar hides, and the toolbar buttons show only their icons.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add file-manager
pnpm install
```

- **Files:** `FileManager.tsx`, `FileManagerSidebar.tsx`, `FileManagerTable.tsx`, `types.ts`, `useBucketListings.ts`, and `utils.ts`. The CLI writes them to `<path>/file-manager/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Alert](./alert.md), [Alert Dialog](./alert-dialog.md), [Body Text](./body-text.md), [Breadcrumb](./breadcrumb.md), [Button](./button.md), [Data Table](./data-table.md), [Empty](./empty.md), [Field](./field.md), [File Picker](./file-picker.md), [File Viewer Dialog](./file-viewer-dialog.md), [Form](./form.md), [Icons](../icons/index.md), [Input](./input.md), [Modal](./modal.md), [Navigation Sidebar](./navigation-sidebar.md), [Progress](./progress.md), [Scroll View](./scroll-view.md), [Spinner](./spinner.md), and [Table](./table.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@stryke/string-format`, `@tamagui/core`, `@tamagui/use-controllable-state`, and `@tanstack/react-table`.

## Import

```tsx
import { FileManager } from "@cyclone-ui/file-manager";
import type { FileManagerBucket } from "@cyclone-ui/file-manager";
```

## Usage

The file manager reads and changes the bucket through the `bucket` prop. Its `list`, `put`, and `delete` methods take and return what an R2 bucket binding's methods do. `url` gives the address that a file downloads and previews from. In the browser, implement the methods with calls to a Worker that forwards each one to the binding:

```tsx
const API = "/api/bucket";
const toPath = (key: string) =>
  key.split("/").map(encodeURIComponent).join("/");

const bucket: FileManagerBucket = {
  list: async ({ prefix, cursor }) => {
    const query = new URLSearchParams({ prefix, ...(cursor && { cursor }) });
    const response = await fetch(`${API}?${query}`);
    if (!response.ok) throw new Error(await response.text());

    return response.json();
  },
  // `fetch` can't report an upload's progress, so `put` uses XMLHttpRequest
  // and passes the bytes sent to `onProgress` for the upload's percentage.
  put: async (key, value, { onProgress } = {}) =>
    new Promise((resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open("PUT", `${API}/${toPath(key)}`);
      request.setRequestHeader(
        "Content-Type",
        value.type || "application/octet-stream"
      );
      request.upload.onprogress = event => onProgress?.(event.loaded);
      request.onload = () =>
        request.status < 300
          ? resolve(undefined)
          : reject(new Error(request.responseText || request.statusText));
      request.onerror = () =>
        reject(new Error("The upload failed. Check your connection."));
      request.send(value);
    }),
  delete: async keys => {
    const response = await fetch(API, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keys })
    });
    if (!response.ok) throw new Error(await response.text());
  },
  url: key => `${API}/${toPath(key)}`
};

<FileManager
  bucket={bucket}
  name="acme-assets"
  storage={{ used: 6.4e9, total: 10e9 }}
  height="100vh"
/>;
```

### Upload progress

For each file it uploads, the file manager passes `put` a third argument, `{ onProgress }`. Call `onProgress` with the bytes sent so far, and the upload tray shows the upload's percentage and a bar. `fetch` can't report an upload's progress, so the `put` above uses `XMLHttpRequest` and its `upload.onprogress` event. The percentage stays under 100% until `put` resolves, because the server still has to store the bytes after they're sent. If `put` never calls `onProgress`, the upload shows a spinner until it finishes.

The package [README](../../../components/file-manager/README.md#connecting-an-r2-bucket) has a Worker that serves these routes. In the Worker, list with `delimiter: "/"` so that subfolders come back as `delimitedPrefixes`, and with `include: ["httpMetadata"]` so that each file's content type can pick its preview. Without a content type, the file name's extension picks the preview.

The listings that the file manager loads are kept until they're refreshed, so create the `bucket` once, outside the component. To show a different bucket, give the `FileManager` a new `key`. An error that a method throws shows as a message in the file manager, so throw an `Error` whose message a person can act on.

### Read-only buckets

Leave out `put` to hide the Upload and New folder buttons and turn off dropping files. Leave out `delete` to hide the row checkboxes and the Delete actions. Leave out `url` to turn off previews and downloads.

```tsx
<FileManager bucket={{ list: bucket.list, url: bucket.url }} name="acme-assets" />
```

### The open folder

The open folder is a prefix such as `images/2026/`, or `""` for the root. By default, the file manager tracks it. Pass `defaultPrefix` to open another folder first, or control it with `prefix` and `onPrefixChange`, for example to keep it in the URL:

```tsx
// `useQueryState` from nuqs keeps the folder in the `?folder=` query.
const [prefix, setPrefix] = useQueryState("folder", { defaultValue: "" });

<FileManager
  bucket={bucket}
  name="acme-assets"
  prefix={prefix}
  onPrefixChange={setPrefix}
/>;
```

### Folders in R2

R2 has no folders. A folder is the part of a key up to a `/`. New folder uploads an empty object whose key is the new folder's prefix, so the folder shows up before it holds anything. The file manager hides that marker object.

A folder with files in it can't be deleted from the file manager: delete its files first. An open folder that's empty shows a Delete folder button, which deletes its marker object.

### Replacing files

An upload replaces any object with the same key. Before an upload, the file manager checks the open folder's loaded files and asks before replacing any of them. It can't check files it hasn't loaded, such as those on a later page or in a dropped folder's subfolders. To refuse replacements on the server, check for the key with `head()` in the Worker before `put()`.

## Anatomy

| Part | Renders | Purpose |
| --- | --- | --- |
| Sidebar | A [Navigation Sidebar](./navigation-sidebar.md) named "Folders" | The bucket's name, the folder tree, and the storage meter. Hidden on small screens. |
| Folder tree | An All files item and nested lists of [Navigation Sidebar](./navigation-sidebar.md) items | Opens a folder. The open folder's item is marked current. A chevron button beside each folder shows or hides its subfolders. |
| Storage meter | A [Progress](./progress.md) bar named "Storage used" with the percentage and the amounts | How much of `storage.total` is used. Amber from 90%, red when full. |
| Toolbar | A `<header>` with a search [Field](./field.md) and the New folder and Upload [Buttons](./button.md) | The search narrows the open folder's subfolders and files by name. |
| Path | A [Breadcrumb](./breadcrumb.md) named "Folder path" and a Refresh button | The folders from All files down to the open folder. Refresh reloads the folder. |
| Folder cards | A `<section>` named "Folders" with a grid of buttons | The open folder's subfolders. |
| File table | A `<section>` named "Files" with a [Data Table](./data-table.md) | The open folder's files, with selection, sorting, and row menus. |
| Upload tray | A region named "Uploads" in the corner | Each upload's percentage and a [Progress](./progress.md) bar while it's sent (or a spinner, without progress reports), then whether it finished or failed. Its close button clears the finished uploads. |
| Drop overlay | A dashed outline over the folder | Shows while files are dragged over the folder. |
| Dialogs | A [Modal](./modal.md), an [Alert Dialog](./alert-dialog.md), and a [File Viewer Dialog](./file-viewer-dialog.md) | New folder, the delete and replace confirmations, and the preview. |

## Accessibility

- The open folder is a `main` landmark named after the folder, and the sidebar is a navigation landmark named "Folders".
- The folder tree's chevron buttons are named "Expand images" or "Collapse images" and report `aria-expanded`. The open folder's item has `aria-current="page"`.
- Each file's name is a button named "Open" and the file name, such as "Open hero.png". Each folder card is a button named after the folder.
- The Upload button opens the file picker from the keyboard. Dropping files is an extra, not the only way to upload.
- The upload tray's title updates politely (`aria-live`) as uploads finish. While a file is sent, its bar is a progress bar named "Uploading" and the file's name, with its percentage beside it. A finished upload's status is an image named "Uploaded" or "Failed".
- New folder's field reports a name with a slash, `.` or `..`, or the name of an existing folder as an error.

## Examples

The examples are the stories in [`FileManager.stories.tsx`](../../../components/file-manager/src/FileManager.stories.tsx). They use a bucket in memory that lists like R2.

| Stories | What they show |
| --- | --- |
| `Base` | A bucket of images, documents, videos, backups, and logs. The play function opens a folder from its card, checks that the tree opened its branch, searches the folder, and goes back up the path. |
| `Preview` | Pressing a text file opens its preview. |
| `Delete` | Deletes a file from its row menu and two selected files together, each after a confirmation. |
| `NewFolder` | Creates a folder after refusing a name that's taken, opens it, and deletes it while it's empty. |
| `Upload` | Uploads a file through the file picker, checks its percentage and bar while it's sent, then replaces a file after a confirmation. |
| `LoadMore` | A folder of 24 logs that lists 10 at a time, loaded with Load more. |
| `ReadOnly` | A bucket with only `list` and `url`: no Upload, New folder, checkboxes, or storage meter. |
| `Empty` | An empty bucket. |
| `LoadError` | The first listing fails, shows the error, and loads with Try again. |
| `FullScreen` | `fullScreen`: edge to edge, without the outer border and rounded corners. |

## Props

`FileManager` accepts the `View` props, such as `height` and the border props, and adds these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `bucket` | `FileManagerBucket` | Required | Reads and changes the bucket. |
| `name` | `string` | Required | The bucket's name, at the top of the sidebar. |
| `prefix` | `string` | None | The open folder, such as `images/2026/`, or `""` for the root. Setting it makes the folder controlled. |
| `defaultPrefix` | `string` | `""` | The folder that opens first when uncontrolled. |
| `onPrefixChange` | `(prefix: string) => void` | None | Called with the folder that the person opens. |
| `storage` | `{ used: number; total: number }` | None | Bytes used and the limit. Shows the storage meter. |
| `fullScreen` | `boolean` | `false` | Fills the page edge to edge, without the border and rounded corners it draws by default. |

### FileManagerBucket

| Method | Type | Required | Description |
| --- | --- | --- | --- |
| `list` | `(options: { prefix: string; delimiter: "/"; cursor?: string }) => Promise<FileManagerListResult>` | Yes | Lists a folder, a page at a time. Returns `{ objects, delimitedPrefixes, truncated, cursor }`, as R2's `list()` does. Each object has a `key`, a `size` in bytes, an `uploaded` date (a `Date` or an ISO string), and an optional `httpMetadata.contentType`. |
| `put` | `(key: string, value: Blob, options?: { onProgress?: (loaded: number) => void }) => Promise<unknown>` | No | Uploads a file, or creates a folder with an empty object whose key ends in `/`. Call `onProgress` with the bytes sent to show the upload's percentage. |
| `delete` | `(keys: string[]) => Promise<unknown>` | No | Deletes objects. It's called with up to 1,000 keys at a time. |
| `url` | `(key: string) => string` | No | The URL that a file downloads and previews from, such as a Worker route or a presigned URL. |

### Utilities

`utils.ts` exports the helpers that the file manager uses for keys: `toFolderPrefix`, `getFileManagerName`, `getFolderPath`, `getFileManagerFileType`, `getFolderNameError`, `getUploadPercent`, and `mergeListingPage`, which adds a page of `list()` results to a folder's listing.

## Related

- [File Tree](./file-tree.md) for a static tree of files, such as a project's source.
- [File](./file.md) and [File Picker](./file-picker.md) for one file, or for picking files in a form.
- [File Viewer Dialog](./file-viewer-dialog.md) for the preview on its own.
- [Email Client](./email-client.md) for another app block.

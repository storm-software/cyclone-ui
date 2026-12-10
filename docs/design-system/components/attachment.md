---
title: Attachment
description: Reference for the Attachment component, a compact chip for a file with a thumbnail or file-type icon, its name, type and size, upload states, and download and remove buttons.
documentType: reference
tags: [component, display, file, upload, attachment, chat]
component:
  name: attachment
  package: "@cyclone-ui/attachment"
  stories:
    - title: Display/Attachment
      file: components/attachment/src/Attachment.stories.tsx
---

# Attachment

`Attachment` is a compact chip for one file, as in a chat composer or a sent message. It shows an image thumbnail or the icon for the file's extension, the file name, and the type and size ("PDF · 2.4 MB"). It has a download button when there is a `uri`, and a remove button when you give `onRemove`. Pressing the chip opens the file in a [File Viewer Dialog](./file-viewer-dialog.md).

Use it where files sit in a row of other content. [Prompt Input](./prompt-input.md) uses it for attached files, and [Chat Client](./chat-client.md) for files in messages. For a large card with a preview of the file's contents, use [File](./file.md).

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add attachment
pnpm install
```

- **File:** `Attachment.tsx`. The CLI writes it to `<path>/attachment/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Button](./button.md), [Bytes Text](./bytes-text.md), [File Viewer Dialog](./file-viewer-dialog.md), and [Icons](../icons/index.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core` and `@tamagui/image`.

## Import

```tsx
import { Attachment } from "@cyclone-ui/attachment"
```

## Usage

```tsx
<Attachment
  name="sales-dashboard.pdf"
  mimeType="application/pdf"
  size={2400000}
  uri={reportUrl}
  onRemove={remove}
/>

{/* A file the user just picked previews from an object URL. */}
<Attachment file={pickedFile} onRemove={remove} />

<Attachment {...file} progress={64} onCancel={cancelUpload} />
```

Lay several out in a wrapping row:

```tsx
<View flexDirection="row" flexWrap="wrap" gap="lg">
  {files.map(file => (
    <Attachment key={file.id} {...file} />
  ))}
</View>
```

## Anatomy

| Part            | Renders                                                                                                                                     | Purpose                                                                                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Attachment`    | A Tamagui `View` row with a 1 px `hairline` border, the `card` radius, and a `surface` background                                           | The chip. It takes the `View` props, such as `width`.                                                                                                                                      |
| Media           | A 40 px `sunken` tile with an `@tamagui/image` `Image` for images, or the [`FileExtensionIcon`](../icons/index.md) for the name's extension | Shows what the file is. An image that fails to load falls back to the icon. During an upload, an animated `Uploading` icon shows; after a failure, an `AlertCircle` in the `danger` theme. |
| Title           | [Body Text](./body-text.md) on one line                                                                                                     | Shows `name`, or "Unnamed file".                                                                                                                                                           |
| Description     | [Body Text](./body-text.md) on one line, with the size in [Bytes Text](./bytes-text.md)                                                     | The type (the extension, or the MIME subtype) and size; "Uploading… N%"; or the failure message.                                                                                           |
| Trigger         | A transparent `<button>` over the chip, behind the buttons. Only when there is a `uri` or `file`.                                           | Opens the file in a [File Viewer Dialog](./file-viewer-dialog.md).                                                                                                                         |
| Download button | A ghost [Button](./button.md) with `render="a"`, `href={uri}`, and `download` set to the name. Only when there is a `uri` and no upload.    | Downloads the file.                                                                                                                                                                        |
| Remove button   | A ghost [Button](./button.md) with a `Close` icon                                                                                           | Calls `onRemove`, or `onCancel` during an upload.                                                                                                                                          |

## Examples

The examples are the stories in [`Attachment.stories.tsx`](../../../components/attachment/src/Attachment.stories.tsx).

| Stories       | What they show                                                                                                             |
| ------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `Base`        | A PDF with its type and size and a download button.                                                                        |
| `Image`       | An image thumbnail.                                                                                                        |
| `PickedFile`  | A DOM `File` without a `uri`: the name, type and size come from it, and it opens in the viewer but has no download button. |
| `Removable`   | The remove button calls `onRemove`.                                                                                        |
| `Uploading`   | `progress={64}`: "Uploading… 64%", and the cancel button calls `onCancel`, not `onRemove`.                                 |
| `Failed`      | `status="failed"` with a `danger` issue: a `danger` outline and the message in a `role="alert"`.                           |
| `Sizes`       | `controlSize` `sm`, `md`, and `lg`.                                                                                        |
| `Group`       | Several attachments in a wrapping row.                                                                                     |
| `OpensViewer` | Pressing the chip opens the viewer; Escape closes it and focus returns to the chip.                                        |

## Props

`AttachmentProps` is the `View` props and the fields of `ClientFileResult` from `@cyclone-ui/state` (all optional, without `id`), plus the props below.

| Prop          | Type                                                     | Default     | Description                                                                                                                            |
| ------------- | -------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `name`        | `string`                                                 | `file.name` | The file name. It is the title, the source of the type and icon, the suggested download name, and part of the button labels.           |
| `uri`         | `string`                                                 | -           | The URL of the file. It is the thumbnail source, the viewer source, and the download link.                                             |
| `file`        | `File` (DOM)                                             | -           | A file without a `uri`, such as one the user just picked. It previews from an object URL, and fills in `name`, `size`, and `mimeType`. |
| `size`        | `number`                                                 | `file.size` | The size in bytes.                                                                                                                     |
| `mimeType`    | `string`                                                 | `file.type` | The MIME type. It picks the thumbnail and the viewer, and the type label when the name has no extension.                               |
| `progress`    | `number`                                                 | -           | The uploaded percentage, from 0 to 100. A value below 100 shows the upload state.                                                      |
| `status`      | `"initialized" \| "validated" \| "uploaded" \| "failed"` | -           | `"failed"` shows the failure state.                                                                                                    |
| `issues`      | `ValidationDetail[]`                                     | -           | When `status` is `"failed"`, the first `danger` issue's message shows, or "Upload failed".                                             |
| `controlSize` | `"sm" \| "md" \| "lg"`                                   | `"md"`      | Scales the media, the buttons, and the text.                                                                                           |
| `disabled`    | `boolean`                                                | `false`     | Hides the remove button.                                                                                                               |
| `onRemove`    | `() => void`                                             | -           | Called by the remove button. Without it, there is no remove button (except during an upload with `onCancel`).                          |
| `onCancel`    | `() => void`                                             | -           | Called by the cancel button during an upload. Without it, the cancel button calls `onRemove`.                                          |
| `onOpen`    | `() => void`                                             | -           | Called when the chip is pressed, instead of opening its own viewer. Use it inside a dialog or drawer, to close that first.             |

## States

- **Uploading.** When `progress` is below 100 and `status` is not `"failed"`. The media shows an animated `Uploading` icon, the description reads "Uploading… N%", the download button hides, and the remove button cancels the upload.
- **Failed.** When `status` is `"failed"`. A `danger` outline, an alert icon, and the failure message show.
- **Hover.** The border darkens.

## Accessibility

- The trigger is a `<button>` named `Open {name}`, with `aria-haspopup="dialog"`. When the viewer closes, focus returns to it.
- The download link is named `Download {name}`; the remove button `Remove {name}`, or `Cancel uploading {name}` during an upload. When there is no name, `file` replaces `{name}`. Both names show in tooltips.
- The buttons use `type="button"`, so they never submit a surrounding form.
- The upload percentage has `aria-live="polite"`. The failure message has `role="alert"`, so the state is not shown by color alone.
- The media tile is `aria-hidden`.

## Related

- [File](./file.md)
- [File Viewer Dialog](./file-viewer-dialog.md)
- [Prompt Input](./prompt-input.md)
- [Chat Client](./chat-client.md)
- [Tag](./tag.md)

## Source

- [`components/attachment/src/Attachment.tsx`](../../../components/attachment/src/Attachment.tsx)
- [`components/attachment/src/Attachment.stories.tsx`](../../../components/attachment/src/Attachment.stories.tsx) (title: `Display/Attachment`)

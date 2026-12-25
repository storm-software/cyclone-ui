---
title: Guideline
description: Reference for the Guideline component, a documentation block that pairs a "Prefer" example with an "Avoid" example to show proper and improper usage.
documentType: reference
tags: [component, docs, guideline, do, avoid, documentation]
component:
  name: guideline
  package: "@cyclone-ui/guideline"
  stories:
    - title: Docs/Guideline
      file: components/guideline/src/Guideline.stories.tsx
---

# Guideline

`Guideline` shows one design rule as a pair of examples under a title. `Guideline.Prefer` shows the proper usage with a green check and a "Prefer" label. `Guideline.Avoid` shows the improper usage with a red cross and an "Avoid" label. Each example has a framed preview panel, holding an image or any rendered content, and a caption that explains it.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add guideline
pnpm install
```

- **File:** `Guideline.tsx`. The CLI writes it to `<path>/guideline/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Heading Text](./heading-text.md), the icons it uses and the components they copy.
- **Adds to `package.json`:** `@tamagui/core`, `@tamagui/image` and `@tamagui/stacks`.

## Import

```tsx
import { Guideline } from "@cyclone-ui/guideline"
```

## Usage

Render the examples as children, so the preview uses real components:

```tsx
<Guideline title="Keep material shadows translucent">
  <Guideline.Prefer description="Transparent shadows blend with the background.">
    <Card boxShadow="0 8px 24px rgba(0, 0, 0, 0.35)" />
  </Guideline.Prefer>
  <Guideline.Avoid description="Opaque shadows leave a gray halo.">
    <Card boxShadow="0 8px 24px #3a3a3a" />
  </Guideline.Avoid>
</Guideline>
```

Or pass an image with `src` and `alt`. The image covers the preview panel:

```tsx
<Guideline.Prefer
  src="/guidelines/contrast-do.png"
  alt="A light button with dark label text"
  description="Use a label color with at least 4.5:1 contrast."
/>
```

## Examples

| Stories        | What they show                                                                                            |
| -------------- | --------------------------------------------------------------------------------------------------------- |
| `Base`         | The shadow guideline with rendered cards as previews. The play function checks the title and both labels. |
| `Images`       | Both examples using `src` images.                                                                         |
| `CustomLabels` | `label` replacing "Prefer" and "Avoid" with "Do" and "Don't".                                             |

## Props

### `Guideline`

Also accepts the props of a Tamagui `YStack`.

| Prop          | Type        | Default | Description                                                        |
| ------------- | ----------- | ------- | ------------------------------------------------------------------ |
| `title`       | `ReactNode` | —       | The guideline, shown above the examples.                           |
| `description` | `ReactNode` | —       | Supporting text shown below the title.                             |
| `children`    | `ReactNode` | —       | The `Guideline.Prefer` and `Guideline.Avoid` examples. |

### `Guideline.Prefer` and `Guideline.Avoid`

Also accept the props of a Tamagui `YStack`, which apply to the example's outer frame.

| Prop          | Type        | Default                 | Description                                                          |
| ------------- | ----------- | ----------------------- | -------------------------------------------------------------------- |
| `description` | `ReactNode` | —                       | Text explaining why this usage is proper or improper.                |
| `src`         | `string`    | —                       | Image shown in the preview panel. Ignored when `children` is passed. |
| `alt`         | `string`    | `""`                    | Alternative text for `src`.                                          |
| `label`       | `ReactNode` | `"Prefer"` or `"Avoid"` | Replaces the default label.                                          |
| `children`    | `ReactNode` | —                       | Rendered example shown in the preview panel.                         |

### `Guideline.Preview`

The preview panel on its own, for a page that has its own headings, such as the files in [`docs/guidelines`](../../guidelines). It accepts the props of a Tamagui `YStack`. `theme` colors the border. The content always uses the `base` theme.

The package also exports `GuidelinePrefer`, `GuidelineAvoid` and `GuidelinePreview` for React Server Components, and the `GuidelineProps`, `GuidelineExampleProps` and `GuidelinePreviewProps` types.

## Behavior

- **Layout.** The examples sit side by side and wrap onto separate rows when there is less than about 280px for each.
- **Themes.** The "Prefer" label and preview border use the `success` theme, and the "Avoid" label and preview border use the `danger` theme.
- **Accessibility.** The block is a `group`, each example is a `figure`, and its caption is the figure's `caption`. Give every `src` image an `alt` that describes what it shows.

## Related

- [Story](./story.md)
- [Callout](./callout.md)

## Source

- [`components/guideline/src/Guideline.tsx`](../../../components/guideline/src/Guideline.tsx)
- [`components/guideline/src/Guideline.stories.tsx`](../../../components/guideline/src/Guideline.stories.tsx) (title: `Docs/Guideline`)

---
title: Empty
description: Reference for the Empty component, an empty state with an icon or avatar, a title, a description, and the actions that fill it.
documentType: reference
tags: [component, containers, empty, empty-state, feedback]
component:
  name: empty
  package: "@cyclone-ui/empty"
  stories:
    - title: Containers/Empty
      file: components/empty/src/Empty.stories.tsx
---

# Empty

`Empty` stands in for content that isn't there yet, such as an empty list, folder, inbox, or search result. It centers an icon or an avatar, a title, and a description, with the actions that fill it underneath: a button, a search field, or a link.

For a status message about something that happened, use [Alert](./alert.md). For content that is still loading, use [Skeleton](./skeleton.md).

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add empty
pnpm install
```

- **File:** `Empty.tsx`. The CLI writes it to `<path>/empty/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Heading Text](./heading-text.md), and [Icons](../icons/index.md). Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core`, `@tamagui/stacks`, and `@tamagui/web`.

## Import

```tsx
import { Empty } from "@cyclone-ui/empty";
```

## Usage

```tsx
import { Button } from "@cyclone-ui/button";
import { Empty } from "@cyclone-ui/empty";
import { Folder } from "@cyclone-ui/icons";
import { XStack } from "@tamagui/stacks";

<Empty>
  <Empty.Header>
    <Empty.Media variant="icon">
      <Folder />
    </Empty.Media>
    <Empty.Title>No Projects Yet</Empty.Title>
    <Empty.Description>
      You haven't created any projects yet. Get started by creating your first
      project.
    </Empty.Description>
  </Empty.Header>
  <Empty.Content>
    <XStack gap="xl" flexWrap="wrap" justifyContent="center">
      <Button size="sm">
        <Button.Text>Create Project</Button.Text>
      </Button>
      <Button variant="outlined" size="sm">
        <Button.Text>Import Project</Button.Text>
      </Button>
    </XStack>
  </Empty.Content>
</Empty>
```

## Anatomy

```tsx
<Empty>
  <Empty.Header>
    <Empty.Media />
    <Empty.Title />
    <Empty.Description />
  </Empty.Header>
  <Empty.Content />
</Empty>
```

| Part                | Renders | Purpose |
| ------------------- | ------- | ------- |
| `Empty`             | A Tamagui `YStack` | The frame. It grows to fill its parent (`flexGrow: 1`, full width) and centers its children with a `7xl` gap. The padding is `10xl`, or `7xl` below the `md` breakpoint. The border is dashed in the `border` color but has no width, so `borderWidth={1}` outlines it. |
| `Empty.Header`      | A Tamagui `YStack`, at most 384 px wide | Groups the media, title, and description in a centered column with an `xl` gap. |
| `Empty.Media`       | A Tamagui `View` | The icon, avatar, or image above the title. With `variant="icon"`, it draws a 40 px `sunken` tile with rounded corners and passes the `emphasis` color to the icon through `ThemeableIcon`. The icon keeps its 24 px default size. |
| `Empty.Title`       | `HeadingExtraSmallText` as `<h3>` | The title, centered, in the `emphasis` color. |
| `Empty.Description` | `BodyText` as `<p>`, size `sm` | The text under the title, centered, in `BodyText`'s `ink` color (`subtle` is below 4.5:1 contrast on light surfaces). Put a [Link](./link.md) in it for an inline link. |
| `Empty.Content`     | A Tamagui `YStack`, full width up to 384 px | The actions, in a centered column with a `4xl` gap. A child that should span the width, such as a search field, needs its own `width="100%"`. |

`EmptyHeader`, `EmptyMedia`, `EmptyTitle`, `EmptyDescription`, and `EmptyContent` are also exported by name. Use them in React Server Components, which cannot read `Empty.Title` from a client module.

## Examples

The examples are the stories in [`Empty.stories.tsx`](../../../components/empty/src/Empty.stories.tsx).

| Story | What it shows |
| ----- | ------------- |
| `Default` | A `Folder` icon tile, "No Projects Yet", two small buttons in a row that wraps on narrow screens, and an external "Learn More" link under the content. |
| `Outline` | `borderWidth={1}` for a dashed outline, with a `CloudUp` icon and a small outlined button. |
| `Background` | A `backgroundImage` gradient from `sunken` to `canvas`. `backgroundImage` is a CSS value, so it works on the web only. |
| `WithAvatar` | An [Avatar](./avatar.md) in `Empty.Media` with the default variant. |
| `WithAvatarGroup` | Three overlapping avatars, each with a 2 px `canvas` ring. |
| `WithSearch` | A 404 page: no media, a [Search Input](./search-input.md) in the content, and a second description with a link. |

## Props

`Empty`, `Empty.Header`, and `Empty.Content` accept all props of a Tamagui `YStack`. `Empty.Title` accepts the props of [Heading Text](./heading-text.md), and `Empty.Description` the props of [Body Text](./body-text.md). `Empty.Media` accepts all props of a Tamagui `View`, plus:

| Prop      | Type                  | Default     | Description |
| --------- | --------------------- | ----------- | ----------- |
| `variant` | `"default" \| "icon"` | `"default"` | `icon` draws the child icon at 24 px in the `emphasis` color on a 40 px `sunken` tile. `default` shows the children as they are, for an avatar or an image. |

The package also exports the `EmptyProps`, `EmptyHeaderProps`, `EmptyMediaProps`, `EmptyTitleProps`, `EmptyDescriptionProps`, `EmptyContentProps`, and `EmptyMediaVariant` types.

## Accessibility

- `Empty` sets no `role` or live region. It is static content. When it replaces a list after the person acts, such as a search that finds nothing, announce the change yourself.
- The title is an `<h3>` element. Set `render` on `Empty.Title` (for example `render="h2"`) to fit the outline of your page.
- With `variant="icon"`, `Empty.Media` sets `aria-hidden`, because the icon repeats the title. An avatar or image in the default variant stays visible to screen readers, so give it alt text, such as the Avatar's `name`.

## Related

- [Alert](./alert.md)
- [Skeleton](./skeleton.md)
- [Button](./button.md)
- [Avatar](./avatar.md)

## Source

- [`components/empty/src/Empty.tsx`](../../../components/empty/src/Empty.tsx)
- [`components/empty/src/Empty.stories.tsx`](../../../components/empty/src/Empty.stories.tsx) (title: `Containers/Empty`)

---
title: Banner
description: Reference for the Banner component, a dismissible, full-width announcement bar with a short message, an optional link, and a close button, colored by its type.
documentType: reference
tags: [component, containers, banner, announcement, feedback]
component:
  name: banner
  package: "@cyclone-ui/banner"
  stories:
    - title: Containers/Banner
      file: components/banner/src/Banner.stories.tsx
---

# Banner

`Banner` is a full-width bar for a one-line announcement, such as a new release, an event, or planned maintenance. It has a short message with an emphasized lead, an optional link, an optional icon, and a close button. The `type` prop sets the color theme.

For a status message about one part of the page, use [Alert](./alert.md).

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add banner
pnpm install
```

- **File:** `Banner.tsx`. The CLI writes it to `<path>/banner/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Button](./button.md), [Container](./container.md), [Icons](../icons/index.md), [Link](./link.md), [Link Text](./link-text.md), [Ripple Animation](./ripple-animation.md), and [Tooltip](./tooltip.md). Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/animate-presence`, `@tamagui/core`, and `@tamagui/stacks`.

## Import

```tsx
import { Banner } from "@cyclone-ui/banner";
```

## Usage

```tsx
<Banner type="brand">
  <Banner.Message>
    <Banner.Message.Title>Fernhill 4.0 is here.</Banner.Message.Title>
    Roadmaps now update themselves when a spec changes.
  </Banner.Message>
  <Banner.Link href="/releases/4.0">Read the release</Banner.Link>
  <Banner.Close />
</Banner>
```

## Anatomy

```tsx
<Banner>
  <Banner.Icon />
  <Banner.Message>
    <Banner.Message.Title>Lead</Banner.Message.Title>
    Message
  </Banner.Message>
  <Banner.Link href="…">Link</Banner.Link>
  <Banner.Close />
</Banner>
```

| Part                   | Renders | Purpose |
| ---------------------- | ------- | ------- |
| `Banner`               | A Tamagui `View` that holds a [Container](./container.md) with the `secondary` variant, square corners, and a bottom border | The frame. It fades in on mount. When it is dismissed, it fades out and collapses its height, so the content below moves up. Its parts sit in a centered row that wraps on narrow screens. |
| `Banner.Icon`          | A `ThemeableIcon` | Optional. The icon of the `type` theme. Pass children to use a custom icon. |
| `Banner.Message`       | `BodyText` as `<p>`, small and centered | The message. Its text is muted. |
| `Banner.Message.Title` | `BodyText` as `<span>`, medium weight | The lead sentence, in the full text color. It adds a space after itself, so the message text can start on the next line of your JSX. |
| `Banner.Link`          | A [Link](./link.md) (`<a>`) with an arrow icon and no underline | Optional. The call to action. The arrow moves right on hover. |
| `Banner.Close`         | A circular [Button](./button.md) (`<button>`) with an X icon and `tooltip="Dismiss"`, pinned to the right edge | Dismisses the banner. Pass children to replace the icon. It also has an `Icon` part. |

`BannerIcon`, `BannerMessage`, `BannerTitle`, `BannerLink`, `BannerClose`, and `BannerCloseIcon` are also exported by name. Use them in React Server Components, which cannot read `Banner.Link` from a client module.

## Examples

The examples are the stories in [`Banner.stories.tsx`](../../../components/banner/src/Banner.stories.tsx). Each story renders a release announcement with a link and a close button.

| Stories | What they show |
| ------- | -------------- |
| `Base` | A banner without `type`: a neutral bar. |
| `Brand` | The `brand` type. |
| `Danger`, `Warning`, `Info`, `Success`, `Discovery` | Each status type, with `Banner.Icon`. |
| `Dismiss` | Its play function presses the close button, then checks that the banner is gone and that `onDismiss` was called. |

## Props

### `Banner`

It accepts all props of [Container](./container.md) except `variant`, plus the props below. The frame always sets `variant="secondary"`, `tight`, `borderRadius={0}`, and a 1px bottom border only.

| Prop        | Type             | Default     | Description |
| ----------- | ---------------- | ----------- | ----------- |
| `type`      | `ColorThemeName` | `undefined` | The color theme. It sets the background, border, and text colors, and the `Banner.Icon` icon. Without it, the `theme` prop is used. |
| `onDismiss` | `() => void`     | `undefined` | Called after `Banner.Close` is pressed and the exit animation ends. The banner stays hidden until it mounts again, so clear the state that rendered it here, for example by saving the dismissal. |

`ColorThemeName` comes from `@cyclone-ui/state/theme`: `"base" | "brand" | "discovery" | "info" | "warning" | "danger" | "success"`.

### `Banner.Icon`

It accepts the props of `ThemeableIcon`. If you pass no children, the icon comes from the theme (`getIconByTheme`). The `base` and `brand` themes have no icon there, so they use a bell.

### `Banner.Link`

It accepts the props of [Link](./link.md), such as `href`, `external`, and `render`. It sets `size="sm"`, `underline="none"`, and the banner's text color, and your props can override them.

### `Banner.Close`

It accepts the props of [Button](./button.md). It sets `variant="secondary"`, `shadowStyle="flat"`, `circular`, `tight`, `size="9xl"`, and `tooltip="Dismiss"`, and your props can override them. Your `onPress` runs first, then the banner is dismissed.

The package also exports the `BannerProps`, `BannerIconProps`, `BannerMessageProps`, `BannerTitleProps`, `BannerLinkProps`, and `BannerCloseProps` types.

## Variants

Each `type` draws the bar in the theme's `secondary` color with the theme's `border` color below it. The text and icons use `on-secondary`, or `primary` in the `base` theme (see `getContainerForeground` in [Container](./container.md)). The message text is the same color at 85% opacity. The close button shows the theme's `secondary-hovered` color on hover. See [Design tokens](../tokens/index.md).

## Accessibility

- The source sets no `role` or live region on `Banner`. To make it a landmark, pass `role="region"` and an `aria-label`. Add a live region yourself if screen readers must announce a banner that appears after the page loads.
- The message is a `<p>` element, and the title is a `<span>` inside it.
- In most themes the text has at least 4.5:1 contrast with the bar. The light `info` and `discovery` themes and the dark `warning` theme do not: their `on-secondary` color on `secondary` is below 4.5:1 (about 2.4, 2.6, and 4.0). Avoid those types for long text until the theme tokens change.
- Color is not the only signal of a status: add `Banner.Icon` to a `danger`, `warning`, or `success` banner, or say the status in the message.
- `Banner.Link` is a native link. Its arrow icon is decorative.
- `Banner.Close` is a native button. Its accessible name is "Dismiss", from its `tooltip`. The tooltip also shows on keyboard focus. Set `aria-label` or `tooltip` to change the name.

## Related

- [Alert](./alert.md)
- [Callout](./callout.md)
- [Container](./container.md)
- [Link](./link.md)
- [Button](./button.md)

## Source

- [`components/banner/src/Banner.tsx`](../../../components/banner/src/Banner.tsx)
- [`components/banner/src/Banner.stories.tsx`](../../../components/banner/src/Banner.stories.tsx) (title: `Containers/Banner`)

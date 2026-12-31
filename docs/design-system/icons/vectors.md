---
title: Vectors
description: A set of themed SVG graphics for status, direction, state indicators, background patterns, and the Storm logo.
documentType: reference
tags: [component, vectors, svg, icon, graphics]
component:
  name: icons
  package: "@cyclone-ui/icons"
---

# Vectors

The vectors are a set of custom SVG graphics in the [`@cyclone-ui/icons`](./index.md) package. They were in a separate `@cyclone-ui/vectors` package before. They use the same props as other Cyclone UI icons, and they pick up the current theme color. Several graphics animate when a state prop changes. For the general icon set, see the [icon catalog](./index.md).

## Installation

The vectors are part of the icons package. Copy the package into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add icons
pnpm install
```

## Import

```tsx
import { AlertCircle, Arrow, Binary } from "@cyclone-ui/icons/vectors";
```

The `@cyclone-ui/icons/vectors` subpath exports every vector, with the matching `*Props` types. Each vector also has its own subpath, such as `@cyclone-ui/icons/vectors/Arrow`. The package root exports them as one namespace, `vectors`, because some names (such as `AlertCircle` and `Check`) are also line-md icon names.

## Usage

```tsx
import { CheckCircle } from "@cyclone-ui/icons/vectors";

export function Example() {
  return <CheckCircle size={32} color="primary" isComplete />;
}
```

## Common props

Each vector takes the `IconProps` from `@tamagui/helpers-icon`. Most set `size` to `24`. A string `size` is first looked up in the Tamagui `size` tokens. A `color` is read with `useCurrentColor`. The default color is the `primary` color of the theme. On a filled `primary` surface, pass `color="on-primary"`; `Button.Icon` does this for you.

## Catalog

### Status circles

These five share one prop: `isComplete` (`boolean`, default `true`). Setting it to `false` resets the drawing. Setting it back to `true` plays the draw animation.

| Export | Notes |
| --- | --- |
| `AlertCircle` | `getIconByTheme` uses it for `danger` and `warning` themes. |
| `CheckCircle` | `getIconByTheme` uses it for `success` themes. |
| `ErrorCircle` | `getIconByTheme` uses it for `error` themes. |
| `DiscoveryCircle` | `getIconByTheme` uses it for `discovery` themes. |
| `InfoCircle` | `AlertCircle`, flipped on the X axis. `getIconByTheme` uses it for `info` themes. |

### Marks and arrows

| Export | Props | Notes |
| --- | --- | --- |
| `Check` | `isComplete` | A check mark. It draws when `isComplete` is `true`. |
| `Arrow` | `pointing`, `isComplete`, `animateShrink` | `pointing` is `"up"`, `"right"` (default), `"down"`, or `"left"`. `isComplete` and `animateShrink` default to `true`. |
| `RightArrow`, `LeftArrow`, `UpArrow`, `DownArrow` | `Arrow` props, without `pointing` | `Arrow` with a fixed direction. |

### State indicators

| Export | Props | Notes |
| --- | --- | --- |
| `AccordionToggle` | `isExpanded` (default `false`) | An icon that rotates between `-90deg` and `0deg`. |
| `MenuToggle` | `isOpen`, `isHovered` (both default `false`) | A menu icon that animates for the open and hover states. |
| `SearchTrigger` | `isLoading` (default `false`) | A search icon that animates for the loading state. |
| `Binary` | `state` (`"off"` or `"on"`, default `"off"`) | An on/off indicator. |

### Loading

| Export | Props | Notes |
| --- | --- | --- |
| `SpinCube` | `variant` (`"regular"`, `"bold"`, or `"filled"`, default `"regular"`), `animated` (default `true`) | A cube that tumbles on two axes. `regular` draws only the edges, `bold` draws them twice as thick, and `filled` adds translucent faces with thin edges. With `animated={false}`, or when the user prefers reduced motion, it holds a still angle. The `size` is the box that the cube turns in, so the side of the cube is a little over half of it. Adapted from [Spin Cube](https://animshelf.dev/ui-blocks/loader-cube/) by Animshelf (MIT). |

### Background patterns

`BackgroundNoise`, `CheckerBoard`, and `Diagonal` take only the common props. The `BackgroundNoise` story sets a `height` of `200` and a `width` of `600`.

### Brand and file graphics

| Export | Props | Notes |
| --- | --- | --- |
| `PdfIcon` | Common props | A PDF file icon. |
| `StormLogoIcon` | Common props and `theme` | The Storm logo mark. With no `color`, it uses the `primary` color of the theme. |
| `StormLogoText` | Common props, `theme`, `weight` (`"thin"` or `"thick"`), `outlined`, and `stretch` (`"normal"`, `"medium"`, or `"tall"`) | The Storm logo text. It uses the same color rule. `stretch` draws the lettering 20% (`medium`) or 50% (`tall`) taller at the same width and stroke weight. |

The `theme` prop wraps the logo in that theme.

## Examples

Each vector has a stories file next to it in [`components/icons/src/vectors`](../../../components/icons/src/vectors), with the Storybook title `Vectors/<Name>`. Most have one `Base` story. The others add:

| Stories file | Stories |
| --- | --- |
| `Arrow.stories.tsx` | `Base`, `Up`, `Right`, `Down`, `Left` |
| `DiscoveryCircle.stories.tsx` | `Base`, `Small` |
| `SpinCube.stories.tsx` | `Base`, `Bold`, `Filled`, `Still`, `Sizes`, `Themes` |
| `StormLogoIcon.stories.tsx` | `Base`, `Brand`, `Danger`, `Warning`, `Info`, `Discovery`, `Success` |
| `StormLogoText.stories.tsx` | The `StormLogoIcon` set, plus `Thick`, `Outlined`, `ThickOutlined`, `Medium`, `ThickMedium`, `Tall`, `ThickTall`, and `TallOutlined` |

## Accessibility

The logos set `role="img"` on the SVG. `SpinCube` sets `role="progressbar"` and the label `Loading`, which you can replace with `aria-label`. The source sets no label on the logos or on the other vectors. Pair a status vector with visible text, or add a label.

## Related

- [Design tokens](../tokens/index.md)
- [Icon catalog](./index.md)
- [Themeable icon](./themeable-icon.md)

## Source

- [`components/icons/src/vectors.ts`](../../../components/icons/src/vectors.ts)
- [`components/icons/src/vectors/themed-icon.tsx`](../../../components/icons/src/vectors/themed-icon.tsx)
- Stories: `components/icons/src/vectors/*.stories.tsx`

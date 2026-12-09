---
title: Color Swatches
description: Reference for the ColorSwatches component, a row of preset colors to pick one from, used on its own, in a Field, or in the Color Picker popover.
documentType: reference
tags: [component, color, form]
component:
  name: color-swatches
  package: "@cyclone-ui/color-swatches"
  stories:
    - title: Form/ColorSwatches
      file: components/color-swatches/src/ColorSwatches.stories.tsx
---

# Color Swatches

`ColorSwatches` is a row of preset colors. The user picks one color from it. It is the swatch row of the [Color Picker](./color-picker.md) popover, and it also works on its own.

On its own, the swatches are uncontrolled, or controlled with `value` and `onChange`. Inside a [Field](./field.md), the field stores the color as a hex string, and the swatches read their size, disabled, and read-only state from it.

Use it when the user picks from a fixed set of colors, such as a label or calendar color. When any color is allowed, use a [Color Picker](./color-picker.md).

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add color-swatches
pnpm install
```

- **Files:** `ColorSwatches.tsx` and `utilities.ts`. The CLI writes them to `<path>/color-swatches/`. `path` comes from `components.json` and defaults to `components`.
- **Adds to `package.json`:** `@react-stately/color` and `@tamagui/core`.

## Import

```tsx
import { ColorSwatches, DEFAULT_SWATCH_COLORS } from "@cyclone-ui/color-swatches";
```

The package also re-exports `parseColor` and the `Color` type from `@react-stately/color`.

## Usage

```tsx
<ColorSwatches defaultValue="#3B82F6" onChange={color => color.toString("hex")} />
```

Set `colors` to change the colors. Give it any number of colors; colors that do not fit on one row wrap onto more rows. Spread `DEFAULT_SWATCH_COLORS` to add colors to the defaults:

```tsx
<ColorSwatches colors={["#112233", "#3366CC", "#CC6633"]} />
<ColorSwatches colors={[...DEFAULT_SWATCH_COLORS, "#FFFFFF", "#000000"]} />
```

Wrap the swatches in a `Field` to connect them to a form:

```tsx
<Field name="labelColor">
  <Field.Label>Label color</Field.Label>
  <ColorSwatches />
</Field>
```

## Anatomy

```tsx
<ColorSwatches />
```

| Part | Renders | Purpose |
| --- | --- | --- |
| `ColorSwatches` | A wrapping row: a Tamagui `View` with `role="radiogroup"`. | Holds the value and handles the keyboard. |
| Swatch | A round Tamagui `View` with `role="radio"` for each valid color in `colors`. | Shows the color over a checkerboard, with a hairline that keeps light colors visible. The selected swatch shrinks inside a 2 px ring of its own color. |

The swatches are 20 px across at the `md` size, and scale with `size`.

## Examples

The examples are the stories in [`ColorSwatches.stories.tsx`](../../../components/color-swatches/src/ColorSwatches.stories.tsx). Most stories render the swatches in a `Field` inside a `Form`, starting at `#3B82F6`.

| Stories | What they show |
| --- | --- |
| `Base` | Tab moves to the selected swatch. The arrow keys move and pick, End picks the last swatch, and moving past either end wraps. Clicking a swatch picks it. |
| `NoValue`, `Required` | No start color: Tab moves to the first swatch and Space picks it. A required field with no color. |
| `CustomColors` | Nine pastel colors in place of the defaults. |
| `MoreColors` | The defaults plus 18 more colors, wrapping in a 264 px wide column. |
| `Controlled` | Controlled swatches without a field. The selected hex shows below them. |
| `Description` | A field with `Field.Details` text. |
| `ReadOnly`, `Disabled` | Read-only swatches ignore clicks. Disabled swatches leave the tab order. |
| `Error`, `Warning`, `Success` | Field validation messages of each type. |
| `ExtraSmallSize`, `SmallSize`, `MediumSize`, `LargeSize` | The `xs`, `sm`, `md`, and `lg` sizes. |

## Props

`ColorSwatchesProps` extends the Tamagui view props, except `children`, `onChange`, `role`, and `defaultValue`. Unset `size`, `disabled`, and `readOnly` fall back to the surrounding form control.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string \| Color \| null` | - | The controlled color. `null` means no color. |
| `defaultValue` | `string \| Color \| null` | `null` | The initial color when uncontrolled. |
| `onChange` | `(color: Color) => void` | - | Called with the color of the swatch that was picked. Inside a `Field`, the field also receives the color as a hex string. |
| `colors` | `readonly string[]` | `DEFAULT_SWATCH_COLORS` | The colors to offer. Invalid colors are skipped. |
| `size` | `"xs" \| "sm" \| "md" \| "lg"` | `"md"` | The swatch size. |
| `disabled` | `boolean` | `false` | Disables the swatches. |
| `readOnly` | `boolean` | `false` | Shows the selection without allowing changes. |
| `aria-label` | `string` | `"Swatches"` | The group's name outside a field. Inside a field, the `Field.Label` names the group. |

Colors are hex, `rgb()`, `hsl()`, or `hsb()` strings, or `Color` objects. Hex digits can leave out the `#`. A swatch is selected when its color, alpha included, matches the value as hex.

`DEFAULT_SWATCH_COLORS` is the nine colors shown by default: red, orange, yellow, green, cyan, blue, violet, pink, and rose.

### Utilities

| Export | Returns |
| --- | --- |
| `toColor(value)` | A `Color` from a `Color` or a color string, or `null` for an empty or invalid value. |
| `formatColor(color)` | `#RRGGBB`, `#RRGGBBAA` for a translucent color, or `""` without a color. |
| `getSwatchBackground(css)` | Background style props that paint a color or gradient over a checkerboard. |
| `CHECKERBOARD` | The checkerboard gradient under translucent colors. |

## Keyboard and accessibility

- The row has `role="radiogroup"`, and each swatch has `role="radio"`, the color name as its label, and `aria-checked`.
- Only one swatch is in the tab order: the selected one, or the first one without a selection.
- Arrow Right and Arrow Down move to the next swatch, and Arrow Left and Arrow Up to the previous one, wrapping at the ends. Home and End move to the first and last swatch. Moving to a swatch picks it, as in a radio group.
- Space and Enter pick the focused swatch.
- Inside a field, the group is named by the `Field.Label` through `aria-labelledby`, and sets `aria-required`, `aria-invalid`, and `aria-describedby` from the field.
- Read-only swatches set `aria-readonly`: the keys still move focus, but nothing is picked.
- Disabled swatches set `aria-disabled` and leave the tab order.

## Variants and states

- **Hover.** An interactive swatch grows slightly.
- **Selected.** The swatch shrinks inside a ring of its own color.
- **Focus.** The focused swatch shows the offset focus ring when focused with the keyboard.
- **Read-only.** The swatches show the selection and ignore input.
- **Disabled.** The swatches show at half opacity with a `not-allowed` cursor and ignore input.

## Related

- [Color Picker](./color-picker.md)
- [Color Area](./color-area.md)
- [Field](./field.md)
- [Radio Group](./radio-group.md)

## Source

- [`components/color-swatches/src/ColorSwatches.tsx`](../../../components/color-swatches/src/ColorSwatches.tsx)
- [`components/color-swatches/src/utilities.ts`](../../../components/color-swatches/src/utilities.ts)
- [`components/color-swatches/src/ColorSwatches.stories.tsx`](../../../components/color-swatches/src/ColorSwatches.stories.tsx) (title: `Form/ColorSwatches`)
- [`components/color-swatches/src/ColorSwatches.test.tsx`](../../../components/color-swatches/src/ColorSwatches.test.tsx)

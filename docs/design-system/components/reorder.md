---
title: Reorder
description: Reference for the Reorder component, a list of items the user puts in order by dragging their handles, with the arrow keys, or with up and down buttons on mobile, and can remove with an X button, used on its own or in a Field.
documentType: reference
tags: [component, form, list, drag-and-drop]
component:
  name: reorder
  package: "@cyclone-ui/reorder"
  stories:
    - title: Form/Reorder
      file: components/reorder/src/Reorder.stories.tsx
---

# Reorder

`Reorder` is a list of items that the user puts in order. Each `Reorder.Item` shows any content between a drag handle on its left and, when the list is `removable`, a remove (X) button on its right that appears when the item is hovered.

The user drags an item by its handle, or focuses the handle and presses the Up and Down arrow keys. On touch screens and screens narrower than 640 px (the `sm` breakpoint), and in React Native, up and down buttons take the handle's place, since browsers drag poorly, if at all, with a finger. The list's value is the ordered values of the items it shows: moving an item reorders the value, and removing an item drops its value.

On its own, the list is uncontrolled, or controlled with `value` and `onValueChange`. Inside a [Field](./field.md), the field stores the values, and the list reads its size, disabled, and read-only state from it.

Use it to order a short set of things the user owns, such as table columns, filters, or steps. To pick a set of values without an order, use a [Tag Picker](./tag-picker.md).

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add reorder
pnpm install
```

- **File:** `Reorder.tsx`. The CLI writes it to `<path>/reorder/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Button](./button.md), [Icons](../icons/index.md), and [Visually Hidden](./visually-hidden.md), and the components they use. Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core`.

## Import

```tsx
import { Reorder } from "@cyclone-ui/reorder";
```

React Server Components can't read `Reorder.Item` from a client module, so the package also exports it as `ReorderItem`.

## Usage

```tsx
<Reorder removable={true} defaultValue={["name", "status", "email"]}>
  <Reorder.Item value="name">Name</Reorder.Item>
  <Reorder.Item value="status">Status</Reorder.Item>
  <Reorder.Item value="roles">User Roles</Reorder.Item>
  <Reorder.Item value="email">Email</Reorder.Item>
</Reorder>
```

The children can come in any order: `value` sets the order, and items it leaves out (User Roles above) are not shown. Without a value, every item shows in the order of the children.

An item's content can be anything. A string is drawn as body text. Controls in an item, such as a switch, are not connected to the list's field. Give the item a `label` when its content is not a string, so its handle and remove button have a name:

```tsx
<Reorder.Item value="github" label="Github notifications">
  <XStack alignItems="center" gap="2xl">
    <Switch aria-label="Enable Github notifications" checked={enabled} onCheckedChange={setEnabled} />
    <BodyText flex={1}>Github notifications</BodyText>
    <DropdownButton items={menuItems}>
      <Button.Text>Edit</Button.Text>
    </DropdownButton>
  </XStack>
</Reorder.Item>
```

Wrap the list in a `Field` to connect it to a form. Without children, it shows the field's `items` by name:

```tsx
<Field name="columns" items={[{ name: "Name", value: "name" }, { name: "Email", value: "email" }]}>
  <Field.Label>Displayed columns</Field.Label>
  <Reorder removable={true} />
</Field>
```

Until the user moves or removes an item, a field without an initial value keeps `null` while the list shows every item. Give the form an initial value to store the starting order.

## Anatomy

```tsx
<Reorder>
  <Reorder.Item value="..." />
</Reorder>
```

| Part | Renders | Purpose |
| --- | --- | --- |
| `Reorder` | A bordered Tamagui `View`, holding a `View` with `role="list"`. | Holds the value, orders the items, takes the drops, and announces changes. With a `name`, it also renders a hidden input per value, in order, for native form posts. |
| `Reorder.Item` | A Tamagui `View` with `role="listitem"`, divided from the item above it by a hairline. | Shows the handle, the content, and the remove button. |
| Handle | A `View` with `role="button"` and a `DragVertical` icon, on the item's left. | Starts a drag on the web and takes the arrow keys. Hidden on touch and small screens, and not rendered in React Native. |
| Move buttons | Two ghost [Button](./button.md)s with `ChevronUp` and `ChevronDown` icons, stacked on the item's left. | Move the item one place up or down. Shown in place of the handle on touch screens, on screens narrower than 640 px, and in React Native. At least 24 px square, at any `size`. |
| Remove button | A ghost, circular [Button](./button.md) with a `Close` icon, on the item's right. | Removes the item. Hidden until the item is hovered or the button is focused, and always shown on touch screens. |

The rows are 46 px tall at the `md` size (62 px with the move buttons), or taller for taller content, and scale with `size`.

## Examples

The examples are the stories in [`Reorder.stories.tsx`](../../../components/reorder/src/Reorder.stories.tsx). Most stories render a list of six table columns in a `Field` inside a `Form`.

| Stories | What they show |
| --- | --- |
| `Base` | The arrow keys move the focused handle's item, focus stays on its handle, and the move is announced. |
| `Removable` | Remove buttons that show on hover. Removing an item moves focus to the next item's handle. |
| `Dragging` | Dragging an item by its handle: a semi-transparent copy follows the pointer, its place shows a dashed placeholder, and a line marks where it will land. |
| `Mobile` | The move buttons on a phone-sized viewport. The first item's up button and the last item's down button are off, and focus follows the moved item. |
| `DefaultValue` | A starting order that leaves two columns out. |
| `RichContent` | Items with a switch, a name, and an Edit split button. |
| `FieldItems` | No children: the list shows the field's `items`. |
| `Controlled` | A controlled list without a field. Its order shows below it. |
| `Description` | A field with `Field.Details` text. |
| `ReadOnly`, `Disabled` | Lists that can't be changed. A disabled list shows at half opacity. |
| `Error` | A field validation message. |
| `ExtraSmallSize`, `SmallSize`, `MediumSize`, `LargeSize` | The `xs`, `sm`, `md`, and `lg` sizes. |

## Props

### Reorder

`ReorderProps` extends the Tamagui view props, except `children` and `defaultValue`. Unset `name`, `size`, `disabled`, and `readOnly` fall back to the surrounding form control.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | - | The `Reorder.Item`s, in any order. Children without a `value` are ignored. Without children, the field's items are shown by name. |
| `value` | `readonly string[]` | - | The values of the items to show, in order. Values without an item are ignored. |
| `defaultValue` | `readonly string[]` | every item | The initial value when uncontrolled. |
| `onValueChange` | `(value: string[]) => void` | - | Called with the new values after an item is moved or removed. Inside a `Field`, the field also receives them. |
| `removable` | `boolean` | `false` | Shows a remove button on each item. |
| `name` | `string` | - | Names the hidden inputs that submit the values with a form. |
| `size` | `"xs" \| "sm" \| "md" \| "lg"` | `"md"` | The row, handle, icon, and text size. |
| `disabled` | `boolean` | `false` | Turns off dragging, the arrow keys, and the remove buttons, and shows the list at half opacity. |
| `readOnly` | `boolean` | `false` | Turns off dragging, the arrow keys, and the remove buttons. |
| `aria-label` | `string` | - | The list's name outside a field. Inside a field, the `Field.Label` names the list. |

### Reorder.Item

`ReorderItemProps` extends the Tamagui view props, except `children`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | - | Required. Identifies the item in the list's value. Unique in the list. |
| `children` | `ReactNode` | - | The item's content. A string is drawn as body text. |
| `label` | `string` | `children` when it is a string, otherwise `value` | Names the item's handle (`Move <label>`), move buttons (`Move <label> up`, `Move <label> down`), and remove button (`Remove <label>`), and the item in announcements. |
| `removable` | `boolean` | the list's `removable` | Shows or hides this item's remove button. |

## Keyboard and accessibility

- The list has `role="list"` and each item `role="listitem"`. Inside a field, the list is named by the `Field.Label` through `aria-labelledby`, and sets `aria-describedby` from the field.
- Each handle is a `role="button"` in the tab order, named `Move <label>`, and described by instructions to use the arrow keys.
- Arrow Up and Arrow Down move the focused handle's item one place, and focus stays on its handle. Nothing happens past either end.
- On touch and small screens, the move buttons are native buttons named `Move <label> up` and `Move <label> down`. The first item's up button and the last item's down button are disabled. After a move, focus stays on the pressed button, or moves to the other one when the pressed button turns off at the end of the list.
- Each remove button is named `Remove <label>`. After a removal, focus moves to the next item's handle (or its move buttons on touch and small screens), the previous one's at the end of the list, or the list when it is empty.
- Moves (`Status moved to position 1 of 6.`) and removals (`Email removed.`) are announced through a polite live region.
- Dragging uses the browser's drag and drop, on the web with a mouse or pen only. Escape cancels a drag. An item dropped on another list is not moved.
- A disabled or read-only list takes its handles out of the tab order and marks them `aria-disabled`, and disables its move buttons.

## Variants and states

- **Hover.** The item lifts to `elevated`, and its remove button shows.
- **Focus.** A handle shows the offset focus ring when focused with the keyboard.
- **Touch and small screens.** Up and down buttons replace the drag handle, and the remove buttons always show on touch screens. A move button that can't move its item is dimmed.
- **Dragging.** The dragged item follows the pointer. Its place shows a dashed outline, and a brand-colored line with a ring at its start marks where it will land.
- **Validation.** The list's border takes the field's validation color.
- **Read-only.** The items show without changes allowed, and the remove buttons are hidden.
- **Disabled.** The list shows at half opacity with a `not-allowed` cursor.

## Related

- [Field](./field.md)
- [Radio Group](./radio-group.md)
- [Tag Picker](./tag-picker.md)
- [Kanban Board](./kanban-board.md)
- [Data Table](./data-table.md)

## Source

- [`components/reorder/src/Reorder.tsx`](../../../components/reorder/src/Reorder.tsx)
- [`components/reorder/src/Reorder.stories.tsx`](../../../components/reorder/src/Reorder.stories.tsx) (title: `Form/Reorder`)

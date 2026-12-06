---
title: Multi Input
description: A free-form input for several values, shown as removable pills, with autocomplete suggestions. It works alone or inside a Field.
documentType: reference
tags: [component, multi-input, form, input, autocomplete, tag]
component:
  name: multi-input
  package: "@cyclone-ui/multi-input"
  stories:
    - title: Form/MultiInput
      file: components/multi-input/src/MultiInput.stories.tsx
---

# Multi Input

`MultiInput` collects a list of values, such as recipients or keywords. The user types any text and presses Enter to add it, or picks one of the `suggestions` that match the typed text. It is a [Tag Picker](./tag-picker.md) with the suggestion popover of [Search Input](./search-input.md): values show as removable, editable pills, and the menu is the same `ContextMenu`.

Use it when the values are free-form but some are known up front. Use a [Tag Picker](./tag-picker.md) when there is nothing to suggest, and a [Search Input](./search-input.md) for a single value.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add multi-input
pnpm install
```

- **File:** `MultiInput.tsx`. The CLI writes it to `<path>/multi-input/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Button](./button.md), [Container](./container.md), [Context Menu](./context-menu.md), [Field](./field.md), [Heading Text](./heading-text.md), [Icons](../icons/index.md), [Input](./input.md), [Link](./link.md), [Link Text](./link-text.md), [Popover](./popover.md), [Ripple Animation](./ripple-animation.md), [Scroll View](./scroll-view.md), [Search Input](./search-input.md), [Sheet](./sheet.md), [Spinner](./spinner.md), [Tag](./tag.md), [Tag Picker](./tag-picker.md), [Tooltip](./tooltip.md), and [Validation Text](./validation-text.md). Imports between copied components become relative paths.
- **Adds to `package.json`:** `@tamagui/core`.

## Import

```tsx
import { highlightMatches, MultiInput } from "@cyclone-ui/multi-input";
```

`highlightMatches(text, query)` is Search Input's, re-exported to draw custom rows like the default ones.

## Usage

Use `MultiInput` inside a `Field` to connect it to a form.

```tsx
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import { MultiInput } from "@cyclone-ui/multi-input";

export function Example() {
  return (
    <Form name="share" initialValues={{ recipients: [] }}>
      <Field name="recipients">
        <Field.Label>To</Field.Label>
        <MultiInput
          placeholder="Add a recipient"
          suggestions={["ada@example.com", "grace@example.com"]}
        />
      </Field>
    </Form>
  );
}
```

Alone, use `value` and `onChange` for a controlled input. Use `defaultValue` for an uncontrolled one.

### Contacts

The values are always strings, so an email field keeps a list of addresses. For one, also pass `separator={/[,;]/}` to split typed and pasted lists, and `addOnBlur` so an address typed without Enter is still submitted. [Email Client](./email-client.md#recipients)'s To field is built this way, with a `2xs` avatar in its `sm` pills. Look a contact up from an address to draw its row in the menu and an avatar in its pill. A typed address that matches a contact gets the avatar too.

```tsx
import { Avatar } from "@cyclone-ui/avatar";
import { ContextMenu } from "@cyclone-ui/context-menu";
import { highlightMatches } from "@cyclone-ui/multi-input";
import { View } from "@tamagui/core";

const findContact = (address: string) =>
  contacts.find(contact => contact.email === address.toLowerCase());

<MultiInput
  suggestions={contacts.map(contact => contact.email)}
  // Typing part of a name finds the address too.
  filterSuggestions={(address, query) =>
    `${findContact(address)?.name ?? ""} ${address}`
      .toLowerCase()
      .includes(query)
  }
  renderSuggestion={(address, query) => (
    <>
      <Avatar size="sm" name={findContact(address)?.name} aria-hidden={true} />
      <View flex={1} minWidth={0}>
        <ContextMenu.Item.Text fontWeight="semibold">
          {highlightMatches(findContact(address)?.name ?? address, query)}
        </ContextMenu.Item.Text>
        <ContextMenu.Item.Text>{highlightMatches(address, query)}</ContextMenu.Item.Text>
      </View>
    </>
  )}
  renderTagStart={address => {
    const contact = findContact(address);

    return contact ? <Avatar size="xs" name={contact.name} src={contact.avatar} /> : null;
  }}
/>;
```

## Anatomy

```tsx
<MultiInput />
```

| Part | Renders | Purpose |
| --- | --- | --- |
| `MultiInput` | A [`TagPicker`](./tag-picker.md) anchored to a [`ContextMenu`](./context-menu.md). | The pills and the text box, plus the suggestion popover below the frame. The text box is a `combobox` and the popover a `listbox` of `option` rows. |

## Examples

The examples are the stories in [`MultiInput.stories.tsx`](../../../components/multi-input/src/MultiInput.stories.tsx). Most stories render the input in a `Field` inside a `Form`, with fruit suggestions.

| Stories | What they show |
| --- | --- |
| `Base` | Typing `ap` lists `Apricot`, and a click adds it. Arrow keys and Enter add `Blueberry`. Enter adds the typed `Dragon fruit`. ArrowDown in the empty text box lists the suggestions left, and Escape closes them. |
| `DefaultValue` | Three starting values. |
| `Required` | A required field. |
| `Disabled` | A disabled input. It has no remove buttons, and the text box is disabled. |
| `Floating`, `Above`, `Underlined` | Floating and above labels, and the `underlined` variant. |
| `Error` | A Field `validate` rule that flags more than two values. |
| `Controlled` | A controlled input outside a field, with its value shown as JSON. |
| `Contacts` | An email To field. Typing `lov` finds Ada Lovelace by name, and her pill shows her avatar. A contact's address typed in full gets an avatar, and any other address is a plain pill. |
| `ContactsWrapping` | Seven recipients: the frame grows a row at a time. |
| `ExtraSmallSize`, `SmallSize`, `MediumSize`, `LargeSize` | The `xs`, `sm`, `md`, and `lg` sizes. |

## Props

`MultiInputProps` is [`TagPickerProps`](./tag-picker.md#props), without `inputValue`, `onInputValueChange` and `inputProps`, plus these props. TagPicker's `renderTagStart` draws content before a pill's text, such as an avatar.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `suggestions` | `readonly string[]` | `[]` | Values offered while the user types. Matching is case-insensitive, and values already added are left out. |
| `filterSuggestions` | `boolean \| ((suggestion: string, query: string, values: readonly string[]) => boolean)` | `true` | Only offer suggestions that contain the typed text. A function matches them another way, such as by a contact's name; it gets the typed text trimmed and lowercase, and the current values, to leave out one added in another form (such as `Name <address>`). Turn it off when a search API already matched them. |
| `renderSuggestion` | `(suggestion: string, query: string) => ReactNode` | The suggestion, with the typed words highlighted | Draws a suggestion row. Use `highlightMatches` from Search Input to match the default look. |

## Behavior

- **Add:** Enter adds the typed text as a value, the same as a Tag Picker. With a suggestion highlighted, Enter adds the suggestion instead. A click on a suggestion adds it and keeps focus in the text box.
- **Suggest:** Typing opens the suggestions that contain the text. ArrowDown and ArrowUp move the highlight and wrap around. ArrowDown in an empty text box lists every suggestion left. Escape, Tab and a click outside close the menu.
- **Remove and edit:** Backspace, the remove buttons and double-click editing work as in a [Tag Picker](./tag-picker.md#behavior). Every added value springs in.

## Accessibility

- The text box has `role="combobox"`, `aria-autocomplete="list"` and `aria-expanded`. While the menu is open, `aria-controls` points at the `listbox`, and `aria-activedescendant` at the highlighted `option`.
- Focus stays in the text box while the menu is open, so screen readers follow the active option.
- Each remove button has an accessible label, as in a Tag Picker.

## Related

- [Tag Picker](./tag-picker.md)
- [Search Input](./search-input.md)
- [Avatar](./avatar.md)
- [Field](./field.md)
- [Design tokens](../tokens/index.md)

## Source

- [`components/multi-input/src/MultiInput.tsx`](../../../components/multi-input/src/MultiInput.tsx)
- [`components/multi-input/src/MultiInput.stories.tsx`](../../../components/multi-input/src/MultiInput.stories.tsx)

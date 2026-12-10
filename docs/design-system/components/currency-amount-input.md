---
title: Currency Amount Input
description: A money amount input with a searchable currency menu. The amount is masked for the selected currency's decimal places while typing and formatted for the locale on blur.
documentType: reference
tags: [component, form, input, currency, money]
component:
  name: currency-amount-input
  package: "@cyclone-ui/currency-amount-input"
  stories:
    - title: Form/CurrencyAmountInput
      file: components/currency-amount-input/src/CurrencyAmountInput.stories.tsx
---

# Currency Amount Input

`CurrencyAmountInput` is a money amount field built on [Input](./input.md). It adds a searchable currency menu. While you type, the amount is masked with `@maskito/kit`'s number mask for the selected currency's decimal places. On blur, `Intl.NumberFormat` formats it for the locale. The decimal places also come from `Intl.NumberFormat`.

The value is a `CurrencyAmount`, `{ currency, amount }`, where `amount` is a decimal string such as `"1234.50"`, never a float. The value is `null` when the amount is empty.

It works alone, as a controlled input (`value` and `onChange`), or inside a `Field`.

## Installation

Copy the component into your project with the [Cyclone UI CLI](../../packages/cli.md), then install the packages that it adds:

```bash
pnpm exec cyclone-ui add currency-amount-input
pnpm install
```

- **Files:** `CurrencyAmountInput.tsx` and `currency-icons.tsx`. The CLI writes them to `<path>/currency-amount-input/`. `path` comes from `components.json` and defaults to `components`.
- **Also copies:** [Body Text](./body-text.md), [Button](./button.md), [Container](./container.md), [Context Menu](./context-menu.md), [Field](./field.md), [Heading Text](./heading-text.md), [Icons](../icons/index.md), [Input](./input.md), [Link](./link.md), [Link Text](./link-text.md), [Popover](./popover.md), [Ripple Animation](./ripple-animation.md), [Scroll View](./scroll-view.md), [Search Input](./search-input.md), [Sheet](./sheet.md), [Spinner](./spinner.md), [Tooltip](./tooltip.md), and [Validation Text](./validation-text.md). Imports between copied components become relative paths.
- **Adds to `package.json`:** `@maskito/core`, `@maskito/kit`, `@tamagui/core`, and `@tamagui/text`.

## Import

```tsx
import type { CurrencyAmount } from "@cyclone-ui/currency-amount-input";
import { CurrencyAmountInput } from "@cyclone-ui/currency-amount-input";
```

## Usage

```tsx
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import type { CurrencyAmount } from "@cyclone-ui/currency-amount-input";
import { CurrencyAmountInput } from "@cyclone-ui/currency-amount-input";

<Form name="payment" initialValues={{ price: null }}>
  <Field name="price">
    <Field.Label>Label Text</Field.Label>
    <CurrencyAmountInput defaultCurrency="USD">
      <CurrencyAmountInput.TextBox>
        <CurrencyAmountInput.TextBox.Value placeholder="Amount" />
      </CurrencyAmountInput.TextBox>
    </CurrencyAmountInput>
  </Field>
</Form>;

// Controlled, without a Field
const [price, setPrice] = useState<CurrencyAmount | null>(null);

<CurrencyAmountInput
  defaultCurrency="EUR"
  locale="de-DE"
  value={price}
  onChange={setPrice}>
  <CurrencyAmountInput.TextBox>
    <CurrencyAmountInput.TextBox.Value placeholder="Amount" />
  </CurrencyAmountInput.TextBox>
</CurrencyAmountInput>;

// Decimal places from your payment provider's settings, which can differ
// from the runtime's data (for example HUF). `decimalsByCurrency` comes from
// your API, such as { HUF: 2, BTC: 8 }.
<CurrencyAmountInput
  getDecimals={currency => decimalsByCurrency[currency]}>
  <CurrencyAmountInput.TextBox>
    <CurrencyAmountInput.TextBox.Value placeholder="Amount" />
  </CurrencyAmountInput.TextBox>
</CurrencyAmountInput>;

// Fewer currencies, and 8 decimal places for bitcoin
<CurrencyAmountInput
  currencies={["BTC", "EUR", "USD"]}
  getDecimals={currency => (currency === "BTC" ? 8 : undefined)}>
  <CurrencyAmountInput.TextBox>
    <CurrencyAmountInput.TextBox.Value placeholder="Amount" />
  </CurrencyAmountInput.TextBox>
</CurrencyAmountInput>;
```

Amounts the input emits have exactly the currency's decimal places, so `BigInt(amount.replace(".", ""))` is the amount in minor units (`"12.50"` USD is `1250n` cents).

## Anatomy

```tsx
<CurrencyAmountInput>
  <CurrencyAmountInput.TextBox>
    <CurrencyAmountInput.TextBox.Value />
  </CurrencyAmountInput.TextBox>
</CurrencyAmountInput>
```

| Part | Renders | Purpose |
| --- | --- | --- |
| `CurrencyAmountInput` | An [Input](./input.md) frame (a Tamagui `XStack`) | The root. It holds the currency, the mask, and the value. It adds the currency menu and an `Input.Separator` before its children. |
| Currency menu (added for you) | An `Input.Trigger` (a `link` [Button](./button.md)) that opens a [Context menu](./context-menu.md) popover, which is a bottom sheet on small screens | Shows the [icon](../icons/index.md) and ISO 4217 code of the selected currency, such as `$ USD`. The frame is wider than a square trigger so any code fits. The menu holds a [SearchInput](./search-input.md) and one `ContextMenu.Item` for each currency, with its icon before the name. |
| `CurrencyAmountInput.TextBox` | `Input.TextBox`, a Tamagui `XStack` | The text box frame. It fills the free width. |
| `CurrencyAmountInput.TextBox.Value` | `Input.TextBox.Value`, a native `<input type="text">` | The text entry. It sets `inputMode="decimal"`, or `"numeric"` for a currency without decimal places, and `autoComplete="off"`. Outside a `Field`, it applies the amount mask itself. |
| `CurrencyAmountInput.Trigger` | `Input.Trigger`, a `link` [Button](./button.md) in a square frame (or wider, when given a `width`) | An optional extra trigger. |

`CurrencyAmountInputTextBox`, `CurrencyAmountInputValue`, and `CurrencyAmountInputTrigger` are also exported by name. Use them in React Server Components, which cannot read `CurrencyAmountInput.TextBox` from a client module.

## Examples

The examples are the stories in [`CurrencyAmountInput.stories.tsx`](../../../components/currency-amount-input/src/CurrencyAmountInput.stories.tsx). Except for `Controlled`, each story renders the input in a `Form` and a `Field`.

| Stories | What they show |
| --- | --- |
| `Base` | A floating label and the default currency `USD`. The play test types an amount, checks that a third decimal place is rejected and that the amount is padded and grouped on blur, then switches to `KWD` (3 places) and `JPY` (none). |
| `Controlled` | `value` and `onChange` outside a `Field`, with the value shown as JSON. The play test switches from `KWD` to `USD` and checks the rounding. |
| `Required`, `Description` | A required field (no `(Optional)` text), and an `above` label with a `Field.Details` description. |
| `Disabled`, `DefaultValue` | A disabled field, and the initial value `{ currency: "EUR", amount: "1234.5" }`, shown as `€` and `1,234.50`. |
| `Locale` | `locale="de-DE"`: typing `1234567,5` gives `1.234.567,50` on blur, and pasting `9.876.543,21` gives `9876543,21`. |
| `IndianGrouping` | `locale="en-IN"`: `1234567.5` gives `12,34,567.50` on blur. |
| `NativeDigits` | `locale="ar-EG"`: the value `1234.5` shows as `١٬٢٣٤٫٥٠`, and as `1234.50` while editing. |
| `CustomDecimals` | `currencies` limited to `BTC`, `EUR`, and `USD`, with `getDecimals` giving bitcoin 8 decimal places. |
| `Discovery`, `Error`, `Warning`, `Info`, `Success` | A validation message in each theme. `Error` uses `danger` and shows the message before submit. |
| `ExtraSmallSize`, `SmallSize`, `MediumSize`, `LargeSize` | The `xs`, `sm`, `md`, and `lg` sizes. |

## Props

`CurrencyAmountInputProps` is the [Input](./input.md) props (without `value`, `defaultValue`, and `onChange`) plus the props below.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `defaultCurrency` | `string` | `"USD"` | ISO 4217 code of the currency used until the value has one. |
| `currencies` | `readonly string[]` | Every currency in `Intl.supportedValuesOf("currency")` | ISO 4217 codes of the currencies listed in the menu. The selected currency is always listed. |
| `getDecimals` | `(currency: string) => number \| undefined` | — | The decimal places of a currency, overriding the runtime's ISO 4217 data. Return `undefined` to keep the runtime's. Pass your backend's or payment provider's settings here: the amount has to match what they accept. |
| `locale` | `string` | The runtime's | The locale for currency names, symbols, number separators, and the grouping and digits of the formatted amount. Set it when rendering on a server, so the client's first render matches. |
| `value` | `CurrencyAmount \| null` | — | The controlled value, or `null` for no amount. Inside a `Field`, the field value is used. |
| `defaultValue` | `CurrencyAmount \| null` | `null` | The initial value when uncontrolled and outside a `Field`. |
| `onChange` | `(value: CurrencyAmount \| null) => void` | Field `onChange` | Called with the new value, or `null` when the amount is cleared. When you set it, the field `onChange` is not called. |
| `readOnly` | `boolean` | Field value, or `false` | Ignores changes. The currency menu does not open. |

```ts
interface CurrencyAmount {
  /** The ISO 4217 currency code, such as "USD". */
  currency: string;
  /** A decimal string with a "." separator and no grouping, such as "1234.50". */
  amount: string;
}
```

## Behavior

- **Decimal places.** The decimal places come from `new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits`, so `USD` has 2, `JPY` has 0, and `KWD` has 3. The browser's data follows CLDR, which differs from ISO 4217 for a few currencies (some engines give `HUF`, `IDR`, and `COP` 0 places), and it gives unknown codes such as `BTC` 2 places. Use `getDecimals` when your backend or payment provider expects other precision.
- **While typing.** The mask rejects a decimal place past the currency's, a minus sign, and letters. Digits are not grouped while the text box has focus: it shows Latin digits and the locale's decimal separator (`1234.5`). The text is kept as typed, and the value is updated on each keystroke.
- **On blur.** `Intl.NumberFormat` formats the amount for the locale, padded to the currency's decimal places: `1234.5` becomes `1,234.50` (`en-US`), `1.234,50` (`de-DE`), `12,34,567.50` for `1234567.5` (`en-IN`), or `١٬٢٣٤٫٥٠` (`ar-EG`). The amount is formatted from its decimal string, so it stays exact. On an engine that formats only a `Number` (browsers before 2023, Hermes), an amount with more than 15 significant digits is shown ungrouped instead. Focusing the text box shows the plain digits again.
- **Separators.** The decimal separator comes from `locale`. Both `,` and `.` can be typed as the decimal separator, unless one of them is the locale's grouping separator, which is dropped: in `en-US`, a pasted `1,234.56` gives `1234.56`, and in `de-DE`, a pasted `1.234,56` gives `1234,56`.
- **Value.** The emitted `amount` has exactly the currency's decimal places (`"0.50"` for `.5` in USD). An empty amount is `null`, so a `required` field is invalid until an amount is entered. `0` is a valid amount.
- **Changing currency.** The amount is rounded half up to the new currency's decimal places (`12.345` KWD becomes `12.35` USD), and padded when the new currency has more (`12.35` USD becomes `12.350` KWD). This changes the value without typing.
- **Currency of an empty field.** The value's currency wins. When the amount is cleared, the currency stays.
- **Currency list.** The menu lists `currencies`, by default every currency the runtime supports. A runtime without `Intl.supportedValuesOf` lists only the selected currency (see [React Native](#react-native)).
- The currency button opens a menu. A search box with the label `Search currencies` filters the list by name, code, or symbol.
- Each currency row has the label `<name> (<code>)`, and shows an icon, the name, the code, and the symbol.
- **Icons.** Each icon is the currency's sign. Currencies that share a sign share its icon, such as `$` (`CurrencyDollar`) for most dollars and pesos. A currency without an icon, or a code the input doesn't know such as `BTC`, shows the generic currency sign `¤` (`CurrencySign`).
- Inside a `Field`, the label floats past the currency button.

## React Native

Hermes, React Native's JavaScript engine, implements the 2020 edition of `Intl` ([Hermes `Intl` APIs](https://github.com/facebook/hermes/blob/main/doc/IntlAPIs.md)). Without a polyfill, this component works with these gaps:

| Missing in Hermes | Effect |
| --- | --- |
| `Intl.supportedValuesOf` | The menu lists only the selected currency, unless you pass `currencies`. |
| `Intl.DisplayNames` | The menu and the trigger's label show codes (`USD`) instead of names (`United States Dollar`). |
| Formatting a decimal string exactly | On blur, an amount with more than 15 significant digits shows ungrouped. Shorter amounts format as usual, and the value is never affected. |

The component does not call `Intl.NumberFormat.prototype.formatToParts`, which Hermes has only on Android.

To fill the gaps, install the FormatJS `Intl` package for Hermes (React Native 0.76 or later, with the New Architecture). It needs a native rebuild:

```bash
npm install @formatjs/react-native-hermes-intl
cd ios && pod install
```

Import it at the top of your entry point (`index.js`), before any application code:

```ts
import "@formatjs/react-native-hermes-intl";
```

It provides `Intl.supportedValuesOf` and `Intl.DisplayNames`. Its documentation does not say whether it formats decimal strings exactly, so long amounts may still show ungrouped.

If you can't add native code, load the FormatJS TypeScript polyfills instead, in this order. `Intl.DisplayNames` needs `Intl.getCanonicalLocales` and `Intl.Locale`, and each locale you show needs its data:

```ts
import "@formatjs/intl-getcanonicallocales/polyfill.js";
import "@formatjs/intl-locale/polyfill.js";
import "@formatjs/intl-displaynames/polyfill.js";
import "@formatjs/intl-displaynames/locale-data/en.js";
import "@formatjs/intl-supportedvaluesof/polyfill.js";
```

## Variants and states

The stories show the sizes `xs`, `sm`, `md`, and `lg`, and the states required, disabled, default value, and the validation themes `discovery`, `danger`, `warning`, `info`, and `success`.

## Accessibility

The currency button has the label `Select currency, currently <name> (<code>)`. The visible icon and code are hidden from screen readers, as the label already says them. The search box is a `combobox` with the label `Search currencies`. Each currency item is a button. On touch devices, the text box opens the decimal keypad, or the numeric keypad for a currency without decimal places.

## Related

- [Input](./input.md)
- [Phone Number Input](./phone-number-input.md)
- [SearchInput](./search-input.md)
- [Design tokens](../tokens/index.md)

## Source

- [`components/currency-amount-input/src/CurrencyAmountInput.tsx`](../../../components/currency-amount-input/src/CurrencyAmountInput.tsx)
- [`components/currency-amount-input/src/CurrencyAmountInput.stories.tsx`](../../../components/currency-amount-input/src/CurrencyAmountInput.stories.tsx)

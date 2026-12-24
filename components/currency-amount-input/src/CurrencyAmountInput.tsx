/* -------------------------------------------------------------------

                   🗲 Storm Software - Cyclone UI

 This code was released as part of the Cyclone UI project. Cyclone UI
 is maintained by Storm Software under the Apache-2.0 license, and is
 free for commercial and private use. For more information, please visit
 our licensing page at https://stormsoftware.com/licenses/projects/cyclone-ui.

 Website:                  https://stormsoftware.com
 Repository:               https://github.com/storm-software/cyclone-ui
 Documentation:            https://docs.stormsoftware.com/projects/cyclone-ui
 Contact:                  https://stormsoftware.com/contact

 SPDX-License-Identifier:  Apache-2.0

 ------------------------------------------------------------------- */

"use client";

import { ContextMenu } from "@cyclone-ui/context-menu";
import type { FormControlSize } from "@cyclone-ui/helpers";
import {
  FormControlContext,
  getFormFontScale,
  getFormSizeScale,
  getFormSizeToken,
  getSized,
  getSpaced,
  useFieldLabelDefaults,
  useFieldOptions,
  useFormControl
} from "@cyclone-ui/helpers";
import type { InputChangeEventHandler } from "@cyclone-ui/input";
import { Input, InputContext, useInputBehavior } from "@cyclone-ui/input";
import { SearchInput } from "@cyclone-ui/search-input";
import type { MaskitoOptions } from "@maskito/core";
import { Maskito } from "@maskito/core";
import { maskitoNumberOptionsGenerator } from "@maskito/kit";
import type { GetProps } from "@tamagui/core";
import {
  createStyledHOC,
  isWeb,
  styled,
  useComposedRefs,
  View,
  withStaticProperties
} from "@tamagui/core";
import { SizableText } from "@tamagui/text";
import type { JSX } from "react";
import {
  createContext,
  memo,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState
} from "react";
import { getIconByCurrency } from "./currency-icons";

/**
 * An amount of money in a currency.
 */
export interface CurrencyAmount {
  /** The ISO 4217 currency code, such as `"USD"`. */
  currency: string;

  /**
   * The amount as a decimal string, with a `.` separator and no grouping,
   * such as `"1234.50"`. Never a float. Amounts the input emits have exactly
   * the currency's decimal places, so `BigInt(amount.replace(".", ""))` is
   * the amount in minor units.
   */
  amount: string;
}

// Not a bare `SizableText`: its default `color: "color"` isn't a Cyclone theme
// value, so Tamagui warns `unknown color "color"` whenever one renders.
const CurrencyCodeText = styled(SizableText, {
  displayName: "CurrencyAmountInputCode",
  color: "ink"
});

const CURRENCY_POPOVER_WIDTH = 520;

/** The currencies the runtime knows, when it can list them. */
const SUPPORTED_CURRENCIES: readonly string[] =
  typeof Intl.supportedValuesOf === "function"
    ? Intl.supportedValuesOf("currency")
    : [];

/** A decimal string with at least one digit, such as `"12"`, `"12.5"` or `".5"`. */
const AMOUNT_PATTERN = /^(?=\.?\d)\d*(?:\.\d*)?$/;

/**
 * The number of decimal places (ISO 4217 minor units, as the runtime's locale
 * data has them) for a currency; 2 for a code the runtime rejects.
 */
const getCurrencyDecimals = (currency: string): number => {
  try {
    return (
      new Intl.NumberFormat("en", {
        style: "currency",
        currency
      }).resolvedOptions().maximumFractionDigits ?? 2
    );
  } catch {
    return 2;
  }
};

// The helpers below read what `Intl.NumberFormat.format` writes rather than
// calling `formatToParts`, which Hermes has only on Android.

/** Bidirectional marks some locales write around numbers. */
const BIDI_MARKS = /[\u061C\u200E\u200F]/g;

/** The currency's symbol in the locale, such as `$`, `CA$` or `KWD`. */
const getCurrencySymbol = (
  currency: string,
  locale: string | undefined
): string => {
  try {
    return (
      new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        numberingSystem: "latn"
      })
        .format(0)
        // What is left once the number (`0`, `0.00`) is removed.
        .replace(/\d+(?:\D\d+)?/, "")
        .replace(BIDI_MARKS, "")
        .replace(/\s/g, "") || currency
    );
  } catch {
    return currency;
  }
};

interface NumberSeparators {
  decimal: string;
  /** The grouping separator, or `""` when the locale does not group. */
  group: string;
}

/**
 * The locale's decimal and grouping separators, for Latin digits (the mask
 * accepts only those, so locales with other digits use their Latin forms).
 */
const getNumberSeparators = (locale: string | undefined): NumberSeparators => {
  // `1,000,000.1` without its digits: the grouping separators, then the
  // decimal separator.
  const separators = new Intl.NumberFormat(locale, { numberingSystem: "latn" })
    .format(1_000_000.1)
    .replace(/\d/g, "")
    .replace(BIDI_MARKS, "");

  return {
    decimal: separators.charAt(separators.length - 1) || ".",
    group: separators.length > 1 ? separators.charAt(0) : ""
  };
};

/**
 * Whether `Intl.NumberFormat` formats a decimal string exactly. Older
 * engines (and Hermes) convert it to a `Number` first.
 */
const FORMATS_DECIMAL_STRINGS =
  new Intl.NumberFormat("en", { useGrouping: false }).format(
    "9007199254740993"
  ) === "9007199254740993";

/** A `Number` holds this many significant decimal digits exactly. */
const EXACT_NUMBER_DIGITS = 15;

/** The trigger's currency code is 16px semibold at the `md` size. */
const getCodeFontSize = (size: FormControlSize): number =>
  16 * getFormFontScale(size);

/** The trigger's text fits any three-letter code (`MMK`, `WST`). */
const CODE_TRIGGER_WIDTH_EM = 3.1;

/** The currency icons are 18px at the `md` size. */
const getCurrencyIconSize = (size: FormControlSize): number =>
  18 * getFormFontScale(size);

/** The space between the trigger's currency icon and code. */
const getTriggerGap = (size: FormControlSize): number =>
  4 * getFormFontScale(size);

const getTriggerWidth = (size: FormControlSize): number =>
  Math.ceil(
    getCurrencyIconSize(size) +
      getTriggerGap(size) +
      getCodeFontSize(size) * CODE_TRIGGER_WIDTH_EM
  );

/** The integer and fraction digits as an amount with `decimals` places. */
const joinAmount = (
  integer: string,
  fraction: string,
  decimals: number
): string => {
  const whole = integer.replace(/^0+(?=\d)/, "") || "0";

  return decimals > 0 ? `${whole}.${fraction.padEnd(decimals, "0")}` : whole;
};

/**
 * Round a decimal string half up to `decimals` places, padding it with
 * zeros: `"12.345"` is `"12.35"` with 2 places, and `"12"` is `"12.00"`.
 */
const roundAmount = (amount: string, decimals: number): string => {
  const [integer = "", fraction = ""] = amount.split(".");
  if (fraction.length <= decimals) {
    return joinAmount(integer, fraction, decimals);
  }

  const minorUnits =
    BigInt(`${integer}${fraction.slice(0, decimals)}` || "0") +
    BigInt(fraction.charAt(decimals) >= "5" ? 1 : 0);
  const digits = minorUnits.toString().padStart(decimals + 1, "0");

  return joinAmount(
    digits.slice(0, digits.length - decimals),
    digits.slice(digits.length - decimals),
    decimals
  );
};

/**
 * The masked text as an amount with `decimals` places, or `null` when it has
 * no digits.
 */
const parseAmountText = (
  text: string,
  decimals: number,
  separators: NumberSeparators
): string | null => {
  const [integer = "", fraction = ""] = text.split(separators.decimal);
  const integerDigits = integer.replace(/\D/g, "");
  const fractionDigits = fraction.replace(/\D/g, "").slice(0, decimals);

  return integerDigits || fractionDigits
    ? joinAmount(integerDigits, fractionDigits, decimals)
    : null;
};

/**
 * A field or prop value as a {@link CurrencyAmount}, or `null` when it is not
 * one.
 */
const toCurrencyAmount = (value: unknown): CurrencyAmount | null => {
  if (!value || typeof value !== "object") {
    return null;
  }

  const { currency, amount } = value as Partial<CurrencyAmount>;

  return typeof currency === "string" &&
    typeof amount === "string" &&
    AMOUNT_PATTERN.test(amount)
    ? (value as CurrencyAmount)
    : null;
};

const isSameAmount = (
  a: CurrencyAmount | null,
  b: CurrencyAmount | null
): boolean => a?.currency === b?.currency && a?.amount === b?.amount;

/**
 * The decimal places for a currency: `getDecimals`'s answer when it gives a
 * whole number of zero or more, otherwise the runtime's.
 */
const resolveDecimals = (
  currency: string,
  getDecimals: ((currency: string) => number | undefined) | undefined
): number => {
  const decimals = getDecimals?.(currency);

  return decimals !== undefined && Number.isInteger(decimals) && decimals >= 0
    ? decimals
    : getCurrencyDecimals(currency);
};

interface CurrencyOption {
  code: string;
  name: string;
  symbol: string;
}

const getCurrencyOptions = (
  currencies: readonly string[],
  locale: string | undefined
): CurrencyOption[] => {
  const displayNames =
    typeof Intl.DisplayNames === "function"
      ? new Intl.DisplayNames(locale, { type: "currency" })
      : undefined;

  return currencies.map(code => {
    const name = displayNames?.of(code) ?? code;

    return {
      code,
      // `Intl` abbreviates the English name; other languages keep their own.
      name: name === "US Dollar" ? "United States Dollar" : name,
      symbol: getCurrencySymbol(code, locale)
    };
  });
};

interface CurrencyAmountContextValue {
  /**
   * The selected currency's ISO 4217 code.
   */
  currency: string;

  /**
   * Switch currency, rounding the entered amount to its decimal places.
   */
  selectCurrency: (currency: string) => void;

  /**
   * The currencies listed in the menu.
   */
  currencies: readonly string[];

  /**
   * The locale for currency names, symbols and separators.
   */
  locale: string | undefined;

  /**
   * The decimal places of the selected currency.
   */
  decimals: number;

  /**
   * The displayed text.
   */
  value: string;

  /**
   * The mask to apply to the input directly (outside a `Field`).
   */
  mask: MaskitoOptions | undefined;

  /**
   * Show the text as typed while the text box has focus, and the formatted
   * value once it loses it.
   */
  changeEditing: (editing: boolean) => void;
}

const CurrencyAmountContext = createContext<CurrencyAmountContextValue>({
  currency: "USD",
  selectCurrency: () => undefined,
  currencies: SUPPORTED_CURRENCIES,
  locale: undefined,
  decimals: 2,
  value: "",
  mask: undefined,
  changeEditing: () => undefined
});

export interface CurrencyAmountInputExtraProps {
  /**
   * ISO 4217 code of the currency used until the value has one.
   *
   * @defaultValue "USD"
   */
  defaultCurrency?: string;

  /**
   * ISO 4217 codes of the currencies listed in the menu. Defaults to every
   * currency the runtime supports (`Intl.supportedValuesOf("currency")`).
   */
  currencies?: readonly string[];

  /**
   * The decimal places of a currency, overriding the runtime's ISO 4217
   * data, for example where a payment provider expects other precision, or
   * for crypto and unit prices. Return `undefined` to keep the runtime's.
   */
  getDecimals?: (currency: string) => number | undefined;

  /**
   * The locale for currency names, symbols, number separators, and the
   * grouping and digits of the formatted amount; the runtime's by default. Set it when rendering on a server, so the client's
   * first render matches.
   */
  locale?: string;

  /**
   * The controlled value, or `null` for no amount. Inside a `Field`, the
   * field's value is used.
   */
  value?: CurrencyAmount | null;

  /** The initial value when uncontrolled and outside a `Field`. */
  defaultValue?: CurrencyAmount | null;

  /**
   * Called with the new value, or `null` when the amount is cleared. When
   * set, the enclosing field's value is not changed.
   */
  onChange?: (value: CurrencyAmount | null) => void;
}

type CurrencyAmountInputGroupProps = Omit<
  GetProps<typeof Input>,
  "value" | "defaultValue" | "onChange"
> &
  CurrencyAmountInputExtraProps;

interface CurrencyListItemProps {
  currency: CurrencyOption;
  iconSize: number;
  onSelect: (currency: string) => void;
}

const CurrencyListItem = memo(
  ({ currency, iconSize, onSelect }: CurrencyListItemProps): JSX.Element => {
    const handlePress = useCallback(
      (): void => onSelect(currency.code),
      [currency, onSelect]
    );

    return (
      <ContextMenu.Item
        aria-label={`${currency.name} (${currency.code})`}
        onPress={handlePress}>
        <ContextMenu.Item.Icon>
          {/* Still: the menu shows some 160 of these at once. */}
          {getIconByCurrency({
            currency: currency.code,
            size: iconSize,
            color: "currentColor",
            animated: false
          })}
        </ContextMenu.Item.Icon>
        <ContextMenu.Item.Label>{currency.name}</ContextMenu.Item.Label>
        <ContextMenu.Item.Text
          flexShrink={0}
          width="16xl"
          marginLeft="auto"
          textAlign="left">
          {currency.symbol === currency.code
            ? currency.code
            : `${currency.code}  ${currency.symbol}`}
        </ContextMenu.Item.Text>
      </ContextMenu.Item>
    );
  }
);

const CurrencySelector = (): JSX.Element => {
  const { disabled, readOnly, size } = InputContext.useStyledContext();
  const { currency, currencies, locale, selectCurrency } = use(
    CurrencyAmountContext
  );
  const [selected] = useMemo(
    () => getCurrencyOptions([currency], locale),
    [currency, locale]
  );
  const label = `Select currency, currently ${selected!.name} (${currency})`;

  const [open, setOpen] = useState<boolean>(false);
  const [search, setSearch] = useState<string>("");
  const normalizedSearch: string = search.trim().toLocaleLowerCase();

  // Built when the menu opens: names and symbols cost an `Intl` call each.
  const options = useMemo(
    (): CurrencyOption[] =>
      open
        ? getCurrencyOptions(
            currencies.includes(currency)
              ? currencies
              : [currency, ...currencies],
            locale
          )
        : [],
    [currencies, currency, locale, open]
  );
  const filteredOptions = useMemo(
    (): CurrencyOption[] =>
      normalizedSearch
        ? options.filter((option: CurrencyOption) =>
            `${option.name} ${option.code} ${option.symbol}`
              .toLocaleLowerCase()
              .includes(normalizedSearch)
          )
        : options,
    [normalizedSearch, options]
  );

  const handleSearchChange = useCallback<InputChangeEventHandler>(
    event => setSearch(event.detail),
    []
  );
  const handleOpenChange = useCallback(
    (nextOpen: boolean): void => {
      if (nextOpen && readOnly) return;
      setOpen(nextOpen);
      if (!nextOpen) {
        setSearch("");
      }
    },
    [readOnly]
  );
  const handleSelect = useCallback(
    (code: string): void => {
      if (readOnly) return;
      selectCurrency(code);
      setOpen(false);
      setSearch("");
    },
    [selectCurrency, readOnly]
  );

  return (
    <ContextMenu open={open} onOpenChange={handleOpenChange} size={size}>
      <ContextMenu.Trigger asChild={true} aria-label={label}>
        <Input.Trigger
          disabled={disabled}
          aria-label={label}
          width={getTriggerWidth(size)}>
          <CurrencyCodeText
            position="absolute"
            width={1}
            height={1}
            overflow="hidden"
            opacity={0}>
            {label}
          </CurrencyCodeText>
          <View
            aria-hidden={true}
            flexDirection="row"
            alignItems="center"
            gap={getTriggerGap(size)}>
            {getIconByCurrency({
              currency,
              size: getCurrencyIconSize(size),
              color: "ink",
              // Nearer the weight of the semibold code.
              variant: "bold"
            })}
            <CurrencyCodeText
              fontSize={getCodeFontSize(size)}
              fontWeight="600"
              numberOfLines={1}>
              {currency}
            </CurrencyCodeText>
          </View>
        </Input.Trigger>
      </ContextMenu.Trigger>

      <ContextMenu.Content width={CURRENCY_POPOVER_WIDTH}>
        {/* The currency search is local UI state, not part of the amount's
            field: hide the enclosing field from it. */}
        <FormControlContext value={undefined}>
          {/* Its own `field` group: groups flow through context into the
              portal, so it would otherwise follow the amount field's hover. */}
          <View group="field" marginTop="lg">
            <SearchInput size="sm" value={search} onChange={handleSearchChange}>
              <SearchInput.TextBox
                aria-label="Search currencies"
                placeholder="Search currencies..."
              />
            </SearchInput>
          </View>
        </FormControlContext>

        <ContextMenu.Content.ScrollView>
          {filteredOptions.map(option => (
            <CurrencyListItem
              key={option.code}
              currency={option}
              iconSize={getCurrencyIconSize(size)}
              onSelect={handleSelect}
            />
          ))}
        </ContextMenu.Content.ScrollView>
      </ContextMenu.Content>
    </ContextMenu>
  );
};

const CurrencyAmountInputGroup = createStyledHOC(
  Input,
  (
    {
      children,
      defaultCurrency = "USD",
      currencies = SUPPORTED_CURRENCIES,
      getDecimals,
      locale,
      value: valueProp,
      defaultValue = null,
      onChange: onChangeProp,
      ...props
    }: CurrencyAmountInputGroupProps,
    forwardedRef
  ): JSX.Element => {
    const formControl = useFormControl();
    const readOnly = props.readOnly ?? formControl?.readOnly ?? false;

    // Uncontrolled outside a field: keep the value here.
    const [localValue, setLocalValue] = useState<CurrencyAmount | null>(
      (): CurrencyAmount | null => toCurrencyAmount(defaultValue)
    );
    const value = toCurrencyAmount(
      valueProp !== undefined
        ? valueProp
        : formControl
          ? formControl.value
          : localValue
    );

    // The value's currency wins; this keeps it once the amount is cleared,
    // and holds the currency picked while there is no amount.
    const [selectedCurrency, setSelectedCurrency] = useState<string>(
      value?.currency ?? defaultCurrency
    );
    if (value && value.currency !== selectedCurrency) {
      setSelectedCurrency(value.currency);
    }
    const currency = value?.currency ?? selectedCurrency;

    const decimals = resolveDecimals(currency, getDecimals);
    const separators = useMemo(() => getNumberSeparators(locale), [locale]);
    const mask = useMemo<MaskitoOptions>(
      (): MaskitoOptions =>
        maskitoNumberOptionsGenerator({
          min: 0,
          maximumFractionDigits: decimals,
          decimalSeparator: separators.decimal,
          // Digits are grouped on blur, by `Intl.NumberFormat`, which knows
          // patterns such as Indian lakhs (`12,34,567`) that the mask does not.
          thousandSeparator: "",
          // Maskito's defaults (`.`, `,` and their Cyrillic keys), less the
          // locale's grouping separator: it groups thousands in a paste such
          // as `1,234.56` (en-US), so it is dropped, not read as a decimal.
          decimalPseudoSeparators: [".", ",", "б", "ю"].filter(
            (char: string) => char !== separators.group
          )
        }),
      [decimals, separators]
    );

    // The amount as it is edited: Latin digits, the locale's decimal
    // separator, and no grouping.
    const toEditText = useCallback(
      (amount: string): string =>
        roundAmount(amount, decimals).replace(".", separators.decimal),
      [decimals, separators]
    );
    const numberFormat = useMemo(
      () =>
        new Intl.NumberFormat(locale, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals
        }),
      [decimals, locale]
    );
    // The amount as shown once the text box loses focus: grouped, with the
    // locale's digits and separators.
    const formatValue = useCallback(
      (next: unknown): string => {
        const amount = toCurrencyAmount(next)?.amount;
        if (amount === undefined) {
          return "";
        }

        const rounded = roundAmount(amount, decimals);
        const significantDigits = rounded
          .replace(".", "")
          .replace(/^0+/, "").length;

        // Where the engine would format a `Number`, an amount too long for
        // one shows ungrouped rather than wrong.
        return FORMATS_DECIMAL_STRINGS ||
          significantDigits <= EXACT_NUMBER_DIGITS
          ? numberFormat.format(rounded as `${number}`)
          : toEditText(amount);
      },
      [decimals, numberFormat, toEditText]
    );

    // Inside a `Field`, the field formats, parses and masks the value; its own
    // `format`/`parse`/`mask` props still win over these.
    const fieldOptions = useMemo(
      () => ({
        defaults: {
          format: formatValue,
          parse: toCurrencyAmount,
          mask
        }
      }),
      [formatValue, mask]
    );
    useFieldOptions(fieldOptions);

    // Float the field's label past the currency trigger and separator, where
    // the amount's text starts. Runs after `Input`'s own (floating) defaults,
    // as a parent's layout effect follows its children's, so this one wins.
    const size: FormControlSize = props.size ?? formControl?.size ?? "md";
    const underlined = (props.variant ?? formControl?.variant) === "underlined";
    const labelDefaults = useMemo(
      () => ({
        variant: "floating" as const,
        floatingLabelLeft:
          // The trigger's frame: its button and the `xl` padding, at
          // least as wide as a square trigger.
          Math.max(
            getSized(getFormSizeToken(size)),
            getTriggerWidth(size) + 2 * getSpaced("xl")
          ) + (underlined ? 0 : 1 + getSpaced("4xl") * getFormSizeScale(size))
      }),
      [size, underlined]
    );
    useFieldLabelDefaults(labelDefaults);

    const formOnChange = formControl?.onChange;
    const emit = useCallback(
      (next: CurrencyAmount | null): void => {
        if (isSameAmount(next, value)) return;
        setLocalValue(next);
        if (onChangeProp) {
          onChangeProp(next);
          return;
        }

        formOnChange?.(next);
      },
      [formOnChange, onChangeProp, value]
    );

    // The text as typed (masked), shown while the text box has focus so
    // keystrokes are not reformatted under the caret.
    const [editing, setEditing] = useState<boolean>(false);
    const [draft, setDraft] = useState<string | null>(null);
    const changeEditing = useCallback((nextEditing: boolean): void => {
      setEditing(nextEditing);
      setDraft(null);
    }, []);

    const onChange = useCallback<InputChangeEventHandler>(
      event => {
        if (readOnly) return;
        setDraft(event.detail);
        const amount = parseAmountText(event.detail, decimals, separators);
        emit(amount === null ? null : { currency, amount });
      },
      [currency, decimals, emit, readOnly, separators]
    );

    const selectCurrency = useCallback(
      (nextCurrency: string): void => {
        if (readOnly) return;
        setSelectedCurrency(nextCurrency);
        setDraft(null);
        if (value) {
          emit({
            currency: nextCurrency,
            amount: roundAmount(
              value.amount,
              resolveDecimals(nextCurrency, getDecimals)
            )
          });
        }
      },
      [emit, getDecimals, readOnly, value]
    );

    // Formatted for the locale until the text box has focus, then plain
    // digits to edit. The draft stands only while it still reads as the
    // value; a value set from outside (such as a form reset) replaces it.
    const displayValue = !editing
      ? formatValue(value)
      : draft !== null &&
          parseAmountText(draft, decimals, separators) ===
            (value && roundAmount(value.amount, decimals))
        ? draft
        : value
          ? toEditText(value.amount)
          : "";

    const contextValue = useMemo(
      (): CurrencyAmountContextValue => ({
        currency,
        selectCurrency,
        currencies,
        locale,
        decimals,
        value: displayValue,
        mask: formControl ? undefined : mask,
        changeEditing
      }),
      [
        currencies,
        currency,
        decimals,
        displayValue,
        formControl,
        locale,
        mask,
        selectCurrency,
        changeEditing
      ]
    );

    return (
      <CurrencyAmountContext value={contextValue}>
        <Input
          ref={forwardedRef}
          {...props}
          readOnly={readOnly}
          onChange={onChange}>
          <CurrencySelector />
          <Input.Separator />
          {children}
        </Input>
      </CurrencyAmountContext>
    );
  },
  { displayName: "CurrencyAmountInput" }
);

const CurrencyAmountInputValue = createStyledHOC(
  Input.TextBox.Value,
  ({ onFocus, onBlur, ...props }, forwardedRef): JSX.Element => {
    const { decimals, value, mask, changeEditing } = use(CurrencyAmountContext);
    const behavior = useInputBehavior();
    const [element, setElement] = useState<HTMLInputElement | null>(null);
    const ref = useComposedRefs(forwardedRef, setElement);

    // Inside a `Field`, the field's input ref applies the mask instead.
    // Maskito only works on DOM inputs.
    useEffect(() => {
      if (!isWeb || !element || !mask) {
        return;
      }

      const maskito = new Maskito(element, mask);

      return () => maskito.destroy();
    }, [element, mask]);

    // As `Input.TextBox.Value` does, a handler passed here replaces the
    // input's own (which reports focus to the field).
    const handleFocus = useCallback(
      (event: any): void => {
        changeEditing(true);
        ((onFocus ?? behavior.onFocus) as ((event: any) => void) | undefined)?.(
          event
        );
      },
      [behavior.onFocus, changeEditing, onFocus]
    );
    const handleBlur = useCallback(
      (event: any): void => {
        changeEditing(false);
        ((onBlur ?? behavior.onBlur) as ((event: any) => void) | undefined)?.(
          event
        );
      },
      [behavior.onBlur, changeEditing, onBlur]
    );

    return (
      <Input.TextBox.Value
        ref={ref}
        value={value}
        {...props}
        onFocus={handleFocus}
        onBlur={handleBlur}
        autoComplete="off"
        inputMode={decimals > 0 ? "decimal" : "numeric"}
        type="text"
      />
    );
  },
  { displayName: "CurrencyAmountInputValue" }
);

/**
 * A money amount input with a searchable currency menu. The amount is masked
 * for the selected currency's decimal places and the locale's decimal
 * separator while typing, and formatted for the locale on blur.
 *
 * @remarks
 * Its value is a {@link CurrencyAmount}, `{ currency, amount }` with the
 * amount as a decimal string, or `null` when empty. Choosing another
 * currency rounds the amount (half up) to that currency's decimal places.
 * Uncontrolled on its own (or controlled with `value`/`onChange`); wrap it in
 * a `Field` to connect it to a form.
 */
export const CurrencyAmountInput = withStaticProperties(
  CurrencyAmountInputGroup,
  {
    TextBox: withStaticProperties(Input.TextBox, {
      Value: CurrencyAmountInputValue
    }),
    Trigger: Input.Trigger
  }
);

export type CurrencyAmountInputProps = GetProps<typeof CurrencyAmountInput>;

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`CurrencyAmountInput.Value` is undefined on the server).
 */
export { CurrencyAmountInputValue };
export const CurrencyAmountInputTextBox = Input.TextBox;
export const CurrencyAmountInputTrigger = Input.Trigger;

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

import { Field } from "@cyclone-ui/field";
import { useFormControl } from "@cyclone-ui/helpers";
import { useNonce } from "@cyclone-ui/helpers/nonce";
import { Minus, Plus } from "@cyclone-ui/icons";
import type { InputChangeEventHandler } from "@cyclone-ui/input";
import { Input, InputContext } from "@cyclone-ui/input";
import type { GetProps } from "@tamagui/core";
import { createStyledHOC, withStaticProperties } from "@tamagui/core";
import { createContext, use, useCallback, useMemo, useState } from "react";

export interface NumberInputProps {
  /**
   * The amount the decrease and increase buttons change the value by.
   *
   * @defaultValue 1
   */
  increment?: number;

  /**
   * The value of a controlled input. Inside a `Field`, the field holds the
   * value instead.
   */
  value?: string;

  /** The initial value of an uncontrolled input outside a `Field`. */
  defaultValue?: string;
}

interface NumberInputContextValue {
  increment: number;
  value: unknown;
  /** The text box's value, or `undefined` to show the field's value. */
  displayValue?: string;
  change: (value: string) => void;
}

const NumberInputContext = createContext<NumberInputContextValue>({
  increment: 1,
  value: undefined,
  change: () => undefined
});

const NumberInputImpl = createStyledHOC(
  Input,
  (
    {
      children,
      increment = 1,
      value: valueProp,
      defaultValue = "",
      onChange,
      ...props
    }: Omit<GetProps<typeof Input>, keyof NumberInputProps> & NumberInputProps,
    forwardedRef
  ) => {
    const formControl = useFormControl();
    const readOnly = props.readOnly ?? formControl?.readOnly ?? false;
    const [localValue, setLocalValue] = useState(defaultValue);
    const value = valueProp ?? (formControl ? formControl.value : localValue);
    const displayValue = valueProp ?? (formControl ? undefined : localValue);

    const formOnChange = formControl?.onChange;
    const handleChange = useCallback<InputChangeEventHandler>(
      event => {
        if (readOnly) return;
        setLocalValue(event.detail);
        if (onChange) {
          onChange(event);
        } else {
          formOnChange?.(event.detail);
        }
      },
      [formOnChange, onChange, readOnly]
    );
    const context = useMemo(
      () => ({
        increment,
        value,
        displayValue,
        change: (nextValue: string) =>
          handleChange(new CustomEvent("change", { detail: nextValue }))
      }),
      [displayValue, handleChange, increment, value]
    );

    return (
      <NumberInputContext value={context}>
        <Input
          ref={forwardedRef}
          {...props}
          readOnly={readOnly}
          onChange={handleChange}>
          {children}
        </Input>
      </NumberInputContext>
    );
  },
  { displayName: "NumberInput" }
);

const NumberInputTextBox = createStyledHOC(
  Input.TextBox,
  ({ children, ...props }, forwardedRef) => {
    const { disabled, readOnly } = InputContext.useStyledContext();
    const { increment, value, change } = use(NumberInputContext);
    const updateValue = useCallback(
      (direction: 1 | -1) => {
        if (readOnly) return;
        const numericValue = Number(value);
        const currentValue = Number.isFinite(numericValue) ? numericValue : 0;

        change(String(currentValue + direction * increment));
      },
      [change, increment, value, readOnly]
    );

    return (
      <Input.TextBox ref={forwardedRef} {...props}>
        <Field.Icon
          position="start"
          aria-label="Decrease value"
          disabled={disabled}
          onClick={() => updateValue(-1)}>
          <Minus aria-hidden={true} />
        </Field.Icon>
        {children}
        <Field.Icon
          position="end"
          aria-label="Increase value"
          disabled={disabled}
          onClick={() => updateValue(1)}>
          <Plus aria-hidden={true} />
        </Field.Icon>
      </Input.TextBox>
    );
  },
  { displayName: "NumberInputTextBox" }
);

const NumberInputTextBoxValue = createStyledHOC(
  Input.TextBox.Value,
  (props, forwardedRef) => {
    const nonce = useNonce();
    const { displayValue } = use(NumberInputContext);

    return (
      <>
        {process.env.TAMAGUI_TARGET === "web" && (
          <style nonce={nonce}>
            {`
      /* The decrease and increase buttons replace the native spinners. */
      input.cyclone-input-value[type="number"] {
        -moz-appearance: textfield;
        appearance: textfield;
      }

      input.cyclone-input-value[type="number"]::-webkit-inner-spin-button,
      input.cyclone-input-value[type="number"]::-webkit-outer-spin-button {
        -webkit-appearance: none;
        margin: 0;
      }
`}
          </style>
        )}
        <Input.TextBox.Value
          ref={forwardedRef}
          {...props}
          value={props.value ?? displayValue}
          type="number"
        />
      </>
    );
  },
  { displayName: "NumberInputTextBoxValue" }
);

/**
 * A `type="number"` text input with decrease and increase buttons that change
 * its value by `increment`. Wrap it in a `Field` to connect it to a form.
 */
export const NumberInput = withStaticProperties(NumberInputImpl, {
  TextBox: withStaticProperties(NumberInputTextBox, {
    Value: NumberInputTextBoxValue
  }),
  Trigger: Input.Trigger
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`NumberInput.TextBoxValue` is undefined on the server).
 */
export { NumberInputTextBox, NumberInputTextBoxValue };
export const NumberInputTrigger = Input.Trigger;

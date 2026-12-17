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

import type { FieldLabelVariant, FieldProps } from "@cyclone-ui/field";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Text, View } from "@tamagui/core";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type {
  CurrencyAmount,
  CurrencyAmountInputProps
} from "./CurrencyAmountInput";
import { CurrencyAmountInput } from "./CurrencyAmountInput";

/**
 * Story-only args consumed by the custom `render`: Field options plus the
 * CurrencyAmountInput's own props, the `labelVariant` passed to
 * `Field.Label`, and the `description` rendered as its `Field.Details`.
 */
type CurrencyAmountInputStoryArgs = Pick<
  FieldProps,
  | "theme"
  | "size"
  | "disabled"
  | "required"
  | "validate"
  | "showErrorsBeforeSubmit"
> &
  Pick<
    CurrencyAmountInputProps,
    "defaultCurrency" | "currencies" | "getDecimals" | "locale"
  > & {
    defaultValue?: CurrencyAmount | null;
    labelVariant?: FieldLabelVariant;
    description?: string;
  };

const meta = {
  title: "Form/CurrencyAmountInput",
  component: CurrencyAmountInput,
  tags: ["autodocs"],
  render: (
    {
      defaultValue = null,
      defaultCurrency,
      currencies,
      getDecimals,
      locale,
      labelVariant,
      description,
      ...props
    }: CurrencyAmountInputStoryArgs,
    { id }: { id: string }
  ) => (
    <Form
      name={`formName-${id}`}
      initialValues={{ inputFieldName: defaultValue }}>
      <Field name="inputFieldName" {...props}>
        <Field.Label variant={labelVariant}>Label Text</Field.Label>
        <CurrencyAmountInput
          defaultCurrency={defaultCurrency}
          currencies={currencies}
          getDecimals={getDecimals}
          locale={locale}>
          <CurrencyAmountInput.TextBox>
            <CurrencyAmountInput.TextBox.Value placeholder="Amount" />
          </CurrencyAmountInput.TextBox>
        </CurrencyAmountInput>
        {description && <Field.Details>{description}</Field.Details>}
      </Field>
    </Form>
  )
} satisfies Meta<CurrencyAmountInputStoryArgs>;

export default meta;

type Story = StoryObj<CurrencyAmountInputStoryArgs>;

const validation = (
  type: "danger" | "warning" | "info" | "discovery" | "success"
): NonNullable<FieldProps["validate"]> => ({
  onChange: [
    () => [
      {
        message: "This is an example validation message",
        type
      }
    ]
  ]
});

const selectCurrency = async (
  canvasElement: HTMLElement,
  search: string,
  name: RegExp
): Promise<void> => {
  const canvas = within(canvasElement);
  const document = within(canvasElement.ownerDocument.body);

  await userEvent.click(
    canvas.getByRole("button", { name: /select currency/i })
  );
  await userEvent.type(
    document.getByRole("combobox", { name: "Search currencies" }),
    search
  );
  await waitFor(async () =>
    expect(document.getByRole("button", { name })).toBeVisible()
  );
  await userEvent.click(document.getByRole("button", { name }));
  await waitFor(async () =>
    expect(
      document.queryByRole("combobox", { name: "Search currencies" })
    ).not.toBeInTheDocument()
  );
};

export const Base: Story = {
  args: { locale: "en-US" },
  tags: ["input-height-regression", "currency-amount-input"],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const input = canvas.getByRole("textbox");
    // As tall as a medium `Button` (42px), inside the 1px border.
    await waitFor(() => expect(input).toHaveStyle({ height: "40px" }));
    await expect(input).toHaveAttribute("type", "text");
    await expect(input).toHaveAttribute("inputmode", "decimal");
    await expect(input).toHaveValue("");

    // The trigger shows the currency's icon and code, in a frame wider than a
    // square trigger: an 18px icon and 16px text at `md`, in a 72px button.
    const trigger = canvas.getByRole("button", {
      name: "Select currency, currently United States (USD)"
    });
    await expect(trigger).toHaveTextContent("USD");
    await expect(trigger).toHaveStyle({ width: "72px" });
    await expect(trigger.querySelector("svg")).toHaveAttribute("width", "18");

    // Plain digits while typing; a third decimal place is rejected.
    await userEvent.type(input, "1234.567");
    await expect(input).toHaveValue("1234.56");

    // A partial amount is kept while typing; on blur it is padded and
    // grouped for the locale.
    await userEvent.keyboard("{Backspace}");
    await expect(input).toHaveValue("1234.5");
    await userEvent.tab();
    await expect(input).toHaveValue("1,234.50");

    // Focus shows the plain digits again, for editing.
    await userEvent.click(input);
    await expect(input).toHaveValue("1234.50");
    await userEvent.tab();

    // Kuwaiti dinars have three places: the amount is padded.
    await selectCurrency(canvasElement, "Kuwaiti", /Kuwaiti Dinar \(KWD\)/);
    await waitFor(async () => expect(input).toHaveValue("1,234.500"));
    await expect(
      canvas.getByRole("button", {
        name: "Select currency, currently Kuwaiti Dinar (KWD)"
      })
    ).toBeVisible();

    // Japanese yen have none: the amount is rounded half up.
    await selectCurrency(canvasElement, "JPY", /Japanese Yen \(JPY\)/);
    await waitFor(async () => expect(input).toHaveValue("1,235"));
    await expect(input).toHaveAttribute("inputmode", "numeric");

    // With no decimal places, a decimal separator is rejected.
    await userEvent.clear(input);
    await userEvent.type(input, "99.5");
    await expect(input).toHaveValue("995");
  }
};

const ControlledExample = () => {
  const [value, setValue] = useState<CurrencyAmount | null>(null);

  return (
    <View width="100%" maxWidth={360} gap="xl">
      <CurrencyAmountInput
        locale="en-US"
        defaultCurrency="KWD"
        value={value}
        onChange={setValue}>
        <CurrencyAmountInput.TextBox>
          <CurrencyAmountInput.TextBox.Value
            aria-label="Amount"
            placeholder="Amount"
          />
        </CurrencyAmountInput.TextBox>
      </CurrencyAmountInput>
      <Text color="ink" fontFamily="body">
        {`Value: ${JSON.stringify(value)}`}
      </Text>
    </View>
  );
};

/**
 * Outside a `Field`, with `value` and `onChange`. The value is a decimal
 * string with the currency's places, never a float.
 */
export const Controlled: Story = {
  render: () => <ControlledExample />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("textbox", { name: "Amount" });

    await expect(canvas.getByText("Value: null")).toBeVisible();

    await userEvent.type(input, "12.345");
    await expect(
      canvas.getByText('Value: {"currency":"KWD","amount":"12.345"}')
    ).toBeVisible();

    await selectCurrency(canvasElement, "United States", /^United States \(USD\)/);
    await expect(
      canvas.getByText('Value: {"currency":"USD","amount":"12.35"}')
    ).toBeVisible();
    await expect(input).toHaveValue("12.35");

    // Clearing the amount keeps the currency for the next one.
    await userEvent.clear(input);
    await expect(canvas.getByText("Value: null")).toBeVisible();
    await userEvent.type(input, ".5");
    await expect(
      canvas.getByText('Value: {"currency":"USD","amount":"0.50"}')
    ).toBeVisible();
  }
};

export const Required: Story = {
  args: {
    required: true
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.queryByText("(Optional)")).not.toBeInTheDocument();
  }
};

export const Description: Story = {
  args: {
    labelVariant: "above",
    description:
      "This is a description that is longer than the label and will wrap to multiple lines. It is used to provide more information about the field."
  }
};

export const Disabled: Story = {
  args: {
    disabled: true,
    defaultValue: { currency: "USD", amount: "250.00" }
  }
};

export const DefaultValue: Story = {
  args: {
    locale: "en-US",
    defaultValue: { currency: "EUR", amount: "1234.5" }
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("textbox")).toHaveValue("1,234.50");
    await expect(
      canvas.getByRole("button", {
        name: "Select currency, currently Euro (EUR)"
      })
    ).toBeVisible();
  }
};

/**
 * Names, symbols and separators follow `locale`: German marks decimals with
 * `,` and groups with `.`, so a `.` typed or pasted is dropped, not read
 * as a decimal.
 */
export const Locale: Story = {
  args: {
    locale: "de-DE",
    defaultCurrency: "EUR"
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("textbox");

    await expect(
      canvas.getByRole("button", {
        name: "Select currency, currently Euro (EUR)"
      })
    ).toBeVisible();

    await userEvent.type(input, "1234567,5");
    await expect(input).toHaveValue("1234567,5");
    await userEvent.tab();
    await expect(input).toHaveValue("1.234.567,50");

    await userEvent.clear(input);
    await userEvent.paste("9.876.543,21");
    await expect(input).toHaveValue("9876543,21");
  }
};

/**
 * On blur, digits are grouped as `Intl.NumberFormat` groups them for the
 * locale: Indian English groups lakhs and crores (`12,34,567`).
 */
export const IndianGrouping: Story = {
  args: {
    locale: "en-IN",
    defaultCurrency: "INR"
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("textbox");

    await userEvent.type(input, "1234567.5");
    await expect(input).toHaveValue("1234567.5");
    await userEvent.tab();
    await expect(input).toHaveValue("12,34,567.50");
  }
};

/**
 * A locale with its own digits shows them once formatted, here Egyptian
 * Arabic. Editing uses Latin digits.
 */
export const NativeDigits: Story = {
  args: {
    locale: "ar-EG",
    defaultValue: { currency: "EGP", amount: "1234.5" }
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("textbox");

    await expect(input).toHaveValue("١٬٢٣٤٫٥٠");
    await userEvent.click(input);
    await expect(input).toHaveValue("1234.50");
  }
};

/**
 * `currencies` limits the menu, and `getDecimals` overrides the runtime's
 * decimal places, here for bitcoin.
 */
export const CustomDecimals: Story = {
  args: {
    locale: "en-US",
    defaultCurrency: "BTC",
    currencies: ["BTC", "EUR", "USD"],
    getDecimals: (currency: string) => (currency === "BTC" ? 8 : undefined)
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("textbox");

    await userEvent.type(input, "0.123456789");
    await expect(input).toHaveValue("0.12345678");

    await userEvent.click(
      canvas.getByRole("button", { name: /select currency/i })
    );
    const document = within(canvasElement.ownerDocument.body);
    await waitFor(async () =>
      expect(document.getByRole("button", { name: "Euro (EUR)" })).toBeVisible()
    );
    await expect(
      document.queryByRole("button", { name: /Japanese Yen/ })
    ).not.toBeInTheDocument();
    await userEvent.click(document.getByRole("button", { name: "Euro (EUR)" }));
    await waitFor(async () => expect(input).toHaveValue("0.12"));
  }
};

export const Discovery: Story = {
  args: {
    validate: validation("discovery")
  }
};

export const Error: Story = {
  args: {
    showErrorsBeforeSubmit: true,
    validate: validation("danger")
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByText("This is an example validation message");
    const iconButton = canvas.getAllByRole("button").at(-1)!;

    await expect(iconButton).toHaveStyle({
      flexShrink: "0",
      width: "32px",
      minWidth: "32px"
    });
  }
};

export const Warning: Story = {
  args: {
    validate: validation("warning")
  }
};

export const Info: Story = {
  args: {
    validate: validation("info")
  }
};

export const Success: Story = {
  args: {
    validate: validation("success")
  }
};

export const ExtraSmallSize: Story = { args: { size: "xs" } };

export const SmallSize: Story = { args: { size: "sm" } };

export const MediumSize: Story = { args: { size: "md" } };

export const LargeSize: Story = { args: { size: "lg" } };

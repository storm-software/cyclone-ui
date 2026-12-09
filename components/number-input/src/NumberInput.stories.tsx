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
import { expect, userEvent, within } from "storybook/test";
import type { NumberInputProps } from "./NumberInput";
import { NumberInput } from "./NumberInput";

/**
 * Field props plus the `increment` passed to `NumberInput`, the
 * `labelVariant` of its `Field.Label`, and a `description` rendered as its
 * `Field.Details`.
 */
type NumberInputStoryArgs = Partial<FieldProps> &
  Pick<NumberInputProps, "increment"> & {
    defaultValue?: string;
    labelVariant?: FieldLabelVariant;
    description?: string;
  };

// Annotated rather than inferred: the inferred type reaches `MaskitoOptions`
// through the Field props, which is not portable from this package.
const meta: Meta<NumberInputStoryArgs> = {
  title: "Form/NumberInput",
  component: NumberInput,
  tags: ["autodocs"],
  render: (
    { defaultValue = "", increment, labelVariant, description, ...props }: any,
    { id }: { id: string }
  ) => (
    <Form
      name={`formName-${id}`}
      initialValues={{ inputFieldName: defaultValue }}>
      <Field name="inputFieldName" {...props}>
        <Field.Label variant={labelVariant}>Label Text</Field.Label>
        <NumberInput increment={increment}>
          <NumberInput.TextBox>
            <NumberInput.TextBox.Value placeholder="0" />
          </NumberInput.TextBox>
        </NumberInput>
        {description && <Field.Details>{description}</Field.Details>}
      </Field>
    </Form>
  )
};

export default meta;

type Story = StoryObj<NumberInputStoryArgs>;

const validation = (
  type:
    | "danger"
    | "warning"
    | "info"
    | "discovery"
    | "success"
    | "positive"
    | "negative"
) => ({
  onChange: [
    () => [
      {
        message: "This is an example validation message",
        type
      }
    ]
  ]
});

export const Base: Story = {
  args: {
    increment: 2
  },
  tags: ["input-height-regression"],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const input = canvas.getByRole("spinbutton");
    // Floating is the default variant: a 45px frame, 43px inside its border.
    await expect(input).toHaveStyle({ height: "43px" });
    await expect(input).toHaveAttribute("type", "number");
    const decreaseButton = canvas.getByRole("button", {
      name: "Decrease value"
    });
    const increaseButton = canvas.getByRole("button", {
      name: "Increase value"
    });
    await userEvent.type(input, "12");
    await expect(input).toHaveValue(12);
    await userEvent.click(increaseButton);
    await expect(input).toHaveValue(14);
    await userEvent.click(decreaseButton);
    await expect(input).toHaveValue(12);
    await userEvent.click(input);
    await userEvent.keyboard("{ArrowUp}");
    await expect(input).toHaveValue(13);
    await userEvent.keyboard("{ArrowDown}");
    await expect(input).toHaveValue(12);
    await userEvent.tab();
    await expect(input).toHaveValue(12);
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
    description:
      "This is a description that is longer than the label and will wrap to multiple lines. It is used to provide more information about the field.",
    labelVariant: "above"
  }
};

export const Disabled: Story = {
  args: {
    disabled: true
  }
};

export const DefaultValue: Story = {
  args: {
    defaultValue: "Defaulted Text"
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
    const iconContainer = iconButton;

    await expect(iconContainer).toHaveStyle({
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

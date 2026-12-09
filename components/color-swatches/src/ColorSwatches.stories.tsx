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

import type { FieldProps } from "@cyclone-ui/field";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Text, View } from "@tamagui/core";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import type { Color, ColorSwatchesProps } from "./ColorSwatches";
import { ColorSwatches, DEFAULT_SWATCH_COLORS } from "./ColorSwatches";

type ColorSwatchesStoryArgs = ColorSwatchesProps &
  Pick<
    FieldProps<string>,
    "required" | "theme" | "validate" | "showErrorsBeforeBlur"
  > & {
    /** Rendered as the `Field.Details`. */
    description?: string;
  };

const PASTELS = [
  "#fca5a5",
  "#fdba74",
  "#fef08a",
  "#86efac",
  "#5eead4",
  "#a5b4fc",
  "#d8b4fe",
  "#f9a8d4",
  "#fda4af"
];

/** The defaults, plus darker shades and neutrals, over several rows. */
const MORE_COLORS = [
  ...DEFAULT_SWATCH_COLORS,
  "#B91C1C",
  "#C2410C",
  "#A16207",
  "#15803D",
  "#0E7490",
  "#1D4ED8",
  "#6D28D9",
  "#BE185D",
  "#BE123C",
  "#FFFFFF",
  "#D4D4D8",
  "#A1A1AA",
  "#71717A",
  "#52525B",
  "#3F3F46",
  "#27272A",
  "#18181B",
  "#000000"
];

const meta: Meta<ColorSwatchesStoryArgs> = {
  title: "Form/ColorSwatches",
  component: ColorSwatches,
  tags: ["autodocs"],
  args: {
    defaultValue: "#3B82F6",
    size: "md",
    readOnly: false,
    disabled: false
  },
  argTypes: {
    size: {
      control: "inline-radio",
      options: ["xs", "sm", "md", "lg"]
    }
  },
  render: (
    {
      defaultValue,
      disabled,
      required,
      size,
      theme,
      showErrorsBeforeBlur,
      validate,
      description,
      ...control
    }: ColorSwatchesStoryArgs,
    { id }: { id: string }
  ) => (
    <Form
      name={`formName-${id}`}
      initialValues={{ colorSwatchesName: defaultValue }}>
      <Field
        name="colorSwatchesName"
        disabled={disabled}
        required={required}
        size={size}
        theme={theme}
        showErrorsBeforeBlur={showErrorsBeforeBlur}
        validate={validate}>
        <Field.Label>Label Text</Field.Label>
        <ColorSwatches {...control} />
        {description && <Field.Details>{description}</Field.Details>}
      </Field>
    </Form>
  )
};

export default meta;
type Story = StoryObj<ColorSwatchesStoryArgs>;

const validation = (
  type: "danger" | "warning" | "success"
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

const isChecked = (element: HTMLElement) =>
  element.getAttribute("aria-checked") === "true";

export const Base: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole("radiogroup", { name: "Label Text" });
    const swatches = within(group).getAllByRole("radio");
    const blue = DEFAULT_SWATCH_COLORS.indexOf("#3B82F6");

    await expect(swatches).toHaveLength(DEFAULT_SWATCH_COLORS.length);
    await expect(swatches.filter(isChecked)).toEqual([swatches[blue]]);

    // Tab lands on the selected swatch, and the arrow keys move and pick.
    await userEvent.tab();
    await expect(swatches[blue]).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(swatches[blue + 1]).toHaveFocus();
    await expect(swatches[blue + 1]).toHaveAttribute("aria-checked", "true");
    await expect(swatches[blue]).toHaveAttribute("aria-checked", "false");

    await userEvent.keyboard("{End}");
    await expect(swatches.at(-1)).toHaveAttribute("aria-checked", "true");
    // Moving past the end wraps to the start.
    await userEvent.keyboard("{ArrowRight}");
    await expect(swatches[0]).toHaveFocus();
    await expect(swatches[0]).toHaveAttribute("aria-checked", "true");
    await userEvent.keyboard("{ArrowLeft}");
    await expect(swatches.at(-1)).toHaveAttribute("aria-checked", "true");

    // Only the selected swatch stays in the tab order.
    await expect(
      swatches.filter(swatch => swatch.getAttribute("tabindex") === "0")
    ).toEqual([swatches.at(-1)]);

    await userEvent.click(swatches[2]!);
    await expect(swatches[2]).toHaveAttribute("aria-checked", "true");
  }
};

export const NoValue: Story = {
  args: { defaultValue: undefined },
  play: async ({ canvasElement }) => {
    const swatches = within(canvasElement).getAllByRole("radio");

    await expect(swatches.filter(isChecked)).toHaveLength(0);
    await userEvent.tab();
    await expect(swatches[0]).toHaveFocus();
    await expect(swatches[0]).toHaveAttribute("aria-checked", "false");
    await userEvent.keyboard(" ");
    await expect(swatches[0]).toHaveAttribute("aria-checked", "true");
  }
};

export const CustomColors: Story = {
  args: { colors: PASTELS, defaultValue: "#a5b4fc" }
};

/** More colors than fit on a row wrap onto the next. */
export const MoreColors: Story = {
  args: { colors: MORE_COLORS, defaultValue: "#1D4ED8" },
  decorators: [
    Story => (
      <View maxWidth={264}>
        <Story />
      </View>
    )
  ],
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getAllByRole("radio")).toHaveLength(
      MORE_COLORS.length
    );
  }
};

const ControlledSwatches = (args: ColorSwatchesProps) => {
  const [color, setColor] = useState<Color | null>(null);

  return (
    <View gap="2xl">
      <ColorSwatches
        {...args}
        aria-label="Color"
        value={color}
        onChange={setColor}
      />
      <Text fontFamily="caption" fontSize={14} color="emphasis">
        Selected: {color?.toString("hex") ?? "none"}
      </Text>
    </View>
  );
};

export const Controlled: Story = {
  render: args => <ControlledSwatches {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getAllByRole("radio")[3]!);
    await expect(canvas.getByText(/Selected:/)).toHaveTextContent(
      `Selected: ${DEFAULT_SWATCH_COLORS[3]}`
    );
  }
};

export const Required: Story = {
  args: { required: true, defaultValue: undefined }
};

export const Description: Story = {
  args: {
    description:
      "This is a description that is longer than the label and will wrap to multiple lines. It is used to provide more information about the field."
  }
};

export const ReadOnly: Story = {
  args: { readOnly: true },
  play: async ({ canvasElement }) => {
    const swatches = within(canvasElement).getAllByRole("radio");
    const blue = DEFAULT_SWATCH_COLORS.indexOf("#3B82F6");

    await userEvent.click(swatches[0]!);
    await expect(swatches[0]).toHaveAttribute("aria-checked", "false");
    await expect(swatches[blue]).toHaveAttribute("aria-checked", "true");
  }
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    const swatches = within(canvasElement).getAllByRole("radio");

    await expect(
      swatches.every(swatch => swatch.getAttribute("tabindex") === "-1")
    ).toBe(true);
  }
};

export const Error: Story = {
  args: { showErrorsBeforeBlur: true, validate: validation("danger") }
};

export const Warning: Story = {
  args: { validate: validation("warning") }
};

export const Success: Story = {
  args: { validate: validation("success") }
};

export const ExtraSmallSize: Story = { args: { size: "xs" } };

export const SmallSize: Story = { args: { size: "sm" } };

export const MediumSize: Story = { args: { size: "md" } };

export const LargeSize: Story = { args: { size: "lg" } };

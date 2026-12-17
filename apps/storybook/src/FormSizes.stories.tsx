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

import type { FormControlSize } from "@cyclone-ui/helpers";
import { Search } from "@cyclone-ui/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import { useId, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type { ButtonProps } from "../../../components/button/src/Button";
import { Button } from "../../../components/button/src/Button";
import { Checkbox } from "../../../components/checkbox/src/Checkbox";
import { DatePicker } from "../../../components/date-picker/src/DatePicker";
import { Field } from "../../../components/field/src/Field";
import { FilePicker } from "../../../components/file-picker/src/FilePicker";
import { Form } from "../../../components/form/src/Form";
import { Input } from "../../../components/input/src/Input";
import { MultiInput } from "../../../components/multi-input/src/MultiInput";
import { OtpInput } from "../../../components/otp-input/src/OtpInput";
import { PasswordInput } from "../../../components/password-input/src/PasswordInput";
import { PhoneNumberInput } from "../../../components/phone-number-input/src/PhoneNumberInput";
import { RadioGroup } from "../../../components/radio-group/src/RadioGroup";
import { Rating } from "../../../components/rating/src/Rating";
import { Select } from "../../../components/select/src/Select";
import { Slider } from "../../../components/slider/src/Slider";
import { Switch } from "../../../components/switch/src/Switch";
import { TextArea } from "../../../components/text-area/src/TextArea";
import { TimePicker } from "../../../components/time-picker/src/TimePicker";

const sizes: FormControlSize[] = ["xs", "sm", "md", "lg"];
const items = [
  { name: "Apple", value: "apple" },
  { name: "Pear", value: "pear" }
];

function SizeComparison({ disabled = false }: { disabled?: boolean }) {
  const id = useId();

  return (
    <View
      backgroundColor="background"
      minHeight="100vh"
      flexDirection="row"
      flexWrap="wrap"
      gap={32}
      padding={24}>
      {sizes.map(size => (
        <div
          key={size}
          data-form-size={size}
          style={{
            width: 340,
            display: "flex",
            flexDirection: "column",
            gap: 24
          }}>
          <h2>{size}</h2>
          <Form
            name={`sizes-${size}-${id}`}
            initialValues={{
              date: new Date(2026, 0, 28),
              check: true,
              text: "Example text",
              rating: 3,
              slider: 40
            }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              <Field name="text" size={size} disabled={disabled}>
                <Field.Label>Floating input</Field.Label>
                <Input>
                  <Input.TextBox>
                    <Field.Icon position="start">
                      <Search />
                    </Field.Icon>
                    <Input.TextBox.Value aria-label={`${size} input`} />
                  </Input.TextBox>
                </Input>
                <Field.Details>Supporting text</Field.Details>
              </Field>
              <Field name="above" size={size} disabled={disabled}>
                <Field.Label variant="above">Label above input</Field.Label>
                <Input>
                  <Input.TextBox>
                    <Input.TextBox.Value placeholder="Enter text" />
                  </Input.TextBox>
                </Input>
              </Field>
              <Field
                name="outlined"
                size={size}
                variant="outlined"
                disabled={disabled}>
                <Field.Label>Outlined input</Field.Label>
                <Input>
                  <Input.TextBox>
                    <Input.TextBox.Value placeholder="Enter text" />
                  </Input.TextBox>
                </Input>
              </Field>
              <Field
                name="underlined"
                size={size}
                variant="underlined"
                disabled={disabled}>
                <Field.Label>Underlined input</Field.Label>
                <Input>
                  <Input.TextBox>
                    <Input.TextBox.Value placeholder="Enter text" />
                  </Input.TextBox>
                </Input>
              </Field>
              <Field
                name="inlined"
                size={size}
                variant="inlined"
                disabled={disabled}>
                <Field.Label>Inlined input</Field.Label>
                <Input>
                  <Input.TextBox>
                    <Input.TextBox.Value placeholder="Enter text" />
                  </Input.TextBox>
                </Input>
              </Field>
              <Field
                name="select"
                size={size}
                items={items}
                disabled={disabled}>
                <Field.Label>Select fruit</Field.Label>
                <Select placeholder="Choose fruit" />
              </Field>
              <Field name="date" size={size} disabled={disabled}>
                <Field.Label>Date</Field.Label>
                <DatePicker />
              </Field>
              <Field name="notes" size={size} disabled={disabled}>
                <Field.Label>Notes</Field.Label>
                <TextArea placeholder="Write a note" />
              </Field>
              <Field name="check" size={size} disabled={disabled}>
                <Field.Label>Checkbox</Field.Label>
                <Checkbox />
              </Field>
              <Field name="switch" size={size} disabled={disabled}>
                <Field.Label>Switch</Field.Label>
                <Switch />
              </Field>
              <Field name="radio" size={size} items={items} disabled={disabled}>
                <Field.Label>Radio group</Field.Label>
                <RadioGroup />
              </Field>
              <Field name="rating" size={size} disabled={disabled}>
                <Field.Label>Rating</Field.Label>
                <Rating />
              </Field>
              <Field name="slider" size={size} disabled={disabled}>
                <Field.Label>Slider</Field.Label>
                <Slider />
              </Field>
              <Field name="code" size={size} disabled={disabled}>
                <Field.Label>Verification code</Field.Label>
                <OtpInput length={4} />
              </Field>
              <Field name="file" size={size} disabled={disabled}>
                <Field.Label>Upload</Field.Label>
                <FilePicker />
              </Field>
            </div>
          </Form>
        </div>
      ))}
    </View>
  );
}

const meta = {
  title: "Form/Sizing",
  component: SizeComparison,
  parameters: { layout: "fullscreen" }
} satisfies Meta<typeof SizeComparison>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AllSizes: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(async () => {
      const inputHeights = sizes.map(
        size =>
          canvas.getByLabelText(`${size} input`).getBoundingClientRect().height
      );
      await expect(inputHeights).toEqual([22, 30, 40, 50]);
      const switchHeights = sizes.map(
        size =>
          within(
            canvasElement.querySelector(
              `[data-form-size="${size}"]`
            ) as HTMLElement
          )
            .getByRole("switch")
            .getBoundingClientRect().height
      );
      await expect(switchHeights).toEqual([16, 20, 24, 26]);
    });
  }
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(async () => {
      for (const size of sizes) {
        await expect(canvas.getByLabelText(`${size} input`)).toBeDisabled();
      }
    });
  }
};

function ChangingSize() {
  const [size, setSize] = useState<FormControlSize>("md");
  const id = useId();

  return (
    <>
      <button onClick={() => setSize("lg")}>Use large</button>
      <button onClick={() => setSize("sm")}>Use small</button>
      <Form name={`changing-size-${id}`}>
        <Field name="value" size={size}>
          <Input>
            <Input.TextBox>
              <Input.TextBox.Value aria-label="Resizable input" />
            </Input.TextBox>
          </Input>
        </Field>
      </Form>
    </>
  );
}

export const ChangingSizeProp: Story = {
  render: () => <ChangingSize />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText("Resizable input");
    await userEvent.type(input, "Keep this value");
    await userEvent.click(canvas.getByText("Use large"));
    await waitFor(async () =>
      expect(input.getBoundingClientRect().height).toBe(50)
    );
    await userEvent.click(canvas.getByText("Use small"));
    await waitFor(async () =>
      expect(input.getBoundingClientRect().height).toBe(30)
    );
    await expect(input).toHaveValue("Keep this value");
  }
};

const buttonVariants: NonNullable<ButtonProps["variant"]>[] = [
  "primary",
  "secondary",
  "tertiary",
  "outlined",
  "sunken",
  "canvas",
  "surface",
  "elevated",
  "floating",
  "quaternary",
  "ghost",
  "link",
  "cascade",
  "reverse-cascade"
];

const fieldVariants = ["outlined", "underlined", "inlined"] as const;

/**
 * Every text box style control (with a floating label) next to every button
 * variant, per size.
 */
function ButtonHeightComparison() {
  const id = useId();

  return (
    <View backgroundColor="background" minHeight="100vh" gap={32} padding={24}>
      {sizes.map(size => (
        <div
          key={size}
          data-form-size={size}
          style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <h2>{size}</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {buttonVariants.map(variant => (
              <div key={variant} data-button={variant}>
                <Button size={size} variant={variant}>
                  <Button.Icon>
                    <Search />
                  </Button.Icon>
                  <Button.Text>{variant}</Button.Text>
                </Button>
              </div>
            ))}
            {/* A column has room to spare: the button must not grow into it. */}
            <div
              data-button="column"
              style={{ display: "flex", flexDirection: "column", height: 80 }}>
              <Button size={size} variant="primary">
                <Button.Text>column</Button.Text>
              </Button>
            </div>
          </div>
          <Form
            name={`button-heights-${size}-${id}`}
            initialValues={{ time: null }}>
            {fieldVariants.map(variant => (
              <div
                key={variant}
                data-field-variant={variant}
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4, 220px)",
                  gap: 16,
                  marginBottom: 16
                }}>
                <div data-control="input">
                  <Field
                    name={`${variant}-input`}
                    size={size}
                    variant={variant}>
                    <Field.Label>Input</Field.Label>
                    <Input>
                      <Input.TextBox>
                        <Input.TextBox.Value placeholder="Text" />
                      </Input.TextBox>
                    </Input>
                  </Field>
                </div>
                <div data-control="select">
                  <Field
                    name={`${variant}-select`}
                    size={size}
                    variant={variant}
                    items={items}>
                    <Field.Label>Select</Field.Label>
                    <Select placeholder="Choose fruit" />
                  </Field>
                </div>
                <div data-control="date-picker">
                  <Field name={`${variant}-date`} size={size} variant={variant}>
                    <Field.Label>Date</Field.Label>
                    <DatePicker />
                  </Field>
                </div>
                <div data-control="time-picker">
                  <Field name="time" size={size} variant={variant}>
                    <Field.Label>Time</Field.Label>
                    <TimePicker size={size} variant={variant} />
                  </Field>
                </div>
                <div data-control="multi-input">
                  <Field
                    name={`${variant}-multi`}
                    size={size}
                    variant={variant}>
                    <Field.Label>Multi</Field.Label>
                    <MultiInput
                      placeholder="Add"
                      size={size}
                      variant={variant}
                    />
                  </Field>
                </div>
                <div data-control="otp-input">
                  <Field name={`${variant}-code`} size={size} variant={variant}>
                    <Field.Label>Code</Field.Label>
                    <OtpInput length={4} />
                  </Field>
                </div>
                <div data-control="password-input">
                  <Field
                    name={`${variant}-password`}
                    size={size}
                    variant={variant}>
                    <Field.Label>Password</Field.Label>
                    <PasswordInput>
                      <PasswordInput.TextBox>
                        <PasswordInput.TextBox.Value />
                      </PasswordInput.TextBox>
                      <PasswordInput.Trigger />
                    </PasswordInput>
                  </Field>
                </div>
                <div data-control="phone-number-input">
                  <Field
                    name={`${variant}-phone`}
                    size={size}
                    variant={variant}>
                    <Field.Label>Phone</Field.Label>
                    <PhoneNumberInput>
                      <PhoneNumberInput.TextBox>
                        <PhoneNumberInput.TextBox.Value placeholder="Phone" />
                      </PhoneNumberInput.TextBox>
                    </PhoneNumberInput>
                  </Field>
                </div>
              </div>
            ))}
          </Form>
        </div>
      ))}
    </View>
  );
}

export const MatchesButtonHeight: StoryObj<typeof ButtonHeightComparison> = {
  render: () => <ButtonHeightComparison />,
  play: async ({ canvasElement }) => {
    const height = (element: Element | null | undefined) =>
      element?.getBoundingClientRect().height;
    // The text box: the first box drawing a border or fill (a field's label
    // and details draw neither), skipping absolute overlays.
    const textBox = (control: Element) =>
      [...control.querySelectorAll("*")].find(element => {
        const style = (globalThis as any).getComputedStyle(element);

        return (
          style.position !== "absolute" &&
          style.display !== "contents" &&
          (Number.parseFloat(style.borderTopWidth) > 0 ||
            Number.parseFloat(style.borderBottomWidth) > 0 ||
            style.backgroundColor !== "rgba(0, 0, 0, 0)")
        );
      });

    await waitFor(async () => {
      for (const size of sizes) {
        const section = canvasElement.querySelector(
          `[data-form-size="${size}"]`
        ) as HTMLElement;
        const expected = { xs: 24, sm: 32, md: 42, lg: 52 }[size];

        // Every button variant is as tall as its size.
        for (const wrapper of section.querySelectorAll("[data-button]")) {
          const button = (wrapper as HTMLElement).dataset.button;
          await expect({
            button,
            height: height(wrapper.querySelector("button"))
          }).toEqual({ button, height: expected });
        }

        // The floating label fits inside the text box, so it stays as tall
        // as a button.
        for (const control of section.querySelectorAll("[data-control]")) {
          const field = `${(control.closest("[data-field-variant]") as HTMLElement).dataset.fieldVariant} ${(control as HTMLElement).dataset.control}`;
          await expect({ field, height: height(textBox(control)) }).toEqual({
            field,
            height: expected
          });
        }
      }
    });
  }
};

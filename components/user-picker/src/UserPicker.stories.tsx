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

import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type { UserPickerProps, UserPickerUser } from "./UserPicker";
import { UserPicker } from "./UserPicker";

const USERS: UserPickerUser[] = [
  {
    name: "Ada Lovelace",
    email: "ada@example.com",
    details: { description: "Analytical Engine team" }
  },
  { name: "Grace Hopper", email: "grace@example.com" },
  { name: "Alan Turing", email: "alan@example.com" },
  { name: "Katherine Johnson", email: "katherine@example.com" }
];

const meta: Meta<UserPickerProps & { required?: boolean }> = {
  title: "Form/UserPicker",
  component: UserPicker,
  tags: ["autodocs"],
  args: {
    placeholder: "recipient@example.com",
    users: USERS,
    defaultValue: ["Ada Lovelace <ada@example.com>"]
  },
  render: ({ defaultValue = [], required, size, ...props }) => (
    <View width={420} maxWidth="100%">
      <Form name="user-picker" initialValues={{ to: defaultValue }}>
        <Field name="to" size={size} required={required}>
          <Field.Label>To</Field.Label>
          <UserPicker {...props} />
        </Field>
      </Form>
    </View>
  )
};

export default meta;

type Story = StoryObj<typeof meta>;

export const Base: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const document = within(canvasElement.ownerDocument.body);
    const input = canvas.getByRole("combobox");

    // Matches by name, and leaves out people already added.
    await userEvent.type(input, "a");
    // The menu animates in.
    await waitFor(
      async () =>
        expect(
          document.getByRole("option", { name: /Grace Hopper/ })
        ).toBeVisible(),
      { timeout: 5000 }
    );
    await expect(
      document.queryByRole("option", { name: /Ada Lovelace/ })
    ).toBeNull();

    await userEvent.clear(input);
    await userEvent.type(input, "hopper");
    await userEvent.click(
      await document.findByRole("option", { name: /Grace Hopper/ })
    );
    await waitFor(async () =>
      expect(canvas.getByText("grace@example.com")).toBeInTheDocument()
    );
  }
};

export const Required: Story = {
  args: { required: true, defaultValue: [] }
};

export const Small: Story = {
  args: { size: "sm" }
};

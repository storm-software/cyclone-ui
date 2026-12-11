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

import { Avatar } from "@cyclone-ui/avatar";
import { ContextMenu } from "@cyclone-ui/context-menu";
import type { FieldLabelVariant, FieldProps } from "@cyclone-ui/field";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import { highlightMatches } from "@cyclone-ui/search-input";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Text, View } from "@tamagui/core";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type { MultiInputProps } from "./MultiInput";
import { MultiInput } from "./MultiInput";

const FRUITS = [
  "Apple",
  "Apricot",
  "Blackberry",
  "Blueberry",
  "Coconut",
  "Grape",
  "Guava",
  "Lemon",
  "Lime",
  "Mango",
  "Melon",
  "Orange",
  "Papaya",
  "Peach",
  "Pear",
  "Pineapple",
  "Raspberry",
  "Strawberry"
];

type MultiInputStoryArgs = Omit<MultiInputProps, "name"> &
  Omit<FieldProps<string[]>, "children" | "name"> & {
    labelVariant?: FieldLabelVariant;
    description?: string;
  };

const meta: Meta<MultiInputStoryArgs> = {
  title: "Form/MultiInput",
  component: MultiInput,
  tags: ["autodocs"],
  args: {
    placeholder: "Add a fruit",
    suggestions: FRUITS,
    testID: "multi-input"
  },
  render: (
    {
      defaultValue = [],
      description = "Choose a suggestion or type your own and press Enter",
      disabled,
      labelVariant,
      required,
      size,
      theme,
      showErrorsBeforeSubmit,
      validate,
      variant,
      ...control
    }: any,
    { id }: { id: string }
  ) => (
    <Form
      name={`formName-${id}`}
      initialValues={{ multiInputName: defaultValue }}>
      <View width="100%" maxWidth={360}>
        <Field
          name="multiInputName"
          disabled={disabled}
          required={required}
          size={size}
          theme={theme}
          showErrorsBeforeSubmit={showErrorsBeforeSubmit}
          validate={validate}
          variant={variant}>
          <Field.Label variant={labelVariant}>Fruits</Field.Label>
          <MultiInput
            {...control}
            disabled={disabled}
            size={size}
            variant={variant}
          />
          <Field.Details>{description}</Field.Details>
        </Field>
      </View>
    </Form>
  )
} satisfies Meta<MultiInputStoryArgs>;

export default meta;

type Story = StoryObj<MultiInputStoryArgs>;

export const Base: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const document = within(canvasElement.ownerDocument.body);
    const input = canvas.getByRole("combobox");

    // Typing narrows the suggestions; a click adds one.
    await userEvent.type(input, "ap");
    await expect(input).toHaveAttribute("aria-expanded", "true");
    await waitFor(async () =>
      expect(document.getByRole("option", { name: "Apricot" })).toBeVisible()
    );
    await expect(
      document.queryByRole("option", { name: "Blueberry" })
    ).not.toBeInTheDocument();
    await userEvent.click(document.getByRole("option", { name: "Apricot" }));
    await expect(canvas.getByText("Apricot")).toBeInTheDocument();
    await expect(input).toHaveValue("");
    await expect(input).toHaveFocus();
    await waitFor(async () =>
      expect(document.queryByRole("listbox")).not.toBeInTheDocument()
    );

    // "bl" matches Blackberry then Blueberry.
    await userEvent.type(input, "bl");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    await expect(canvas.getByText("Blueberry")).toBeInTheDocument();
    await expect(input).toHaveValue("");

    // Enter with nothing highlighted adds the typed text as is.
    await userEvent.type(input, "Dragon fruit{Enter}");
    await expect(canvas.getByText("Dragon fruit")).toBeInTheDocument();

    // ArrowDown in the empty text box lists the suggestions not added yet.
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(async () =>
      expect(document.getByRole("option", { name: "Apple" })).toBeVisible()
    );
    await expect(
      document.queryByRole("option", { name: "Apricot" })
    ).not.toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await expect(input).toHaveAttribute("aria-expanded", "false");
  }
};

export const DefaultValue: Story = {
  args: {
    defaultValue: ["Apple", "Mango", "Pear"]
  }
};

export const Required: Story = {
  args: {
    required: true
  }
};

export const Disabled: Story = {
  args: {
    defaultValue: ["Apple", "Mango"],
    disabled: true
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.queryByRole("button", { name: /^Remove / })).toBeNull();
    await expect(canvas.getByRole("combobox")).toBeDisabled();
  }
};

export const OnlySuggestionsAllowed: Story = {
  args: {
    allowAllValues: false,
    description: "Only fruits from the list can be added"
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("combobox");

    await userEvent.type(input, "Dragon fruit{Enter}");
    await expect(canvas.queryByText("Dragon fruit")).not.toBeInTheDocument();

    await userEvent.type(input, "mango{Enter}");
    await expect(canvas.getByText("Mango")).toBeInTheDocument();
  }
};

export const Floating: Story = {
  args: {
    labelVariant: "floating",
    defaultValue: ["Apple", "Mango"]
  }
};

export const Above: Story = {
  args: {
    labelVariant: "above"
  }
};

export const Underlined: Story = {
  args: {
    variant: "underlined",
    labelVariant: "floating"
  }
};

export const Error: Story = {
  args: {
    showErrorsBeforeSubmit: true,
    defaultValue: ["Apple"],
    validate: {
      onChange: [
        (values: string[] | null) =>
          (values?.length ?? 0) > 2
            ? [{ message: "Choose at most 2 fruits", type: "danger" }]
            : []
      ]
    }
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByRole("combobox"), "Kiwi{Enter}");
    await userEvent.type(canvas.getByRole("combobox"), "Lime{Enter}");
    await canvas.findByText("Choose at most 2 fruits");
  }
};

const ControlledExample = () => {
  const [values, setValues] = useState(["Apple"]);

  return (
    <View width="100%" maxWidth={360} gap="xl">
      <MultiInput
        name="controlled-values"
        placeholder="Add a fruit"
        suggestions={FRUITS}
        value={values}
        onChange={setValues}
      />
      <Text color="ink" fontFamily="body">
        {`Value: ${JSON.stringify(values)}`}
      </Text>
    </View>
  );
};

export const Controlled: Story = {
  render: () => <ControlledExample />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const document = within(canvasElement.ownerDocument.body);

    await userEvent.type(canvas.getByRole("combobox"), "man");
    await userEvent.click(
      await document.findByRole("option", { name: "Mango" })
    );
    await expect(canvas.getByText('Value: ["Apple","Mango"]')).toBeTruthy();
  }
};

interface Contact {
  name: string;
  email: string;
}

const CONTACTS: Contact[] = [
  { name: "Ada Lovelace", email: "ada@example.com" },
  { name: "Alan Turing", email: "alan@example.com" },
  { name: "Grace Hopper", email: "grace@example.com" },
  { name: "Katherine Johnson", email: "katherine@example.com" },
  { name: "Margaret Hamilton", email: "margaret@example.com" },
  { name: "Radia Perlman", email: "radia@example.com" }
];

// The values are addresses: a contact's name and avatar are looked up from
// its address, wherever it came from (a suggestion, or typed in full).
const findContact = (address: string) =>
  CONTACTS.find(contact => contact.email === address.toLocaleLowerCase());

const contactProps = {
  placeholder: "recipient@example.com",
  suggestions: CONTACTS.map(contact => contact.email),
  // Typing part of a name finds the address too.
  filterSuggestions: (address: string, query: string) =>
    `${findContact(address)?.name ?? ""} ${address}`
      .toLocaleLowerCase()
      .includes(query),
  renderSuggestion: (address: string, query: string) => {
    const contact = findContact(address);

    return (
      <>
        <Avatar
          size="sm"
          name={contact?.name}
          aria-hidden={true}
          marginLeft="lg"
          marginRight="xl"
        />
        <View flex={1} minWidth={0}>
          <ContextMenu.Item.Text fontWeight="semibold" paddingBottom={0}>
            {highlightMatches(contact?.name ?? address, query)}
          </ContextMenu.Item.Text>
          <ContextMenu.Item.Text paddingTop={0}>
            {highlightMatches(address, query)}
          </ContextMenu.Item.Text>
        </View>
      </>
    );
  },
  // An address that matches a contact shows its avatar in the pill.
  renderTagStart: (address: string) => {
    const contact = findContact(address);

    return contact ? <Avatar size="xs" name={contact.name} /> : null;
  }
} satisfies Partial<MultiInputProps>;

const NO_RECIPIENTS: string[] = [];

const ContactsExample = ({
  defaultValue = NO_RECIPIENTS
}: {
  defaultValue?: string[];
}) => (
  <Form name="compose" initialValues={{ to: defaultValue }}>
    <View width="100%" maxWidth={480}>
      <Field name="to" required={true}>
        <Field.Label>To</Field.Label>
        <MultiInput {...contactProps} />
      </Field>
    </View>
  </Form>
);

/** The To field of an email: contacts suggested with their avatars. */
export const Contacts: Story = {
  render: () => <ContactsExample />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const document = within(canvasElement.ownerDocument.body);
    const input = canvas.getByRole("combobox");

    // A name finds the contact's address.
    await userEvent.type(input, "lov");
    await waitFor(async () =>
      expect(
        document.getByRole("option", { name: /Ada Lovelace/ })
      ).toBeVisible()
    );
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect(canvas.getByText("ada@example.com")).toBeInTheDocument();
    await expect(
      canvas.getByRole("img", { name: "Ada Lovelace" })
    ).toBeInTheDocument();

    // A contact's address typed in full gets its avatar too.
    await userEvent.type(input, "Grace@example.com{Enter}");
    await expect(
      canvas.getByRole("img", { name: "Grace Hopper" })
    ).toBeInTheDocument();

    // Any other address is a plain pill.
    await userEvent.type(input, "someone@elsewhere.org{Enter}");
    await expect(canvas.getByText("someone@elsewhere.org")).toBeInTheDocument();
    await expect(canvas.getAllByRole("img")).toHaveLength(2);
  }
};

/** The frame grows a row at a time as recipients are added. */
export const ContactsWrapping: Story = {
  render: () => (
    <ContactsExample
      defaultValue={[
        ...CONTACTS.map(contact => contact.email),
        "someone@elsewhere.org"
      ]}
    />
  )
};

export const ExtraSmallSize: Story = {
  args: { size: "xs", defaultValue: ["Apple", "Mango"] }
};

export const SmallSize: Story = {
  args: { size: "sm", defaultValue: ["Apple", "Mango"] }
};

export const MediumSize: Story = {
  args: { size: "md", defaultValue: ["Apple", "Mango"] }
};

export const LargeSize: Story = {
  args: { size: "lg", defaultValue: ["Apple", "Mango"] }
};

export const LargeTags: Story = {
  args: { tagSize: "lg", defaultValue: ["Apple", "Mango"] }
};

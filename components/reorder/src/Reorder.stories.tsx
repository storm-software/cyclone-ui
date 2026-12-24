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

import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { ContextMenu } from "@cyclone-ui/context-menu";
import { DropdownButton } from "@cyclone-ui/dropdown-button";
import type { FieldProps } from "@cyclone-ui/field";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import { Switch } from "@cyclone-ui/switch";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import type { ReactNode } from "react";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Reorder } from "./Reorder";

// Story args configure the wrapping `Field`, apart from `removable` and
// `description` (rendered as its `Field.Details`).
type ReorderStoryArgs = Omit<FieldProps<string[]>, "children" | "name"> & {
  removable?: boolean;
  description?: string;
};

const columns = [
  "Name",
  "Status",
  "User Roles",
  "Email",
  "Phone",
  "Last Sign In"
];

const renderList =
  (render?: () => ReactNode) =>
  (
    { defaultValue, removable, description, ...props }: any,
    { id }: { id: string }
  ) => (
    <Form name={`formName-${id}`} initialValues={{ columns: defaultValue }}>
      <Field name="columns" {...props}>
        <Field.Label>Displayed columns</Field.Label>
        <Reorder size={props.size} removable={removable} width="400px" maxWidth="100%">
          {render?.() ??
            columns.map(column => (
              <Reorder.Item key={column} value={column}>
                {column}
              </Reorder.Item>
            ))}
        </Reorder>
        {description && <Field.Details>{description}</Field.Details>}
      </Field>
    </Form>
  );

const meta: Meta<ReorderStoryArgs> = {
  title: "Form/Reorder",
  component: Reorder,
  tags: ["autodocs"],
  render: renderList()
} satisfies Meta<ReorderStoryArgs>;

export default meta;

type Story = StoryObj<ReorderStoryArgs>;

/** The items' text, in the order shown. */
const getOrder = (canvasElement: HTMLElement) =>
  within(canvasElement)
    .getAllByRole("listitem")
    .map(item => item.textContent);

/** The values the form would submit, in order. */
const getSubmitted = (canvasElement: HTMLElement) =>
  Array.from(
    canvasElement.querySelectorAll<HTMLInputElement>(
      'input[type="hidden"][name="columns"]'
    ),
    input => input.value
  );

export const Base: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("list", { name: "Displayed columns" })
    ).toBeInTheDocument();
    // Without the `removable` prop, no item has a remove button.
    await expect(
      canvas.queryByRole("button", { name: "Remove Name" })
    ).not.toBeInTheDocument();

    // The arrow keys move the focused handle's item, and focus stays on it.
    canvas.getByRole("button", { name: "Move Status" }).focus();
    await userEvent.keyboard("{ArrowUp}");
    await waitFor(() =>
      expect(getOrder(canvasElement)).toEqual([
        "Status",
        "Name",
        "User Roles",
        "Email",
        "Phone",
        "Last Sign In"
      ])
    );
    await expect(
      canvas.getByRole("button", { name: "Move Status" })
    ).toHaveFocus();
    await expect(
      canvas.getByText("Status moved to position 1 of 6.")
    ).toBeInTheDocument();

    // Past the top there is nowhere to go.
    await userEvent.keyboard("{ArrowUp}");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await waitFor(() =>
      expect(getSubmitted(canvasElement)).toEqual([
        "Name",
        "User Roles",
        "Status",
        "Email",
        "Phone",
        "Last Sign In"
      ])
    );
  }
};

export const Removable: Story = {
  args: { removable: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const remove = canvas.getByRole("button", { name: "Remove Email" });

    // Hidden until its item is hovered or the button is focused.
    await expect(getComputedStyle(remove.parentElement!).opacity).toBe("0");

    await userEvent.click(remove);
    await waitFor(() =>
      expect(getSubmitted(canvasElement)).toEqual([
        "Name",
        "Status",
        "User Roles",
        "Phone",
        "Last Sign In"
      ])
    );
    // Focus moves to the next item's handle.
    await expect(
      canvas.getByRole("button", { name: "Move Phone" })
    ).toHaveFocus();
    await expect(canvas.getByText("Email removed.")).toBeInTheDocument();
  }
};

/** Dispatches a native drag event, as a browser does during a drag. */
const drag = (
  type: string,
  target: Element,
  dataTransfer: DataTransfer,
  clientY: number
) =>
  target.dispatchEvent(
    new DragEvent(type, {
      bubbles: true,
      cancelable: true,
      dataTransfer,
      clientX: target.getBoundingClientRect().left + 8,
      clientY
    })
  );

export const Dragging: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const handle = canvas.getByRole("button", { name: "Move Name" });
    const dataTransfer = new DataTransfer();
    drag("dragstart", handle, dataTransfer, handle.getBoundingClientRect().top);

    // Over the lower half of Email: it lands after it.
    const email = canvas.getAllByRole("listitem")[3]!;
    const { top, height } = email.getBoundingClientRect();
    await waitFor(async () => {
      drag("dragover", email, dataTransfer, top + height * 0.75);
      // The item's content hides, leaving its dashed placeholder.
      await expect(
        getComputedStyle(canvas.getAllByRole("listitem")[0]!.firstElementChild!)
          .opacity
      ).toBe("0");
    });

    drag("drop", email, dataTransfer, top + height * 0.75);
    drag("dragend", handle, dataTransfer, top + height * 0.75);
    await waitFor(() =>
      expect(getOrder(canvasElement)).toEqual([
        "Status",
        "User Roles",
        "Email",
        "Name",
        "Phone",
        "Last Sign In"
      ])
    );
  }
};

export const Mobile: Story = {
  args: { removable: true },
  globals: { viewport: { value: "mobile2" } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Up and down buttons take the drag handle's place.
    await expect(
      canvas.queryByRole("button", { name: "Move Status" })
    ).not.toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "Move Name up" })
    ).toBeDisabled();
    await expect(
      canvas.getByRole("button", { name: "Move Last Sign In down" })
    ).toBeDisabled();

    await userEvent.click(
      canvas.getByRole("button", { name: "Move Status up" })
    );
    await waitFor(() =>
      expect(getSubmitted(canvasElement)).toEqual([
        "Status",
        "Name",
        "User Roles",
        "Email",
        "Phone",
        "Last Sign In"
      ])
    );
    // At the top its up button turns off, so focus moves to the down button.
    await expect(
      canvas.getByRole("button", { name: "Move Status down" })
    ).toHaveFocus();
    await expect(
      canvas.getByText("Status moved to position 1 of 6.")
    ).toBeInTheDocument();

    await userEvent.click(
      canvas.getByRole("button", { name: "Move Status down" })
    );
    await waitFor(() => expect(getOrder(canvasElement)).toEqual(columns));
    await expect(
      canvas.getByRole("button", { name: "Move Status down" })
    ).toHaveFocus();

    // Removing the first item focuses the new first item's down button.
    await userEvent.click(canvas.getByRole("button", { name: "Remove Name" }));
    await waitFor(() =>
      expect(
        canvas.getByRole("button", { name: "Move Status down" })
      ).toHaveFocus()
    );
  }
};

export const DefaultValue: Story = {
  args: {
    // Phone and Email are left out, so they are not shown.
    defaultValue: ["Last Sign In", "Name", "Status", "User Roles"]
  },
  play: async ({ canvasElement }) => {
    const order = ["Last Sign In", "Name", "Status", "User Roles"];
    await expect(getOrder(canvasElement)).toEqual(order);
    await expect(getSubmitted(canvasElement)).toEqual(order);
  }
};

const filters = [
  "Github Notifications Filter",
  "NPM Notification Filter",
  "Mail Lists",
  "Daily Dev",
  "Subscriptions",
  "LinkedIn Notifications",
  "Sentry"
];

// Any content: a switch, a label and a split button.
const Filter = ({ name }: { name: string }) => {
  const [enabled, setEnabled] = useState(true);

  return (
    <View flexDirection="row" alignItems="center" gap="2xl">
      <Switch
        size="sm"
        aria-label={`Enable ${name}`}
        checked={enabled}
        onCheckedChange={setEnabled}
      />
      <BodyText flex={1} minWidth={0} color="emphasis" numberOfLines={1}>
        {name}
      </BodyText>
      <DropdownButton
        size="xs"
        variant="outlined"
        menuLabel={`More options for ${name}`}
        items={
          <>
            <ContextMenu.Item value="duplicate">
              <ContextMenu.Item.Text>Duplicate</ContextMenu.Item.Text>
            </ContextMenu.Item>
            <ContextMenu.Item value="delete">
              <ContextMenu.Item.Text>Delete</ContextMenu.Item.Text>
            </ContextMenu.Item>
          </>
        }>
        <Button.Text>Edit</Button.Text>
      </DropdownButton>
    </View>
  );
};

export const RichContent: Story = {
  render: (_args, { id }) => (
    <Form name={`formName-${id}`} initialValues={{ filters: null }}>
      <Field name="filters">
        <Field.Label>Mail filters</Field.Label>
        <Reorder width="560px" maxWidth="100%">
          {filters.map(name => (
            <Reorder.Item key={name} value={name} label={name}>
              <Filter name={name} />
            </Reorder.Item>
          ))}
        </Reorder>
      </Field>
    </Form>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // A switch in an item is its own control, not the list's field.
    const toggle = canvas.getByRole("switch", { name: "Enable Daily Dev" });
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    await expect(
      canvas.getAllByRole("listitem").map(item => item.textContent)
    ).toHaveLength(filters.length);
  }
};

export const FieldItems: Story = {
  render: (_args, { id }) => (
    <Form name={`formName-${id}`} initialValues={{ columns: null }}>
      <Field
        name="columns"
        items={columns.map(column => ({ name: column, value: column }))}>
        <Field.Label>Displayed columns</Field.Label>
        {/* Without children, the field's items are shown. */}
        <Reorder removable={true} width="400px" maxWidth="100%" />
      </Field>
    </Form>
  ),
  play: async ({ canvasElement }) => {
    await expect(getOrder(canvasElement)).toEqual(columns);
  }
};

const fruits = [
  {
    name: "Apple",
    value: "apple",
    description: "Lorem ipsum dolor sit amet, consectetur adipiscing elit."
  },
  {
    name: "Pear",
    value: "pear",
    description: "Ut enim ad minim veniam, quis nostrud exercitation."
  },
  {
    name: "Blackberry",
    value: "blackberry",
    description: "Duis aute irure dolor in reprehenderit in voluptate."
  }
];

export const ItemDescriptions: Story = {
  render: (_args, { id }) => (
    <Form name={`formName-${id}`} initialValues={{ fruits: null }}>
      <Field name="fruits" items={fruits}>
        <Field.Label>Favorite fruits</Field.Label>
        <Field.Details>Drag them into the order you like them.</Field.Details>
        {/* Each field item's description shows under its name. */}
        <Reorder width="480px" maxWidth="100%" />
      </Field>
    </Form>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText("Ut enim ad minim veniam, quis nostrud exercitation.")
    ).toBeVisible();
  }
};

const ControlledList = () => {
  const [value, setValue] = useState(columns);

  return (
    <View gap="2xl" width="400px" maxWidth="100%">
      <Reorder
        aria-label="Columns"
        removable={true}
        value={value}
        onValueChange={setValue}>
        {columns.map(column => (
          <Reorder.Item key={column} value={column}>
            {column}
          </Reorder.Item>
        ))}
      </Reorder>
      <BodyText color="ink">Order: {value.join(", ")}</BodyText>
    </View>
  );
};

export const Controlled: Story = {
  render: () => <ControlledList />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove Status" })
    );
    await expect(
      canvas.getByText("Order: Name, User Roles, Email, Phone, Last Sign In")
    ).toBeInTheDocument();
  }
};

export const Description: Story = {
  args: {
    description: "Drag the columns into the order the table shows them in."
  }
};

export const ReadOnly: Story = {
  args: { readOnly: true, removable: true }
};

export const Disabled: Story = {
  args: { disabled: true, removable: true }
};

export const Error: Story = {
  args: {
    showErrorsBeforeSubmit: true,
    validate: {
      onChange: [
        () => [
          {
            message: "This is an example validation message",
            type: "danger" as const
          }
        ]
      ]
    }
  }
};

export const ExtraSmallSize: Story = { args: { size: "xs", removable: true } };

export const SmallSize: Story = { args: { size: "sm", removable: true } };

export const MediumSize: Story = { args: { size: "md", removable: true } };

export const LargeSize: Story = { args: { size: "lg", removable: true } };

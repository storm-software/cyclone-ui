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

import { Button } from "@cyclone-ui/button";
import { Link } from "@cyclone-ui/link";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { SuccessState } from "./SuccessState";

const meta = {
  title: "Containers/SuccessState",
  component: SuccessState,
  tags: ["autodocs"],
  args: {
    title: "Your order was submitted successfully!"
  }
} satisfies Meta<typeof SuccessState>;

export default meta;

type Story = StoryObj<typeof meta>;

/** After an order form is submitted: the new order's ID, a shipping note, and where to go next. */
export const Default: Story = {
  render: args => (
    <SuccessState {...args}>
      <SuccessState.Detail label="Order ID:">
        <Link href="#orders/1002234" size="sm">
          #1002234
        </Link>
      </SuccessState.Detail>
      <SuccessState.Description>
        Orders submitted after 4:00 PM (EST) will not ship until the next
        business day.
      </SuccessState.Description>
      <SuccessState.Actions>
        <Button size="sm">
          <Button.Text>Continue Shopping</Button.Text>
        </Button>
        <Button variant="primary" size="sm">
          <Button.Text>View Order</Button.Text>
        </Button>
      </SuccessState.Actions>
      <Link href="#orders" size="sm" variant="ink">
        Back to order history
      </Link>
    </SuccessState>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Your order was submitted successfully!"
    );
    await expect(
      canvas.getByRole("heading", {
        name: "Your order was submitted successfully!"
      })
    ).toBeVisible();
    await expect(canvas.getByText("Order ID:")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "#1002234" })).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "View Order" })
    ).toBeVisible();
  }
};

/** Only the title and the illustration, plus plain-text details. */
export const Minimal: Story = {
  args: {
    title: "Settings saved"
  },
  render: args => (
    <SuccessState {...args}>
      <SuccessState.Detail label="Saved at:">10:42 AM</SuccessState.Detail>
    </SuccessState>
  )
};

/** `illustration={null}` hides the illustration. */
export const WithoutIllustration: Story = {
  args: {
    title: "Invitation sent",
    illustration: null
  },
  render: args => (
    <SuccessState {...args}>
      <SuccessState.Description>
        We emailed an invitation to the new member.
      </SuccessState.Description>
    </SuccessState>
  )
};

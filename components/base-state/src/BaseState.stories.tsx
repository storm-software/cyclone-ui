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
import { BaseState } from "./BaseState";

const meta = {
  title: "Containers/BaseState",
  component: BaseState,
  tags: ["autodocs"],
  args: {
    title: "Your export is being prepared",
    titleRole: "status"
  }
} satisfies Meta<typeof BaseState>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Every part, with no theme or illustration. */
export const Default: Story = {
  render: args => (
    <BaseState {...args}>
      <BaseState.Detail label="Export ID:">
        <Link href="#exports/4821" size="sm">
          #4821
        </Link>
      </BaseState.Detail>
      <BaseState.Description>
        We will email you a link when the file is ready.
      </BaseState.Description>
      <BaseState.Actions>
        <Button size="sm">
          <Button.Text>Cancel Export</Button.Text>
        </Button>
        <Button variant="primary" size="sm">
          <Button.Text>View Exports</Button.Text>
        </Button>
      </BaseState.Actions>
    </BaseState>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Your export is being prepared"
    );
    await expect(
      canvas.getByRole("heading", { name: "Your export is being prepared" })
    ).toBeVisible();
    await expect(canvas.getByText("Export ID:")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "View Exports" })
    ).toBeVisible();
  }
};

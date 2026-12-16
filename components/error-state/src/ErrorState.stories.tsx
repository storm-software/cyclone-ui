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
import { View } from "@tamagui/core";
import { Component } from "react";
import type { ReactNode } from "react";
import { expect, within } from "storybook/test";
import { ErrorState } from "./ErrorState";

const meta = {
  title: "Containers/ErrorState",
  component: ErrorState,
  tags: ["autodocs"],
  args: {
    title: "Sorry, an issue occurred while loading your order history"
  }
} satisfies Meta<typeof ErrorState>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The issue, its error code, what to try, and actions. */
export const Default: Story = {
  render: args => (
    <ErrorState {...args}>
      <ErrorState.Description>
        Your account has been restricted from viewing past orders.
      </ErrorState.Description>
      <ErrorState.Detail label="Error Code:">
        <Link href="#errors/ORD-1206" size="sm">
          ORD-12064
        </Link>
      </ErrorState.Detail>
      <ErrorState.Description>
        Please try again later, or reach out to the support team.
      </ErrorState.Description>
      <ErrorState.Actions>
        <Button size="sm">
          <Button.Text>Try Again</Button.Text>
        </Button>
        <Button variant="primary" size="sm">
          <Button.Text>Submit Incident Report</Button.Text>
        </Button>
      </ErrorState.Actions>
      <Link href="#support" size="sm" variant="ink">
        Contact support
      </Link>
    </ErrorState>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "Sorry, an issue occurred while loading your order history"
    );
    await expect(canvas.getByText("Error Code:")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "ORD-1206" })).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Submit Incident Report" })
    ).toBeVisible();
  }
};

class Boundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const OrderHistory = (): ReactNode => {
  throw new Error("ORD-1206: account restricted");
};

/** The fallback of a local error boundary: the rest of the page still works. */
export const InErrorBoundary: Story = {
  render: args => (
    <View gap="4xl" width="100%">
      <Link href="#account" size="sm">
        Account settings
      </Link>
      <Boundary
        fallback={
          <ErrorState {...args} borderWidth={1}>
            <ErrorState.Description>
              Your account has been restricted from viewing past orders.
            </ErrorState.Description>
            <ErrorState.Detail label="Error Code:">ORD-1206</ErrorState.Detail>
          </ErrorState>
        }>
        <OrderHistory />
      </Boundary>
    </View>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("alert")).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "Account settings" })
    ).toBeVisible();
  }
};

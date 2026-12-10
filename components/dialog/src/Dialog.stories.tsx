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

import { ActionButtons, Button } from "@cyclone-ui/button";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { YStack } from "@tamagui/stacks";
import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";
import type { DialogProps } from "./Dialog";
import { Dialog } from "./Dialog";

const meta: Meta<typeof Dialog> = {
  title: "Containers/Dialog",
  component: Dialog,
  tags: ["autodocs"],
  render: ({ children, ...rest }: DialogProps) => (
    <Dialog {...rest}>
      <Dialog.Trigger asChild={true}>
        <Button>
          <Button.Text>Show Dialog</Button.Text>
        </Button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay key="overlay" />
        <Dialog.Container key="content">
          <YStack gap="3xl" padding="3xl">
            <Dialog.Heading>Dialog Heading</Dialog.Heading>
            <Dialog.Body>{children}</Dialog.Body>

            <ActionButtons gap="xl">
              <ActionButtons.Secondary>
                <Dialog.Close>
                  <Dialog.Close.Text>Cancel</Dialog.Close.Text>
                </Dialog.Close>
              </ActionButtons.Secondary>
              <ActionButtons.Primary>
                <Dialog.Action>
                  <Dialog.Action.Text>Action</Dialog.Action.Text>
                </Dialog.Action>
              </ActionButtons.Primary>
            </ActionButtons>
          </YStack>
        </Dialog.Container>
      </Dialog.Portal>
    </Dialog>
  )
} satisfies Meta<typeof Dialog>;

export default meta;

// Where the trigger sits: with no overlay, that is page, not panel. Fired
// directly because the open dialog makes the page ignore pointer events.
const clickOutside = (trigger: HTMLElement) => {
  const { x, y, width, height } = trigger.getBoundingClientRect();
  const target =
    document.elementFromPoint(x + width / 2, y + height / 2) ?? document.body;
  fireEvent.pointerDown(target, { button: 0, pointerType: "mouse" });
  fireEvent.pointerUp(target, { button: 0, pointerType: "mouse" });
  fireEvent.click(target);
};

// Clicking outside leaves it open; the corner X (an icon button, unlike any
// "Close" text button) closes it.
const playNoOverlay =
  (triggerName: string, title: string) =>
  async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const trigger = within(canvasElement).getByRole("button", {
      name: triggerName
    });
    await userEvent.click(trigger);
    const body = within(document.body);
    await body.findByText(title);
    // Past the enter transition.
    await new Promise(resolve => setTimeout(resolve, 600));

    clickOutside(trigger);
    await new Promise(resolve => setTimeout(resolve, 400));
    await expect(body.getByText(title)).toBeVisible();

    const close = (await body.findAllByRole("button", { name: "Close" })).find(
      button => !button.textContent?.trim()
    );
    await expect(close).toBeDefined();
    await userEvent.click(close!);
    // Unmounted, or (a bottom sheet) parked below the viewport.
    await waitFor(
      () => {
        const element = body.queryByText(title);
        expect(
          !element || element.getBoundingClientRect().top >= window.innerHeight
        ).toBe(true);
      },
      { timeout: 3000 }
    );
  };

type Story = StoryObj<typeof Dialog>;

export const Base: Story = {
  args: {
    children:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur."
  }
};

export const Brand: Story = {
  args: {
    children:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
    theme: "brand"
  }
};

export const Discovery: Story = {
  args: {
    children:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
    theme: "discovery"
  }
};

export const Error: Story = {
  args: {
    children:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
    theme: "danger"
  }
};

export const Warning: Story = {
  args: {
    children:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
    theme: "warning"
  }
};

export const Info: Story = {
  args: {
    children:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
    theme: "info"
  }
};

export const Success: Story = {
  args: {
    children:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
    theme: "success"
  }
};

export const Primary: Story = {
  args: {
    ...Base.args,
    variant: "primary"
  }
};

export const Secondary: Story = {
  args: {
    ...Base.args,
    variant: "secondary"
  }
};

export const Tertiary: Story = {
  args: {
    ...Base.args,
    variant: "tertiary"
  }
};

export const Outlined: Story = {
  args: {
    ...Base.args,
    variant: "outlined"
  }
};

export const Floating: Story = {
  args: {
    ...Base.args,
    variant: "floating"
  }
};

export const Raised: Story = {
  args: {
    ...Base.args,
    shadowStyle: "elevated"
  }
};

export const Accented: Story = {
  args: {
    ...Base.args,
    accented: true
  }
};

export const Glass: Story = {
  args: {
    ...Base.args,
    glass: true
  }
};

export const Noise: Story = {
  args: {
    ...Base.args,
    variant: "primary",
    noise: true
  }
};

export const Flat: Story = {
  args: {
    ...Base.args,
    shadowStyle: "flat"
  }
};

export const NoOverlay: Story = {
  args: {
    children:
      "Without an overlay the page stays visible, clicking outside does nothing, and the X in the corner closes the dialog.",
    overlay: false
  },
  play: playNoOverlay("Show Dialog", "Dialog Heading")
};

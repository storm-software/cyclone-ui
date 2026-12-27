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
import { Account, Cog, Search } from "@cyclone-ui/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import { expect, fn, userEvent, within } from "storybook/test";
import type { MobilePageProps } from "./MobilePage";
import { MobilePage } from "./MobilePage";

const meta: Meta<MobilePageProps> = {
  title: "Containers/MobilePage",
  component: MobilePage,
  tags: ["autodocs"],
  args: { onBack: fn() },
  // A phone's screen: the page fills its parent.
  decorators: [
    Story => (
      <View
        width="100%"
        maxWidth={390}
        height={640}
        alignSelf="center"
        overflow="hidden"
        borderWidth={1}
        borderColor="hairline">
        <Story />
      </View>
    )
  ]
};

export default meta;

type Story = StoryObj<MobilePageProps>;

const rows = Array.from({ length: 12 }, (_, index) => `Setting ${index + 1}`);

export const Default: Story = {
  render: args => (
    <MobilePage {...args}>
      <MobilePage.Header>
        <MobilePage.Icon>
          <Account variant="filled" />
        </MobilePage.Icon>
        <MobilePage.Title>Account</MobilePage.Title>
        <MobilePage.Actions>
          <Button
            aria-label="Search"
            variant="ghost"
            size="sm"
            circular={true}
            flexGrow={0}>
            <Button.Icon>
              <Search />
            </Button.Icon>
          </Button>
          <Button
            aria-label="Settings"
            variant="ghost"
            size="sm"
            circular={true}
            flexGrow={0}>
            <Button.Icon>
              <Cog />
            </Button.Icon>
          </Button>
        </MobilePage.Actions>
      </MobilePage.Header>
      <MobilePage.Content scroll={true}>
        {rows.map(row => (
          <BodyText key={row}>{row}</BodyText>
        ))}
      </MobilePage.Content>
      <MobilePage.Footer>
        <Button variant="primary">
          <Button.Text>Save</Button.Text>
        </Button>
      </MobilePage.Footer>
    </MobilePage>
  ),
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("heading", { level: 1, name: "Account" })
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Back" }));
    await expect(args.onBack).toHaveBeenCalledOnce();

    // Scrolling content is as wide as the header.
    const width = (element: unknown) =>
      (
        element as { getBoundingClientRect: () => { width: number } }
      ).getBoundingClientRect().width;
    await expect(width(canvas.getByRole("main"))).toBe(
      width(canvas.getByRole("banner"))
    );
  }
};

/** The first screen has nowhere to go back to, so it shows no Back button. */
export const WithoutBack: Story = {
  args: { onBack: undefined },
  render: args => (
    <MobilePage {...args}>
      <MobilePage.Header>
        <MobilePage.Title>Storm</MobilePage.Title>
      </MobilePage.Header>
      <MobilePage.Content scroll={true}>
        <BodyText>The home screen.</BodyText>
      </MobilePage.Content>
    </MobilePage>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.queryByRole("button", { name: "Back" })).toBeNull();
  }
};

/** A phone's status bar and home indicator: the header and footer colors cover them. */
export const SafeArea: Story = {
  args: { insets: { top: 32, bottom: 24 } },
  render: Default.render
};

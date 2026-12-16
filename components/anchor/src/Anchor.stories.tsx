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

import { HeadingText } from "@cyclone-ui/heading-text";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Anchor } from "./Anchor";

const meta = {
  title: "Triggers/Anchor",
  component: Anchor,
  tags: ["autodocs"],
  args: {
    href: "#anchor",
    children: <HeadingText>A wrapper that preserves its children</HeadingText>
  }
} satisfies Meta<typeof Anchor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Base: Story = {};

export const LinkIcon: Story = {
  args: {
    icon: "link"
  }
};

export const AnchorIcon: Story = {
  args: {
    icon: "anchor"
  }
};

export const SlideLeft: Story = {
  args: {
    direction: "left"
  }
};

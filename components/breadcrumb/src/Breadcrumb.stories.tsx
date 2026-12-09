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

import type { Meta, StoryObj } from "@storybook/react-vite";
import type { BreadcrumbProps } from "./Breadcrumb";
import { Breadcrumb } from "./Breadcrumb";

const meta: Meta<typeof Breadcrumb> = {
  title: "Triggers/Breadcrumb",
  component: Breadcrumb,
  tags: ["autodocs"],
  render: (args: BreadcrumbProps) => (
    <Breadcrumb {...args}>
      <Breadcrumb.Item href="#">Page One</Breadcrumb.Item>
      <Breadcrumb.Item href="#">Page Two</Breadcrumb.Item>
      <Breadcrumb.Item href="#">Page Three</Breadcrumb.Item>
    </Breadcrumb>
  )
} satisfies Meta<typeof Breadcrumb>;

export default meta;

type Story = StoryObj<typeof Breadcrumb>;

export const Base: Story = {
  args: {
    currentName: "Current Page"
  }
};

export const ExtraSmall: Story = {
  args: {
    currentName: "Current Page",
    size: "xs"
  }
};

export const Small: Story = {
  args: {
    currentName: "Current Page",
    size: "sm"
  }
};

export const Large: Story = {
  args: {
    currentName: "Current Page",
    size: "lg"
  }
};

export const Emphasis: Story = {
  args: {
    currentName: "Current Page",
    variant: "emphasis"
  }
};

export const Ink: Story = {
  args: {
    currentName: "Current Page",
    variant: "ink"
  }
};

export const Subtle: Story = {
  args: {
    currentName: "Current Page",
    variant: "subtle"
  }
};

export const Mixed: Story = {
  args: {
    currentName: "Current Page",
    variant: "emphasis",
    mixed: true
  }
};

export const Faded: Story = {
  args: {
    currentName: "Current Page",
    faded: true
  }
};

export const MixedInverse: Story = {
  args: {
    currentName: "Current Page",
    variant: "emphasis",
    mixed: true,
    inverse: true
  }
};

export const Themed: Story = {
  args: {
    currentName: "Current Page",
    themed: true
  }
};

export const Slash: Story = {
  args: {
    currentName: "Current Page",
    separator: "slash"
  }
};

export const Chevron: Story = {
  args: {
    currentName: "Current Page",
    separator: "chevron"
  }
};

export const DoubleChevron: Story = {
  args: {
    currentName: "Current Page",
    separator: "double"
  }
};

export const DiscoveryTheme: Story = {
  args: { currentName: "Current Page", theme: "discovery" }
};

export const ErrorTheme: Story = {
  args: { currentName: "Current Page", theme: "danger" }
};

export const WarningTheme: Story = {
  args: { currentName: "Current Page", theme: "warning" }
};

export const InfoTheme: Story = {
  args: { currentName: "Current Page", theme: "info" }
};

export const SuccessTheme: Story = {
  args: { currentName: "Current Page", theme: "success" }
};

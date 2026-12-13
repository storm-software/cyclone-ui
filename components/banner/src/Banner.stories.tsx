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
import { View } from "@tamagui/core";
import type { ComponentProps } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { Banner } from "./Banner";

// `icon` is a story-only arg consumed by the custom `render` below.
type BannerStoryArgs = ComponentProps<typeof Banner> & { icon?: boolean };

const meta: Meta<BannerStoryArgs> = {
  title: "Containers/Banner",
  component: Banner,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen"
  },
  args: {
    onDismiss: fn()
  },
  render: ({ icon, ...args }: BannerStoryArgs) => (
    <Banner {...args}>
      {icon && <Banner.Icon />}
      <Banner.Message>
        <Banner.Message.Title>Fernhill 4.0 is here.</Banner.Message.Title>
        Roadmaps now update themselves when a spec changes.
      </Banner.Message>
      <Banner.Link href="#">Read the release</Banner.Link>
      <Banner.Close />
    </Banner>
  )
} satisfies Meta<BannerStoryArgs>;

export default meta;

type Story = StoryObj<BannerStoryArgs>;

export const Base: Story = {};

export const AnimatedBorder: Story = {
  args: {
    animatedBorder: true
  }
};

export const Brand: Story = {
  args: {
    type: "brand"
  }
};

export const Danger: Story = {
  args: {
    type: "danger",
    icon: true
  }
};

export const Warning: Story = {
  args: {
    type: "warning",
    icon: true
  }
};

export const Info: Story = {
  args: {
    type: "info",
    icon: true
  }
};

export const Success: Story = {
  args: {
    type: "success",
    icon: true
  }
};

export const Discovery: Story = {
  args: {
    type: "discovery",
    icon: true
  }
};

/** `chromeColor` replaces the type's background. */
export const ChromeColor: Story = {
  args: {
    type: "brand",
    icon: true,
    chromeColor: "sunken"
  }
};

/** `chromeBackground` is drawn under the content, over `chromeColor`. */
export const ChromeBackground: Story = {
  args: {
    type: "brand",
    icon: true,
    chromeBackground: (
      <View
        flex={1}
        // Raw CSS, since Tamagui parses color words in gradients as tokens.
        style={{
          backgroundImage:
            "linear-gradient(90deg, var(--secondary), var(--secondary-hovered), var(--secondary))"
        }}
      />
    )
  }
};

/** Content too wide for one line scrolls like a ticker. */
export const Marquee: Story = {
  render: args => (
    <Banner {...args}>
      <Banner.Message>
        <Banner.Message.Title>
          This website is currently under construction.
        </Banner.Message.Title>
        Sign up for our newsletter to find out when it's done, and when the
        next release lands.
      </Banner.Message>
      <Banner.Link href="#">Sign up</Banner.Link>
      <Banner.Close />
    </Banner>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // The repeats are hidden, so there is still one link and one button.
    await expect(canvas.getAllByRole("link")).toHaveLength(1);
    await expect(canvas.getAllByRole("button")).toHaveLength(1);
  }
};

export const Dismiss: Story = {
  args: {
    type: "brand"
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("link", { name: "Read the release" })
    ).toHaveAttribute("href", "#");

    await userEvent.click(canvas.getByRole("button", { name: "Dismiss" }));
    await waitFor(async () =>
      expect(canvas.queryByText("Fernhill 4.0 is here.")).toBeNull()
    );
    await waitFor(async () => expect(args.onDismiss).toHaveBeenCalledOnce());
  }
};

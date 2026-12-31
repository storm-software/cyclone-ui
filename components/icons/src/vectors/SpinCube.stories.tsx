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
import { SpinCube } from "./SpinCube";

const meta: Meta<typeof SpinCube> = {
  title: "Vectors/SpinCube",
  component: SpinCube,
  tags: ["autodocs"],
  args: {
    size: 80,
    variant: "regular"
  },
  argTypes: {
    variant: {
      control: "select",
      options: ["regular", "bold", "filled"]
    }
  }
} satisfies Meta<typeof SpinCube>;

export default meta;

type Story = StoryObj<typeof SpinCube>;

export const Base: Story = {};

export const Bold: Story = {
  args: {
    variant: "bold"
  }
};

export const Filled: Story = {
  args: {
    variant: "filled"
  }
};

export const Still: Story = {
  args: {
    animated: false
  }
};

export const Sizes: Story = {
  render: ({ size: _size, ...args }) => (
    <View gap="4xl">
      {(["regular", "bold", "filled"] as const).map(variant => (
        <View key={variant} flexDirection="row" alignItems="center" gap="4xl">
          {[16, 28, 40, 58, 80].map(size => (
            <SpinCube key={size} {...args} variant={variant} size={size} />
          ))}
        </View>
      ))}
    </View>
  )
};

export const Themes: Story = {
  render: args => (
    <View flexDirection="row" flexWrap="wrap" gap="4xl">
      {(
        ["brand", "info", "discovery", "success", "warning", "danger"] as const
      ).map(theme => (
        <View key={theme} theme={theme}>
          <SpinCube {...args} />
        </View>
      ))}
    </View>
  )
};

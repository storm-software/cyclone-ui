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
import { expect } from "storybook/test";
import { TopographicBackground } from "./TopographicBackground";

const THEMES = [
  "base",
  "brand",
  "danger",
  "warning",
  "info",
  "discovery",
  "success"
] as const;

const meta: Meta<typeof TopographicBackground> = {
  title: "Display/TopographicBackground",
  component: TopographicBackground,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen"
  },
  args: {
    variant: "interactive"
  },
  argTypes: {
    variant: {
      control: "select",
      options: [
        "interactive",
        "dark",
        "dark-high-contrast",
        "dark-low-contrast",
        "light",
        "light-high-contrast",
        "light-low-contrast",
        "color"
      ]
    },
    contrast: {
      control: "inline-radio",
      options: ["low", "normal", "high"]
    },
    color: { control: "text" },
    theme: {
      control: "select",
      options: [undefined, ...THEMES]
    }
  },
  decorators: [
    Story => (
      <View position="relative" minHeight="100vh" alignSelf="stretch">
        <Story />
      </View>
    )
  ]
};

export default meta;
type Story = StoryObj<typeof TopographicBackground>;

/** Follows the toolbar theme. Move the pointer to paint colour in. */
export const Interactive: Story = {};

export const Dark: Story = {
  args: { variant: "dark" }
};

export const DarkHighContrast: Story = {
  args: { variant: "dark-high-contrast" }
};

export const DarkLowContrast: Story = {
  args: { variant: "dark-low-contrast" }
};

export const Light: Story = {
  args: { variant: "light" }
};

export const LightHighContrast: Story = {
  args: { variant: "light-high-contrast" }
};

export const LightLowContrast: Story = {
  args: { variant: "light-low-contrast" }
};

export const Color: Story = {
  args: { variant: "color" }
};

/** A color theme tints the map. It follows the toolbar's light or dark mode. */
export const Theme: Story = {
  args: { theme: "brand" }
};

export const ThemeHighContrast: Story = {
  args: { theme: "brand", contrast: "high" }
};

export const ThemeLowContrast: Story = {
  args: { theme: "brand", contrast: "low" }
};

/** Any color token or CSS color works. */
export const CustomColor: Story = {
  args: { color: "pink5" }
};

/** Every color theme at each contrast. `base` is the image itself. */
export const Themes: Story = {
  render: () => (
    <View flexDirection="row" flexWrap="wrap">
      {(["normal", "high", "low"] as const).flatMap(contrast =>
        THEMES.map(theme => (
          <View
            key={`${theme}-${contrast}`}
            data-testid={`${theme}-${contrast}`}
            position="relative"
            width={`${100 / THEMES.length}%`}
            height="33.33vh">
            {(["dark", "light"] as const).map((variant, index) => (
              <TopographicBackground
                key={variant}
                variant={variant}
                theme={theme}
                contrast={contrast}
                {...(index ? { top: "50%" } : { bottom: "50%" })}
              />
            ))}
          </View>
        ))
      )}
    </View>
  ),
  play: async ({ canvas }) => {
    for (const theme of THEMES) {
      const cell = canvas.getByTestId(`${theme}-high`);
      const [dark, light] = cell.querySelectorAll("img");
      await expect(dark?.src).toContain("dark-high-contrast");
      await expect(light?.src).toContain("light-high-contrast");
      // The neutral theme must leave the images exactly as they are.
      await expect(
        cell.querySelectorAll('[style*="mix-blend-mode"]')
      ).toHaveLength(theme === "base" ? 0 : 2);
    }
  }
};

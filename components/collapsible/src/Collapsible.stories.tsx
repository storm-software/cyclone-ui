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
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { Collapsible } from "./Collapsible";

const meta = {
  title: "Containers/Collapsible",
  component: Collapsible,
  tags: ["autodocs"],
  args: {
    variant: "surface",
    borderless: false,
    separated: false,
    size: "md"
  },
  render: (args: any) => (
    <Collapsible {...args}>
      <Collapsible.Header>
        <Collapsible.Header.Heading>
          Collapsible Heading
        </Collapsible.Header.Heading>
      </Collapsible.Header>

      <Collapsible.Content>
        <BodyText>
          Cold showers can help reduce inflammation, relieve pain, improve
          circulation, lower stress levels, and reduce muscle soreness and
          fatigue.
        </BodyText>
      </Collapsible.Content>
    </Collapsible>
  )
} satisfies Meta<typeof Collapsible>;

export default meta;

type Story = StoryObj<typeof meta>;

interface LayoutElement {
  getBoundingClientRect: () => { bottom: number; top: number };
}

export const Base: Story = {};

export const Open: Story = {
  args: {
    defaultValue: true
  }
};

export const DirectionDown: Story = {
  args: {
    direction: "down"
  },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const header = canvas.getByRole("button", {
      name: "Collapsible Heading"
    }) as unknown as LayoutElement;
    const content = canvas.getByText(
      /Cold showers can help reduce inflammation/
    ) as unknown as LayoutElement;

    await expect(header.getBoundingClientRect().bottom).toBeLessThan(
      content.getBoundingClientRect().top
    );
  }
};

export const DirectionUp: Story = {
  args: {
    direction: "up"
  },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const header = canvas.getByRole("button", {
      name: "Collapsible Heading"
    }) as unknown as LayoutElement;
    const content = canvas.getByText(
      /Cold showers can help reduce inflammation/
    ) as unknown as LayoutElement;

    await expect(content.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      header.getBoundingClientRect().top
    );
  }
};

export const Primary: Story = {
  args: {
    variant: "primary"
  }
};

export const Secondary: Story = {
  args: {
    variant: "secondary"
  }
};

export const Tertiary: Story = {
  args: {
    variant: "tertiary"
  }
};

export const Sunken: Story = {
  args: {
    variant: "sunken"
  }
};

export const Canvas: Story = {
  args: {
    variant: "canvas"
  }
};

export const Surface: Story = {
  args: {
    variant: "surface"
  }
};

export const Elevated: Story = {
  args: {
    variant: "elevated"
  }
};

export const Floating: Story = {
  args: {
    variant: "floating"
  }
};

export const Outlined: Story = {
  args: {
    variant: "outlined"
  }
};

export const Separated: Story = {
  args: {
    separated: true
  }
};

export const Borderless: Story = {
  args: {
    borderless: true
  }
};

export const Ghost: Story = {
  args: {
    variant: "ghost"
  }
};

export const GhostBorderless: Story = {
  args: {
    borderless: true,
    variant: "ghost"
  }
};

export const Raised: Story = {
  args: {
    shadowStyle: "raised"
  }
};

export const Accented: Story = {
  args: {
    accented: true
  }
};

export const Flat: Story = {
  args: {
    shadowStyle: "flat"
  }
};

export const ExtraSmall: Story = {
  args: {
    size: "xs"
  }
};

export const Small: Story = {
  args: {
    size: "sm"
  }
};

export const Large: Story = {
  args: {
    size: "lg"
  }
};

export const SeparatedExtraSmall: Story = {
  args: {
    separated: true,
    size: "xs"
  }
};

export const SeparatedSmall: Story = {
  args: {
    separated: true,
    size: "sm"
  }
};

export const SeparatedLarge: Story = {
  args: {
    separated: true,
    size: "lg"
  }
};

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
import { useEffect, useState } from "react";
import { expect, screen, waitFor } from "storybook/test";
import { CircularProgress } from "./CircularProgress.tailwind";

const meta = {
  title: "Display/CircularProgress/Tailwind",
  component: CircularProgress,
  tags: ["autodocs"],
  parameters: {
    layout: "centered"
  },
  render: (args: any) => {
    const [value, setValue] = useState(0);

    useEffect(() => {
      const interval = setInterval(() => {
        setValue(prev => (prev + Math.floor(Math.random() * 5)) % 100);
      }, 1000);

      return () => clearInterval(interval);
    }, []);

    return <CircularProgress value={value} {...args} />;
  }
} satisfies Meta<typeof CircularProgress>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Base: Story = {
  args: {}
};

export const Brand: Story = {
  args: {
    theme: "brand"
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

export const Medium: Story = {
  args: {
    size: "md"
  }
};

export const Large: Story = {
  args: {
    size: "lg"
  }
};

export const ExtraLarge: Story = {
  args: {
    size: "xl"
  }
};

export const Dashed: Story = {
  args: {
    variant: "dashed"
  }
};

export const DashedBrand: Story = {
  args: {
    variant: "dashed",
    theme: "brand"
  }
};

export const DashedLarge: Story = {
  args: {
    variant: "dashed",
    size: "lg"
  }
};

export const DashedCustomSegments: Story = {
  args: {
    variant: "dashed",
    segments: 12
  }
};

/** Hover over the ring, or focus it, to see the tooltip and the hovered fill. */
export const Tooltip: Story = {
  args: {
    value: 40,
    tooltip: "32 of 80 files uploaded"
  },
  play: async ({ canvas, userEvent }) => {
    const progress = canvas.getByRole("progressbar");

    await userEvent.tab();
    await expect(progress).toHaveFocus();
    await expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "32 of 80 files uploaded"
    );
    await expect(progress).not.toHaveAttribute("aria-expanded");

    await userEvent.tab();
    await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
  }
};

export const TooltipDashed: Story = {
  args: {
    value: 40,
    variant: "dashed",
    tooltip: "32 of 80 files uploaded"
  }
};

export const TooltipDataColor: Story = {
  args: {
    value: 40,
    color: "data-pink-emphasis",
    tooltip: "32 of 80 files uploaded"
  }
};

export const DataColor: Story = {
  args: {
    color: "data-pink-emphasis"
  }
};

export const Discovery: Story = {
  args: {
    theme: "discovery"
  }
};

export const Info: Story = {
  args: {
    theme: "info"
  }
};

export const Success: Story = {
  args: {
    theme: "success"
  }
};

export const Warning: Story = {
  args: {
    theme: "warning"
  }
};

export const Danger: Story = {
  args: {
    theme: "danger"
  }
};

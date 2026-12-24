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
import { XStack, YStack } from "@tamagui/stacks";
import { expect, within } from "storybook/test";
import { DesignGuideline } from "./DesignGuideline";

const meta = {
  title: "Docs/DesignGuideline",
  component: DesignGuideline,
  tags: ["autodocs"]
} satisfies Meta<typeof DesignGuideline>;

export default meta;

type Story = StoryObj<typeof meta>;

const DeploymentCard = ({ boxShadow }: { boxShadow: string }) => (
  <YStack
    gap="xl"
    padding="5xl"
    minWidth={240}
    borderWidth={1}
    borderColor="hairline"
    borderRadius="xl"
    backgroundColor="surface"
    boxShadow={boxShadow}>
    <BodyText color="emphasis" paddingVertical={0}>
      Production
    </BodyText>
    <BodyText color="subtle" paddingVertical={0}>
      docs.example.com
    </BodyText>
    <XStack alignItems="center" gap="xl" paddingTop="lg" theme="success">
      <YStack
        width={8}
        height={8}
        borderRadius={4}
        backgroundColor="primary"
      />
      <BodyText color="subtle" paddingVertical={0}>
        Deployed 2m ago
      </BodyText>
    </XStack>
  </YStack>
);

export const Base: Story = {
  args: {
    title: "Keep material shadows translucent",
    description:
      "Shadows should darken the surface beneath them, not paint over it.",
    children: [
      <DesignGuideline.Prefer
        key="prefer"
        description="Transparent shadows blend with the background.">
        <DeploymentCard boxShadow="0 8px 24px rgba(0, 0, 0, 0.35)" />
      </DesignGuideline.Prefer>,
      <DesignGuideline.Avoid
        key="avoid"
        description="Opaque shadows leave a gray halo.">
        <DeploymentCard boxShadow="0 8px 24px #3a3a3a" />
      </DesignGuideline.Avoid>
    ]
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText("Keep material shadows translucent")
    ).toBeVisible();
    await expect(
      canvas.getByText(
        "Shadows should darken the surface beneath them, not paint over it."
      )
    ).toBeVisible();
    await expect(canvas.getByText("Prefer")).toBeVisible();
    await expect(canvas.getByText("Avoid")).toBeVisible();
  }
};

const swatch = (fill: string, text: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="280"><rect width="640" height="280" fill="#111"/><rect x="200" y="100" width="240" height="80" rx="12" fill="${fill}"/><text x="320" y="148" font-family="sans-serif" font-size="20" text-anchor="middle" fill="${text}">Continue</text></svg>`
  )}`;

export const Images: Story = {
  args: {
    title: "Keep button labels legible",
    children: [
      <DesignGuideline.Prefer
        key="prefer"
        src={swatch("#e5e5e5", "#111")}
        alt="A light button with dark label text"
        description="Use a label color with at least 4.5:1 contrast."
      />,
      <DesignGuideline.Avoid
        key="avoid"
        src={swatch("#3a3a3a", "#555")}
        alt="A dark gray button with barely visible gray label text"
        description="Low-contrast labels are hard to read."
      />
    ]
  }
};

export const CustomLabels: Story = {
  args: {
    title: "Write button labels as verbs",
    children: [
      <DesignGuideline.Prefer key="prefer" label="Do" description='"Save changes"'>
        <BodyText color="emphasis">Save changes</BodyText>
      </DesignGuideline.Prefer>,
      <DesignGuideline.Avoid key="avoid" label="Don't" description='"OK"'>
        <BodyText color="emphasis">OK</BodyText>
      </DesignGuideline.Avoid>
    ]
  }
};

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
import { Anthropic, Claude, Deepseek, Openai, Wallet } from "@cyclone-ui/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import { expect, userEvent, within } from "storybook/test";
import type { AIUsageProvider } from "./AIUsageLimits";
import { AIUsageLimits } from "./AIUsageLimits";

const resetsAt = new Date(2026, 11, 1);

const providers: AIUsageProvider[] = [
  {
    name: "Anthropic",
    icon: Anthropic,
    plan: "Team plan",
    limits: [
      {
        label: "Claude Opus tokens",
        icon: Claude,
        used: 1_842_000,
        limit: 2_000_000,
        resetsAt,
        history: [
          450, 600, 525, 825, 725, 1025, 950, 1300, 1175, 1525, 1450, 1842
        ].map(value => value * 1000)
      },
      {
        label: "Claude Sonnet tokens",
        icon: Claude,
        used: 9_640_000,
        limit: 25_000_000
      },
      {
        label: "Claude Haiku tokens",
        icon: Claude,
        used: 4_310_000,
        limit: 10_000_000
      },
      {
        label: "Monthly spend",
        icon: Wallet,
        used: 412.5,
        limit: 500,
        format: { style: "currency", currency: "USD" }
      }
    ]
  },
  {
    name: "OpenAI",
    icon: Openai,
    plan: "Pay as you go",
    limits: [
      {
        label: "GPT requests",
        icon: Openai,
        used: 41_200,
        limit: 50_000,
        resetsAt,
        history: [22, 25, 31, 28, 35, 33, 38, 41.2].map(value => value * 1000)
      },
      {
        label: "GPT mini requests",
        icon: Openai,
        used: 12_480,
        limit: 10_000
      },
      { label: "Embedding tokens", icon: Openai, used: 31_000_000 }
    ]
  },
  {
    name: "DeepSeek",
    icon: Deepseek,
    plan: "Free tier",
    limits: [
      {
        label: "DeepSeek messages",
        icon: Deepseek,
        used: 96,
        limit: 250,
        resetsAt
      }
    ]
  }
];

const meta = {
  title: "AI/AIUsageLimits",
  component: AIUsageLimits,
  tags: ["autodocs"],
  args: {
    providers,
    maxWidth: 460,
    padding: "4xl"
  }
} satisfies Meta<typeof AIUsageLimits>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Base: Story = {
  args: {
    action: (
      <Button variant="ghost" size="sm" flexGrow={0}>
        <Button.Text>Details</Button.Text>
      </Button>
    ),
    footer: (
      <View
        flexDirection="row"
        alignItems="center"
        justifyContent="space-between"
        gap="2xl">
        <BodyText size="xs" color="subtle">
          Higher limits on the Scale plan.
        </BodyText>
        <Button size="sm" flexGrow={0}>
          <Button.Text>Upgrade</Button.Text>
        </Button>
      </View>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Anthropic · Team plan")).toBeVisible();
    await expect(canvas.getByText("1.8M")).toBeVisible();
    await expect(canvas.getByText("/ 2M")).toBeVisible();
    await expect(canvas.getByText("92% used")).toBeVisible();
    await expect(canvas.getByText("Resets Dec 1")).toBeVisible();
    await expect(
      canvas.getByRole("progressbar", { name: "Claude Opus tokens used" })
    ).toBeVisible();
    await expect(canvas.getByText("$412.50 / $500.00")).toBeVisible();

    // The logos are hidden from screen readers; the tabs keep their names.
    await userEvent.click(canvas.getByRole("button", { name: "OpenAI" }));
    await expect(canvas.getByText("OpenAI · Pay as you go")).toBeVisible();
    await expect(canvas.getByText("12,480 / 10,000")).toBeVisible();
    await expect(canvas.getByText("31M · Unlimited")).toBeVisible();
    await expect(
      canvas.queryByText("Claude Opus tokens")
    ).not.toBeInTheDocument();
  }
};

export const SingleProvider: Story = {
  args: {
    providers: providers.slice(0, 1)
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // No tabs for a single provider.
    await expect(
      canvas.queryByRole("group", { name: "Provider" })
    ).not.toBeInTheDocument();
    await expect(canvas.getAllByRole("progressbar")).toHaveLength(4);
  }
};

export const OverLimit: Story = {
  args: {
    providers: [
      {
        name: "OpenAI",
        icon: Openai,
        plan: "Pay as you go",
        limits: [
          {
            label: "GPT mini requests",
            icon: Openai,
            used: 12_480,
            limit: 10_000,
            resetsAt
          },
          {
            label: "GPT requests",
            icon: Openai,
            used: 46_100,
            limit: 50_000
          }
        ]
      }
    ]
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("125% used")).toBeVisible();
  }
};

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
import { Anthropic, Claude, Deepseek, OpenAI, Wallet } from "@cyclone-ui/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import { useState } from "react";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import type { AIUsageLimitsProps, AIUsageProvider } from "./AIUsageLimits";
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
    icon: OpenAI,
    plan: "Pay as you go",
    limits: [
      {
        label: "GPT requests",
        icon: OpenAI,
        used: 41_200,
        limit: 50_000,
        resetsAt,
        history: [22, 25, 31, 28, 35, 33, 38, 41.2].map(value => value * 1000)
      },
      {
        label: "GPT mini requests",
        icon: OpenAI,
        used: 12_480,
        limit: 10_000
      },
      { label: "Embedding tokens", icon: OpenAI, used: 31_000_000 }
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

// The meter's layers: the pace bar, if any, and the filled part.
const getMeter = (canvasElement: HTMLElement, label: string) => {
  const progress = within(canvasElement).getByRole("progressbar", {
    name: `${label} used`
  });
  const mark = progress.parentElement!.querySelector<HTMLElement>(
    ":scope > [aria-hidden]"
  );

  return {
    fill: getComputedStyle(progress.firstElementChild!).backgroundColor,
    track: progress.getBoundingClientRect(),
    mark: mark?.getBoundingClientRect(),
    markColor: mark && getComputedStyle(mark).backgroundColor,
    // Whether the pace bar covers the used part at the start of the meter.
    isMarkOnTop: () => {
      const { left, top, height } = progress.getBoundingClientRect();
      const layers = document.elementsFromPoint(left + 2, top + height / 2);

      return (
        layers.findIndex(layer => mark?.contains(layer)) <
        layers.findIndex(layer => progress.contains(layer))
      );
    }
  };
};

// `#d97757` and `#10a37f`, the logos' colors in `@cyclone-ui/helpers`.
const CLAUDE_COLOR = "rgb(217, 119, 87)";
const OPENAI_COLOR = "rgb(16, 163, 127)";

const HOUR = 3_600_000;

// A subscription's rolling windows, as a share of each: one under, one on and
// one over the pace of its period.
const getPaceProviders = (): AIUsageProvider[] => {
  // Half a minute ahead, so the minutes left don't tick over under the play
  // function.
  const now = Date.now() + 30_000;
  const getWindow = (
    label: string,
    used: number,
    hours: number,
    hoursLeft: number
  ) => ({
    label,
    used,
    limit: 100,
    format: { style: "unit", unit: "percent" } as const,
    startsAt: now - (hours - hoursLeft) * HOUR,
    resetsAt: now + hoursLeft * HOUR
  });

  return [
    {
      name: "Claude",
      icon: Claude,
      plan: "Max plan",
      limits: [
        getWindow("5-hour limit", 41, 5, 2),
        getWindow("7-day limit", 52, 168, 84),
        getWindow("7-day limit (Fable)", 92, 168, 26.4)
      ]
    }
  ];
};

// Dated from when the story opens, not when the file loaded.
const PaceCard = (props: AIUsageLimitsProps) => {
  const [paceProviders] = useState(getPaceProviders);

  return <AIUsageLimits {...props} providers={paceProviders} />;
};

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
    await expect(canvas.getByText("$412.50").parentElement).toHaveTextContent(
      "$412.50 / $500.00"
    );

    // The logo's brand color, the provider's for a limit without a logo, and
    // the warning theme's color from 90%.
    await expect(getMeter(canvasElement, "Claude Sonnet tokens").fill).toBe(
      CLAUDE_COLOR
    );
    await expect(getMeter(canvasElement, "Monthly spend").fill).toBe(
      CLAUDE_COLOR
    );
    await expect(getMeter(canvasElement, "Claude Opus tokens").fill).not.toBe(
      CLAUDE_COLOR
    );

    // The logos are hidden from screen readers; the tabs keep their names.
    await userEvent.click(canvas.getByRole("button", { name: "OpenAI" }));
    await expect(canvas.getByText("OpenAI · Pay as you go")).toBeVisible();
    await expect(canvas.getByText("12,480").parentElement).toHaveTextContent(
      "12,480 / 10,000"
    );
    await expect(canvas.getByText("31M").parentElement).toHaveTextContent(
      "31M · Unlimited"
    );
    await expect(getMeter(canvasElement, "GPT requests").fill).toBe(
      OPENAI_COLOR
    );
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

export const Pace: Story = {
  args: { pace: true },
  render: args => <PaceCard {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // 41% used, three of five hours in.
    await expect(canvas.getByText("Resets in 2h")).toBeVisible();
    await expect(canvas.getByText("Under pace (60% expected)")).toBeVisible();
    // 52% used, halfway through seven days.
    await expect(canvas.getByText("Resets in 3d 12h")).toBeVisible();
    await expect(canvas.getByText("On pace (50% expected)")).toBeVisible();
    await expect(canvas.getByText("Resets in 1d 2h 24m")).toBeVisible();
    await expect(canvas.getByText("Over pace (84% expected)")).toBeVisible();

    // Under pace: a bar from the start of the meter to the expected share.
    const under = getMeter(canvasElement, "5-hour limit");
    await expect(under.markColor).toBe(CLAUDE_COLOR);
    await expect(under.mark!.left).toBeCloseTo(under.track.left, 0);
    await expect(under.mark!.width / under.track.width).toBeCloseTo(0.6, 1);
    await expect(under.isMarkOnTop()).toBe(false);

    // Past the expected share: the same bar, over the used part.
    const over = getMeter(canvasElement, "7-day limit (Fable)");
    await expect(over.markColor).toBe(CLAUDE_COLOR);
    await expect(over.mark!.left).toBeCloseTo(over.track.left, 0);
    await expect(over.mark!.width / over.track.width).toBeCloseTo(0.84, 1);
    await expect(over.isMarkOnTop()).toBe(true);

    // The used part and the pace bar each have a tooltip, which dims the other.
    const [paceCover, usedCover] = [
      ...canvas
        .getByRole("progressbar", { name: "5-hour limit used" })
        .parentElement!.querySelectorAll<HTMLElement>(":scope > [aria-hidden]")
    ].map(bar => bar.firstElementChild);
    const getCovers = () =>
      [paceCover, usedCover].map(cover =>
        Number(getComputedStyle(cover!).opacity).toFixed(2)
      );
    await expect(getCovers()).toEqual(["0.40", "0.00"]);
    const user = userEvent.setup();
    const usage = canvas.getByRole("img", { name: "5-hour limit usage" });
    const pace = canvas.getByRole("img", { name: "5-hour limit pace" });
    // Each tooltip points at its section, not at the whole meter. Its arrow
    // does: the bubble can shift to stay on the screen.
    const expectAnchored = async (text: string, section: Element) => {
      const tooltip = (await screen.findByText(text)).closest(
        "[role=tooltip]"
      )!;
      await waitFor(() => {
        const arrow = tooltip
          .querySelector(".is_Tooltip")!
          .getBoundingClientRect();
        const anchor = section.getBoundingClientRect();
        // Within a pixel or two: positions are rounded.
        void expect(
          Math.abs(
            arrow.left + arrow.width / 2 - anchor.left - anchor.width / 2
          )
        ).toBeLessThan(3);
      });
    };
    await user.hover(usage);
    await expectAnchored("41% of 100% used, 59% left", usage);
    await waitFor(() => expect(getCovers()).toEqual(["0.70", "0.00"]));
    // Opening the pace bar's closes the used part's.
    await user.hover(pace);
    await expectAnchored("60% expected by now, 19% under pace", pace);
    await waitFor(() =>
      expect(
        screen.queryByText("41% of 100% used, 59% left")
      ).not.toBeInTheDocument()
    );
    await waitFor(() => expect(getCovers()).toEqual(["0.15", "0.45"]));
    await user.unhover(pace);
    await waitFor(() =>
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
    );
    await waitFor(() => expect(getCovers()).toEqual(["0.40", "0.00"]));
  }
};

// Dated from when the story opens, half a minute back so the minutes don't tick
// over under the play function.
const LastSeenCard = (props: AIUsageLimitsProps) => {
  const [seenProviders] = useState(() => {
    const now = Date.now() - 30_000;
    const ages = [3 * HOUR + 50 * 60_000, 25 * HOUR, 0];

    return providers.map((provider, index) => ({
      ...provider,
      lastSeenAt: now - ages[index]!
    }));
  });

  return <AIUsageLimits {...props} providers={seenProviders} />;
};

export const LastSeen: Story = {
  render: args => <LastSeenCard {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Seen 3 hours 50 minutes ago")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "OpenAI" }));
    await expect(canvas.getByText("Seen 1 day 1 hour ago")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "DeepSeek" }));
    await expect(canvas.getByText("Seen just now")).toBeVisible();
  }
};

export const OverLimit: Story = {
  args: {
    providers: [
      {
        name: "OpenAI",
        icon: OpenAI,
        plan: "Pay as you go",
        limits: [
          {
            label: "GPT mini requests",
            icon: OpenAI,
            used: 12_480,
            limit: 10_000,
            resetsAt
          },
          {
            label: "GPT requests",
            icon: OpenAI,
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

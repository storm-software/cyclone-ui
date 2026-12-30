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
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type { CacheStatusProps } from "./CacheStatus";
import { CacheStatus } from "./CacheStatus";
import { Context } from "./Context";

// A time from now, which each render of a story sets once.
const Status = ({
  minutes,
  ...props
}: CacheStatusProps & { minutes?: number }) => {
  const [expiresAt] = useState(() =>
    minutes === undefined ? undefined : Date.now() + minutes * 60_000
  );

  return (
    <View flexDirection="row" alignItems="center">
      <CacheStatus expiresAt={expiresAt} {...props} />
      <Context usedTokens={117_000} maxTokens={300_000} />
    </View>
  );
};

const meta: Meta<typeof Status> = {
  title: "AI/Cache Status",
  component: CacheStatus as typeof Status,
  tags: ["autodocs"],
  args: {
    minutes: 50,
    cost: 3.18,
    rewarmCost: 0.47,
    onKeepWarm: fn(),
    onCompact: fn(),
    onHandoff: fn()
  },
  render: args => <Status {...args} />,
  decorators: [
    Story => (
      // Room for the open menu and the tooltip.
      <View padding="xl" minHeight={260} justifyContent="flex-end">
        <Story />
      </View>
    )
  ]
};

export default meta;
type Story = StoryObj<typeof Status>;

/** After a turn: the time left, and a menu with the costs and actions. */
export const Base: Story = {
  play: async ({ args, canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    const trigger = within(canvasElement).getByRole("button", {
      name: "Cache warm, 50m left"
    });

    await userEvent.click(trigger);
    await waitFor(() => expect(body.getByText("Current cost")).toBeVisible());
    await expect(body.getByText("Current cost").nextSibling).toHaveTextContent(
      "$3.18"
    );
    await expect(
      body.getByText("Next message once cold").nextSibling
    ).toHaveTextContent("$0.47");
    for (const [name, handler] of [
      ["Keep warm", args.onKeepWarm],
      ["Compact", args.onCompact],
      ["Handoff", args.onHandoff]
    ] as const) {
      await userEvent.click(await body.findByRole("button", { name }));
      await expect(handler).toHaveBeenCalledOnce();
      await waitFor(() => expect(body.queryByText("Current cost")).toBeNull());
      if (name !== "Handoff") await userEvent.click(trigger);
    }
  }
};

/** The menu, open. */
export const Open: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: /^Cache warm/ })
    );
  }
};

/** A turn in progress keeps the cache warm, even past its time. */
export const Processing: Story = {
  args: { minutes: -5, processing: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Cache warm")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: /^Cache/ })).toBeNull();
  }
};

/** Under 10 minutes. */
export const Expiring: Story = {
  args: { minutes: 9 },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: "Cache warm, 9m left" })
    ).toBeVisible();
  }
};

/** Hovering says what a new message costs. */
export const Cold: Story = {
  args: { minutes: 0, rewarmCost: 2.25 },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    const trigger = within(canvasElement).getByRole("button", {
      name: /^Cache cold/
    });

    await userEvent.hover(trigger);
    await waitFor(
      () =>
        expect(
          body.getByText(
            "The cache is cold: a new message costs about $2.25"
          )
        ).toBeVisible(),
      { timeout: 3000 }
    );
    await userEvent.click(trigger);
    await expect(body.queryByText("Keep warm")).toBeNull();
  }
};

/** An open menu stays open into the warning, and closes once it is cold. */
export const GoesCold: Story = {
  args: { minutes: 9 + 10 / 60 },
  render: ({ minutes = 0, ...args }) => {
    const [expiresAt, setExpiresAt] = useState(
      () => Date.now() + minutes * 60_000
    );

    return (
      <View flexDirection="row" gap="xl">
        <CacheStatus {...args} expiresAt={expiresAt} />
        <button type="button" onClick={() => setExpiresAt(Date.now())}>
          Expire
        </button>
      </View>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      canvas.getByRole("button", { name: "Cache warm, 10m left" })
    );
    await body.findByText("Keep warm", undefined, { timeout: 5000 });
    await canvas.findByLabelText("Cache warm, 9m left", undefined, {
      timeout: 15_000
    });
    await expect(body.getByText("Keep warm")).toBeVisible();
    canvas.getByText("Expire").click();
    await canvas.findByLabelText(/^Cache cold/);
    await waitFor(() => expect(body.queryByText("Keep warm")).toBeNull());
  }
};

/** With nothing cached yet, only the context shows. */
export const Empty: Story = {
  args: { minutes: undefined },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getAllByRole("button")).toHaveLength(1);
  }
};

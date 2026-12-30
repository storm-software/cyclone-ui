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

import { Claude, Deepseek, OpenAI } from "@cyclone-ui/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import type { AIUsageRequest } from "./AIUsageList";
import { AIUsageList } from "./AIUsageList";

const at = (time: string) => new Date(`2026-11-30T${time}`);

const requests: AIUsageRequest[] = [
  {
    id: "req_8f2187",
    date: at("14:32:08"),
    endpoint: "/v1/messages",
    model: "Claude Opus",
    modelIcon: Claude,
    inputTokens: 12_400,
    outputTokens: 1_600,
    latency: 4_210,
    cost: 0.0666
  },
  {
    id: "req_8f2186",
    date: at("14:31:54"),
    endpoint: "/v1/messages",
    model: "Claude Haiku",
    modelIcon: Claude,
    inputTokens: 3_300,
    outputTokens: 600,
    latency: 1_180,
    cost: 0.0142
  },
  {
    id: "req_8f2185",
    date: at("14:31:41"),
    endpoint: "/v1/embeddings",
    model: "Embeddings",
    modelIcon: OpenAI,
    inputTokens: 48_000,
    outputTokens: 0,
    latency: 610,
    cost: 0.0048
  },
  {
    id: "req_8f2183",
    date: at("14:31:22"),
    endpoint: "/v1/messages",
    model: "Claude Sonnet",
    modelIcon: Claude,
    status: "capped",
    inputTokens: 185_000,
    outputTokens: 2_300,
    latency: 12_940,
    cost: 0.5884
  },
  {
    id: "req_8f2181",
    date: at("14:30:58"),
    endpoint: "/v1/messages",
    model: "Claude Opus",
    modelIcon: Claude,
    inputTokens: 9_100,
    outputTokens: 900,
    latency: 3_200,
    cost: 0.0439
  },
  {
    id: "req_8f2179",
    date: at("14:30:31"),
    endpoint: "/v1/chat/completions",
    model: "DeepSeek Chat",
    modelIcon: Deepseek,
    status: "error",
    statusText: "Upstream timeout",
    inputTokens: 23_000,
    outputTokens: 0,
    latency: 400,
    cost: 0.0011
  },
  {
    id: "req_8f2176",
    date: at("14:30:12"),
    endpoint: "/v1/chat/completions",
    model: "GPT mini",
    modelIcon: OpenAI,
    inputTokens: 6_200,
    outputTokens: 800,
    latency: 2_030,
    cost: 0.0225
  },
  {
    id: "req_8f2172",
    date: at("14:29:47"),
    endpoint: "/v1/embeddings",
    model: "Embeddings",
    modelIcon: OpenAI,
    inputTokens: 31_000,
    outputTokens: 0,
    latency: 520,
    cost: 0.0031
  }
];

const meta = {
  title: "AI/AIUsageList",
  component: AIUsageList,
  tags: ["autodocs"],
  args: {
    requests,
    maxWidth: 820,
    padding: "4xl"
  }
} satisfies Meta<typeof AIUsageList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Base: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Last 8 calls")).toBeVisible();
    await expect(canvas.getByText("$0.7446 billed")).toBeVisible();

    // Clicking a row opens its details.
    await userEvent.click(canvas.getByText(/Claude Sonnet/));
    await expect(canvas.getByText("req_8f2183")).toBeVisible();
    await expect(canvas.getByText("Truncated at max tokens")).toBeVisible();
    await expect(canvas.getByText("12.94s")).toBeVisible();

    // One request is open at a time.
    await userEvent.click(canvas.getByRole("button", { name: "Expand row 1" }));
    await expect(canvas.getByText("req_8f2187")).toBeVisible();
    await expect(canvas.queryByText("req_8f2183")).not.toBeInTheDocument();

    await userEvent.click(
      canvas.getByRole("button", { name: "Collapse row 1" })
    );
    await expect(canvas.queryByText("req_8f2187")).not.toBeInTheDocument();
  }
};

export const Filters: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "Errors" }));
    await expect(canvas.getByText("Last 1 call")).toBeVisible();
    await expect(canvas.getByText("$0.0011 billed")).toBeVisible();
    await expect(canvas.getByText("/v1/chat/completions")).toBeVisible();
    await expect(canvas.queryByText("/v1/embeddings")).not.toBeInTheDocument();

    await userEvent.click(canvas.getByRole("button", { name: "Capped" }));
    await expect(canvas.getByText("$0.5884 billed")).toBeVisible();
    await expect(
      canvas.getByRole("img", { name: "Truncated at max tokens" })
    ).toBeVisible();
  }
};

/** Pressing a column's name sorts by it: highest first, lowest first, then not. */
export const Sorting: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const costs = () =>
      canvas
        .getAllByText(/^\$[\d.]+$/)
        .map(cell => Number(cell.textContent?.slice(1)));
    const cost = await canvas.findByText("Cost");

    await userEvent.click(cost);
    await waitFor(() =>
      expect(costs()).toEqual(costs().toSorted((a, b) => b - a))
    );
    await userEvent.click(cost);
    await waitFor(() =>
      expect(costs()).toEqual(costs().toSorted((a, b) => a - b))
    );
    await userEvent.click(cost);
    await waitFor(() => expect(costs()[0]).toBe(0.0666));
  }
};

/** Unchecking a model hides its requests, also from the count and the total. */
export const ColumnFilter: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Hovering a header readies its filter. Request's comes first.
    await userEvent.hover(canvas.getByText("Model"));
    await userEvent.click(
      canvas.getAllByRole("button", { name: "Filter" })[1]!
    );
    const option = await screen.findByText("Embeddings (2)");
    await waitFor(() => expect(option).toBeVisible());
    await userEvent.click(option);
    await waitFor(() => expect(canvas.getByText("Last 6 calls")).toBeVisible());
    await expect(canvas.getByText("$0.7367 billed")).toBeVisible();
    await expect(canvas.queryByText("/v1/embeddings")).not.toBeInTheDocument();
  }
};

export const Empty: Story = {
  args: {
    requests: []
  }
};

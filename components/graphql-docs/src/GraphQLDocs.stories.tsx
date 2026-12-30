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
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import { exampleEndpoint, exampleIntrospection } from "./example";
import { GraphQLDocs, GraphQLOperation } from "./GraphQLDocs";

const meta: Meta<typeof GraphQLDocs> = {
  title: "Docs/GraphQLDocs",
  component: GraphQLDocs,
  tags: ["autodocs"],
  args: {
    introspection: exampleIntrospection,
    title: "Store API",
    endpoint: exampleEndpoint
  },
  decorators: [
    Story => (
      <View width="100%" maxWidth={1200} marginHorizontal="auto" padding="5xl">
        <Story />
      </View>
    )
  ],
  parameters: {
    layout: "fullscreen"
  }
};

export default meta;

type Story = StoryObj<typeof meta>;

export const WithTableOfContents: Story = {
  args: { tableOfContents: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole("navigation", { name: "Table of contents" });

    await expect(
      within(nav).getByRole("link", { name: "Queries" })
    ).toHaveAttribute("href", "#query");
    await expect(
      within(nav).getByRole("link", { name: "customer" })
    ).toHaveAttribute("href", "#query-customer");
    await expect(
      canvas.getByRole("article", { name: "customer" })
    ).toHaveAttribute("id", "query-customer");
    const bounds = (element: HTMLElement): { left: number; right: number } =>
      (
        element as {
          getBoundingClientRect: () => { left: number; right: number };
        }
      ).getBoundingClientRect();

    await expect(
      bounds(canvas.getByRole("article", { name: "customer" })).right
    ).toBeLessThan(bounds(nav).left);
  }
};

export const Base: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("heading", { name: "Store API" })
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Download GraphQL schema" })
    ).toBeVisible();
    for (const name of ["Queries", "Mutations", "Subscriptions"]) {
      await expect(canvas.getByRole("region", { name })).toBeVisible();
    }
    const article = canvas.getByRole("article", { name: "orders" });
    await expect(article).toHaveTextContent(
      "orders(status: OrderStatus, first: Int = 10): [Order!]!"
    );
  }
};

export const Operation: StoryObj<typeof GraphQLOperation> = {
  render: () => (
    <GraphQLOperation
      introspection={exampleIntrospection}
      kind="mutation"
      name="createOrder"
      endpoint={exampleEndpoint}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const article = canvas.getByRole("article", { name: "createOrder" });

    // the input object's fields are listed under the argument
    const args = within(canvas.getByRole("region", { name: "Arguments" }));
    await expect(args.getByText("input")).toBeVisible();
    await expect(article).toHaveTextContent("CreateOrderInput!");

    await userEvent.click(canvas.getByRole("tab", { name: "Variables" }));
    await expect(article).toHaveTextContent('"customerId": "1"');
  }
};

export const Union: StoryObj<typeof GraphQLOperation> = {
  render: () => (
    <GraphQLOperation
      introspection={exampleIntrospection}
      kind="query"
      name="search"
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const returns = within(canvas.getByRole("region", { name: "Returns" }));

    await expect(returns.getByText("Customer")).toBeVisible();
    await expect(returns.getByText("Order")).toBeVisible();
    // no endpoint: no playground and no cURL sample
    await expect(canvas.queryByRole("button", { name: "Try it" })).toBeNull();
    await expect(canvas.queryByRole("tab", { name: "cURL" })).toBeNull();
  }
};

export const Deprecated: StoryObj<typeof GraphQLOperation> = {
  render: () => (
    <GraphQLOperation
      introspection={exampleIntrospection}
      kind="mutation"
      name="legacyCreateOrder"
      endpoint={exampleEndpoint}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("DEPRECATED")).toBeVisible();
    await expect(
      canvas.getByRole("article", { name: "legacyCreateOrder" })
    ).toHaveTextContent("createOrder instead.");

    // the label comes before the text that says what to use instead
    await userEvent.click(canvas.getByRole("button", { name: "Try it" }));
    const dialog = await screen.findByRole("dialog");
    await expect(dialog).toHaveTextContent(/DEPRECATED.*createOrder instead/);
  }
};

export const Playground: StoryObj<typeof GraphQLOperation> = {
  render: () => (
    <GraphQLOperation
      introspection={exampleIntrospection}
      kind="query"
      name="customer"
      endpoint={exampleEndpoint}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const original = globalThis.fetch;
    const fetchMock = fn(
      async (_url: string, _init?: RequestInit) =>
        new Response(
          JSON.stringify({ data: { customer: { id: "cus_42", name: "Ada" } } }),
          {
            status: 200,
            statusText: "OK",
            headers: { "Content-Type": "application/json" }
          }
        )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    try {
      await userEvent.click(canvas.getByRole("button", { name: "Try it" }));
      const dialog = await screen.findByRole("dialog");
      const scoped = within(dialog);
      // The dialog moves focus to its first button once it opens, even from a
      // field inside it (@tamagui/focus-scope 3.3.2), so wait for that before typing.
      await waitFor(() =>
        expect(dialog).toContainElement(
          (
            globalThis as unknown as {
              document: { activeElement: HTMLElement };
            }
          ).document.activeElement
        )
      );

      await userEvent.type(
        scoped.getByRole("textbox", { name: "Authorization" }),
        "Bearer t0k"
      );
      await userEvent.click(scoped.getByRole("button", { name: "Send" }));

      const response = scoped.getByRole("region", { name: "Response" });
      await waitFor(() => expect(response).toHaveTextContent("200 OK"));
      await expect(response).toHaveTextContent('"name": "Ada"');

      const [url, init] = fetchMock.mock.calls[0]!;
      await expect(url).toBe(exampleEndpoint);
      await expect(init?.headers).toMatchObject({
        Authorization: "Bearer t0k",
        "Content-Type": "application/json"
      });
      const body = JSON.parse(String(init?.body));
      await expect(body.variables).toEqual({ id: "1" });
      await expect(body.query).toContain("customer(id: $id)");
    } finally {
      globalThis.fetch = original;
    }
  }
};

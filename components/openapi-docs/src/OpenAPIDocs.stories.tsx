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
import { exampleDocument } from "./example";
import { OpenAPIDocs, OpenAPIOperation } from "./OpenAPIDocs";

const meta: Meta<typeof OpenAPIDocs> = {
  title: "Docs/OpenAPIDocs",
  component: OpenAPIDocs,
  tags: ["autodocs"],
  args: {
    document: exampleDocument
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
      within(nav).getByRole("link", { name: "Deployments" })
    ).toHaveAttribute("href", "#tag-deployments");
    await expect(
      within(nav).getByRole("link", { name: "Create a deployment" })
    ).toHaveAttribute("href", "#createdeployment");
    await expect(
      canvas.getByRole("article", { name: "Create a deployment" })
    ).toHaveAttribute("id", "createdeployment");
    const bounds = (element: HTMLElement): { left: number; right: number } =>
      (
        element as {
          getBoundingClientRect: () => { left: number; right: number };
        }
      ).getBoundingClientRect();

    await expect(
      bounds(canvas.getByRole("article", { name: "Create a deployment" })).right
    ).toBeLessThan(bounds(nav).left);
  }
};

export const Base: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("heading", { name: "Launchpad API" })
    ).toBeVisible();
    const saved: { name: string; blob: Blob }[] = [];
    const createObjectURL = URL.createObjectURL;
    const click = HTMLAnchorElement.prototype.click;
    URL.createObjectURL = (blob: Blob) => {
      saved.push({ name: "", blob });
      return createObjectURL.call(URL, blob);
    };
    HTMLAnchorElement.prototype.click = function clickDownload(
      this: HTMLAnchorElement
    ) {
      const file = saved.at(-1);
      if (this.download && file) {
        file.name = this.download;
        return;
      }
      click.call(this);
    };
    try {
      await userEvent.click(
        canvas.getByRole("button", { name: "Download OpenAPI specification" })
      );
      await expect(saved[0]?.name).toBe("launchpad-api.json");
      await expect(await saved[0]?.blob.text()).toContain('"openapi": "3.1.0"');
      await expect(await saved[0]?.blob.text()).toContain(
        '"/projects/{projectId}/deployments"'
      );
    } finally {
      URL.createObjectURL = createObjectURL;
      HTMLAnchorElement.prototype.click = click;
    }
    // operation and path-level parameters are merged
    const article = canvas.getByRole("article", {
      name: "Create a deployment"
    });
    const scoped = within(article);
    await expect(
      scoped.getByRole("region", { name: "Path Parameters" })
    ).toBeVisible();
    await expect(
      scoped.getByRole("region", { name: "Header Parameters" })
    ).toBeVisible();
    await expect(article).toHaveTextContent(
      "https://api.launchpad.dev/v1/projects/prj_3k9z/deployments"
    );
  }
};

export const Operation: StoryObj<typeof OpenAPIOperation> = {
  render: () => (
    <OpenAPIOperation
      document={exampleDocument}
      path="/projects"
      method="post"
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const article = canvas.getByRole("article", { name: "Create a project" });

    // the read-only `id` and `createdAt` are not part of the request body
    const body = within(canvas.getByRole("region", { name: "Request Body" }));
    await expect(body.getByText("repository")).toBeVisible();
    await expect(body.queryByText("createdAt")).toBeNull();

    // the response status toggle and the example response tabs stay in sync
    await userEvent.click(
      within(canvas.getByRole("region", { name: "Response Body" })).getByRole(
        "button",
        { name: "409" }
      )
    );
    await expect(article).toHaveTextContent(
      "A project with this name already exists."
    );
    await expect(canvas.getByRole("tab", { name: "409" })).toHaveAttribute(
      "aria-selected",
      "true"
    );

    await userEvent.click(canvas.getByRole("tab", { name: "Python" }));
    await expect(article).toHaveTextContent("import requests");
  }
};

export const Deprecated: StoryObj<typeof OpenAPIOperation> = {
  render: () => (
    <OpenAPIOperation
      document={exampleDocument}
      path="/deployments/{deploymentId}"
      method="delete"
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("DEPRECATED")).toBeVisible();
    await expect(canvas.getByText("X-API-Key")).toBeVisible();
    await expect(canvas.getByText("or")).toBeVisible();

    // the label comes before the text that says what to use instead
    await userEvent.click(canvas.getByRole("button", { name: "Try it" }));
    const dialog = await screen.findByRole("dialog");
    await expect(dialog).toHaveTextContent(/DEPRECATED.*instead/);
  }
};

export const Playground: StoryObj<typeof OpenAPIOperation> = {
  render: () => (
    <OpenAPIOperation
      document={exampleDocument}
      path="/projects/{projectId}/deployments"
      method="post"
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const original = globalThis.fetch;
    const fetchMock = fn(
      async (_url: string, _init?: RequestInit) =>
        new Response(JSON.stringify({ id: "dpl_new", state: "queued" }), {
          status: 201,
          statusText: "Created",
          headers: { "Content-Type": "application/json" }
        })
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

      // path and required header parameters start with example values
      await expect(
        scoped.getByRole("textbox", { name: "projectId" })
      ).toHaveValue("prj_3k9z");
      await userEvent.type(
        scoped.getByRole("textbox", { name: "Authorization" }),
        "Bearer t0k"
      );
      await userEvent.click(scoped.getByRole("button", { name: "Send" }));

      const response = scoped.getByRole("region", { name: "Response" });
      await waitFor(() => expect(response).toHaveTextContent("201 Created"));
      await expect(response).toHaveTextContent('"id": "dpl_new"');

      const [url, init] = fetchMock.mock.calls[0]!;
      await expect(url).toBe(
        "https://api.launchpad.dev/v1/projects/prj_3k9z/deployments"
      );
      await expect(init?.headers).toMatchObject({
        Authorization: "Bearer t0k",
        "Idempotency-Key": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
        "Content-Type": "application/json"
      });
      await expect(JSON.parse(String(init?.body))).toEqual({
        ref: "main",
        target: "preview",
        env: {}
      });
    } finally {
      globalThis.fetch = original;
    }
  }
};

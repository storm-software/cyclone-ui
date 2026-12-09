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
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type { OAuthConsentProps } from "./OAuthConsent";
import { OAuthConsent } from "./OAuthConsent";

const meta: Meta<OAuthConsentProps> = {
  title: "Blocks/OAuthConsent",
  component: OAuthConsent,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  args: {
    app: { name: "Northwind" },
    provider: { name: "Halcyon" },
    workspaces: [
      {
        id: "halcyon",
        name: "Halcyon",
        role: "Owner",
        description: "24 seats"
      },
      {
        id: "halcyon-labs",
        name: "Halcyon Labs",
        role: "Admin",
        description: "6 seats"
      },
      { id: "personal", name: "Personal", role: "Owner", description: "1 seat" }
    ],
    scopes: [
      {
        title: "Read your profile",
        description: "Name, email address and avatar."
      },
      {
        title: "Read your projects",
        description: "Names, settings and member lists for 6 projects."
      },
      {
        title: "Trigger deploys",
        description: "Start a deploy on your behalf and read its result."
      }
    ],
    note: "Northwind never receives your password, and cannot read billing details or delete projects.",
    redirectTo: "northwind.dev",
    onWorkspaceChange: fn(),
    onCancel: fn(),
    onAuthorize: fn(
      async () =>
        new Promise<void>(resolve => {
          setTimeout(resolve, 600);
        })
    )
  }
} satisfies Meta<OAuthConsentProps>;

export default meta;

type Story = StoryObj<OAuthConsentProps>;

export const Base: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const document = within(canvasElement.ownerDocument.body);

    await expect(
      canvas.getByRole("heading", {
        name: "Northwind wants access to your Halcyon workspace"
      })
    ).toBeVisible();
    await expect(
      canvas.getByRole("list", { name: "Northwind will be able to" })
    ).toBeVisible();
    await expect(canvas.getAllByRole("listitem")).toHaveLength(3);

    // Picking another workspace updates the picker and authorizes it.
    await userEvent.click(
      canvas.getByRole("button", { name: "Workspace: Halcyon" })
    );
    const option = (
      await document.findAllByRole("button", { name: "Halcyon Labs" })
    ).find(element => element.hasAttribute("data-context-menu-item"))!;
    await userEvent.click(option);
    await expect(args.onWorkspaceChange).toHaveBeenCalledWith("halcyon-labs");
    await expect(
      await canvas.findByRole("button", { name: "Workspace: Halcyon Labs" })
    ).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Cancel" }));
    await expect(args.onCancel).toHaveBeenCalledOnce();

    // The button is busy while the promise runs, then the connected view shows.
    await userEvent.click(canvas.getByRole("button", { name: /Authorize/ }));
    await expect(args.onAuthorize).toHaveBeenCalledWith("halcyon-labs");
    await waitFor(async () =>
      expect(canvasElement.querySelector("[aria-busy=true]")).not.toBeNull()
    );
    await expect(
      await canvas.findByRole(
        "heading",
        { name: "Northwind is connected" },
        { timeout: 3000 }
      )
    ).toBeVisible();

    await userEvent.click(
      canvas.getByRole("button", { name: "Back to review" })
    );
    await expect(
      await canvas.findByRole("button", { name: "Workspace: Halcyon Labs" })
    ).toBeVisible();
  }
};

export const Failure: Story = {
  args: {
    onAuthorize: fn(
      async () =>
        new Promise<void>((_, reject) => {
          setTimeout(() => reject(new Error("Denied")), 300);
        })
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: /Authorize/ }));
    await waitFor(async () =>
      expect(canvas.getByText("Try again")).toBeVisible()
    );
    await expect(
      canvas.queryByRole("heading", { name: "Northwind is connected" })
    ).toBeNull();
  }
};

/** Without workspaces, the screen asks for the whole account. */
export const Account: Story = {
  args: {
    workspaces: [],
    note: undefined,
    scopes: [
      { title: "Read your profile" },
      { title: "Read your repositories" }
    ]
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("heading", {
        name: "Northwind wants access to your Halcyon account"
      })
    ).toBeVisible();
    await expect(canvas.queryByText("Workspace")).toBeNull();
  }
};

/**
 * `fullScreen`: edge to edge, without the outer border, rounded corners
 * and the max width, such as the consent page on a phone.
 */
export const FullScreen: Story = {
  args: { fullScreen: true },
  parameters: { layout: "fullscreen" }
};

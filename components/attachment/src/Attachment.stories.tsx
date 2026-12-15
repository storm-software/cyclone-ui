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
import { Attachment } from "./Attachment";

const IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Crect width='80' height='80' fill='%23424264'/%3E%3Ccircle cx='40' cy='40' r='20' fill='%23e8a33d'/%3E%3C/svg%3E";

const meta = {
  title: "Display/Attachment",
  component: Attachment,
  tags: ["autodocs"],
  args: {
    name: "sales-dashboard.pdf",
    mimeType: "application/pdf",
    size: 2_400_000,
    uri: "data:application/pdf;base64,"
  },
  render: args => (
    <View backgroundColor="background" padding={24} width={420} maxWidth="100%">
      <Attachment {...args} />
    </View>
  )
} satisfies Meta<typeof Attachment>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Base: Story = {};

export const Image: Story = {
  args: { name: "solid-md-dark.webp", mimeType: "image/svg+xml", uri: IMAGE }
};

/** A just-picked `File` previews from an object URL. */
export const PickedFile: Story = {
  args: {
    uri: undefined,
    name: undefined,
    mimeType: undefined,
    size: undefined,
    file: new File(["export const answer = 42;\n"], "answer.ts", {
      type: "text/typescript"
    })
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("answer.ts")).toBeInTheDocument();
    await expect(canvas.getByText(/^TS/)).toBeInTheDocument();
    // Opens in the viewer, but there is nothing to download.
    await expect(
      canvas.getByRole("button", { name: "Open answer.ts" })
    ).toBeInTheDocument();
    await expect(canvas.queryByRole("link", { name: /Download/ })).toBeNull();
  }
};

export const Removable: Story = {
  args: { onRemove: fn() },
  play: async ({ args, canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", {
        name: "Remove sales-dashboard.pdf"
      })
    );
    await expect(args.onRemove).toHaveBeenCalledOnce();
  }
};

export const Uploading: Story = {
  args: { progress: 64, onRemove: fn(), onCancel: fn() },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Uploading… 64%")).toBeInTheDocument();
    await userEvent.click(
      canvas.getByRole("button", {
        name: "Cancel uploading sales-dashboard.pdf"
      })
    );
    await expect(args.onCancel).toHaveBeenCalledOnce();
    await expect(args.onRemove).not.toHaveBeenCalled();
  }
};

export const Failed: Story = {
  args: {
    status: "failed",
    issues: [{ type: "danger", code: "size", message: "File is too large" }],
    onRemove: fn()
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("alert")).toHaveTextContent(
      "File is too large"
    );
  }
};

export const Sizes: Story = {
  render: args => (
    <View backgroundColor="background" padding={24} gap="xl">
      <Attachment {...args} controlSize="sm" onRemove={fn()} />
      <Attachment {...args} controlSize="md" onRemove={fn()} />
      <Attachment {...args} controlSize="lg" onRemove={fn()} />
    </View>
  )
};

export const Group: Story = {
  render: args => (
    <View
      backgroundColor="background"
      padding={24}
      flexDirection="row"
      flexWrap="wrap"
      gap="lg"
      width={640}
      maxWidth="100%">
      <Attachment {...args} onRemove={fn()} />
      <Attachment
        name="solid-md-dark.webp"
        mimeType="image/svg+xml"
        uri={IMAGE}
        size={18_200}
        onRemove={fn()}
      />
      <Attachment name="notes.md" size={1_320} onRemove={fn()} />
      <Attachment name="archive.zip" size={48_000_000} progress={30} />
    </View>
  )
};

export const OpensViewer: Story = {
  args: { name: "solid-md-dark.webp", mimeType: "image/svg+xml", uri: IMAGE },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("button", {
      name: "Open solid-md-dark.webp"
    });
    await userEvent.click(trigger);
    await expect(
      await screen.findByRole("dialog", { name: "solid-md-dark.webp" })
    ).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");
    await waitFor(async () =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
    await waitFor(async () => expect(trigger).toHaveFocus());
  }
};

export const Unsafe: Story = {
  args: {
    name: "solid-md-dark.webp",
    mimeType: "image/svg+xml",
    uri: IMAGE,
    unsafe: true
  },
  play: async ({ canvasElement }) => {
    // No thumbnail.
    await expect(canvasElement.querySelector("img")).toBeNull();

    await userEvent.click(
      within(canvasElement).getByRole("button", {
        name: "Open solid-md-dark.webp"
      })
    );
    const warning = await screen.findByText(/This file potentially may be unsafe/);
    await waitFor(async () => expect(warning).toBeVisible());
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));

    await expect(
      await screen.findByRole("dialog", { name: "solid-md-dark.webp" })
    ).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(async () =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
  }
};

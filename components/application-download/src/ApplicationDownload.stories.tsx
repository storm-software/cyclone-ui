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

import { Soundcloud } from "@cyclone-ui/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import type { ApplicationDownloadRelease } from "./ApplicationDownload";
import { ApplicationDownload } from "./ApplicationDownload";

const release = (version: string): ApplicationDownloadRelease => ({
  version,
  releaseNotesHref: `#releases/${version}`,
  platforms: [
    {
      os: "macOS",
      files: [
        { label: "Mac (ARM64)", href: `#${version}/mac-arm64.dmg` },
        { label: "Mac (x64)", href: `#${version}/mac-x64.dmg` }
      ]
    },
    {
      os: "Windows",
      files: [
        { label: "Windows (x64)", href: `#${version}/win-x64.exe` },
        { label: "Windows (ARM64)", href: `#${version}/win-arm64.exe` }
      ]
    },
    {
      os: "Linux",
      files: [
        { label: "Linux .deb (x64)", href: `#${version}/linux-x64.deb` },
        {
          label: "Linux AppImage (x64)",
          href: `#${version}/linux-x64.AppImage`
        }
      ]
    }
  ]
});

const MAC =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15";
const UBUNTU =
  "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:128.0) Gecko/20100101 Firefox/128.0";
const WINDOWS =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const meta = {
  title: "Blocks/ApplicationDownload",
  component: ApplicationDownload,
  tags: ["autodocs"],
  args: {
    name: "Flowcast",
    icon: <Soundcloud size={56} color="ink" />,
    os: MAC,
    releases: ["2.4", "2.3", "2.2", "2.1", "2.0"].map(release)
  },
  parameters: { layout: "padded" }
} satisfies Meta<typeof ApplicationDownload>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A Mac visitor: the header button and the macOS card are suggested. */
export const Base: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("link", { name: /Download Flowcast for macOS/ })
    ).toHaveAttribute("href", "#2.4/mac-arm64.dmg");
    await expect(
      canvas.getByRole("listitem", { name: "macOS, suggested for you" })
    ).toBeVisible();
    await expect(
      canvas.getByText("Available for macOS, Windows, and Linux.")
    ).toBeVisible();
  }
};

/** An Ubuntu visitor gets the closest match, the Linux card. */
export const LinuxDistribution: Story = {
  args: { os: UBUNTU },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("link", { name: /Download Flowcast for Linux/ })
    ).toBeVisible();
    await expect(
      canvas.getByRole("listitem", { name: "Linux, suggested for you" })
    ).toBeVisible();
  }
};

/** A known ARM64 Windows device: the header button picks the ARM64 file. */
export const KnownArchitecture: Story = {
  args: { os: WINDOWS, arch: "arm64" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = await canvas.findByRole("link", {
      name: /Download Flowcast for Windows/
    });
    await expect(button).toHaveAttribute("href", "#2.4/win-arm64.exe");
    await expect(button).toHaveTextContent("Download for Windows (ARM64)");
    await expect(
      canvas.getAllByRole("listitem", {
        name: "Download Windows (ARM64), for your device"
      })[0]
    ).toHaveAttribute("href", "#2.4/win-arm64.exe");
  }
};

/** No Linux ARM64 build: falls back to the platform's first file. */
export const UnmatchedArchitecture: Story = {
  args: { os: UBUNTU, arch: "arm64" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = await canvas.findByRole("link", {
      name: /Download Flowcast for Linux/
    });
    await expect(button).toHaveAttribute("href", "#2.4/linux-x64.deb");
    await expect(button).toHaveTextContent("Download for Linux");
    await expect(canvas.queryByText("For your device")).toBeNull();
  }
};

/** An unrecognized device: no suggestion and no header button. */
export const UnknownDevice: Story = {
  args: { os: "PlayStation 5" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText("Suggested for you")).toBeNull();
    await expect(
      canvas.queryByRole("link", { name: /Download Flowcast for/ })
    ).toBeNull();
  }
};

/** Detects the device from `navigator.userAgent`. */
export const DetectedDevice: Story = {
  args: { os: undefined }
};

export const FullScreen: Story = {
  args: { fullScreen: true },
  parameters: { layout: "fullscreen" }
};

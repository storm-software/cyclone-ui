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
import { expect, userEvent, waitFor, within } from "storybook/test";
import { TableOfContents } from "./TableOfContents";

const items = [
  { title: "Overview", url: "#overview", depth: 2 },
  { title: "Hot Keys", url: "#hot-keys", depth: 3 },
  { title: "References", url: "#references", depth: 3 },
  { title: "Custom UI", url: "#custom-ui", depth: 2 },
  { title: "Content Renderer", url: "#content-renderer", depth: 3 }
] as const;

const meta: Meta<typeof TableOfContents> = {
  title: "Docs/TableOfContents",
  component: TableOfContents,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  args: {
    items,
    children: "On this page"
  },
  decorators: [
    Story => (
      <View width={360} maxWidth="90vw">
        <Story />
      </View>
    )
  ]
};

export default meta;

type Story = StoryObj<typeof meta>;

export const Base: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole("button", {
      name: "Collapse table of contents"
    });

    await expect(canvas.getByRole("link", { name: "Overview" })).toBeVisible();
    await userEvent.click(toggle);
    await expect(canvas.queryByRole("link", { name: "Overview" })).toBeNull();
    await userEvent.click(
      canvas.getByRole("button", { name: "Expand table of contents" })
    );
    await waitFor(() =>
      expect(canvas.getByRole("link", { name: "Overview" })).toBeVisible()
    );
  }
};

// The contents sit above the article where there is no room beside it.
const SCROLL_TRACKING_CSS = `
  .toc-story { grid-template-columns: minmax(0, 1fr) minmax(240px, 300px); }
  .toc-story > aside { position: sticky; top: 0; align-self: start; }
  @media (max-width: 767px) {
    .toc-story { grid-template-columns: minmax(0, 1fr); }
    .toc-story > aside { position: static; order: -1; }
  }
`;

/** For small screens: a button in the bottom right corner that opens upward. */
export const Floating: Story = {
  parameters: { layout: "fullscreen" },
  args: { floating: true },
  render: args => (
    <div style={{ padding: 24 }}>
      {items.map(item => (
        <section key={item.url} style={{ minHeight: 480 }}>
          <h2 id={item.url.slice(1)}>{item.title}</h2>
          <p>
            A table of contents keeps long-form documentation understandable
            without taking readers away from the page.
          </p>
        </section>
      ))}
      <TableOfContents {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const top = (element: unknown) =>
      (
        element as { getBoundingClientRect: () => { top: number } }
      ).getBoundingClientRect().top;
    const toggle = canvas.getByRole("button", {
      name: "Expand table of contents"
    });

    await expect(canvas.queryByRole("link", { name: "Overview" })).toBeNull();
    await userEvent.click(toggle);
    const link = canvas.getByRole("link", { name: "Overview" });
    await waitFor(() => expect(top(link)).toBeLessThan(top(toggle) - 100));

    await userEvent.keyboard("{Escape}");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(toggle);
    await userEvent.click(canvas.getByRole("heading", { name: "Overview" }));
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(toggle);
    await userEvent.click(link);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  }
};

export const ScrollTracking: Story = {
  parameters: { layout: "fullscreen" },
  render: args => (
    <div
      className="toc-story"
      style={{
        display: "grid",
        gap: 56,
        width: "min(920px, 100vw)",
        height: 560,
        padding: 40,
        overflowY: "auto"
      }}>
      <style>{SCROLL_TRACKING_CSS}</style>
      <main style={{ minWidth: 0 }}>
        <section style={{ minHeight: 380 }}>
          <h2 id="overview">Overview</h2>
          <p>
            A table of contents keeps long-form documentation understandable
            without taking readers away from the page.
          </p>
        </section>
        <section style={{ minHeight: 380 }}>
          <h3 id="hot-keys">Hot Keys</h3>
          <p>Use keyboard shortcuts to move through the renderer quickly.</p>
        </section>
        <section style={{ minHeight: 380 }}>
          <h3 id="references">References</h3>
          <p>Review the source material connected to the current document.</p>
        </section>
        <section style={{ minHeight: 380 }}>
          <h2 id="custom-ui">Custom UI</h2>
          <p>Adapt the presentation while retaining document semantics.</p>
        </section>
        <section style={{ minHeight: 520 }}>
          <h3 id="content-renderer">Content Renderer</h3>
          <p>Render structured content using the application theme.</p>
        </section>
      </main>
      <aside>
        <TableOfContents {...args} />
      </aside>
    </div>
  )
};

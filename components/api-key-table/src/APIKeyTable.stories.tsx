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
import { useState } from "react";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import type { APIKey, APIKeyTableProps } from "./APIKeyTable";
import { APIKeyTable } from "./APIKeyTable";

const NOW = Date.now();
const ago = (minutes: number) => new Date(NOW - minutes * 60_000);

const keys: APIKey[] = [
  {
    id: "billing-worker",
    name: "Billing worker",
    environment: "Production",
    value: "cyc_live_8fc2a41d9b7e4c06e1f0a5d3",
    scope: "Read & write",
    createdAt: new Date(2026, 0, 12),
    lastUsedAt: ago(2)
  },
  {
    id: "warehouse-sync",
    name: "Warehouse sync",
    environment: "Production",
    value: "cyc_live_3b91e0d47c2fa8650d1ec7f1",
    scope: "Read",
    createdAt: new Date(2025, 10, 30),
    lastUsedAt: ago(60)
  },
  {
    id: "ingest-pipeline",
    name: "Ingest pipeline",
    environment: "Production",
    type: "service",
    // A preview: a service key's secret stays on the server.
    value: "cyc_svc_7d2e",
    scope: "Admin",
    createdAt: new Date(2025, 8, 3),
    lastUsedAt: ago(1)
  },
  {
    id: "preview-environment",
    name: "Preview environment",
    environment: "Staging",
    value: "cyc_test_d4a7c19e2b8f305a6e71b2ee",
    scope: "Read & write",
    createdAt: new Date(2026, 1, 4),
    lastUsedAt: ago(3 * 24 * 60)
  },
  {
    id: "webhook-relay",
    name: "Webhook relay",
    environment: "Staging",
    type: "service",
    value: "cyc_svc_41c9",
    scope: "Write",
    createdAt: new Date(2026, 0, 20),
    lastUsedAt: ago(5 * 60)
  },
  {
    id: "local-development",
    name: "Local development",
    environment: "Local",
    value: "cyc_test_09f5be3a7d61c2e48b0a915a",
    scope: "Read",
    createdAt: new Date(2026, 1, 21),
    lastUsedAt: null
  }
];

// ponytail: Math.random is fine for a story; mint real keys on the server.
const newValue = (prefix: string) =>
  `${prefix}${Array.from({ length: 24 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join("")}`;

// Keeps the keys in state, like an app would after each server call.
const ManagedAPIKeyTable = (props: APIKeyTableProps) => {
  const [items, setItems] = useState(props.keys);

  return (
    <APIKeyTable
      {...props}
      keys={items}
      onCreate={() =>
        setItems(current => [
          {
            id: newValue("key_"),
            name: `Untitled key ${current.filter(key => key.name.startsWith("Untitled")).length + 1}`,
            environment: "Local",
            value: newValue("cyc_test_"),
            scope: "Read",
            createdAt: new Date(),
            lastUsedAt: null
          },
          ...current
        ])
      }
      onRotate={rotated =>
        setItems(current =>
          current.map(key =>
            key.id === rotated.id
              ? {
                  ...key,
                  value:
                    key.type === "service"
                      ? `cyc_svc_${newValue("").slice(-4)}`
                      : newValue(
                          key.value.slice(0, key.value.lastIndexOf("_") + 1)
                        ),
                  createdAt: new Date(),
                  lastUsedAt: null
                }
              : key
          )
        )
      }
      onRevoke={revoked =>
        setItems(current => current.filter(key => key.id !== revoked.id))
      }
    />
  );
};

const meta = {
  title: "Blocks/APIKeyTable",
  component: APIKeyTable,
  tags: ["autodocs"],
  args: {
    keys,
    description:
      "Keys inherit the permissions of the workspace they belong to.",
    maxWidth: 1100
  },
  render: args => <ManagedAPIKeyTable {...args} />
} satisfies Meta<typeof APIKeyTable>;

export default meta;

type Story = StoryObj<typeof meta>;

const getRow = (canvasElement: HTMLElement, name: string) =>
  within(within(canvasElement).getByText(name).closest("tr") as HTMLElement);

// Picks an action from the row's actions menu.
const runAction = async (
  row: ReturnType<typeof getRow>,
  action: "Rotate" | "Revoke"
) => {
  await userEvent.click(row.getByRole("button", { name: /^Actions for row/ }));
  await userEvent.click(await screen.findByRole("button", { name: action }));
};

export const Base: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("6 keys")).toBeVisible();

    // An API key reveals its full value, and hides it again.
    const billing = getRow(canvasElement, "Billing worker");
    await expect(
      billing.getByRole("img", { name: "Hidden key ending in a5d3" })
    ).toHaveTextContent(`cyc_live_${"•".repeat(20)}a5d3`);
    await userEvent.click(billing.getByRole("button", { name: "Reveal key" }));
    await expect(
      billing.getByText("cyc_live_8fc2a41d9b7e4c06e1f0a5d3")
    ).toBeVisible();
    await expect(
      billing.getByRole("button", { name: "Hide key" })
    ).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(billing.getByRole("button", { name: "Hide key" }));
    await expect(
      billing.queryByText("cyc_live_8fc2a41d9b7e4c06e1f0a5d3")
    ).not.toBeInTheDocument();
    await expect(
      billing.getByRole("button", { name: "Copy key" })
    ).toBeEnabled();

    // A service key stays masked, with no way to reveal or copy it.
    const ingest = getRow(canvasElement, "Ingest pipeline");
    await expect(ingest.getByText("Production · Service key")).toBeVisible();
    await expect(
      ingest.getByRole("img", {
        name: "Service keys can't be revealed or copied"
      })
    ).toBeVisible();
    await expect(
      ingest.queryByRole("button", { name: "Reveal key" })
    ).not.toBeInTheDocument();
    await expect(
      ingest.queryByRole("button", { name: "Copy key" })
    ).not.toBeInTheDocument();
    await expect(
      canvas.getAllByRole("button", { name: "Reveal key" })
    ).toHaveLength(4);

    // Rotating an API key replaces it and reveals the new value.
    const preview = getRow(canvasElement, "Preview environment");
    await runAction(preview, "Rotate");
    await waitFor(() =>
      expect(preview.getByRole("button", { name: "Hide key" })).toBeVisible()
    );
    await expect(
      preview.queryByText("cyc_test_d4a7c19e2b8f305a6e71b2ee")
    ).not.toBeInTheDocument();
    await expect(preview.getByText(/^cyc_test_[\da-f]{24}$/)).toBeVisible();
    await expect(preview.getByText("Never")).toBeVisible();

    // Rotating a service key keeps it masked.
    const relay = getRow(canvasElement, "Webhook relay");
    await runAction(relay, "Rotate");
    await waitFor(() => expect(relay.getByText("Never")).toBeVisible());
    await expect(
      relay.queryByRole("button", { name: "Hide key" })
    ).not.toBeInTheDocument();

    // Revoking removes the row.
    await runAction(getRow(canvasElement, "Warehouse sync"), "Revoke");
    await expect(canvas.queryByText("Warehouse sync")).not.toBeInTheDocument();
    await expect(canvas.getByText("5 keys")).toBeVisible();

    // Creating adds a key at the top.
    await userEvent.click(canvas.getByRole("button", { name: "Create key" }));
    await expect(canvas.getByText("Untitled key 1")).toBeVisible();
    await expect(canvas.getByText("6 keys")).toBeVisible();
  }
};

/** Without `onCreate`, `onRotate` and `onRevoke`, the table only lists keys. */
export const ReadOnly: Story = {
  // Drops any action spies Storybook adds for the `on*` props.
  render: ({
    onCreate: _create,
    onRotate: _rotate,
    onRevoke: _revoke,
    ...args
  }) => <APIKeyTable {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.queryByRole("button", { name: "Create key" })
    ).not.toBeInTheDocument();
    await expect(
      canvas.queryByRole("button", { name: /^Actions for row/ })
    ).not.toBeInTheDocument();
    await expect(
      canvas.queryByText("Revoking takes effect immediately")
    ).not.toBeInTheDocument();
  }
};

/**
 * `fullScreen`: edge to edge, without the outer border and rounded corners,
 * for a page that is all keys.
 */
export const FullScreen: Story = {
  args: { fullScreen: true, maxWidth: "100%" },
  parameters: { layout: "fullscreen" }
};

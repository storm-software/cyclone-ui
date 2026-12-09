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

import { Workflow } from "@cyclone-ui/workflow";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import type { Edge, Node } from "@xyflow/react";
import { useEdgesState, useNodesState } from "@xyflow/react";
import type { ReactNode } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import {
  WorkflowNodeSearch,
  WorkflowZoomSelect,
  WorkflowZoomSlider
} from "./WorkflowControls";

const NODES: Node[] = [
  {
    id: "lead",
    type: "input",
    position: { x: 0, y: 0 },
    data: { label: "New lead" }
  },
  {
    id: "draft",
    position: { x: -120, y: 120 },
    data: { label: "Draft email" }
  },
  {
    id: "lookup",
    position: { x: 120, y: 120 },
    data: { label: "Look up account" }
  },
  {
    id: "review",
    position: { x: -120, y: 240 },
    data: { label: "Review draft" }
  },
  {
    id: "send",
    type: "output",
    position: { x: 0, y: 360 },
    data: { label: "Send email" }
  }
];

const EDGES: Edge[] = [
  { id: "a", source: "lead", target: "draft" },
  { id: "b", source: "lead", target: "lookup" },
  { id: "c", source: "draft", target: "review" },
  { id: "d", source: "review", target: "send" },
  { id: "e", source: "lookup", target: "send" }
];

const Canvas = ({
  fitView = true,
  children
}: {
  fitView?: boolean;
  children: ReactNode;
}) => {
  const [nodes, , onNodesChange] = useNodesState(NODES);
  const [edges, , onEdgesChange] = useEdgesState(EDGES);

  return (
    <View width="100%" height={560}>
      <Workflow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView={fitView}
        fitViewOptions={{ padding: 120 }}>
        <Workflow.Background />
        {children}
      </Workflow>
    </View>
  );
};

const meta: Meta = {
  title: "Workflow/WorkflowControls",
  component: WorkflowZoomSlider,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" }
};

export default meta;

type Story = StoryObj;

const getViewport = (canvasElement: HTMLElement) =>
  canvasElement.querySelector<HTMLElement>(".react-flow__viewport")!;

export const NodeSearch: Story = {
  render: () => (
    <Canvas>
      <WorkflowNodeSearch />
    </Canvas>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await userEvent.type(
      canvas.getByRole("combobox", { name: "Search nodes" }),
      "draft"
    );
    const results = await page.findAllByRole("option");
    await expect(results.map(result => result.textContent)).toEqual([
      "Draft email",
      "Review draft"
    ]);

    // Step to the second result and choose it.
    const second = () => page.getByRole("option", { name: "Review draft" });
    for (let step = 0; step < 3; step++) {
      if (second().getAttribute("aria-selected") === "true") break;
      await userEvent.keyboard("{ArrowDown}");
    }
    await expect(second()).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{Enter}");
    await waitFor(async () =>
      expect(
        canvasElement.querySelector(".react-flow__node.selected")
      ).toHaveTextContent("Review draft")
    );
    await expect(
      canvas.getByRole("combobox", { name: "Search nodes" })
    ).toHaveValue("");
  }
};

export const ZoomSlider: Story = {
  render: () => (
    <Canvas fitView={false}>
      <WorkflowZoomSlider />
    </Canvas>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText("100%")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Zoom in" }));
    await waitFor(async () => expect(canvas.getByText("120%")).toBeVisible());

    await userEvent.click(
      canvas.getByRole("button", { name: "Reset zoom to 100%" })
    );
    await waitFor(async () => expect(canvas.getByText("100%")).toBeVisible());
  }
};

export const ZoomSliderVertical: Story = {
  render: () => (
    <Canvas>
      <WorkflowZoomSlider orientation="vertical" position="top-right" />
    </Canvas>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const zoomIn = await canvas.findByRole("button", { name: "Zoom in" });
    const zoomOut = canvas.getByRole("button", { name: "Zoom out" });

    // Zoom in sits above zoom out.
    await expect(
      zoomIn.getBoundingClientRect().bottom <=
        zoomOut.getBoundingClientRect().top
    ).toBe(true);
  }
};

export const ZoomSelect: Story = {
  render: () => (
    <Canvas fitView={false}>
      <WorkflowZoomSelect />
    </Canvas>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await userEvent.click(await canvas.findByRole("button", { name: "Zoom" }));
    await userEvent.click(await page.findByRole("option", { name: "50%" }));
    await waitFor(async () =>
      expect(getViewport(canvasElement).style.transform).toContain("scale(0.5)")
    );
  }
};

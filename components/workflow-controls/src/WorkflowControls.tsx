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

"use client";

import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { ContextMenu } from "@cyclone-ui/context-menu";
import { Fullscreen, Minus, Plus } from "@cyclone-ui/icons";
import { highlightMatches, SearchInput } from "@cyclone-ui/search-input";
import { Select } from "@cyclone-ui/select";
import { Slider } from "@cyclone-ui/slider";
import { styled, View } from "@tamagui/core";
import type { Node, PanelProps } from "@xyflow/react";
import {
  Panel,
  useOptionsStore,
  useReactFlow,
  useShallow,
  useViewport
} from "@xyflow/react";
import type { ReactNode } from "react";
import { useState } from "react";

// The floating bar the controls sit on.
const ControlBar = styled(View, {
  name: "WorkflowControlBar",
  flexDirection: "row",
  alignItems: "center",
  gap: "md",
  padding: "md",
  borderRadius: "md",
  borderWidth: 1,
  borderColor: "border",
  backgroundColor: "elevated",
  boxShadow: "color-shadow-resting-raised" as any
});

// Picking a suggestion "types" its value, so a suggestion is a node id behind a
// mark no one types; otherwise typing a node's id would pick that node.
const SUGGESTION_MARK = "\u2063";

// A node's label, its `data.label` when that is a string.
const getNodeLabel = (node: Node) =>
  typeof node.data.label === "string" ? node.data.label : node.id;

export interface WorkflowNodeSearchProps extends Omit<PanelProps, "children"> {
  /**
   * Returns the nodes that match the typed text.
   *
   * @defaultValue nodes whose `data.label` contains the text, ignoring case
   */
  onSearch?: (query: string) => Node[];
  /**
   * Called with the chosen node.
   *
   * @defaultValue selects the node and fits the view to it
   */
  onSelectNode?: (node: Node) => void;
  /** @defaultValue "Search nodes..." */
  placeholder?: string;
}

/**
 * A search box in a panel on the canvas that finds nodes by label. Choosing a
 * result selects that node and moves the view to it.
 */
export const WorkflowNodeSearch = ({
  onSearch,
  onSelectNode,
  placeholder = "Search nodes...",
  position = "top-left",
  ...props
}: WorkflowNodeSearchProps) => {
  const [query, setQuery] = useState("");
  const { getNodes, setNodes, fitView } = useReactFlow();
  const text = query.trim().toLowerCase();
  const results = text
    ? (onSearch?.(query) ??
      getNodes().filter(node =>
        getNodeLabel(node).toLowerCase().includes(text)
      ))
    : [];
  const suggestions = results.map(node => SUGGESTION_MARK + node.id);
  const findResult = (suggestion: string) =>
    results.find(node => SUGGESTION_MARK + node.id === suggestion);

  const select = (node: Node) => {
    if (onSelectNode) {
      onSelectNode(node);
      return;
    }

    setNodes(nodes =>
      nodes.map(item => ({ ...item, selected: item.id === node.id }))
    );
    void fitView({ nodes: [node], duration: 500 });
  };

  return (
    <Panel position={position} {...props}>
      <View width={280}>
        <SearchInput
          value={query}
          suggestions={suggestions}
          filterSuggestions={false}
          renderSuggestion={(suggestion: string, typed: string) => {
            const node = findResult(suggestion);

            return (
              <ContextMenu.Item.Text whiteSpace="nowrap" color="ink">
                {highlightMatches(node ? getNodeLabel(node) : "", typed)}
              </ContextMenu.Item.Text>
            );
          }}
          onChange={(event: CustomEvent<string>) => {
            const node = findResult(event.detail);
            if (node) {
              select(node);
              setQuery("");
            } else {
              setQuery(event.detail);
            }
          }}>
          <SearchInput.TextBox
            placeholder={placeholder}
            aria-label="Search nodes"
          />
        </SearchInput>
      </View>
    </Panel>
  );
};

export type WorkflowZoomSliderProps = Omit<PanelProps, "children"> & {
  /** @defaultValue "horizontal" */
  orientation?: "horizontal" | "vertical";
};

const ZoomButton = ({
  label,
  onPress,
  children
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
}) => (
  <Button
    theme="base"
    variant="ghost"
    tight={true}
    color="ink"
    size="6xl"
    padding="lg"
    aria-label={label}
    onPress={onPress}>
    <Button.Icon>{children}</Button.Icon>
  </Button>
);

/**
 * Zoom controls in a panel on the canvas: zoom out and in, a slider between
 * the canvas's `minZoom` and `maxZoom`, the zoom level (press it for 100%),
 * and fit the view.
 */
export const WorkflowZoomSlider = ({
  orientation = "horizontal",
  position = "bottom-left",
  ...props
}: WorkflowZoomSliderProps) => {
  const { zoom } = useViewport();
  const { zoomTo, zoomIn, zoomOut, fitView } = useReactFlow();
  const minZoom = useOptionsStore(state => state.minZoom);
  const maxZoom = useOptionsStore(state => state.maxZoom);
  const vertical = orientation === "vertical";

  return (
    <Panel position={position} {...props}>
      <ControlBar flexDirection={vertical ? "column" : "row"}>
        <View
          flexDirection={vertical ? "column-reverse" : "row"}
          alignItems="center"
          gap="md">
          <ZoomButton
            label="Zoom out"
            onPress={() => void zoomOut({ duration: 300 })}>
            <Minus size="2xl" animated={false} />
          </ZoomButton>
          <Slider
            size="sm"
            orientation={orientation}
            width={vertical ? undefined : 120}
            height={vertical ? 120 : undefined}
            marginHorizontal={vertical ? 0 : "lg"}
            marginVertical={vertical ? "lg" : 0}
            min={minZoom}
            max={maxZoom}
            step={0.01}
            value={zoom}
            aria-label="Zoom"
            getAriaValueText={value => `${Math.round(value * 100)}%`}
            onChange={value => void zoomTo(value as number)}
          />
          <ZoomButton
            label="Zoom in"
            onPress={() => void zoomIn({ duration: 300 })}>
            <Plus size="2xl" animated={false} />
          </ZoomButton>
        </View>
        <Button
          theme="base"
          variant="ghost"
          tight={true}
          size="6xl"
          paddingHorizontal="lg"
          minWidth={52}
          aria-label="Reset zoom to 100%"
          onPress={() => void zoomTo(1, { duration: 300 })}>
          <BodyText
            render="span"
            size="xxs"
            color="ink"
            fontVariant={["tabular-nums"]}>
            {Math.round(zoom * 100)}%
          </BodyText>
        </Button>
        <ZoomButton
          label="Fit view"
          onPress={() => void fitView({ duration: 300 })}>
          <Fullscreen size="2xl" animated={false} />
        </ZoomButton>
      </ControlBar>
    </Panel>
  );
};

export type WorkflowZoomSelectProps = Omit<PanelProps, "children">;

const BEST_FIT = "best-fit";

/**
 * A zoom menu in a panel on the canvas: "Best fit", then every 50% between
 * the canvas's `minZoom` and `maxZoom`.
 */
export const WorkflowZoomSelect = ({
  position = "bottom-left",
  ...props
}: WorkflowZoomSelectProps) => {
  const { zoomTo, fitView } = useReactFlow();
  const levels = useOptionsStore(
    useShallow(({ minZoom, maxZoom }) => {
      const values: string[] = [];
      for (
        let percent = Math.ceil(minZoom * 100);
        percent <= Math.floor(maxZoom * 100);
        percent += 50
      ) {
        values.push(String(percent / 100));
      }

      return values;
    })
  );

  return (
    <Panel position={position} {...props}>
      <View width={140}>
        <Select
          size="sm"
          searchable={false}
          placeholder="Zoom"
          aria-label="Zoom"
          onChange={(event: CustomEvent<string | null>) => {
            if (event.detail === BEST_FIT) {
              void fitView({ duration: 300 });
            } else if (event.detail) {
              void zoomTo(Number(event.detail), { duration: 300 });
            }
          }}>
          <Select.TextBox>
            <Select.TextBox.Value placeholder="Zoom" />
          </Select.TextBox>
          <Select.Items>
            <Select.Items.Item index={0} value={BEST_FIT}>
              Best fit
            </Select.Items.Item>
            {levels.map((level, index) => (
              <Select.Items.Item key={level} index={index + 1} value={level}>
                {`${Math.round(Number(level) * 100)}%`}
              </Select.Items.Item>
            ))}
          </Select.Items>
        </Select>
      </View>
    </Panel>
  );
};

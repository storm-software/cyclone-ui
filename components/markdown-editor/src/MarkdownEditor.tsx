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
import type { IconProps } from "@cyclone-ui/icons";
import { Edit, LayoutSidebar, Watch } from "@cyclone-ui/icons";
import { InputValue } from "@cyclone-ui/input/InputValue";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { ToggleText } from "@cyclone-ui/toggle";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import type { ViewProps } from "@tamagui/core";
import { View } from "@tamagui/core";
import { useControllableState } from "@tamagui/use-controllable-state";
import type { ComponentType, ReactNode } from "react";
import { useDeferredValue } from "react";
import { MarkdownPreview } from "./MarkdownPreview";
import { countMarkdownWords } from "./utils";

/** The source alone, the source beside its preview, or the preview alone. */
export type MarkdownEditorView = "write" | "split" | "preview";

const VIEWS: {
  value: MarkdownEditorView;
  label: string;
  icon: ComponentType<IconProps>;
}[] = [
  { value: "write", label: "Write", icon: Edit },
  { value: "split", label: "Split", icon: LayoutSidebar },
  { value: "preview", label: "Preview", icon: Watch }
];

export interface MarkdownEditorProps extends Omit<ViewProps, "children"> {
  /** The document's name, such as `streaming-meter.md`, in the header. */
  title?: ReactNode;
  /** The Markdown source. Makes the editor controlled. */
  value?: string;
  /** The source when uncontrolled. */
  defaultValue?: string;
  /** Called with the source as it is edited. */
  onValueChange?: (value: string) => void;
  /** The view. Makes it controlled. */
  view?: MarkdownEditorView;
  /** The view when uncontrolled. Defaults to `split`. */
  defaultView?: MarkdownEditorView;
  /** Called with the view when another is picked. */
  onViewChange?: (view: MarkdownEditorView) => void;
  /** Shown in an empty source. */
  placeholder?: string;
  /** Show the source without letting it be edited. */
  readOnly?: boolean;
  /**
   * Fills the page edge to edge: drops the outer border and rounded corners,
   * for a full-screen layout.
   *
   * @defaultValue false
   */
  fullScreen?: boolean;
}

const Pane = ({ label, children, ...props }: ViewProps & { label: string }) => (
  <View
    group="pane"
    flex={1}
    minWidth={0}
    minHeight={0}
    gap="lg"
    paddingTop="2xl"
    {...props}>
    <BodyText
      size="xs"
      color="subtle group-focus-within/pane:emphasis"
      paddingHorizontal="4xl">
      {label}
    </BodyText>
    {children}
  </View>
);

/**
 * A Markdown editor with Write, Split and Preview views: a monospace source
 * text box, the rendered page (see `MarkdownPreview`) or both side by side
 * (stacked on small screens). The header shows the document's `title` and a
 * live word count.
 */
export const MarkdownEditor = ({
  title,
  value: valueProp,
  defaultValue = "",
  onValueChange,
  view: viewProp,
  defaultView = "split",
  onViewChange,
  placeholder = "Write Markdown…",
  readOnly = false,
  fullScreen = false,
  ...props
}: MarkdownEditorProps) => {
  const [value, setValue] = useControllableState({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: onValueChange
  });
  const [view, setView] = useControllableState({
    prop: viewProp,
    defaultProp: defaultView,
    onChange: onViewChange
  });
  // Typing stays responsive while a long preview re-renders.
  const preview = useDeferredValue(value);
  const words = countMarkdownWords(value);

  return (
    <View
      minHeight={320}
      overflow="hidden"
      borderWidth={fullScreen ? 0 : 1}
      borderColor="hairline"
      borderRadius={fullScreen ? 0 : "container"}
      backgroundColor="surface"
      {...props}>
      <View
        render="header"
        flexDirection="row"
        flexWrap="wrap"
        alignItems="center"
        justifyContent="space-between"
        gap="2xl"
        paddingVertical="2xl"
        paddingHorizontal="4xl"
        borderBottomWidth={1}
        borderColor="hairline"
        backgroundColor="elevated">
        <View minWidth={0} gap="xs">
          {title ? (
            <BodyText
              render="h2"
              size="sm"
              color="emphasis"
              fontWeight="500"
              numberOfLines={1}>
              {title}
            </BodyText>
          ) : null}
          <View flexDirection="row" gap="3xl">
            <BodyText size="xs" color="subtle">
              {words} {words === 1 ? "word" : "words"}
            </BodyText>
            <BodyText size="xs" color="subtle">
              Markdown
            </BodyText>
          </View>
        </View>
        <ToggleGroup
          aria-label="View"
          size="sm"
          allowEmpty={false}
          value={view}
          onValueChange={next => setView(next as MarkdownEditorView)}>
          {VIEWS.map(({ value: item, label, icon: Icon }) => (
            <ToggleGroup.Item key={item} value={item} gap="lg">
              {(pressed: boolean) => (
                <>
                  <ToggleText display="flex" active={pressed}>
                    <Icon aria-hidden={true} size={16} color="currentColor" />
                  </ToggleText>
                  <ToggleText textSize="sm" active={pressed}>
                    {label}
                  </ToggleText>
                </>
              )}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup>
      </View>
      <View flex={1} minHeight={0} flexDirection="row max-sm:column">
        {view === "preview" ? null : (
          <Pane label="Source">
            <InputValue
              render="textarea"
              type="textarea"
              aria-label="Markdown source"
              spellCheck={false}
              placeholder={placeholder}
              readOnly={readOnly}
              value={value}
              onChange={(event: CustomEvent<string>) => setValue(event.detail)}
              flex={1}
              cursor="text"
              fontFamily="code"
              fontSize={13}
              lineHeight="20px"
              paddingBottom="4xl"
              style={{ resize: "none" }}
            />
          </Pane>
        )}
        {view === "write" ? null : (
          <Pane
            label="Preview"
            role="region"
            aria-label="Preview"
            borderColor="hairline"
            {...(view === "split" && {
              borderLeftWidth: "1px max-sm:0px",
              borderTopWidth: "0px max-sm:1px"
            })}>
            <ScrollView size="lg" flex={1}>
              <MarkdownPreview
                source={preview}
                width="100%"
                maxWidth={view === "preview" ? 672 : undefined}
                alignSelf="center"
                paddingHorizontal="4xl"
                paddingBottom="4xl"
              />
              {preview.trim() ? null : (
                <BodyText size="sm" color="subtle" paddingHorizontal="4xl">
                  Nothing to preview
                </BodyText>
              )}
            </ScrollView>
          </Pane>
        )}
      </View>
    </View>
  );
};

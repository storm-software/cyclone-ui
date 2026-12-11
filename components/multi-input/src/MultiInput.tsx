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

import { ContextMenu } from "@cyclone-ui/context-menu";
import { useFormControl } from "@cyclone-ui/helpers";
import { highlightMatches } from "@cyclone-ui/search-input";
import type { TagPickerProps } from "@cyclone-ui/tag-picker";
import { TagPicker } from "@cyclone-ui/tag-picker";
import { createStyledHOC, Theme } from "@tamagui/core";
import type { MouseEvent, ReactNode } from "react";
import { useCallback, useEffect, useId, useMemo, useState } from "react";

const NO_VALUES: string[] = [];
const NO_SUGGESTIONS: readonly string[] = [];

// Drop typed text that isn't a suggestion. A rejected edit (a suggestion
// swapped for free text) keeps the current list.
const withoutCustomValues = (
  next: readonly string[],
  current: readonly string[],
  suggestions: readonly string[]
): readonly string[] => {
  let rejected = false;
  const resolved: string[] = [];

  for (const item of next) {
    if (current.includes(item)) {
      resolved.push(item);
      continue;
    }

    const match = suggestions.find(
      suggestion =>
        suggestion.toLocaleLowerCase() === item.trim().toLocaleLowerCase()
    );
    if (match && !resolved.includes(match)) {
      resolved.push(match);
      continue;
    }

    rejected = true;
  }

  if (rejected && current.some(item => !resolved.includes(item))) {
    return current;
  }

  return resolved;
};

const renderSuggestionText = (suggestion: string, query: string) => (
  <ContextMenu.Item.Text whiteSpace="nowrap" color="ink">
    {highlightMatches(suggestion, query)}
  </ContextMenu.Item.Text>
);

// Keeps focus in the text box when a suggestion is clicked.
const preventFocusLoss = (event: MouseEvent<HTMLElement>) =>
  event.preventDefault();

export interface MultiInputOwnProps {
  /**
   * Values offered while the user types. Matching is case-insensitive, and
   * values already added are left out.
   */
  suggestions?: readonly string[];

  /**
   * Only offer suggestions that contain the typed text. Pass a function to
   * match them another way, such as a contact's name for its address: it gets
   * each suggestion, the typed text (trimmed and lowercase) and the current
   * values, to leave out a value added in another form. Turn it off when the
   * suggestions are already matched elsewhere, such as by a search API.
   *
   * @defaultValue true
   */
  filterSuggestions?:
    | boolean
    | ((
        suggestion: string,
        query: string,
        values: readonly string[]
      ) => boolean);

  /**
   * Draws a suggestion's row in the popover. `query` is the typed text, for highlighting matches (see `highlightMatches`).
   *
   * @defaultValue the suggestion on one line, with the typed words highlighted
   */
  renderSuggestion?: (suggestion: string, query: string) => ReactNode;

  /**
   * Allow values that are not in the suggestions list. When false, Enter,
   * paste, and blur only add a suggestion (matched without regard to case).
   *
   * @defaultValue true
   */
  allowAllValues?: boolean;
}

export type MultiInputProps = Omit<
  TagPickerProps,
  "inputValue" | "onInputValueChange" | "inputProps"
> &
  MultiInputOwnProps;

const MultiInputImpl = createStyledHOC(
  TagPicker,
  (
    {
      suggestions = NO_SUGGESTIONS,
      filterSuggestions = true,
      renderSuggestion = renderSuggestionText,
      value: valueProp,
      defaultValue,
      onChange: onChangeProp,
      allowAllValues = true,
      ...props
    }: MultiInputProps,
    forwardedRef
  ) => {
    // The same resolution as `TagPicker`: the field's value inside a `Field`,
    // otherwise `value` or an uncontrolled list kept here. A suggestion is
    // added here, so the values are always passed down.
    const formControl = useFormControl();
    const [uncontrolledValues, setUncontrolledValues] = useState<string[]>(
      () => defaultValue ?? NO_VALUES
    );
    const values =
      valueProp ??
      (formControl
        ? ((formControl.value as string[] | null | undefined) ?? NO_VALUES)
        : uncontrolledValues);
    const disabled = props.disabled ?? formControl?.disabled ?? false;
    const readOnly = props.readOnly ?? formControl?.readOnly ?? false;
    const size = props.size ?? formControl?.size ?? "md";

    // `TagPicker` also passes its changes to the field.
    const handleChange = useCallback(
      (next: string[]) => {
        const resolved = allowAllValues
          ? next
          : withoutCustomValues(next, values, suggestions);
        // TagPicker writes the typed text into the field before this runs.
        if (
          formControl &&
          (resolved.length !== next.length ||
            resolved.some((item, index) => item !== next[index]))
        ) {
          formControl.onChange?.(resolved);
        }

        if (
          resolved.length === values.length &&
          resolved.every((item, index) => item === values[index])
        ) {
          return;
        }

        setUncontrolledValues(resolved as string[]);
        onChangeProp?.(resolved as string[]);
      },
      [allowAllValues, formControl, onChangeProp, suggestions, values]
    );

    const listBoxId = `${useId()}-suggestions`;
    const [draft, setDraft] = useState("");
    const [open, setOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const query = draft.trim().toLocaleLowerCase();

    const filteredSuggestions = useMemo(
      () =>
        Array.from(new Set(suggestions)).filter(
          suggestion =>
            !values.includes(suggestion) &&
            (typeof filterSuggestions === "function"
              ? filterSuggestions(suggestion, query, values)
              : !filterSuggestions ||
                suggestion.toLocaleLowerCase().includes(query))
        ),
      [filterSuggestions, query, suggestions, values]
    );
    const isOpen =
      open && !disabled && !readOnly && filteredSuggestions.length > 0;
    const activeSuggestion = isOpen
      ? filteredSuggestions[activeIndex]
      : undefined;

    const close = useCallback(() => {
      setOpen(false);
      setActiveIndex(-1);
    }, []);

    // Typing opens the suggestions; adding the text as a value clears it,
    // which closes them.
    const handleInputValueChange = useCallback((text: string) => {
      setDraft(text);
      setOpen(Boolean(text.trim()));
      setActiveIndex(-1);
    }, []);

    const handleSelect = useCallback(
      (suggestion: string) => {
        if (!values.includes(suggestion)) {
          const next = [...values, suggestion];
          formControl?.onChange?.(next);
          handleChange(next);
        }

        setDraft("");
        close();
      },
      [close, formControl, handleChange, values]
    );

    // Runs before `TagPicker`'s keys: Enter on a highlighted suggestion adds
    // it instead of the typed text. Tamagui v3 types `onKeyDown` as an
    // intersection of the web and native handlers; this reads the web event.
    const handleKeyDown = useCallback(
      (event: any) => {
        if (event.key === "Escape" || event.key === "Tab") {
          close();
          return;
        }

        if (filteredSuggestions.length === 0) {
          return;
        }

        if (event.key === "ArrowDown") {
          event.preventDefault();
          setOpen(true);
          setActiveIndex(current =>
            current >= filteredSuggestions.length - 1 ? 0 : current + 1
          );
        } else if (event.key === "ArrowUp") {
          event.preventDefault();
          setOpen(true);
          setActiveIndex(current =>
            current <= 0 ? filteredSuggestions.length - 1 : current - 1
          );
        } else if (event.key === "Enter" && activeSuggestion) {
          event.preventDefault();
          handleSelect(activeSuggestion);
        }
      },
      [activeSuggestion, close, filteredSuggestions.length, handleSelect]
    );

    useEffect(() => {
      if (activeIndex >= 0) {
        globalThis.document
          ?.getElementById(`${listBoxId}-option-${activeIndex}`)
          ?.scrollIntoView({ block: "nearest" });
      }
    }, [activeIndex, listBoxId]);

    // The same menu as `SearchInput`, anchored to the whole frame. Focus stays
    // in the text box, so the menu never adapts to a sheet.
    return (
      <ContextMenu
        size={size}
        placement="bottom"
        open={isOpen}
        onOpenChange={(nextOpen: boolean) =>
          nextOpen ? setOpen(true) : close()
        }
        onValueChange={handleSelect}
        shouldAdapt={false}>
        <ContextMenu.Anchor asChild={true}>
          <TagPicker
            ref={forwardedRef}
            tagVariant="ghost"
            {...props}
            value={values}
            onChange={handleChange}
            inputValue={draft}
            onInputValueChange={handleInputValueChange}
            inputProps={{
              role: "combobox",
              "aria-autocomplete": "list",
              "aria-controls": isOpen ? listBoxId : undefined,
              "aria-expanded": isOpen,
              "aria-activedescendant": activeSuggestion
                ? `${listBoxId}-option-${activeIndex}`
                : undefined,
              onKeyDown: handleKeyDown
            }}
          />
        </ContextMenu.Anchor>

        {/* Keeps a validation theme on the field from tinting the options. */}
        <Theme name="base">
          <ContextMenu.Content
            disableFocusScope={true}
            // At least the frame's width, plus 4px on each side.
            minWidth="calc(var(--tamagui-popper-anchor-width) + 8px)">
            <ContextMenu.Content.ScrollView
              id={listBoxId}
              {...({ role: "listbox" } as object)}>
              {filteredSuggestions.map((suggestion, index) => (
                <ContextMenu.Item
                  key={suggestion}
                  id={`${listBoxId}-option-${index}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  tabIndex={-1}
                  value={suggestion}
                  highlighted={index === activeIndex}
                  onMouseDown={preventFocusLoss}>
                  {renderSuggestion(suggestion, draft)}
                </ContextMenu.Item>
              ))}
            </ContextMenu.Content.ScrollView>
          </ContextMenu.Content>
        </Theme>
      </ContextMenu>
    );
  },
  { displayName: "MultiInput" }
);

/**
 * A free-form input for several values, shown as removable pills, with a
 * popover of suggestions as you type (arrow keys to highlight, Enter or a
 * click to add, Escape to dismiss).
 *
 * @remarks
 * Enter adds the typed text as is unless `allowAllValues` is false, in which
 * case only a suggestion is added. ArrowDown in an empty text box lists every
 * suggestion left.
 * Uncontrolled on its own (or controlled with `value`/`onChange`); wrap it in
 * a `Field` to connect it to a form.
 */
export const MultiInput = MultiInputImpl;

// For a custom `renderSuggestion` that matches the default rows' look.
export { highlightMatches };

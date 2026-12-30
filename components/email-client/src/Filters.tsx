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
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import { Close, FilterAlt } from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { Popover } from "@cyclone-ui/popover";
import type { CallbackContext, FieldAtoms } from "@cyclone-ui/state/form";
import { Toggle } from "@cyclone-ui/toggle";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import type { ViewProps } from "@tamagui/core";
import { getMedia, isWeb, styled, View } from "@tamagui/core";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from "react";
import { EmailClientIconButton } from "./parts";
import type {
  EmailClientFilter,
  EmailClientFilterField,
  EmailClientFilterPreset
} from "./types";
import {
  createFilter,
  describeFilter,
  EMAIL_CLIENT_FILTER_FIELDS,
  EMAIL_CLIENT_FILTER_PRESETS,
  isFilterComplete,
  isSameFilters
} from "./utils";

const ChipTrigger = styled(View, {
  render: "button",
  // Not typed on a styled View; keeps the trigger from submitting a form.
  ...({ type: "button" } as object),
  flexDirection: "row",
  alignItems: "center",
  gap: "lg",
  minWidth: 0,
  paddingVertical: "lg",
  paddingLeft: "2xl",
  cursor: "pointer",
  backgroundColor: "transparent",
  borderWidth: 0,
  borderRadius: "tag",
  outlineStyle: "solid",
  outlineColor: "primary",
  outlineOffset: -2,
  outlineWidth: "0px focus-visible:2px"
});

/** A text or number filter's value, typed in the chip's popover. */
const FilterValueInput = ({
  filter,
  onValueChange
}: {
  filter: EmailClientFilter;
  onValueChange: (value: string) => void;
}) => {
  const spec = EMAIL_CLIENT_FILTER_FIELDS[filter.field];
  const inputRef = useRef<HTMLDivElement>(null);

  // The popover focuses its frame; the value is what a new filter needs. Not in
  // a bottom sheet (`Popover`'s `max-sm`), which the on-screen keyboard would
  // open along with. `useMedia` isn't settled on the first render.
  useEffect(() => {
    if (isWeb && !(getMedia() as Record<string, boolean>)["max-sm"]) {
      inputRef.current?.querySelector("input")?.focus();
    }
  }, []);

  return (
    <View ref={inputRef as never}>
      <Form
        name={`email-client-filter-${useId()}`}
        initialValues={{ value: filter.value }}>
        <Field
          name="value"
          size="sm"
          clearable={true}
          onChange={({ get, atoms }: CallbackContext<FieldAtoms<string>>) =>
            onValueChange(String(get(atoms.value) ?? ""))
          }>
          <Input>
            <Input.TextBox>
              <Input.TextBox.Value
                aria-label={`${spec.label} value`}
                placeholder={spec.type === "number" ? "0" : "Type to filter"}
                inputMode={spec.type === "number" ? "numeric" : undefined}
              />
            </Input.TextBox>
          </Input>
        </Field>
      </Form>
    </View>
  );
};

interface FilterChipProps {
  filter: EmailClientFilter;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (change: Partial<EmailClientFilter>) => void;
  onRemove: () => void;
}

/** A filter as "Field operator value", which opens an editor, and a remove button. */
const FilterChip = ({
  filter,
  open,
  onOpenChange,
  onChange,
  onRemove
}: FilterChipProps) => {
  const spec = EMAIL_CLIENT_FILTER_FIELDS[filter.field];
  const [label, operator, value] = describeFilter(filter);

  return (
    <View
      role="listitem"
      flexDirection="row"
      alignItems="center"
      minWidth={0}
      maxWidth="100%"
      borderWidth={1}
      borderColor="hairline"
      borderRadius="tag"
      backgroundColor="surface">
      <Popover
        size="sm"
        placement="bottom-start"
        open={open}
        onOpenChange={onOpenChange}>
        <Popover.Trigger asChild={true}>
          <ChipTrigger
            aria-label={`Edit filter: ${label} ${operator} ${value || "anything"}`}>
            <BodyText size="sm" color="subtle" flexShrink={0}>
              {label}
            </BodyText>
            <BodyText size="sm" color="subtle" flexShrink={0}>
              {operator}
            </BodyText>
            <BodyText
              size="sm"
              color="emphasis"
              fontWeight="500"
              numberOfLines={1}>
              {value || "…"}
            </BodyText>
          </ChipTrigger>
        </Popover.Trigger>
        <Popover.Content width={280} maxWidth="90vw" padding="3xl" gap="2xl">
          <BodyText size="sm" color="emphasis" fontWeight="600">
            {spec.label}
          </BodyText>
          <ToggleGroup
            aria-label="Operator"
            size="sm"
            fluid={true}
            allowEmpty={false}
            value={filter.operator}
            onValueChange={next => {
              if (typeof next === "string") {
                onChange({ operator: next });
              }
            }}>
            {spec.operators.map(([key, text]) => (
              <ToggleGroup.Item key={key} value={key}>
                {text}
              </ToggleGroup.Item>
            ))}
          </ToggleGroup>
          {spec.options ? (
            <View
              role="group"
              aria-label={`${spec.label} value`}
              flexDirection="row"
              flexWrap="wrap"
              gap="lg">
              {spec.options.map(([key, text]) => (
                <Toggle
                  key={key}
                  size="sm"
                  rounded={true}
                  pressed={filter.value === key}
                  onPressedChange={() => onChange({ value: key })}>
                  {text}
                </Toggle>
              ))}
            </View>
          ) : (
            <FilterValueInput
              filter={filter}
              onValueChange={next => onChange({ value: next })}
            />
          )}
        </Popover.Content>
      </Popover>
      <EmailClientIconButton
        label={`Remove ${label} filter`}
        color="subtle"
        onPress={onRemove}>
        <Close />
      </EmailClientIconButton>
    </View>
  );
};

interface EmailClientFiltersContextValue {
  filters: EmailClientFilter[];
  /**
   * Changes the filters from the latest ones, even in a handler a render
   * behind. Return the same array to change nothing.
   */
  setFilters: (
    update: (filters: EmailClientFilter[]) => EmailClientFilter[]
  ) => void;
  /** The index of the filter whose editor is open. */
  editing: number | null;
  setEditing: (index: number | null) => void;
}

const NO_FILTERS: EmailClientFilter[] = [];

/** The client's filters, shared by the Header's Add filter button and the List. */
export const EmailClientFiltersContext =
  createContext<EmailClientFiltersContextValue>({
    filters: NO_FILTERS,
    setFilters: () => {},
    editing: null,
    setEditing: () => {}
  });

export interface EmailClientFiltersProps {
  /** The list's filters. Makes them controlled. */
  filters?: EmailClientFilter[];
  /** The initial filters when uncontrolled. */
  defaultFilters?: EmailClientFilter[];
  /**
   * Called when the filters change. A list paged elsewhere should filter
   * before paging, with `filterEmails`.
   */
  onFiltersChange?: (filters: EmailClientFilter[]) => void;
}

/** The filters' state, for the client's root to provide. */
export const useEmailClientFiltersState = ({
  filters: controlled,
  defaultFilters = NO_FILTERS,
  onFiltersChange
}: EmailClientFiltersProps): EmailClientFiltersContextValue => {
  const [own, setOwn] = useState(defaultFilters);
  const [editing, setEditing] = useState<number | null>(null);
  const filters = controlled ?? own;
  // A typed value reports through the field's handler, which can be one
  // render behind; changes apply to the latest filters.
  const filtersRef = useRef(filters);
  const onChangeRef = useRef(onFiltersChange);
  useEffect(() => {
    filtersRef.current = filters;
    onChangeRef.current = onFiltersChange;
  });
  const setFilters = useCallback(
    (update: (filters: EmailClientFilter[]) => EmailClientFilter[]) => {
      const next = update(filtersRef.current);
      if (next !== filtersRef.current) {
        filtersRef.current = next;
        setOwn(next);
        onChangeRef.current?.(next);
      }
    },
    []
  );

  return useMemo(
    () => ({ filters, setFilters, editing, setEditing }),
    [filters, setFilters, editing]
  );
};

/** Opens a menu of the fields to filter by; picking one adds a filter. */
export const EmailClientAddFilterButton = () => {
  const { setFilters, setEditing } = use(EmailClientFiltersContext);
  const [open, setOpen] = useState(false);
  // Focus goes to the new filter's editor, not back to this button.
  const pickedRef = useRef(false);

  return (
    <ContextMenu
      size="sm"
      placement="bottom-end"
      open={open}
      onOpenChange={(next: boolean) => {
        pickedRef.current = false;
        setOpen(next);
      }}
      onValueChange={(field: string) => {
        pickedRef.current = true;
        setOpen(false);
        setFilters(current => {
          // Opens the new filter's editor.
          setEditing(current.length);

          return [...current, createFilter(field as EmailClientFilterField)];
        });
      }}>
      <ContextMenu.Trigger asChild={true}>
        <Button variant="ghost" size="sm" circular={true} flexGrow={0} flexShrink={0}>
          <Button.Icon>
            <FilterAlt />
          </Button.Icon>
        </Button>
      </ContextMenu.Trigger>
      <ContextMenu.Content
        onCloseAutoFocus={(event: { cancel: () => void }) => {
          if (pickedRef.current) {
            event.cancel();
          }
        }}>
        <ContextMenu.Content.ScrollView>
          {Object.entries(EMAIL_CLIENT_FILTER_FIELDS).map(([field, spec]) => (
            <ContextMenu.Item key={field} value={field} aria-label={spec.label}>
              <ContextMenu.Item.Text>{spec.label}</ContextMenu.Item.Text>
            </ContextMenu.Item>
          ))}
        </ContextMenu.Content.ScrollView>
      </ContextMenu.Content>
    </ContextMenu>
  );
};

export interface EmailClientFilterBarProps extends ViewProps {
  /** The views shown first. Pass `[]` to hide them. */
  presets?: EmailClientFilterPreset[];
}

/**
 * The client's filters, under the `Header`'s search box: views (such as
 * Unread) that replace them, and a chip per filter that opens an editor for
 * its operator and value, with a Clear all button, and an Add filter button
 * beside the views.
 */
export const FilterBar = ({
  presets = EMAIL_CLIENT_FILTER_PRESETS,
  ...props
}: EmailClientFilterBarProps) => {
  const { filters, setFilters, editing, setEditing } = use(
    EmailClientFiltersContext
  );
  const preset = presets.findIndex(item =>
    isSameFilters(item.filters, filters)
  );
  const update = (index: number, change: Partial<EmailClientFilter>) =>
    setFilters(current => {
      const filter = current[index];

      return filter &&
        Object.entries(change).some(
          ([key, next]) => filter[key as keyof EmailClientFilter] !== next
        )
        ? current.map((item, at) =>
            at === index ? { ...item, ...change } : item
          )
        : current;
    });
  const remove = (index: number) => {
    setEditing(null);
    setFilters(current => current.filter((_, at) => at !== index));
  };

  return (
    <View gap="xl" paddingBottom="3xl" {...props}>
      <View flexDirection="row" alignItems="center" gap="xl">
        {presets.length > 0 ? (
          // Scrolls sideways when the list is too narrow for every view.
          <View flexShrink={1} minWidth={0} overflowX="auto">
            <ToggleGroup
              aria-label="Views"
              size="sm"
              variant="quaternary"
              alignSelf="flex-start"
              value={preset === -1 ? null : String(preset)}
              onValueChange={next => {
                if (typeof next === "string") {
                  setEditing(null);
                  setFilters(
                    () => presets[Number(next)]?.filters ?? NO_FILTERS
                  );
                }
              }}>
              {presets.map((item, index) => (
                <ToggleGroup.Item key={item.label} value={String(index)}>
                  {item.label}
                </ToggleGroup.Item>
              ))}
            </ToggleGroup>
          </View>
        ) : null}
        <EmailClientAddFilterButton />
      </View>
      {filters.length > 0 ? (
        <View
          role="list"
          aria-label="Filters"
          flexDirection="row"
          flexWrap="wrap"
          alignItems="center"
          gap="xl">
          {filters.map((filter, index) => (
            <FilterChip
              // eslint-disable-next-line react/no-array-index-key
              key={`${filter.field}-${index}`}
              filter={filter}
              open={editing === index}
              onOpenChange={open => {
                if (open) {
                  setEditing(index);
                  return;
                }
                setEditing(null);
                // A filter closed without a value would match everything.
                setFilters(current =>
                  current[index] && !isFilterComplete(current[index])
                    ? current.filter((_, at) => at !== index)
                    : current
                );
              }}
              onChange={change => update(index, change)}
              onRemove={() => remove(index)}
            />
          ))}
          <Button
            variant="ghost"
            size="sm"
            flexGrow={0}
            onPress={() => {
              setEditing(null);
              setFilters(() => NO_FILTERS);
            }}>
            <Button.Text>Clear all</Button.Text>
          </Button>
        </View>
      ) : null}
    </View>
  );
};

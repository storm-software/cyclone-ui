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
import type { FormControlSize } from "@cyclone-ui/helpers";
import {
  FormControlContext,
  formSizeVariants,
  getFormControlAriaProps,
  getFormFontSize,
  getFormSizeScale,
  getSized,
  getSpaced,
  useFieldHasValidationMessage,
  useFormControl
} from "@cyclone-ui/helpers";
import { ChevronDown, ChevronUp, Close, DragVertical } from "@cyclone-ui/icons";
import { VisuallyHidden } from "@cyclone-ui/visually-hidden";
import type { GetProps } from "@tamagui/core";
import {
  createStyledHOC,
  isWeb,
  styled,
  Text,
  View,
  withStaticProperties
} from "@tamagui/core";
import type {
  DragEvent,
  FocusEvent,
  KeyboardEvent,
  ReactElement,
  ReactNode
} from "react";
import {
  Children,
  createContext,
  isValidElement,
  use,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState
} from "react";

const ITEM_ATTRIBUTE = "data-reorder-item";
const CONTROL_ATTRIBUTE = "data-reorder-control";

/** An item's controls that move it, and can take focus after a change. */
type ReorderControl = "handle" | "up" | "down";

// Touch and small screens get up and down buttons in place of the drag
// handle: browsers drag poorly, if at all, with a finger.
const HANDLE_DISPLAY = "flex touchable:none max-sm:none";
const ARROWS_DISPLAY = "none touchable:flex max-sm:flex";

// The smallest target a finger can press (WCAG 2.5.8), at any `size`.
const MIN_TARGET_SIZE = 24;

interface ReorderContextValue {
  size: FormControlSize;
  disabled: boolean;
  /** Neither disabled nor read-only. */
  interactive: boolean;
  removable: boolean;
  /** The id of the handles' keyboard instructions. */
  instructionsId: string;
  /** The shown items' values, in order. */
  values: readonly string[];
  /** The value of the item being dragged. */
  dragging: string | null;
  /** The item to draw the drop line on, and its edge. */
  dropLine: { value: string; edge: "top" | "bottom" } | null;
  startDrag: (value: string) => void;
  /** Ends a drag, dropped or not. */
  endDrag: () => void;
  /**
   * Moves the item at `from` to `to`, its index among the other items, then
   * focuses the first of its `focus` controls that can take focus.
   */
  move: (from: number, to: number, focus?: readonly ReorderControl[]) => void;
  remove: (index: number) => void;
}

const ReorderContext = createContext<ReorderContextValue | null>(null);

/** The elements of `list`'s items, in order. */
const getItemElements = (list: HTMLElement) =>
  Array.from(list.children).filter((child): child is HTMLElement =>
    child.hasAttribute(ITEM_ATTRIBUTE)
  );

/**
 * Where the item `value` dragged over `list` at `clientY` would land among
 * the other items: before the first one whose middle is below the pointer.
 */
const getDropIndex = (list: HTMLElement, clientY: number, value: string) => {
  const others = getItemElements(list).filter(
    item => item.getAttribute(ITEM_ATTRIBUTE) !== value
  );
  const index = others.findIndex(item => {
    const { top, height } = item.getBoundingClientRect();

    return clientY < top + height / 2;
  });

  return index === -1 ? others.length : index;
};

/**
 * A semi-transparent copy of `item` for the drag image that follows the
 * pointer, until the next frame. Chrome leaves the dragged element's own
 * opacity out of its drag image, so the copy is wrapped and the wrapper
 * dragged. It sits under the item, in the list so it keeps the theme.
 */
const createDragGhost = (item: HTMLElement) => {
  const { left, top, width, height } = item.getBoundingClientRect();
  const ghost = document.createElement("div");
  ghost.setAttribute("aria-hidden", "true");
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
    zIndex: "-1",
    pointerEvents: "none"
  });
  const copy = item.cloneNode(true) as HTMLElement;
  copy.removeAttribute(ITEM_ATTRIBUTE);
  for (const element of [copy, ...copy.querySelectorAll("[id]")]) {
    element.removeAttribute("id");
  }
  Object.assign(copy.style, { width: "100%", height: "100%", opacity: "0.5" });
  ghost.append(copy);
  item.parentElement?.append(ghost);

  return ghost;
};

const ReorderItemText = styled(BodyText, {
  displayName: "ReorderItemText",
  color: "emphasis",
  fontSize: "md",
  variants: {
    size: styled.dynamic<FormControlSize>(
      formSizeVariants((size, env) => getFormFontSize(size, env, "md"))
    )
  } as const
});

// Under the item's text, like a radio group item's description.
const ReorderItemDetails = styled(BodyText, {
  displayName: "ReorderItemDetails",
  color: "ink",
  fontSize: "md",
  variants: {
    size: styled.dynamic<FormControlSize>(
      formSizeVariants((size, env) => getFormFontSize(size, env, "md"))
    )
  } as const
});

// A line with a ring at its start, across the edge of the item it's drawn on.
// On the list's own edge it sits just inside, where the frame won't clip it.
const ReorderDropLine = ({
  edge,
  inset,
  outer
}: {
  edge: "top" | "bottom";
  inset: number;
  outer: boolean;
}) => (
  <View
    aria-hidden={true}
    theme="brand"
    position="absolute"
    zIndex={1}
    left={inset}
    right={inset}
    {...{ [edge]: outer ? 3 : -1 }}
    height={2}
    backgroundColor="primary"
    pointerEvents="none">
    <View
      position="absolute"
      left={-4}
      top={-3}
      width={8}
      height={8}
      borderRadius="full"
      borderWidth={2}
      borderColor="primary"
      backgroundColor="surface"
    />
  </View>
);

const ReorderItemFrame = styled(View, {
  displayName: "ReorderItem",
  position: "relative",
  flexDirection: "row",
  alignItems: "center",
  borderColor: "hairline",
  backgroundColor: "surface"
});

export type ReorderItemProps = Omit<
  GetProps<typeof ReorderItemFrame>,
  "children"
> & {
  /** Identifies the item in the list's value. Unique in the list. */
  value: string;
  /**
   * The item's name for its handle, its remove button and the screen reader
   * announcements. Defaults to `children` when it is a string, otherwise to
   * `value`.
   */
  label?: string;
  /**
   * Shows the remove button for this item, over the list's `removable`.
   */
  removable?: boolean;
  /** Text shown under the item's content, like a radio group item's. */
  description?: ReactNode;
  /** The item's content. A string is drawn as body text. */
  children?: ReactNode;
};

const getItemLabel = ({
  label,
  value,
  children
}: Pick<ReorderItemProps, "label" | "value" | "children">) =>
  label ?? (typeof children === "string" ? children : value);

/**
 * An item of the list: any content (`children`) between a drag handle on its
 * left and, when removable, a remove button on its right that shows on hover.
 */
const ReorderItem = createStyledHOC(
  ReorderItemFrame,
  (
    {
      value,
      label: labelProp,
      removable: removableProp,
      description,
      children,
      ...props
    }: ReorderItemProps,
    forwardedRef
  ) => {
    const reorder = use(ReorderContext);
    if (!reorder) {
      throw new Error("Reorder.Item must be rendered in a Reorder.");
    }

    const { size, disabled, interactive, values, dragging, dropLine } = reorder;
    const index = values.indexOf(value);
    const label = getItemLabel({ label: labelProp, value, children });
    const removable = (removableProp ?? reorder.removable) && interactive;
    const isDragging = dragging === value;
    const scale = getFormSizeScale(size);
    const inset = getSpaced("xl") * scale;
    const controlSize = getSized("8xl") * scale;
    const arrowSize = Math.max(getSized("6xl") * scale, MIN_TARGET_SIZE);

    const dragHandlers =
      interactive && isWeb
        ? {
            draggable: true,
            onDragStart: (event: DragEvent<HTMLElement>) => {
              event.dataTransfer.effectAllowed = "move";
              // Firefox won't start a drag without data.
              event.dataTransfer.setData("text/plain", label);
              // The whole item follows the pointer, not just the handle.
              const item = event.currentTarget.closest<HTMLElement>(
                `[${ITEM_ATTRIBUTE}]`
              );
              const ghost = item ? createDragGhost(item) : null;
              if (item && ghost) {
                const { left, top } = item.getBoundingClientRect();
                event.dataTransfer.setDragImage(
                  ghost,
                  event.clientX - left,
                  event.clientY - top
                );
              }

              // After the browser takes its drag image, which would otherwise
              // show the placeholder, and Chrome cancels a drag whose element
              // changes as it starts.
              requestAnimationFrame(() => {
                ghost?.remove();
                reorder.startDrag(value);
              });
            },
            onDragEnd: reorder.endDrag
          }
        : undefined;

    return (
      <ReorderItemFrame
        ref={forwardedRef}
        role="listitem"
        {...{ [ITEM_ATTRIBUTE]: value }}
        group="reorderItem"
        borderTopWidth={index > 0 ? 1 : 0}
        backgroundColor={
          interactive && !isDragging ? "surface hover:elevated" : "surface"
        }
        {...props}>
        {/* Hidden while dragged, leaving the placeholder in its place. */}
        <View
          flex={1}
          minWidth={0}
          flexDirection="row"
          alignItems="center"
          gap={getSpaced("xl") * scale}
          paddingVertical={inset}
          paddingHorizontal={inset}
          opacity={isDragging ? 0 : 1}>
          {isWeb && (
            <View
              {...{ [CONTROL_ATTRIBUTE]: "handle" }}
              display={HANDLE_DISPLAY}
              role="button"
              tabIndex={interactive ? 0 : undefined}
              aria-label={`Move ${label}`}
              aria-describedby={
                interactive ? reorder.instructionsId : undefined
              }
              aria-disabled={interactive ? undefined : true}
              flexShrink={0}
              width={getSized("6xl") * scale}
              height={controlSize}
              alignItems="center"
              justifyContent="center"
              borderRadius="control"
              cursor={
                interactive ? "grab" : disabled ? "not-allowed" : "default"
              }
              outlineStyle="none"
              boxShadow="none focus-visible:ring-offset"
              transition="200ms"
              onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
                if (!interactive) return;
                const to =
                  event.key === "ArrowUp"
                    ? index - 1
                    : event.key === "ArrowDown"
                      ? index + 1
                      : null;
                if (to === null) return;
                // The arrow keys would also scroll the page.
                event.preventDefault();
                reorder.move(index, to, ["handle"]);
              }}
              {...(dragHandlers as object)}>
              <DragVertical size={getSized("4xl") * scale} color="ink" />
            </View>
          )}

          <View
            display={isWeb ? ARROWS_DISPLAY : "flex"}
            flexShrink={0}
            flexDirection="column"
            alignItems="center">
            {(["up", "down"] as const).map(direction => {
              const to = direction === "up" ? index - 1 : index + 1;
              const off = !interactive || to < 0 || to >= values.length;
              const Icon = direction === "up" ? ChevronUp : ChevronDown;

              return (
                <Button
                  key={direction}
                  {...{ [CONTROL_ATTRIBUTE]: direction }}
                  aria-label={`Move ${label} ${direction}`}
                  variant="ghost"
                  size={arrowSize}
                  width={arrowSize}
                  tight={true}
                  disabled={off}
                  onPress={() =>
                    // At the end of the list, the pressed button turns off:
                    // focus moves to the other one.
                    reorder.move(
                      index,
                      to,
                      direction === "up" ? ["up", "down"] : ["down", "up"]
                    )
                  }>
                  {/* `Button.Icon` would shrink it to fit a text button. */}
                  <Icon
                    size={arrowSize * 0.75}
                    color="ink"
                    // The disabled colors are darker than `ink` in light mode.
                    opacity={off ? 0.4 : 1}
                  />
                </Button>
              );
            })}
          </View>

          <View flex={1} minWidth={0} gap="md">
            {/* Controls in the item (a switch, say) are not this field's. */}
            <FormControlContext value={undefined}>
              {typeof children === "string" ? (
                <ReorderItemText size={size}>{children}</ReorderItemText>
              ) : (
                children
              )}
            </FormControlContext>
            {description != null && description !== "" && (
              <ReorderItemDetails size={size}>{description}</ReorderItemDetails>
            )}
          </View>

          {removable && (
            <View
              flexShrink={0}
              transition="200ms"
              // On native, `focus-within` makes the views in the button take its
              // presses.
              opacity={
                isWeb
                  ? "0 group-hover/reorderItem:1 focus-within:1 touchable:1"
                  : 1
              }>
              <Button
                aria-label={`Remove ${label}`}
                variant="ghost"
                size={controlSize}
                tight={true}
                circular={true}
                onPress={() => reorder.remove(index)}>
                <Button.Icon>
                  <Close variant="bold" />
                </Button.Icon>
              </Button>
            </View>
          )}
        </View>

        {isDragging && (
          <View
            aria-hidden={true}
            position="absolute"
            top={inset / 2}
            right={inset / 2}
            bottom={inset / 2}
            left={inset / 2}
            borderWidth={1}
            borderStyle="dashed"
            borderColor="ink"
            borderRadius="control"
            pointerEvents="none"
          />
        )}

        {dropLine?.value === value && (
          <ReorderDropLine
            edge={dropLine.edge}
            inset={inset}
            // The bottom edge is only drawn on the last item.
            outer={dropLine.edge === "bottom" || index === 0}
          />
        )}
      </ReorderItemFrame>
    );
  },
  { displayName: "ReorderItem" }
);

const ReorderFrame = styled(View, {
  displayName: "Reorder",
  position: "relative",
  width: "100%",
  // Never wider than the container, even with a fixed `width`.
  maxWidth: "100%",
  borderWidth: 1,
  borderColor: "hairline",
  borderRadius: "control",
  backgroundColor: "surface",
  overflow: "hidden",
  variants: {
    disabled: {
      true: {
        opacity: 0.5,
        cursor: "not-allowed"
      }
    }
  } as const,
  defaultVariants: {
    disabled: false
  }
});

type ItemElement = ReactElement<ReorderItemProps>;

export type ReorderProps = Omit<
  GetProps<typeof ReorderFrame>,
  "children" | "defaultValue"
> & {
  /**
   * The `Reorder.Item`s, in any order: `value` sets their order. Without
   * children, the surrounding field's items are shown, by name.
   */
  children?: ReactNode;
  /**
   * The values of the items to show, in order. Items left out are not shown,
   * and values without an item are ignored. Without it, every item is shown
   * in the order of `children`.
   */
  value?: readonly string[];
  /** The initial `value` when uncontrolled. */
  defaultValue?: readonly string[];
  /** Called with the new values after an item is moved or removed. */
  onValueChange?: (value: string[]) => void;
  /** Shows a remove button on each item. `Reorder.Item` can override it. */
  removable?: boolean;
  /** Names the hidden inputs that submit the values with a form. */
  name?: string;
  /** The row, handle, icon and text size. Defaults to `"md"`. */
  size?: FormControlSize;
  /**
   * Turns off dragging, the arrow keys and the remove buttons, and shows the
   * list at half opacity.
   */
  disabled?: boolean;
  /** Turns off dragging, the arrow keys and the remove buttons. */
  readOnly?: boolean;
};

const ReorderImpl = createStyledHOC(
  ReorderFrame,
  (props: ReorderProps, forwardedRef) => {
    // Inside a form control (such as `Field`), any prop left unset falls back
    // to the control's state, which connects the list to the form.
    const formControl = useFormControl();
    const hasValidationMessage = useFieldHasValidationMessage();
    const formOnBlur = formControl?.onBlur;
    const handleBlur = useCallback(
      (event: FocusEvent<HTMLElement>) => {
        // Moving focus between the items stays in the field.
        if (!event.currentTarget.contains(event.relatedTarget)) {
          formOnBlur?.();
        }
      },
      [formOnBlur]
    );
    const {
      children,
      value: valueProp,
      defaultValue,
      onValueChange,
      removable = false,
      name = formControl?.name,
      size = formControl?.size ?? "md",
      disabled = formControl?.disabled ?? false,
      readOnly = formControl?.readOnly ?? false,
      id = formControl?.id ?? formControl?.name,
      "aria-label": ariaLabel,
      // A list is not a labelable element, so it references the field label
      // by id rather than through its `htmlFor`.
      "aria-labelledby": ariaLabelledBy = formControl && !ariaLabel
        ? `${formControl.id ?? formControl.name}-label`
        : undefined,
      onFocus = formControl?.onFocus,
      onBlur = formOnBlur ? handleBlur : undefined,
      ...rest
    } = props;
    const interactive = !disabled && !readOnly;
    const instructionsId = useId();

    const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
    const order =
      valueProp ??
      (formControl
        ? Array.isArray(formControl.value)
          ? (formControl.value as readonly string[])
          : undefined
        : uncontrolledValue);

    const items = formControl?.items;
    const elements: ItemElement[] =
      children == null
        ? (items ?? []).map(item => (
            <ReorderItem
              key={String(item.value)}
              value={String(item.value)}
              description={item.description}>
              {item.name}
            </ReorderItem>
          ))
        : Children.toArray(children).filter(
            (child): child is ItemElement =>
              isValidElement<ReorderItemProps>(child) &&
              child.props.value != null
          );
    const byValue = new Map(
      elements.map(element => [String(element.props.value), element])
    );
    const values =
      order == null
        ? [...byValue.keys()]
        : [...new Set(order)].filter(value => byValue.has(value));

    const [dragging, setDragging] = useState<string | null>(null);
    const [dropIndex, setDropIndex] = useState<number | null>(null);
    const [announcement, setAnnouncement] = useState("");
    // What takes focus after the next render: the first of an item's controls
    // that can (a hidden handle or a turned off button can't), otherwise the
    // list. An empty `value` is the list.
    const focusTargetRef = useRef<{
      value: string;
      controls: readonly ReorderControl[];
    } | null>(null);
    const listRef = useRef<HTMLElement>(null);

    useEffect(() => {
      const target = focusTargetRef.current;
      const list = listRef.current;
      if (target === null || !isWeb || !list) return;
      focusTargetRef.current = null;
      // A moved item's element can lose focus as the browser moves it.
      const item = getItemElements(list).find(
        element => element.getAttribute(ITEM_ATTRIBUTE) === target.value
      );
      const control = target.controls
        .map(name =>
          item?.querySelector<HTMLElement>(`[${CONTROL_ATTRIBUTE}="${name}"]`)
        )
        // Not `activeElement`: a focused button that turns off keeps focus
        // until the browser next renders, then loses it.
        .find(
          element =>
            element &&
            !element.matches(":disabled") &&
            element.getClientRects().length > 0
        );
      (control ?? list).focus();
    });

    const labelOf = (value: string) => {
      const element = byValue.get(value);

      return element ? getItemLabel({ ...element.props, value }) : value;
    };

    const commit = (next: string[], announce: string) => {
      setUncontrolledValue(next);
      formControl?.onChange?.(next);
      onValueChange?.(next);
      setAnnouncement(announce);
    };

    const move = (
      from: number,
      to: number,
      focus?: readonly ReorderControl[]
    ) => {
      const value = values[from];
      if (
        !interactive ||
        value === undefined ||
        from === to ||
        to < 0 ||
        to >= values.length
      ) {
        return;
      }

      const next = values.filter((_, i) => i !== from);
      next.splice(to, 0, value);
      if (focus) focusTargetRef.current = { value, controls: focus };
      commit(
        next,
        `${labelOf(value)} moved to position ${to + 1} of ${next.length}.`
      );
    };

    const remove = (index: number) => {
      const value = values[index];
      if (!interactive || value === undefined) return;

      const next = values.filter((_, i) => i !== index);
      // The remove button leaves with its item: focus the next one.
      focusTargetRef.current = {
        value: next[index] ?? next[index - 1] ?? "",
        controls: ["handle", "up", "down"]
      };
      commit(next, `${labelOf(value)} removed.`);
    };

    const endDrag = () => {
      setDragging(null);
      setDropIndex(null);
    };

    const dragIndex = dragging === null ? -1 : values.indexOf(dragging);
    let dropLine: ReorderContextValue["dropLine"] = null;
    // No line where the item already is: its placeholder shows that.
    if (dragging !== null && dropIndex !== null && dropIndex !== dragIndex) {
      const others = values.filter(value => value !== dragging);
      dropLine =
        dropIndex < others.length
          ? { value: others[dropIndex]!, edge: "top" }
          : { value: others[others.length - 1]!, edge: "bottom" };
    }

    // The list takes the drop anywhere over it.
    const dropHandlers =
      interactive && isWeb
        ? {
            onDragOver: (event: DragEvent<HTMLElement>) => {
              // Not one of this list's items, such as a file from the desktop.
              if (dragging === null) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              setDropIndex(
                getDropIndex(event.currentTarget, event.clientY, dragging)
              );
            },
            onDragLeave: (event: DragEvent<HTMLElement>) => {
              if (
                !event.currentTarget.contains(
                  event.relatedTarget as Node | null
                )
              ) {
                setDropIndex(null);
              }
            },
            onDrop: (event: DragEvent<HTMLElement>) => {
              if (dragging === null) return;
              event.preventDefault();
              // From the pointer, not `dropIndex`, which can lag the last
              // `dragover`.
              const to = getDropIndex(
                event.currentTarget,
                event.clientY,
                dragging
              );
              endDrag();
              move(dragIndex, to);
            }
          }
        : undefined;

    return (
      <ReorderContext
        value={{
          size,
          disabled,
          interactive,
          removable,
          instructionsId,
          values,
          dragging,
          dropLine,
          startDrag: setDragging,
          endDrag,
          move,
          remove
        }}>
        <ReorderFrame
          ref={forwardedRef}
          disabled={disabled}
          borderColor={hasValidationMessage ? "primary" : "hairline"}
          // A little more room below the field's label and details than the
          // field's own gap: the list's top border reads as tight under them.
          marginTop={formControl ? "lg" : undefined}
          {...rest}>
          <View
            ref={listRef as never}
            role="list"
            id={id}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            {...getFormControlAriaProps(formControl)}
            // Takes focus when its last item is removed.
            tabIndex={-1}
            outlineStyle="none"
            onFocus={onFocus}
            onBlur={onBlur}
            {...(dropHandlers as object)}>
            {values.map(value => byValue.get(value))}
          </View>

          {isWeb &&
            name &&
            values.map(value => (
              // In order: a form's data lists them as `getAll(name)`.
              <input key={value} type="hidden" name={name} value={value} />
            ))}
          <VisuallyHidden>
            <Text id={instructionsId}>
              Press the up and down arrow keys to move the item.
            </Text>
          </VisuallyHidden>
          <VisuallyHidden>
            <Text aria-live="polite">{announcement}</Text>
          </VisuallyHidden>
        </ReorderFrame>
      </ReorderContext>
    );
  },
  { displayName: "Reorder" }
);

export const Reorder = withStaticProperties(ReorderImpl, {
  Item: ReorderItem
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`Reorder.Item` is undefined on the server).
 */
export { ReorderItem };

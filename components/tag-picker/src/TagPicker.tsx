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

import type {
  FieldLabelPlacement,
  FieldLabelVariant,
  FormControlSize
} from "@cyclone-ui/helpers";
import {
  FieldNotchedOutline,
  getFieldLabelInset,
  getFormFocusRing,
  getFormFontScale,
  getFormSizeScale,
  getFormSizeToken,
  getSized,
  getSpaced,
  useFieldHasValidationMessage,
  useFieldLabelDefaults,
  useFieldLabelPlacement,
  useFieldShouldShowPlaceholder,
  useFieldVariant,
  useFormControl
} from "@cyclone-ui/helpers";
import type { InputValueProps, InputVariant } from "@cyclone-ui/input";
import {
  ControlUnderline,
  getInputSize,
  Input,
  InputContext
} from "@cyclone-ui/input";
import type { TagSize, TagVariant } from "@cyclone-ui/tag";
import { Tag, TAG_SIZE_SCALE } from "@cyclone-ui/tag";
import { AnimatePresence, PresenceContext } from "@tamagui/animate-presence";
import type { GetProps, TamaguiElement } from "@tamagui/core";
import {
  createStyledHOC,
  styled,
  useComposedRefs,
  useEvent,
  View
} from "@tamagui/core";
import { XStack } from "@tamagui/stacks";
import type { ReactNode, Ref, RefObject } from "react";
import {
  use,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";
import {
  appendTag,
  getTagRemoveButtonLabel,
  normalizeTag,
  removeTag,
  replaceTag
} from "./utilities";

const TAG_PICKER_NAME = "TagPicker";

// A stable empty value while the form has no tags for the field.
const NO_TAGS: string[] = [];

// Like text inputs, a tag picker floats its field label by default.
const FLOATING_LABEL = { variant: "floating" } as const;

const isFormControlSize = (value: unknown): value is FormControlSize =>
  value === "xs" || value === "sm" || value === "md" || value === "lg";

/**
 * The pill, padding and text sizes for a form control size. One row of `sm`
 * pills fills the control's height exactly, so an empty tag select lines up
 * with an `Input` of the same size; `lg` pills make each row taller.
 */
const getTagPickerGeometry = (size: FormControlSize, tagSize: TagSize) => {
  const scale = getFormSizeScale(size);
  const tagScale = TAG_SIZE_SCALE[tagSize];
  const smTagHeight = Math.round(28 * scale);
  // The frame's 1px top and bottom borders sit inside the control height.
  const padding = (getSized(getFormSizeToken(size)) - 2 - smTagHeight) / 2;

  return {
    tagHeight: Math.round(smTagHeight * tagScale),
    padding,
    fontSize: 14 * getFormFontScale(size) * tagScale,
    // Even on both sides: `Tag`'s remove button already pulls itself toward
    // the right edge.
    tagPaddingHorizontal: getSpaced("2xl") * scale * tagScale,
    // The text box's start inset while it is the only item, so its text (and
    // a floating label) lines up with an `Input`'s.
    inputInset: getSpaced("4xl") * scale - padding,
    inputMinWidth: getSized("14xl") * scale
  };
};

// The frame is a plain stack like `Input`'s, and draws the same border, focus
// ring and variants. It grows a row at a time as the pills wrap.
const TagPickerFrame = styled(XStack, {
  displayName: TAG_PICKER_NAME,
  transition: "200ms",
  position: "relative",
  alignItems: "stretch",
  backgroundColor: "surface",
  borderWidth: 1,
  borderColor: "hairline",
  outlineWidth: 0,
  outlineColor: "transparent",
  boxShadow: "none",
  borderRadius: "control",
  cursor: "text",
  // this fixes a flex bug where it overflows container
  minWidth: 0,
  variants: {
    // Styled by the `.resolve` below because the focus ring depends on
    // `variant`.
    focused: styled.dynamic<boolean>(),

    variant: {
      outlined: {},
      underlined: {
        backgroundColor: "transparent",
        borderWidth: 0,
        borderBottomWidth: 1,
        borderRadius: 0
      },
      inlined: {}
    },

    // Kept apart from Tamagui's special `size` prop, as in `Input`.
    frameSize: styled.dynamic<FormControlSize>(),

    labelPlacement: styled.dynamic<FieldLabelPlacement>(),

    // The focus ring depends on it; styled by the `.resolve` below.
    labelVariant: styled.dynamic<FieldLabelVariant>(),

    disabled: {
      true: {
        backgroundColor: "surface-disabled",
        userSelect: "none",
        cursor: "not-allowed"
      }
    }
  } as const,
  defaultVariants: {
    frameSize: "md",
    focused: false,
    disabled: false,
    variant: "outlined"
  }
}).resolve(props => {
  const variant = (props.variant ?? "outlined") as InputVariant;
  const sized = isFormControlSize(props.frameSize)
    ? getInputSize(props.frameSize)
    : undefined;
  // `FieldNotchedOutline` draws a notched field's border instead; the
  // padding keeps the content where the border left it.
  const notched = props.labelPlacement === "border";

  return {
    // Focus ring: underlined and inlined pickers show their underline instead.
    boxShadow:
      props.focused && (variant === "outlined" || variant === "inlined")
        ? getFormFocusRing(
            props.frameSize as FormControlSize | undefined,
            props.labelVariant as FieldLabelVariant | undefined
          )
        : undefined,
    minHeight: sized?.minHeight,
    borderWidth: notched ? 0 : undefined,
    padding: notched ? 1 : undefined,
    // underlined pickers round only their top corners; inlined ones own theirs.
    ...(variant === "outlined" || variant === "inlined"
      ? { borderRadius: sized?.borderRadius }
      : {})
  };
});

const TagPickerContent = styled(XStack, {
  displayName: TAG_PICKER_NAME,
  flex: 1,
  minWidth: 0,
  flexWrap: "wrap",
  alignItems: "center",
  alignContent: "center"
});

// A pill springs in from 40% with an overshooting ease and leaves with a quick
// scale-down fade. Naming `enter` and `exit` in the object form gives each its
// own timing, and keeps a hover restyle mid-animation from snapping it (see
// `InputSeparator`).
const TagPickerItemFrame = styled(View, {
  displayName: "TagPickerItem",
  transition: {
    duration: "150ms",
    enter: "320ms cubic-bezier(0.34, 1.56, 0.64, 1)",
    exit: "150ms ease-in"
  },
  // `scale` keeps a resting value: a conditional-only transform animates
  // from `scale(0)`.
  opacity: "1 exit:0",
  scale: "1 exit:0.6",
  // A pill longer than a row truncates its text instead of overflowing.
  maxWidth: "100%",
  variants: {
    // Only tags added after the select mounts spring in; the tags it mounts
    // with are already in place.
    pop: {
      true: {
        opacity: "1 enter:0 exit:0",
        scale: "1 enter:0.4 exit:0.6"
      }
    }
  } as const,
  defaultVariants: {
    pop: false
  }
});

// Shared by every pill: measuring text needs a 2D context, not a canvas in
// the page.
let textContext: CanvasRenderingContext2D | null | undefined;

/** The width of `text` in `element`'s font. */
const measureText = (text: string, element: HTMLElement) => {
  textContext ??= document.createElement("canvas").getContext("2d");
  if (!textContext) {
    return 0;
  }

  const style = getComputedStyle(element);
  textContext.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  textContext.letterSpacing =
    style.letterSpacing === "normal" ? "0px" : style.letterSpacing;

  return textContext.measureText(text).width;
};

/**
 * Whether a pill fits its row showing `text` in full: the row's width against
 * the pill's width less its text, plus the width of `text`. None of these
 * change with the text shown, so swapping in shorter text can't flip it back.
 * Always `true` for no `text`, and without the DOM.
 */
const useFitsRow = (
  itemRef: RefObject<TamaguiElement | null>,
  textRef: RefObject<TamaguiElement | null>,
  text: string | undefined
) => {
  const [fits, setFits] = useState(true);

  // A layout effect: the observer's first call runs before the first paint,
  // so a pill that doesn't fit never shows its full text.
  useLayoutEffect(() => {
    const item = itemRef.current as HTMLElement | null;
    const row = item?.parentElement;
    if (!text || !item || !row || typeof ResizeObserver === "undefined") {
      return;
    }

    const measure = () => {
      // Unset while the tag is edited.
      const textElement = textRef.current as HTMLElement | null;
      if (!textElement) {
        return;
      }

      const rowStyle = getComputedStyle(row);
      const available =
        row.clientWidth -
        Number.parseFloat(rowStyle.paddingLeft) -
        Number.parseFloat(rowStyle.paddingRight);

      setFits(
        item.offsetWidth -
          textElement.offsetWidth +
          measureText(text, textElement) <=
          available + 0.5
      );
    };

    // Called as observing starts and on every resize: the row's, and the
    // pill's own when its other content (an avatar) changes.
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    observer.observe(item);
    // Text measured before a web font loads is measured in the fallback.
    let active = true;
    void document.fonts?.ready.then(() => active && measure());

    return () => {
      active = false;
      observer.disconnect();
    };
  }, [itemRef, textRef, text]);

  return !text || fits;
};

interface TagPickerItemProps {
  tag: string;
  shortText: string | undefined;
  start: ReactNode;
  disabled: boolean;
  readOnly: boolean;
  tagVariant: TagVariant;
  tagSize: TagSize;
  removeButtonLabel: string;
  geometry: ReturnType<typeof getTagPickerGeometry>;
  onRemove: (tag: string) => void;
  onEdit: (tag: string, draft: string) => void;
}

const TagPickerItem = ({
  tag,
  shortText,
  start,
  disabled,
  readOnly,
  tagVariant,
  tagSize,
  removeButtonLabel,
  geometry,
  onRemove,
  onEdit
}: TagPickerItemProps) => {
  const itemRef = useRef<TamaguiElement>(null);
  const textRef = useRef<TamaguiElement>(null);
  const hasShortText = shortText !== undefined && shortText !== tag;
  const fits = useFitsRow(itemRef, textRef, hasShortText ? tag : undefined);
  // `AnimatePresence initial={false}` marks the pills it mounts with.
  const pop = use(PresenceContext)?.initial !== false;

  return (
    <TagPickerItemFrame ref={itemRef} pop={pop}>
      <Tag
        variant={tagVariant}
        size={tagSize}
        removable={!disabled && !readOnly}
        editable={!disabled && !readOnly}
        editInputLabel={`Edit ${tag}`}
        onEdit={draft => onEdit(tag, draft)}
        removeButtonLabel={removeButtonLabel}
        // The select removes the tag from its value, and the pill's exit
        // animation plays as `AnimatePresence` lets it go. Returning `false`
        // keeps the tag from also running its own removal.
        onBeforeRemove={() => {
          onRemove(tag);

          return false;
        }}
        height={geometry.tagHeight}
        paddingVertical={0}
        paddingHorizontal={geometry.tagPaddingHorizontal}
        opacity={disabled ? 0.6 : undefined}>
        {start ? (
          // A pill-height square at the pill's edge, as `Tag`'s remove button is
          // pulled toward the other side: content of any size (an `xs` or `2xs`
          // avatar) sits as far from the edge as from the top and bottom. A
          // fixed 24px offset pulled smaller avatars past the clipped edge.
          <View
            width={geometry.tagHeight}
            alignItems="center"
            justifyContent="center"
            marginLeft={-geometry.tagPaddingHorizontal}
            marginRight={geometry.tagPaddingHorizontal / 2}>
            {start}
          </View>
        ) : null}
        <Tag.Text
          ref={textRef}
          fontSize={geometry.fontSize}
          lineHeight={1.2}
          // An edit starts from the full tag.
          editValue={tag}>
          {fits || !hasShortText ? tag : shortText}
        </Tag.Text>
      </Tag>
    </TagPickerItemFrame>
  );
};

export interface TagPickerOwnProps {
  /**
   * The tags, for a controlled tag select
   */
  value?: string[];

  /**
   * The tags an uncontrolled tag select starts with
   *
   * @defaultValue []
   */
  defaultValue?: string[];

  /**
   * Called with the new tags whenever a tag is added or removed
   */
  onChange?: (tags: string[]) => void;

  /**
   * The name of the text box, also used as its `id` so a label can target it
   */
  name?: string;

  /**
   * The text box's placeholder, shown while there are no tags
   */
  placeholder?: string;

  /**
   * The form control size
   *
   * @defaultValue "md"
   */
  size?: FormControlSize;

  /**
   * The frame's display style
   *
   * @defaultValue "outlined"
   */
  variant?: InputVariant;

  /**
   * Should the tag select be disabled
   *
   * @defaultValue false
   */
  disabled?: boolean;

  /** Prevent editing tags without applying disabled colors. */
  readOnly?: boolean;

  /**
   * Should the frame show its focus highlight even while focus is outside it
   *
   * @defaultValue false
   */
  focused?: boolean;

  /**
   * The variant style of the tags
   *
   * @defaultValue "secondary"
   */
  tagVariant?: TagVariant;

  /**
   * The size of the tags: `lg` pills are about 60% larger, which makes each
   * row of the select taller
   *
   * @defaultValue "sm"
   */
  tagSize?: TagSize;

  /**
   * Get the accessible label of a tag's remove button
   *
   * @defaultValue A function returning `Remove ${tag}`.
   */
  removeButtonLabel?: (tag: string) => string;

  /**
   * A ref to the text box's `<input>` element
   */
  inputRef?: Ref<HTMLInputElement>;

  /**
   * Draws content at the start of a tag's pill, before its text, such as an
   * `Avatar` for an address that matches a contact. Return `null` for a plain
   * pill. An `xs` avatar fits `md` and `lg` selects.
   */
  renderTagStart?: (tag: string) => ReactNode;

  /**
   * Shorter text for a tag's pill when its full text doesn't fit on a row,
   * such as the name in `Name <address>`. Return `undefined` to keep the full
   * text. Text that still doesn't fit is truncated with an ellipsis.
   */
  shortTagText?: (tag: string) => string | undefined;

  /**
   * Text that ends a tag, such as `/[,;]/` for email addresses: typing it adds
   * the text before it as a tag, and pasted text is split on it
   */
  separator?: string | RegExp;

  /**
   * Add the typed text as a tag when focus leaves the select, so it isn't
   * lost when the form is submitted without pressing Enter
   *
   * @defaultValue false
   */
  addOnBlur?: boolean;

  /**
   * The text typed into the text box, for a controlled text box
   */
  inputValue?: string;

  /**
   * Called with the text box's text as it is typed, and with `""` once it is
   * added as a tag
   */
  onInputValueChange?: (text: string) => void;

  /**
   * Extra props for the text box, such as ARIA attributes. Its `onKeyDown`
   * runs first: call `preventDefault` to skip the select's own key handling.
   */
  inputProps?: Omit<InputValueProps, "ref" | "value" | "onChange">;
}

export type TagPickerProps = Omit<
  GetProps<typeof TagPickerFrame>,
  keyof TagPickerOwnProps | "frameSize" | "onChange"
> &
  TagPickerOwnProps;

const TagPickerImpl = createStyledHOC(
  TagPickerFrame,
  (props: TagPickerProps, forwardedRef) => {
    // Inside a form control (such as `Field`), any prop left unset falls back
    // to the control's state, which connects the picker to the form. Its text
    // box (`Input.TextBox.Value`) registers itself with the form.
    const formControl = useFormControl();
    const fieldVariant = useFieldVariant(props.placeholder);
    useFieldLabelDefaults(FLOATING_LABEL);
    const shouldShowPlaceholder = useFieldShouldShowPlaceholder(
      formControl?.formattedValue
    );
    const {
      children,
      value = formControl
        ? ((formControl.value as string[] | null | undefined) ?? NO_TAGS)
        : undefined,
      defaultValue,
      onChange: onChangeProp,
      name = formControl?.name,
      placeholder: placeholderProp,
      size = formControl?.size ?? "md",
      variant = formControl ? fieldVariant : "outlined",
      disabled = formControl?.disabled ?? false,
      readOnly = formControl?.readOnly ?? false,
      focused = formControl?.focused ?? false,
      tagVariant = "secondary",
      tagSize = "sm",
      removeButtonLabel = getTagRemoveButtonLabel,
      inputRef: inputRefProp,
      renderTagStart,
      shortTagText,
      separator,
      addOnBlur = false,
      inputValue,
      onInputValueChange,
      inputProps,
      onFocus = formControl?.onFocus,
      onBlur = formControl?.onBlur,
      onMouseDown,
      ...rest
    } = props;
    const placeholder = shouldShowPlaceholder ? placeholderProp : undefined;
    const formOnChange = formControl?.onChange;
    // A field takes every change, and an `onChange` prop still hears them.
    const onChange = useMemo(
      () =>
        formOnChange
          ? (tags: string[]) => {
              formOnChange(tags);
              onChangeProp?.(tags);
            }
          : onChangeProp,
      [formOnChange, onChangeProp]
    );

    const [uncontrolledTags, setUncontrolledTags] = useState<readonly string[]>(
      () => defaultValue ?? []
    );
    const tags = value ?? uncontrolledTags;
    const [uncontrolledDraft, setUncontrolledDraft] = useState("");
    const draft = inputValue ?? uncontrolledDraft;
    const setDraft = useCallback(
      (next: string) => {
        setUncontrolledDraft(next);
        onInputValueChange?.(next);
      },
      [onInputValueChange]
    );
    const [focusWithin, setFocusWithin] = useState(false);

    const inputElementRef = useRef<HTMLInputElement>(null);
    const inputRef = useComposedRefs(inputElementRef, inputRefProp);
    const geometry = useMemo(
      () => getTagPickerGeometry(size, tagSize),
      [size, tagSize]
    );

    const commit = useCallback(
      (next: readonly string[]) => {
        if (readOnly) return;
        if (value === undefined) {
          setUncontrolledTags(next);
        }

        onChange?.([...next]);
      },
      [onChange, value, readOnly]
    );

    // An event rather than a callback: a leaving pill keeps the props it last
    // rendered with, so its remove button must still read the latest tags.
    const handleRemove = useEvent((tag: string) => {
      commit(removeTag(tags, tag));
      // The remove button leaves with its pill, so keep focus in the field.
      inputElementRef.current?.focus();
    });

    // Pill keys that survive an edit: keying by the tag itself would remount
    // a renamed pill, so the old one would play its exit while the new one
    // mounts.
    const tagKeysRef = useRef(new Map<string, number>());
    const nextTagKeyRef = useRef(0);
    const getTagKey = (tag: string) => {
      const keys = tagKeysRef.current;
      if (!keys.has(tag)) {
        keys.set(tag, nextTagKeyRef.current++);
      }

      return keys.get(tag);
    };

    const handleEdit = useEvent((tag: string, draft: string) => {
      const next = replaceTag(tags, tag, draft);
      if (next !== tags) {
        tagKeysRef.current.set(normalizeTag(draft), getTagKey(tag)!);
        tagKeysRef.current.delete(tag);
        commit(next);
      }
    });

    const handleInput = useCallback(
      (event: CustomEvent<string>) => {
        if (readOnly) return;
        const parts = separator ? event.detail.split(separator) : [];
        if (parts.length > 1) {
          // Every part but the last is finished; the last is still typed.
          const draft = parts.pop()!;
          const next = parts.reduce<readonly string[]>(appendTag, tags);
          if (next !== tags) {
            commit(next);
          }

          setDraft(draft.trimStart());
        } else {
          setDraft(event.detail);
        }
      },
      [commit, readOnly, separator, setDraft, tags]
    );

    // Tamagui v3 types `onKeyDown` as an intersection of the web and native
    // handlers; this handler reads the web keyboard event.
    const handleKeyDown = useCallback(
      (event: any) => {
        inputProps?.onKeyDown?.(event);
        if (
          disabled ||
          readOnly ||
          event.defaultPrevented ||
          event.nativeEvent?.isComposing
        ) {
          return;
        }

        if (event.key === "Enter") {
          const tag = normalizeTag(draft);
          if (!tag) {
            return;
          }

          // Keeps Enter from also submitting a surrounding form.
          event.preventDefault();
          const next = appendTag(tags, tag);
          if (next !== tags) {
            commit(next);
          }

          setDraft("");
        } else if (
          event.key === "Backspace" &&
          draft === "" &&
          // Holding Backspace to clear the draft stops at the empty field
          // instead of going on to remove every tag.
          !event.repeat &&
          tags.length > 0
        ) {
          event.preventDefault();
          commit(tags.slice(0, -1));
        }
      },
      [commit, disabled, readOnly, draft, inputProps, setDraft, tags]
    );

    // Focus moving between the text box and the remove buttons stays inside
    // the frame, so only focus entering or leaving it counts.
    const handleFocus = useCallback(
      (event: any) => {
        if (!(
          event?.relatedTarget &&
          event.currentTarget?.contains?.(event.relatedTarget)
        )) {
          setFocusWithin(true);
          onFocus?.(event);
        }
      },
      [onFocus]
    );
    const handleBlur = useCallback(
      (event: any) => {
        if (!(
          event?.relatedTarget &&
          event.currentTarget?.contains?.(event.relatedTarget)
        )) {
          setFocusWithin(false);
          // Before the field's blur, which validates the tags.
          if (addOnBlur && !disabled && normalizeTag(draft)) {
            const next = appendTag(tags, draft);
            if (next !== tags) {
              commit(next);
            }

            setDraft("");
          }

          onBlur?.(event);
        }
      },
      [addOnBlur, commit, disabled, draft, onBlur, setDraft, tags]
    );

    // Pressing the frame's padding, gaps or pills focuses the text box, as in
    // `Input`.
    const handleMouseDown = useCallback(
      (event: any) => {
        onMouseDown?.(event);
        if (event.defaultPrevented || disabled) {
          return;
        }

        const target = event.target as HTMLElement | null;
        if (target?.closest?.("input, textarea, button, a, [tabindex]")) {
          return;
        }

        event.preventDefault();
        inputElementRef.current?.focus();
      },
      [disabled, onMouseDown]
    );

    const active = focused || focusWithin;
    const hasValidationMessage = useFieldHasValidationMessage();
    const labelPlacement = useFieldLabelPlacement();
    const idleColor = hasValidationMessage ? "primary" : "hairline";
    const focusColor = hasValidationMessage
      ? "primary-active"
      : "hairline-active";
    const hoverColor = disabled
      ? "primary-disabled"
      : active
        ? focusColor
        : "primary-hovered";
    const borderColor = `${active ? focusColor : idleColor} hover:${hoverColor} group-hover/field:${hoverColor}`;

    return (
      <InputContext.Provider
        // The text box takes its font size and disabled state from the input
        // context. The frame makes room for a floating label itself, so the
        // text box gets no `labelPlacement`.
        name={name}
        circular={false}
        size={size}
        variant="outlined"
        focused={active}
        hasValidationMessage={hasValidationMessage}
        disabled={disabled}
        readOnly={readOnly}>
        <TagPickerFrame
          ref={forwardedRef}
          {...rest}
          frameSize={size}
          variant={variant}
          labelPlacement={labelPlacement}
          labelVariant={formControl?.labelVariant}
          focused={active}
          disabled={disabled}
          borderColor={borderColor}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onMouseDown={handleMouseDown}>
          <TagPickerContent
            gap={geometry.padding}
            padding={geometry.padding}
            // An underlined picker's content starts flush with its left edge.
            paddingLeft={variant === "underlined" ? 0 : geometry.padding}
            // Without tags, the text box sits where an `Input`'s would, so
            // the frame is as tall as a `Button` of the same size. Pills drop
            // under a floating label instead, growing the frame: a label
            // floated onto the border overhangs the first row, so they drop
            // a little further to clear it.
            paddingTop={
              geometry.padding +
              (tags.length > 0
                ? getFieldLabelInset(labelPlacement, size) +
                  (labelPlacement === "border" ? 6 * getFormSizeScale(size) : 0)
                : 0)
            }>
            <AnimatePresence initial={false}>
              {tags.map(tag => (
                <TagPickerItem
                  key={getTagKey(tag)}
                  tag={tag}
                  shortText={shortTagText?.(tag)}
                  start={renderTagStart?.(tag)}
                  disabled={disabled}
                  readOnly={readOnly}
                  tagVariant={tagVariant}
                  tagSize={tagSize}
                  removeButtonLabel={removeButtonLabel(tag)}
                  geometry={geometry}
                  onRemove={handleRemove}
                  onEdit={handleEdit}
                />
              ))}
            </AnimatePresence>
            <View
              flexGrow={1}
              flexBasis={geometry.inputMinWidth}
              minWidth={geometry.inputMinWidth}
              height={geometry.tagHeight}>
              <Input.TextBox.Value
                {...inputProps}
                ref={inputRef}
                // The tags are the value, not the typed text: an empty text
                // box mustn't fail the form's native check, which would block
                // submitting a required field that has tags. The field checks
                // for tags itself, and screen readers still hear it's required.
                required={false}
                aria-required={formControl?.required ? true : undefined}
                value={draft}
                placeholder={tags.length === 0 ? placeholder : undefined}
                enterKeyHint="enter"
                nativePaddingInline={
                  tags.length === 0
                    ? variant === "underlined"
                      ? 0
                      : geometry.inputInset
                    : geometry.padding
                }
                onChange={handleInput}
                onKeyDown={handleKeyDown}
              />
            </View>
          </TagPickerContent>
          {children}
          {formControl?.endAdornment && (
            // The field's icons size themselves at `height: 100%`, which only
            // resolves against a definite height: this stretched row gives
            // them the frame's full height, so the icon centers and its
            // divider's 20% insets grow with the rows.
            <XStack flexShrink={0}>{formControl.endAdornment}</XStack>
          )}
          {variant === "underlined" && (
            <ControlUnderline
              bottom={-1}
              focused={active}
              disabled={disabled}
              backgroundColor={disabled ? "primary-disabled" : focusColor}
            />
          )}
          {labelPlacement === "border" && (
            <FieldNotchedOutline borderColor={borderColor} />
          )}
        </TagPickerFrame>
      </InputContext.Provider>
    );
  },
  { displayName: TAG_PICKER_NAME }
);

export const TagPicker = TagPickerImpl;

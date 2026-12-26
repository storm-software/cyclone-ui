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

import { FormNameContext, submitForm } from "@cyclone-ui/helpers/form-submit";
import type { Mutable } from "@stryke/types/base";
import type { GetProps } from "@tamagui/core";
import { createStyledHOC, styled, useComposedRefs } from "@tamagui/core";
import { registerFocusable } from "@tamagui/focusable";
import type { ComponentProps, ComponentType } from "react";
import { use, useEffect, useRef } from "react";
import type {
  TextInputKeyPressEvent,
  TextInputSubmitEditingEvent
} from "react-native";
import { TextInput } from "react-native";
import type { InputComponentProps } from "./types";
import { baseInputStyle, InputContext, useInputBehavior } from "./utilities";

/* eslint-disable ts/no-unused-vars --
 * Web-only props are destructured so they are not forwarded to the native input.
 */

// No `transition`: with the native animation driver an animated component
// renders the driver's `Animated.View`, replacing the TextInput (no field).
const { transition: _transition, ...nativeInputStyle } = baseInputStyle[0];

const BaseInputValue = styled(
  TextInput,
  nativeInputStyle as any,
  baseInputStyle[1]
);

export const InputValue: ComponentType<InputComponentProps> = createStyledHOC(
  BaseInputValue,
  (
    inProps: Omit<GetProps<typeof BaseInputValue>, "onChange" | "onInput"> &
      InputComponentProps,
    forwardedRef
  ) => {
    const {
      disabled: contextDisabled,
      readOnly: contextReadOnly,
      name: contextName
    } = InputContext.useStyledContext();
    const {
      onChange: contextOnChange,
      onInput: contextOnInput,
      onBlur,
      onFocus,
      name: behaviorName
    } = useInputBehavior();

    const {
      // some of destructed props are just to avoid passing them to ...rest because they are not in native.
      type,
      onChange: inputOnChange,
      onInput: inputOnInput,
      // @ts-ignore
      dirname,
      max,
      min,
      minLength,
      multiple,
      name: _name,
      required,
      step,
      disabled: _disabled,
      readOnly: _readOnly,
      id,
      caretColor,
      rows,
      enterKeyHint,
      returnKeyType,
      onKeyDown,
      render,
      inputMode,
      ...rest
    } = inProps;
    // `render="textarea"` is what makes the web's a text area.
    const multiline = type === "textarea" || render === "textarea";
    const disabled = inProps.disabled ?? contextDisabled;
    const readOnly = inProps.readOnly ?? contextReadOnly;
    const name = inProps.name ?? behaviorName ?? contextName;
    const onChange = inputOnChange ?? contextOnChange;
    const onInput = inputOnInput ?? contextOnInput;

    const formName = use(FormNameContext);
    const ref = useRef<HTMLInputElement>(null);
    const composedRefs = useComposedRefs<any>(forwardedRef, ref);

    let secureTextEntry = false;
    const cursorColor = caretColor;
    let _returnKeyType = returnKeyType;
    let _enterKeyHint = enterKeyHint;
    if (enterKeyHint === "go") {
      _returnKeyType = "go";
      _enterKeyHint = undefined;
    }

    let _inputMode = inputMode;
    if (type === "email") {
      _inputMode = "email";
    } else if (type === "tel") {
      _inputMode = "tel";
    } else if (type === "search") {
      _inputMode = "search";
    } else if (type === "url") {
      _inputMode = "url";
    } else if (type === "password") {
      secureTextEntry = true;
      _inputMode = "text";
    } else if (type === "number") {
      _inputMode = "numeric";
    } else {
      _inputMode = "text";
    }

    let showSoftInputOnFocus = true;
    if (inputMode === "none") {
      showSoftInputOnFocus = false;
    }

    const finalProps = {
      ...rest,
      inputMode: _inputMode,
      showSoftInputOnFocus,
      disabled,
      id,
      cursorColor,
      enterKeyHint: _enterKeyHint,
      returnKeyType: _returnKeyType,
      secureTextEntry,
      numberOfLines: rows ?? rest.numberOfLines
    } as Mutable<ComponentProps<typeof BaseInputValue>>;

    if (multiline) {
      finalProps.multiline = true;
      // Android centers the text of a tall input.
      finalProps.textAlignVertical = "top";
    }

    if (onKeyDown) {
      // Handlers are written for the web's event. React Native can't cancel a
      // key, so `preventDefault` only marks the event for other handlers.
      const keyDown = (key: string) => {
        const event = {
          key,
          type: "keydown",
          altKey: false,
          ctrlKey: false,
          metaKey: false,
          shiftKey: false,
          defaultPrevented: false,
          currentTarget: ref.current,
          target: ref.current,
          nativeEvent: { key, isComposing: false },
          preventDefault: () => {
            event.defaultPrevented = true;
          },
          stopPropagation: () => {}
        };
        onKeyDown(event as any);
      };

      finalProps.onKeyPress = (e: TextInputKeyPressEvent) => {
        const { key } = e.nativeEvent;
        if (
          key === "Backspace" ||
          (multiline && key === "Enter") ||
          key.length === 1
        ) {
          keyDown(key);
        }
      };

      finalProps.onSubmitEditing = (_e: TextInputSubmitEditingEvent) => {
        keyDown("Enter");
      };
    }

    // On the web Enter submits the form. Here only a key that says so does:
    // "done" (the default) is how people close the keyboard.
    if (formName && ["go", "search", "send"].includes(enterKeyHint ?? "")) {
      const { onSubmitEditing } = finalProps;
      finalProps.onSubmitEditing = event => {
        onSubmitEditing?.(event);
        submitForm(formName);
      };
    }

    // `onChangeText`, not `onChange`: Tamagui drops `onChange` on native as a
    // web-only prop.
    if (onChange || onInput) {
      finalProps.onChangeText = (text: string) => {
        if (onInput) {
          onInput(
            new CustomEvent("input", {
              detail: text
            })
          );
        }

        if (onChange) {
          onChange(
            new CustomEvent("change", {
              detail: text
            })
          );
        }
      };
    }

    useEffect(() => {
      if (!name) {
        return;
      }
      if (disabled) {
        return;
      }

      return registerFocusable(name, {
        focusAndSelect: () => {
          ref.current?.focus();
          onFocus?.();
        },
        focus: () => {
          onFocus?.();
        }
      });
    }, [name, disabled, onFocus]);

    return (
      <BaseInputValue
        ref={composedRefs}
        onBlur={onBlur}
        onFocus={onFocus}
        {...finalProps}
        editable={!disabled && !readOnly}
      />
    );
  }
);

/** @deprecated Use InputValue. */
export { InputValue as Input };

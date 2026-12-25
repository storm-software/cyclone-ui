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

import {
  FormNameContext,
  registerNativeForm
} from "@cyclone-ui/helpers/form-submit";
import type { FormErrors, FormProviderOptions } from "@cyclone-ui/state/form";
import {
  applyServerErrors,
  FormApi,
  FormProvider,
  hasServerErrors,
  useFormActions
} from "@cyclone-ui/state/form";
import type { GetProps, TamaguiElement, ViewProps } from "@tamagui/core";
import {
  createStyledHOC,
  isWeb,
  styled,
  useComposedRefs,
  View
} from "@tamagui/core";
import { composeEventHandlers, withStaticProperties } from "@tamagui/helpers";
import type { FormEvent, FormHTMLAttributes } from "react";
import { useCallback, useEffect, useRef } from "react";

const FORM_NAME = "Form";

const FormFrame = styled(View, {
  displayName: FORM_NAME,
  render: "form"
});

type FormFrameExtraProps = Pick<
  FormHTMLAttributes<HTMLFormElement>,
  | "acceptCharset"
  | "action"
  | "autoComplete"
  | "encType"
  | "method"
  | "noValidate"
  | "target"
>;
type FormFrameProps = GetProps<typeof FormFrame> & FormFrameExtraProps;

// The first control that failed validation: native constraints, or a field's
// own validators (which set `aria-invalid`). Hidden form inputs are skipped.
const INVALID_CONTROL_SELECTOR = [
  ':is(input, select, textarea, button)[aria-invalid="true"]',
  ':is(input, select, textarea):invalid:not([type="hidden"], [aria-hidden="true"])'
].join(", ");

/**
 * Throw (or reject with) this from a form's `onSubmit` to report a failed
 * submit, such as a server refusing the values. The fields keep what the user
 * entered, and the messages in `errors` show on their fields (keyed by field
 * name), which shake as after any submit that leaves them invalid. Report a
 * message that isn't about a field yourself (in an alert, say) before
 * throwing.
 */
export class FormSubmitError extends Error {
  override name = "FormSubmitError";

  constructor(
    public readonly errors?: FormErrors,
    message = "The form wasn't submitted."
  ) {
    super(message);
  }
}

/**
 * Shows a failed submit's messages on their fields (replacing the previous
 * submit's) and, if there are any, counts another attempt so those fields
 * shake. Both in one write, so a field is invalid by the time it sees the
 * attempt.
 */
const useShowSubmitErrors = () => {
  // React Compiler doesn't see `FormApi.use()` and the `.set()`s as hooks:
  // with no inputs it cached them behind a first-render check, so re-renders
  // skipped them and React threw (hook order changed), crashing every form.
  
"use no memo";

  const form = FormApi.use();
  const setResults = form.validationResultsFields.set();
  const setSubmitAttempts = form.submitAttempts.set();

  return useCallback(
    (errors: FormErrors | undefined) => {
      setResults(previous => applyServerErrors(previous, errors));
      if (hasServerErrors(errors)) {
        setSubmitAttempts(previous => previous + 1);
      }
    },
    [setResults, setSubmitAttempts]
  );
};

/**
 * Submits the form, settling a `FormSubmitError` from `onSubmit` instead of
 * rejecting. Resolves whether the form was submitted.
 */
const useSubmit = () => {
  const showSubmitErrors = useShowSubmitErrors();
  const { submit } = useFormActions();

  return useCallback(
    async (resetOnSuccess?: boolean) => {
      try {
        await submit(resetOnSuccess);
        return true;
      } catch (error) {
        if (!(error instanceof FormSubmitError)) {
          throw error;
        }

        showSubmitErrors(error.errors);
        return false;
      }
    },
    [showSubmitErrors, submit]
  );
};

// Once the fields' errors have rendered.
const focusInvalid = (element: HTMLElement) =>
  requestAnimationFrame(() =>
    element.querySelector<HTMLElement>(INVALID_CONTROL_SELECTOR)?.focus()
  );

const FormImpl = createStyledHOC(
  FormFrame,
  (
    {
      children,
      action,
      noValidate,
      errors,
      ...props
    }: FormFrameProps & { errors?: FormErrors },
    forwardedRef
  ) => {
    const form = FormApi.use();
    const name = form.name.get();
    const disabled = form.disabled.get();
    const setSubmitAttempts = form.submitAttempts.set();
    const { reset, resetAfterSubmit, validateFields, isSubmittable } =
      useFormActions();
    const submit = useSubmit();
    const showSubmitErrors = useShowSubmitErrors();
    const formRef = useRef<TamaguiElement>(null);
    // React calls `form.reset()` once a function `action` settles, in the
    // same commit as the `errors` it returned. The form resets as after any
    // successful submit, unless there are errors: then the fields keep their
    // values, so the errors still refer to what the user entered.
    const actionPendingRef = useRef(false);
    const ref = useComposedRefs(forwardedRef, formRef);

    // Until JavaScript loads, the browser enforces the controls' native
    // constraints (`required`, `type`, `pattern`, ...). After that the
    // fields report them in their own messages, so turn off the browser's.
    useEffect(() => {
      // Web only: a native view has no setAttribute.
      if (isWeb && noValidate === undefined) {
        (formRef.current as unknown as HTMLFormElement | null)?.setAttribute(
          "novalidate",
          ""
        );
      }
    }, [noValidate]);

    // Native has no form element for a button outside the form to submit.
    useEffect(
      () =>
        isWeb ? undefined : registerNativeForm(name, () => void submit()),
      [name, submit]
    );

    const handleSubmit = useCallback(
      (event: FormEvent<HTMLFormElement>) => {
        const element = event.currentTarget;
        actionPendingRef.current = false;
        // Stores every field's synchronous results before reading them.
        void validateFields();
        const valid =
          (noValidate === true || element.checkValidity()) && isSubmittable();

        // Without an `action`, the form only submits through `onSubmit`. With
        // one, React (a function) or the browser (a URL) takes over.
        if (!valid || !action) {
          event.preventDefault();
        }

        if (valid) {
          actionPendingRef.current = typeof action === "function";
          // A function action's result decides the reset (see `handleReset`).
          void submit(!actionPendingRef.current).then(submitted => {
            if (!submitted) {
              focusInvalid(element);
            }
          });
          return;
        }

        // Show every field's errors, then move to the first invalid control
        // once they have rendered.
        setSubmitAttempts(previous => previous + 1);
        focusInvalid(element);
      },
      [
        action,
        isSubmittable,
        noValidate,
        setSubmitAttempts,
        submit,
        validateFields
      ]
    );

    // The fields hold the values, so reset them rather than the elements.
    const handleReset = useCallback(
      (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (actionPendingRef.current) {
          actionPendingRef.current = false;
          if (!hasServerErrors(errors)) {
            resetAfterSubmit();
          } else {
            // Here rather than waiting for the provider's effect, which can
            // run after the attempt is counted and so miss the shake.
            showSubmitErrors(errors);
            focusInvalid(event.currentTarget);
          }
          return;
        }

        reset();
      },
      [errors, reset, resetAfterSubmit, showSubmitErrors]
    );

    return (
      <FormNameContext value={name}>
        <FormFrame
          {...props}
          ref={ref}
          id={name}
          disabled={disabled}
          // Tamagui types `View` for React Native; on the web these reach the
          // `<form>` element.
          {...({
            action,
            noValidate,
            onSubmit: handleSubmit,
            onReset: handleReset
          } as object)}>
          {children}
        </FormFrame>
      </FormNameContext>
    );
  }
);

// The form's state options; every other prop (form attributes, styles,
// `className`, ARIA) belongs to the `<form>` element. `disabled`, `theme`,
// `onChange` and `onSubmit` are also View props, but the provider owns them.
const PROVIDER_OPTIONS = new Set<string>([
  "theme",
  "disabled",
  "initialValues",
  "validate",
  "errors",
  "debounceMs",
  "isEqual",
  "defaultFieldOptions",
  "onInitialize",
  "onChange",
  "onSubmit",
  "resetOnSubmit"
] satisfies (keyof FormProviderOptions)[]);

const FormGroup = ({
  children,
  name,
  ...props
}: FormProviderOptions & FormFrameProps) => {
  // Split by key, not by destructuring: an option the caller left out must
  // stay absent, since the provider spreads its options over defaults (the
  // current theme, for one).
  const options: Record<string, unknown> = {};
  const frameProps: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props)) {
    (PROVIDER_OPTIONS.has(key) ? options : frameProps)[key] = value;
  }

  return (
    <FormProvider
      name={name}
      {...(options as Omit<FormProviderOptions, "name">)}>
      <FormImpl {...frameProps} errors={options.errors as FormErrors}>
        {children}
      </FormImpl>
    </FormProvider>
  );
};

const FormTriggerFrame = styled(View, {
  displayName: FORM_NAME
});

export type FormSubmitProps = ViewProps;

export const FormSubmit = createStyledHOC(
  FormTriggerFrame,
  (props: FormSubmitProps, forwardedRef) => {
    const { children, onPress, ...triggerProps } = props;

    const submit = useSubmit();

    const form = FormApi.use();
    // Not disabled while invalid: submitting is what shows a field's errors
    // before it has been blurred.
    const disabled = form.disabled.get() || form.submitting.get();

    return (
      <FormTriggerFrame
        render="button"
        // On native a `Button` of type `submit` submits by itself, so with
        // `asChild` the form would submit twice.
        {...({ type: isWeb ? "submit" : "button" } as object)}
        {...triggerProps}
        ref={forwardedRef}
        disabled={disabled}
        // On the web the button submits the `<form>`, whose submit event
        // validates and submits; native has no form element.
        onPress={
          isWeb
            ? onPress
            : composeEventHandlers(onPress, () => {
                void submit();
              })
        }>
        {children}
      </FormTriggerFrame>
    );
  }
);

export const FormReset = createStyledHOC(
  FormTriggerFrame,
  (props: FormSubmitProps, forwardedRef) => {
    const { children, onPress, ...triggerProps } = props;
    const { reset } = useFormActions();

    const form = FormApi.use();
    const disabled = form.disabled.get() || form.submitting.get();

    return (
      <FormTriggerFrame
        render="button"
        {...({ type: "reset" } as object)}
        {...triggerProps}
        ref={forwardedRef}
        disabled={disabled}
        // On the web the button resets the `<form>`, whose reset event
        // resets the fields; native has no form element.
        onPress={isWeb ? onPress : composeEventHandlers(onPress, reset)}>
        {children}
      </FormTriggerFrame>
    );
  }
);

export const Form = withStaticProperties(FormGroup, {
  Submit: FormSubmit,
  Reset: FormReset
});

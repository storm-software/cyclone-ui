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

/* eslint-disable ts/no-unsafe-call -- bunshi/jotai molecule APIs and @stryke/async types */

import { delay } from "@stryke/async";
import { isBoolean } from "@stryke/type-checks/is-boolean";
import { useThemeName } from "@tamagui/core";
import type { Getter, SetStateAction, Setter, WritableAtom } from "jotai";
import type { RESET } from "jotai/utils";
import { useAtomCallback } from "jotai/utils";
import type { PropsWithChildren } from "react";
import { use, useCallback, useEffect } from "react";
import { useAtomEffect } from "../../base/hooks/use-atom-effect";
import { FormFieldValidationsContext } from "../hooks/form-field-validations";
import { useFieldActions } from "../hooks/use-field-actions";
import { FieldApi } from "../molecules/field-molecule";
import { FormApi } from "../molecules/form-molecule";
import type { FieldOptions, FieldOptionsState } from "../types";
import { ValidationCause } from "../types";
import { AbortError } from "../utilities/abort-error";

type FieldStateManagerProps<TFieldValue = any> = PropsWithChildren<
  FieldOptions<TFieldValue>
>;

function FieldStateManager<TFieldValue = any>(
  _props: FieldStateManagerProps<TFieldValue>
) {
  const { validate } = useFieldActions();

  const form = FormApi.useMolecule();
  const field = FieldApi.useMolecule();

  // Lets the form validate this field on submit, even if it was never
  // focused or blurred.
  const fieldValidations = use(FormFieldValidationsContext);
  const validateAll = useAtomCallback(
    useCallback(
      async (get: Getter) => {
        if (get(field.disabled)) {
          return;
        }

        const value = get(field.value);
        await Promise.all([
          validate(value, ValidationCause.CHANGE),
          validate(value, ValidationCause.BLUR),
          validate(value, ValidationCause.SUBMIT)
        ]);
      },
      [field, validate]
    )
  );
  // An unmounted field isn't validated on submit, so its earlier errors
  // (such as a conditional field's) mustn't block submitting either.
  const clearValidationResults = useAtomCallback(
    useCallback(
      (_get: Getter, set: Setter) => set(field.validationResults, {}),
      [field]
    )
  );
  useEffect(() => {
    if (!fieldValidations) {
      return;
    }

    fieldValidations.add(validateAll);

    return () => {
      fieldValidations.delete(validateAll);
      clearValidationResults();
    };
  }, [fieldValidations, validateAll, clearValidationResults]);

  // Handle initialize events
  // useAtomValue(
  //   loadable(
  //     useMemoStable(
  //       () =>
  //         atomWithEffect((get, set) => {
  //           const initialValue = get(field.initialValue);

  //           const abortController = new AbortController();
  //           void (async () => {
  //             try {
  //               const options = get(field.options);

  //               await delay(options.debounceMs);
  //               abortController.signal.throwIfAborted();

  //               if (get(field.dirty)) {
  //                 return;
  //               }

  //               set(
  //                 field.value as WritableAtom<
  //                   TFieldValue,
  //                   [SetStateAction<TFieldValue> | typeof RESET],
  //                   void
  //                 >,
  //                 initialValue
  //               );
  //               set(
  //                 field.blurred as WritableAtom<
  //                   InferFieldState<TFieldValue, boolean>,
  //                   [
  //                     | SetStateAction<InferFieldState<TFieldValue, boolean>>
  //                     | typeof RESET
  //                   ],
  //                   void
  //                 >,
  //                 RESET
  //               );
  //               set(
  //                 field.validating as WritableAtom<
  //                   InferFieldState<TFieldValue, boolean>,
  //                   [
  //                     | SetStateAction<InferFieldState<TFieldValue, boolean>>
  //                     | typeof RESET
  //                   ],
  //                   void
  //                 >,
  //                 RESET
  //               );
  //               set(
  //                 field.validationResults as WritableAtom<
  //                   InferFieldState<
  //                     TFieldValue,
  //                     Partial<Record<ValidationCause, ValidationDetails[]>>
  //                   >,
  //                   [
  //                     | SetStateAction<
  //                         InferFieldState<
  //                           TFieldValue,
  //                           Partial<
  //                             Record<ValidationCause, ValidationDetails[]>
  //                           >
  //                         >
  //                       >
  //                     | typeof RESET
  //                   ],
  //                   void
  //                 >,
  //                 RESET
  //               );

  //               if (options.onInitialize) {
  //                 await Promise.resolve(
  //                   options.onInitialize({
  //                     get,
  //                     set,
  //                     store
  //                   })
  //                 );

  //                 // Do not perform validation if the field if changed by the onChange callback
  //                 abortController.signal.throwIfAborted();
  //               }

  //               await Promise.resolve(
  //                 validate(initialValue, ValidationCause.INITIALIZE)
  //               );
  //             } catch (e) {
  //               if (e instanceof AbortError) {
  //                 // async cleanup logic here
  //               } else {
  //                 // console.error(e);
  //               }
  //             }
  //           })();

  //           return () => {
  //             abortController.abort(new AbortError());
  //           };
  //         }),
  //       [validate]
  //     )
  //   )
  // );

  // Handle value change event
  useAtomEffect(
    (get, set) => {
      const value = get(field.value);

      const abortController = new AbortController();
      void (async () => {
        try {
          const options = get(field.options);

          await delay(options.debounceMs);
          abortController.signal.throwIfAborted();

          if (options.onChange) {
            await Promise.resolve(
              options.onChange({
                get,
                set,
                atoms: field
              })
            );

            // Do not perform validation if the field if changed by the onChange callback
            abortController.signal.throwIfAborted();
          }

          const promises = [] as Promise<void>[];
          promises.push(validate(value, ValidationCause.CHANGE));

          // Once a submit has been attempted, every change is checked by all
          // of the validators, so its errors update while the user fixes them.
          const submitted = get(form.submitAttempts) > 0;
          if (submitted || get(field.blurred)) {
            promises.push(validate(value, ValidationCause.BLUR));
          }
          if (submitted) {
            promises.push(validate(value, ValidationCause.SUBMIT));
          }

          await Promise.all(promises);
        } catch (e) {
          if (e instanceof AbortError) {
            // async cleanup logic here
          } else {
            // console.error(e);
          }
        }
      })();

      return () => {
        abortController.abort(new AbortError());
      };
    },
    [validate]
  );

  // Handle focus and blur events
  useAtomEffect(
    (get, set) => {
      const focused = get(field.focused);

      const abortController = new AbortController();
      void (async () => {
        try {
          const options = get(field.options);

          await delay(options.debounceMs);
          abortController.signal.throwIfAborted();

          if (isBoolean(focused)) {
            if (!get(field.touched)) {
              set(
                field.touched as WritableAtom<
                  boolean,
                  [SetStateAction<boolean> | typeof RESET],
                  void
                >,
                true
              );
            }

            if (focused) {
              if (options.onFocus) {
                await Promise.resolve(
                  options.onFocus({
                    get,
                    set,
                    atoms: field
                  })
                );

                // Do not perform validation if the field if changed by the onFocus callback
                abortController.signal.throwIfAborted();
              }
            } else {
              if (options.onBlur) {
                await Promise.resolve(
                  options.onBlur({
                    get,
                    set,
                    atoms: field
                  })
                );

                // Do not perform validation if the field if changed by the onBlur callback
                abortController.signal.throwIfAborted();
              }

              const value = get(field.value);

              const promises = [] as Promise<void>[];
              promises.push(validate(value, ValidationCause.BLUR));

              const submitAttempts = get(form.submitAttempts);
              if (submitAttempts > 0) {
                promises.push(validate(value, ValidationCause.SUBMIT));
              }

              await Promise.all(promises);
            }
          }
        } catch (e) {
          if (e instanceof AbortError) {
            // async cleanup logic here
          } else {
            // console.error(e);
          }
        }
      })();

      return () => {
        abortController.abort(new AbortError());
      };
    },
    [validate]
  );

  return null;
}

export type FieldProviderOptions<TFieldValue = any> = PropsWithChildren<
  FieldOptions<TFieldValue> & { name: string }
>;

export function FieldProvider<TFieldValue = any>({
  children,
  name,
  ...props
}: FieldProviderOptions<TFieldValue>) {
  // const theme = useThemeName();

  const form = FormApi.use();
  const formName = form.name.get();

  const theme = useThemeName();

  return (
    <FieldApi.Provider
      scope={`${formName}-${name}`}
      initialState={{
        options: { theme, ...props } as FieldOptionsState<TFieldValue>
      }}>
      <FieldStateManager<TFieldValue> {...props} />
      {children}
    </FieldApi.Provider>
  );
}

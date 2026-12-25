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

import { isWeb } from "@tamagui/core";
import { createContext } from "react";

/** The name of the form around a component, or `undefined` outside of one. */
export const FormNameContext = createContext<string | undefined>(undefined);

/** Native has no `<form>` elements to look up by id; these stand in for them. */
const nativeForms = new Map<string, () => void>();

/**
 * Lets `submitForm` find a mounted form on native. Returns the cleanup.
 */
export const registerNativeForm = (name: string, submit: () => void) => {
  nativeForms.set(name, submit);

  return () => {
    // Another form may have mounted under the same name in the meantime.
    if (nativeForms.get(name) === submit) {
      nativeForms.delete(name);
    }
  };
};

/**
 * Submits the mounted `Form` with that `name` from anywhere, such as a menu
 * item or a dialog's footer outside of the form. It validates first, the same
 * as pressing the form's submit button.
 */
export const submitForm = (name: string) => {
  if (isWeb) {
    (document.getElementById(name) as HTMLFormElement | null)?.requestSubmit();
  } else {
    nativeForms.get(name)?.();
  }
};

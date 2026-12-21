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

/* eslint-disable react-hooks/refs -- composed input refs are collected during render */

import type { MaskitoElementPredicate } from "@maskito/core";
import { useMaskito } from "@maskito/react";
import { isWeb, useComposedRefs } from "@tamagui/core";
import type { Ref } from "react";
import { useRef } from "react";
import { FieldApi } from "../molecules/field-molecule";

// Maskito masks DOM inputs: its default predicate calls `querySelector`,
// which a native input doesn't have. Native gets no mask.
const nativeElement: MaskitoElementPredicate = element =>
  element as HTMLInputElement;

export const useFieldRef = (
  forwardedRef?: Ref<HTMLInputElement>
): Ref<HTMLInputElement> => {
  const ref = useRef<HTMLInputElement | null>(null);

  const field = FieldApi.use();
  const options = field.options.get();

  const inputRef = useMaskito(
    isWeb
      ? { options: options.mask }
      : { options: null, elementPredicate: nativeElement }
  );

  const refs = [ref, inputRef] as Ref<HTMLInputElement>[];
  if (forwardedRef) {
    refs.push(forwardedRef);
  }

  return useComposedRefs(...refs);
};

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
  BaseStateActionsProps,
  BaseStateDescriptionProps,
  BaseStateDetailProps,
  BaseStateProps
} from "@cyclone-ui/base-state";
import {
  BaseState,
  BaseStateActions,
  BaseStateDescription,
  BaseStateDetail
} from "@cyclone-ui/base-state";
import { FlagIllustration } from "@cyclone-ui/illustrations";
import { createStyledHOC, withStaticProperties } from "@tamagui/core";
import type { ReactNode } from "react";

export type SuccessStateProps = Omit<
  BaseStateProps,
  "title" | "titleRole" | "illustration"
> & {
  /** The heading at the top, such as "Your order was submitted!". */
  title: ReactNode;
  /**
   * Replaces the illustration under the title; `null` hides it.
   *
   * @defaultValue a `FlagIllustration`
   */
  illustration?: ReactNode;
};

/**
 * Shown after an in-app process succeeds: the title, an illustration, then the
 * children (details, descriptions and actions) in order. Drawn in the
 * `success` theme; the title is announced as a status.
 */
const SuccessStateImpl = createStyledHOC(
  BaseState,
  (
    {
      illustration = <FlagIllustration aria-hidden={true} maxWidth={280} />,
      ...props
    }: SuccessStateProps,
    forwardedRef
  ) => (
    <BaseState
      ref={forwardedRef}
      theme="success"
      {...props}
      titleRole="status"
      illustration={illustration}
    />
  ),
  { displayName: "SuccessState" }
);

export type SuccessStateDetailProps = BaseStateDetailProps;
export type SuccessStateDescriptionProps = BaseStateDescriptionProps;
export type SuccessStateActionsProps = BaseStateActionsProps;

export const SuccessState = withStaticProperties(SuccessStateImpl, {
  Detail: BaseStateDetail,
  Description: BaseStateDescription,
  Actions: BaseStateActions
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module.
 */
export {
  BaseStateActions as SuccessStateActions,
  BaseStateDescription as SuccessStateDescription,
  BaseStateDetail as SuccessStateDetail
};

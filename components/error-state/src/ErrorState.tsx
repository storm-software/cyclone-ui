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
import { DominoesIllustration } from "@cyclone-ui/illustrations";
import { createStyledHOC, withStaticProperties } from "@tamagui/core";
import type { ReactNode } from "react";

export type ErrorStateProps = Omit<
  BaseStateProps,
  "title" | "titleRole" | "illustration"
> & {
  /** The heading at the top, such as "We couldn’t load your order history". */
  title: ReactNode;
  /**
   * Replaces the illustration under the title; `null` hides it.
   *
   * @defaultValue a `DominoesIllustration`
   */
  illustration?: ReactNode;
};

/**
 * Shown when an in-app process or section fails, such as an error boundary
 * fallback: the title, an illustration, then the children (details,
 * descriptions and actions) in order. Drawn in the `danger` theme; the title
 * is announced as an alert.
 */
const ErrorStateImpl = createStyledHOC(
  BaseState,
  (
    {
      illustration = <DominoesIllustration aria-hidden={true} maxWidth={280} />,
      ...props
    }: ErrorStateProps,
    forwardedRef
  ) => (
    <BaseState
      ref={forwardedRef}
      theme="danger"
      {...props}
      titleRole="alert"
      illustration={illustration}
    />
  ),
  { displayName: "ErrorState" }
);

export type ErrorStateDetailProps = BaseStateDetailProps;
export type ErrorStateDescriptionProps = BaseStateDescriptionProps;
export type ErrorStateActionsProps = BaseStateActionsProps;

export const ErrorState = withStaticProperties(ErrorStateImpl, {
  Detail: BaseStateDetail,
  Description: BaseStateDescription,
  Actions: BaseStateActions
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module.
 */
export {
  BaseStateActions as ErrorStateActions,
  BaseStateDescription as ErrorStateDescription,
  BaseStateDetail as ErrorStateDetail
};

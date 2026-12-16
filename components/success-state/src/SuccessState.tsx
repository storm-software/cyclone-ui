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
import { Empty } from "@cyclone-ui/empty";
import { FlagIllustration } from "@cyclone-ui/illustrations";
import type { GetProps } from "@tamagui/core";
import {
  createStyledHOC,
  styled,
  View,
  withStaticProperties
} from "@tamagui/core";
import type { ReactNode } from "react";
import { HeadingMediumText } from "@cyclone-ui/heading-text";

/** The frame: `Empty`'s centered column, with its parts closer together. */
const SuccessStateFrame = styled(Empty, {
  displayName: "SuccessState",
  gap: "4xl"
});

/** Text under the illustration, such as what happens next. */
const SuccessStateDescription = styled(Empty.Description, {
  displayName: "SuccessStateDescription",
  maxWidth: 480
});

/**
 * Buttons for where to go next, all as wide as the widest: side by side and
 * hugging their content, or stacked full width on small screens (web: a CSS
 * grid of equal `1fr` tracks).
 */
const SuccessStateActions = styled(View, {
  displayName: "SuccessStateActions",
  display: "grid",
  gridAutoFlow: "column max-md:row",
  gridAutoColumns: "1fr",
  width: "auto max-md:100%",
  maxWidth: "100%",
  gap: "xl",
  marginTop: "md"
});

const SuccessStateDetailFrame = styled(View, {
  displayName: "SuccessStateDetail",
  render: "dl",
  margin: 0,
  flexDirection: "row",
  flexWrap: "wrap",
  alignItems: "baseline",
  justifyContent: "center",
  gap: "xl"
});

export type SuccessStateDetailProps = GetProps<
  typeof SuccessStateDetailFrame
> & {
  /** The name of the value, such as "Order ID:". */
  label: ReactNode;
};

/**
 * A labeled value from the record the process made, such as an order ID. The
 * children are the value: text, or a `Link` to the record.
 */
const SuccessStateDetail = createStyledHOC(
  SuccessStateDetailFrame,
  ({ label, children, ...props }: SuccessStateDetailProps, forwardedRef) => (
    <SuccessStateDetailFrame ref={forwardedRef} {...props}>
      <BodyText render="dt" size="sm" fontWeight="medium" margin={0}>
        {label}
      </BodyText>
      <View render="dd" margin={0}>
        {typeof children === "string" ? (
          <BodyText size="sm" fontWeight="normal">
            {children}
          </BodyText>
        ) : (
          children
        )}
      </View>
    </SuccessStateDetailFrame>
  ),
  { displayName: "SuccessStateDetail" }
);

export type SuccessStateProps = Omit<
  GetProps<typeof SuccessStateFrame>,
  "title"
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
  SuccessStateFrame,
  (
    { title, illustration, children, ...props }: SuccessStateProps,
    forwardedRef
  ) => (
    <SuccessStateFrame ref={forwardedRef} theme="success" {...props}>
      <HeadingMediumText role="status">
        {title}
      </HeadingMediumText>
      {illustration === undefined ? (
        <FlagIllustration aria-hidden={true} maxWidth={280} />
      ) : (
        illustration
      )}
      {children}
    </SuccessStateFrame>
  ),
  { displayName: "SuccessState" }
);

export type SuccessStateDescriptionProps = GetProps<
  typeof SuccessStateDescription
>;
export type SuccessStateActionsProps = GetProps<typeof SuccessStateActions>;

export const SuccessState = withStaticProperties(SuccessStateImpl, {
  Detail: SuccessStateDetail,
  Description: SuccessStateDescription,
  Actions: SuccessStateActions
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module.
 */
export { SuccessStateActions, SuccessStateDescription, SuccessStateDetail };

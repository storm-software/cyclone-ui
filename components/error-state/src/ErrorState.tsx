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
import { DominoesIllustration } from "@cyclone-ui/illustrations";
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
const ErrorStateFrame = styled(Empty, {
  displayName: "ErrorState",
  gap: "4xl"
});

/** Text under the illustration, such as what went wrong or what to try. */
const ErrorStateDescription = styled(Empty.Description, {
  displayName: "ErrorStateDescription",
  maxWidth: 480
});

/**
 * Buttons for where to go next, all as wide as the widest: side by side and
 * hugging their content, or stacked full width on small screens (web: a CSS
 * grid of equal `1fr` tracks).
 */
const ErrorStateActions = styled(View, {
  displayName: "ErrorStateActions",
  display: "grid",
  gridAutoFlow: "column max-md:row",
  gridAutoColumns: "1fr",
  width: "auto max-md:100%",
  maxWidth: "100%",
  gap: "xl",
  marginTop: "md"
});

const ErrorStateDetailFrame = styled(View, {
  displayName: "ErrorStateDetail",
  render: "dl",
  margin: 0,
  flexDirection: "row",
  flexWrap: "wrap",
  alignItems: "baseline",
  justifyContent: "center",
  gap: "xl"
});

export type ErrorStateDetailProps = GetProps<
  typeof ErrorStateDetailFrame
> & {
  /** The name of the value, such as "Error code:". */
  label: ReactNode;
};

/**
 * A labeled value about the failure, such as an error code. The
 * children are the value: text, or a `Link` to more about it.
 */
const ErrorStateDetail = createStyledHOC(
  ErrorStateDetailFrame,
  ({ label, children, ...props }: ErrorStateDetailProps, forwardedRef) => (
    <ErrorStateDetailFrame ref={forwardedRef} {...props}>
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
    </ErrorStateDetailFrame>
  ),
  { displayName: "ErrorStateDetail" }
);

export type ErrorStateProps = Omit<
  GetProps<typeof ErrorStateFrame>,
  "title"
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
 * Shown when an in-app process or section fails, such as an error boundary fallback: the title, an illustration, then the
 * children (details, descriptions and actions) in order. Drawn in the
 * `danger` theme; the title is announced as an alert.
 */
const ErrorStateImpl = createStyledHOC(
  ErrorStateFrame,
  (
    { title, illustration, children, ...props }: ErrorStateProps,
    forwardedRef
  ) => (
    <ErrorStateFrame ref={forwardedRef} theme="danger" {...props}>
      <HeadingMediumText role="alert">
        {title}
      </HeadingMediumText>
      {illustration === undefined ? (
        <DominoesIllustration aria-hidden={true} maxWidth={280} />
      ) : (
        illustration
      )}
      {children}
    </ErrorStateFrame>
  ),
  { displayName: "ErrorState" }
);

export type ErrorStateDescriptionProps = GetProps<
  typeof ErrorStateDescription
>;
export type ErrorStateActionsProps = GetProps<typeof ErrorStateActions>;

export const ErrorState = withStaticProperties(ErrorStateImpl, {
  Detail: ErrorStateDetail,
  Description: ErrorStateDescription,
  Actions: ErrorStateActions
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module.
 */
export { ErrorStateActions, ErrorStateDescription, ErrorStateDetail };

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
import { HeadingMediumText } from "@cyclone-ui/heading-text";
import type { GetProps } from "@tamagui/core";
import {
  createStyledHOC,
  styled,
  View,
  withStaticProperties
} from "@tamagui/core";
import type { ReactNode } from "react";

/** The frame: `Empty`'s centered column, with its parts closer together. */
const BaseStateFrame = styled(Empty, {
  displayName: "BaseState",
  gap: "4xl"
});

/** Text under the illustration, such as what happened or what to do next. */
const BaseStateDescription = styled(Empty.Description, {
  displayName: "BaseStateDescription",
  maxWidth: 480
});

/**
 * Buttons for where to go next, all as wide as the widest: side by side and
 * hugging their content, or stacked full width on small screens (web: a CSS
 * grid of equal `1fr` tracks).
 */
const BaseStateActions = styled(View, {
  displayName: "BaseStateActions",
  display: "grid",
  gridAutoFlow: "column max-md:row",
  gridAutoColumns: "1fr",
  width: "auto max-md:100%",
  maxWidth: "100%",
  gap: "xl",
  marginTop: "md"
});

const BaseStateDetailFrame = styled(View, {
  displayName: "BaseStateDetail",
  render: "dl",
  margin: 0,
  flexDirection: "row",
  flexWrap: "wrap",
  alignItems: "baseline",
  justifyContent: "center",
  gap: "xl"
});

export type BaseStateDetailProps = GetProps<typeof BaseStateDetailFrame> & {
  /** The name of the value, such as "Order ID:". */
  label: ReactNode;
};

/**
 * A labeled value about the result, such as an order ID or an error code. The
 * children are the value: text, or a `Link` to more about it.
 */
const BaseStateDetail = createStyledHOC(
  BaseStateDetailFrame,
  ({ label, children, ...props }: BaseStateDetailProps, forwardedRef) => (
    <BaseStateDetailFrame ref={forwardedRef} {...props}>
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
    </BaseStateDetailFrame>
  ),
  { displayName: "BaseStateDetail" }
);

export type BaseStateProps = Omit<GetProps<typeof BaseStateFrame>, "title"> & {
  /** The heading at the top, such as "Your order was submitted!". */
  title: ReactNode;
  /** How screen readers announce the title: `status` politely, `alert` at once. */
  titleRole?: "status" | "alert";
  /** Shown under the title. */
  illustration?: ReactNode;
};

/**
 * The layout shared by `SuccessState` and `ErrorState`: the title, an
 * illustration, then the children (details, descriptions and actions) in order.
 */
const BaseStateImpl = createStyledHOC(
  BaseStateFrame,
  (
    { title, titleRole, illustration, children, ...props }: BaseStateProps,
    forwardedRef
  ) => (
    <BaseStateFrame ref={forwardedRef} {...props}>
      {/* On a wrapper: the role would replace the heading's own. */}
      <View role={titleRole}>
        <HeadingMediumText>{title}</HeadingMediumText>
      </View>
      {illustration}
      {children}
    </BaseStateFrame>
  ),
  { displayName: "BaseState" }
);

export type BaseStateDescriptionProps = GetProps<typeof BaseStateDescription>;
export type BaseStateActionsProps = GetProps<typeof BaseStateActions>;

export const BaseState = withStaticProperties(BaseStateImpl, {
  Detail: BaseStateDetail,
  Description: BaseStateDescription,
  Actions: BaseStateActions
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module.
 */
export { BaseStateActions, BaseStateDescription, BaseStateDetail };

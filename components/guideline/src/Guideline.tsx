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

import { BodyText } from "@cyclone-ui/body-text";
import { HeadingSmallText } from "@cyclone-ui/heading-text";
import { Close, Confirm } from "@cyclone-ui/icons";
import { styled, Theme, withStaticProperties } from "@tamagui/core";
import { Image } from "@tamagui/image";
import { XStack, YStack } from "@tamagui/stacks";
import type { GetProps } from "@tamagui/web";
import type { ReactNode } from "react";

const GuidelineFrame = styled(YStack, {
  name: "Guideline",
  role: "group",
  width: "100%",
  gap: "4xl"
});

const GuidelineTitle = styled(HeadingSmallText, {
  name: "GuidelineTitle",
  color: "emphasis"
});

const GuidelineHeader = styled(YStack, {
  name: "GuidelineHeader",
  gap: "lg"
});

const GuidelineExamples = styled(XStack, {
  name: "GuidelineExamples",
  flexWrap: "wrap",
  gap: "7xl"
});

const GuidelineExampleFrame = styled(YStack, {
  name: "GuidelineExample",
  role: "figure",
  flex: 1,
  flexBasis: 280,
  minWidth: 0,
  gap: "3xl"
});

const GuidelinePreviewFrame = styled(YStack, {
  name: "GuidelinePreview",
  position: "relative",
  overflow: "hidden",
  alignItems: "center",
  justifyContent: "center",
  minHeight: 192,
  padding: "8xl",
  borderWidth: 1,
  borderColor: "secondary",
  borderRadius: "lg",
  backgroundColor: "canvas"
});

export type GuidelinePreviewProps = GetProps<
  typeof GuidelinePreviewFrame
>;

/**
 * The panel an example is shown in. `theme` only colors the panel's border: the
 * example keeps the `base` theme, so its own colors stay true to the design.
 *
 * Storybook's docs pages restyle plain elements, such as `p`, unless they are in
 * an `sb-unstyled` element.
 */
const GuidelinePreview = ({
  children,
  ...rest
}: GuidelinePreviewProps) => (
  <GuidelinePreviewFrame className="sb-unstyled" {...rest}>
    <Theme name="base">{children}</Theme>
  </GuidelinePreviewFrame>
);

const GuidelineCaption = styled(XStack, {
  name: "GuidelineCaption",
  alignItems: "flex-start",
  gap: "2xl"
});

const GuidelineLabel = styled(XStack, {
  name: "GuidelineLabel",
  alignItems: "center",
  flexShrink: 0,
  gap: "lg"
});

export interface GuidelineExampleProps extends Omit<
  GetProps<typeof GuidelineExampleFrame>,
  "children"
> {
  /** Text explaining why this usage is proper or improper. */
  description?: ReactNode;
  /** Image shown in the preview panel. Ignored when `children` is passed. */
  src?: string;
  /** Alternative text for `src`. */
  alt?: string;
  /** Overrides the default "Prefer" or "Avoid" label. */
  label?: ReactNode;
  /** Rendered example shown in the preview panel. */
  children?: ReactNode;
}

const createExample = (
  displayName: string,
  theme: "success" | "danger",
  defaultLabel: string,
  icon: ReactNode
) => {
  const Example = ({
    description,
    src,
    alt = "",
    label = defaultLabel,
    children,
    ...rest
  }: GuidelineExampleProps) => (
    <GuidelineExampleFrame {...rest}>
      <GuidelinePreview theme={theme} padding={children ? undefined : 0}>
        {children ??
          (src ? (
            <Image
              src={src}
              alt={alt}
              position="absolute"
              inset={0}
              width="100%"
              height="100%"
              objectFit="cover"
            />
          ) : null)}
      </GuidelinePreview>
      <GuidelineCaption>
        <GuidelineLabel theme={theme}>
          {icon}
          <BodyText color="primary" fontWeight="bold" paddingVertical={0}>
            {label}
          </BodyText>
        </GuidelineLabel>
        {description ? (
          <BodyText color="subtle" flex={1} minWidth={0} paddingVertical={0}>
            {description}
          </BodyText>
        ) : null}
      </GuidelineCaption>
    </GuidelineExampleFrame>
  );
  Example.displayName = displayName;

  return Example;
};

const GuidelinePrefer = createExample(
  "GuidelinePrefer",
  "success",
  "Prefer",
  <Confirm size={16} color="primary" animated={false} variant="bold" />
);

const GuidelineAvoid = createExample(
  "GuidelineAvoid",
  "danger",
  "Avoid",
  <Close size={16} color="primary" animated={false} variant="bold" />
);

export interface GuidelineProps extends GetProps<
  typeof GuidelineFrame
> {
  /** The guideline, shown above the examples. */
  title?: ReactNode;
  /** Supporting text shown below the title. */
  description?: ReactNode;
}

const GuidelineImpl = ({
  title,
  description,
  children,
  ...rest
}: GuidelineProps) => (
  <GuidelineFrame {...rest}>
    {title || description ? (
      <GuidelineHeader>
        {title ? <GuidelineTitle>{title}</GuidelineTitle> : null}
        {description ? (
          <BodyText color="subtle" paddingVertical={0}>
            {description}
          </BodyText>
        ) : null}
      </GuidelineHeader>
    ) : null}
    <GuidelineExamples>{children}</GuidelineExamples>
  </GuidelineFrame>
);

export const Guideline = withStaticProperties(GuidelineImpl, {
  Prefer: GuidelinePrefer,
  Avoid: GuidelineAvoid,
  Preview: GuidelinePreview
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`Guideline.Prefer` is undefined on the server).
 */
export { GuidelineAvoid, GuidelinePrefer, GuidelinePreview };

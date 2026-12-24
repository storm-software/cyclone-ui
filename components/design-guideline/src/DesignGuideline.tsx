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

const DesignGuidelineFrame = styled(YStack, {
  name: "DesignGuideline",
  role: "group",
  width: "100%",
  gap: "4xl"
});

const DesignGuidelineTitle = styled(HeadingSmallText, {
  name: "DesignGuidelineTitle",
  color: "emphasis"
});

const DesignGuidelineHeader = styled(YStack, {
  name: "DesignGuidelineHeader",
  gap: "lg"
});

const DesignGuidelineExamples = styled(XStack, {
  name: "DesignGuidelineExamples",
  flexWrap: "wrap",
  gap: "7xl"
});

const DesignGuidelineExampleFrame = styled(YStack, {
  name: "DesignGuidelineExample",
  role: "figure",
  flex: 1,
  flexBasis: 280,
  minWidth: 0,
  gap: "3xl"
});

const DesignGuidelinePreviewFrame = styled(YStack, {
  name: "DesignGuidelinePreview",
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

export type DesignGuidelinePreviewProps = GetProps<
  typeof DesignGuidelinePreviewFrame
>;

/**
 * The panel an example is shown in. `theme` only colors the panel's border: the
 * example keeps the `base` theme, so its own colors stay true to the design.
 *
 * Storybook's docs pages restyle plain elements, such as `p`, unless they are in
 * an `sb-unstyled` element.
 */
const DesignGuidelinePreview = ({
  children,
  ...rest
}: DesignGuidelinePreviewProps) => (
  <DesignGuidelinePreviewFrame className="sb-unstyled" {...rest}>
    <Theme name="base">{children}</Theme>
  </DesignGuidelinePreviewFrame>
);

const DesignGuidelineCaption = styled(XStack, {
  name: "DesignGuidelineCaption",
  alignItems: "flex-start",
  gap: "2xl"
});

const DesignGuidelineLabel = styled(XStack, {
  name: "DesignGuidelineLabel",
  alignItems: "center",
  flexShrink: 0,
  gap: "lg"
});

export interface DesignGuidelineExampleProps extends Omit<
  GetProps<typeof DesignGuidelineExampleFrame>,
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
  }: DesignGuidelineExampleProps) => (
    <DesignGuidelineExampleFrame {...rest}>
      <DesignGuidelinePreview theme={theme} padding={children ? undefined : 0}>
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
      </DesignGuidelinePreview>
      <DesignGuidelineCaption>
        <DesignGuidelineLabel theme={theme}>
          {icon}
          <BodyText color="primary" fontWeight="bold" paddingVertical={0}>
            {label}
          </BodyText>
        </DesignGuidelineLabel>
        {description ? (
          <BodyText color="subtle" flex={1} minWidth={0} paddingVertical={0}>
            {description}
          </BodyText>
        ) : null}
      </DesignGuidelineCaption>
    </DesignGuidelineExampleFrame>
  );
  Example.displayName = displayName;

  return Example;
};

const DesignGuidelinePrefer = createExample(
  "DesignGuidelinePrefer",
  "success",
  "Prefer",
  <Confirm size={16} color="primary" animated={false} variant="bold" />
);

const DesignGuidelineAvoid = createExample(
  "DesignGuidelineAvoid",
  "danger",
  "Avoid",
  <Close size={16} color="primary" animated={false} variant="bold" />
);

export interface DesignGuidelineProps extends GetProps<
  typeof DesignGuidelineFrame
> {
  /** The guideline, shown above the examples. */
  title?: ReactNode;
  /** Supporting text shown below the title. */
  description?: ReactNode;
}

const DesignGuidelineImpl = ({
  title,
  description,
  children,
  ...rest
}: DesignGuidelineProps) => (
  <DesignGuidelineFrame {...rest}>
    {title || description ? (
      <DesignGuidelineHeader>
        {title ? <DesignGuidelineTitle>{title}</DesignGuidelineTitle> : null}
        {description ? (
          <BodyText color="subtle" paddingVertical={0}>
            {description}
          </BodyText>
        ) : null}
      </DesignGuidelineHeader>
    ) : null}
    <DesignGuidelineExamples>{children}</DesignGuidelineExamples>
  </DesignGuidelineFrame>
);

export const DesignGuideline = withStaticProperties(DesignGuidelineImpl, {
  Prefer: DesignGuidelinePrefer,
  Avoid: DesignGuidelineAvoid,
  Preview: DesignGuidelinePreview
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`DesignGuideline.Prefer` is undefined on the server).
 */
export { DesignGuidelineAvoid, DesignGuidelinePrefer, DesignGuidelinePreview };

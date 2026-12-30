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

import { InlineCodeText } from "@cyclone-ui/inline-code-text";
import type { ThemeName } from "@tamagui/core";
import { styled } from "@tamagui/core";
import { XStack } from "@tamagui/stacks";
import type { GetProps } from "@tamagui/web";
import { getDataColor, getMediaTypeKey } from "./openapi";

// Reads are green, writes are blue/amber/violet, deletes are red. AsyncAPI
// actions follow suit: receive is green, send is blue.
const METHOD_THEMES: Record<string, ThemeName> = {
  GET: "success",
  HEAD: "success",
  QUERY: "brand",
  POST: "info",
  PUT: "warning",
  PATCH: "discovery",
  DELETE: "danger",
  RECEIVE: "success",
  SEND: "info"
};

const MethodLabelFrame = styled(XStack, {
  name: "OpenAPIMethodLabel",
  render: "span",
  alignItems: "center",
  flexShrink: 0,
  width: "fit-content",
  paddingHorizontal: "lg",
  // the code font sits high in its line box; this centers the cap height
  paddingTop: "sm",
  paddingBottom: "xxs",
  borderRadius: "sm",
  borderWidth: 1,
  borderColor: "primary/30",
  backgroundColor: "primary/15"
});

// A small tinted label in the code font, such as a method or a media type. The
// default gray is reserved for `DEPRECATED`: give other tags a theme.
export const CodeTag = ({
  children,
  ...props
}: GetProps<typeof MethodLabelFrame> & { children: string }) => (
  <MethodLabelFrame theme="base" {...props}>
    <InlineCodeText
      size="xs"
      fontWeight="500"
      color="emphasis"
      paddingHorizontal={0}
      paddingVertical={0}
      borderWidth={0}
      backgroundColor="transparent">
      {children}
    </InlineCodeText>
  </MethodLabelFrame>
);

export interface OpenAPIMethodLabelProps extends Omit<
  GetProps<typeof MethodLabelFrame>,
  "children"
> {
  /** The HTTP method, in any case. */
  children: string;
}

/** An HTTP method, upper-cased and tinted by its color theme. */
export const OpenAPIMethodLabel = ({
  children,
  theme,
  ...props
}: OpenAPIMethodLabelProps) => {
  const method = children.toUpperCase();

  return (
    <CodeTag theme={theme ?? METHOD_THEMES[method] ?? "base"} {...props}>
      {method}
    </CodeTag>
  );
};

export interface DataColorTagProps extends GetProps<typeof MethodLabelFrame> {
  children: string;
  /** The string the color is picked from. @defaultValue children */
  colorKey?: string;
}

/** A tag tinted with a data color picked from its value, so equal values always match. */
export const DataColorTag = ({
  children,
  colorKey = children,
  ...props
}: DataColorTagProps) => {
  const color = `data-${getDataColor(colorKey)}-emphasis` as const;

  return (
    // data colors are mid-tones in dark mode, too dim for text: the hue goes
    // on the fill and border, the label keeps the text color
    <MethodLabelFrame
      borderColor={`${color}/60`}
      backgroundColor={`${color}/30`}
      {...props}>
      <InlineCodeText
        size="xs"
        fontWeight="500"
        color="emphasis"
        paddingHorizontal={0}
        paddingVertical={0}
        borderWidth={0}
        backgroundColor="transparent">
        {children}
      </InlineCodeText>
    </MethodLabelFrame>
  );
};

/** A content type, such as `application/json`, tinted by its media type. */
export const ContentTypeTag = ({
  children,
  ...props
}: Omit<DataColorTagProps, "colorKey">) => (
  <DataColorTag colorKey={getMediaTypeKey(children)} {...props}>
    {children}
  </DataColorTag>
);

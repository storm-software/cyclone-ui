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
import type { ThemedToken } from "@cyclone-ui/code-block";
import { CodeSpan, getTokenStyle, useCodeTokens } from "@cyclone-ui/code-block";
import { InlineCodeText } from "@cyclone-ui/inline-code-text";
import { styled, View } from "@tamagui/core";
import type { ReactNode } from "react";
import { Fragment } from "react";
import type { TypeNode } from "./TypeTable";

const TypeTableDetailsFrame = styled(View, {
  displayName: "TypeTableDetails",
  gap: "4xl",
  padding: "3xl"
});

const DetailRow = styled(View, {
  displayName: "TypeTableDetailRow",
  flexDirection: "row",
  alignItems: "flex-start",
  gap: "3xl"
});

const DetailLabel = styled(BodyText, {
  displayName: "TypeTableDetailLabel",
  width: "25%",
  flexShrink: 0,
  color: "subtle",
  fontFamily: "display",
  fontSize: "sm",
  lineHeight: "sm",
  fontWeight: "600"
});

const DetailValue = styled(BodyText, {
  displayName: "TypeTableDetailValue",
  flex: 1,
  color: "ink"
});

const ParameterCode = styled(InlineCodeText, {
  displayName: "TypeTableParameterCode",
  size: "sm",
  paddingHorizontal: 0,
  paddingVertical: 0,
  borderWidth: 0,
  backgroundColor: "transparent"
});

const hasValue = (value: ReactNode) => {
  if (value == null) {
    return false;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (Array.isArray(value)) {
    return value.some(hasValue);
  }

  return true;
};

/** True when the expanded row would render something besides its padding. */
export const hasTypeTableItemDetails = (item: TypeNode) =>
  hasValue(item.description) ||
  hasValue(item.typeDescription) ||
  hasValue(item.default) ||
  (item.parameters?.length ?? 0) > 0 ||
  hasValue(item.returns) ||
  hasValue(item.children);

const renderValue = (value: ReactNode): ReactNode =>
  typeof value === "boolean" ? String(value) : value;

// Highlighted as the right side of a type alias so `string` reads as a type.
const TYPE_PREFIX = "type _ = ";

// Drops the first `count` characters of a token line.
const dropPrefix = (line: ThemedToken[], count: number) =>
  line.reduce<{ skip: number; tokens: ThemedToken[] }>(
    ({ skip, tokens }, token) => ({
      skip: Math.max(0, skip - token.content.length),
      tokens: [...tokens, { ...token, content: token.content.slice(skip) }]
    }),
    { skip: count, tokens: [] }
  ).tokens;

const HighlightedCode = ({ code, type }: { code: string; type?: boolean }) => {
  const [first = [], ...rest] = useCodeTokens(
    type ? TYPE_PREFIX + code : code,
    "ts"
  );
  const lines = [type ? dropPrefix(first, TYPE_PREFIX.length) : first, ...rest];

  return lines.map((line, lineIndex) => (
    // eslint-disable-next-line react/no-array-index-key
    <Fragment key={lineIndex}>
      {lineIndex > 0 ? "\n" : null}
      {line.map((token, tokenIndex) =>
        token.content ? (
          // eslint-disable-next-line react/no-array-index-key
          <CodeSpan key={tokenIndex} style={getTokenStyle(token)}>
            {token.content}
          </CodeSpan>
        ) : null
      )}
    </Fragment>
  ));
};

/** Code strings are highlighted; other nodes render as they are. */
const renderCode = (value: ReactNode, type?: boolean): ReactNode =>
  typeof value === "string" ? (
    <ParameterCode color="ink">
      <HighlightedCode code={value} type={type} />
    </ParameterCode>
  ) : (
    renderValue(value)
  );

export const TypeTableItemDetails = ({ item }: { item: TypeNode }) => {
  if (!hasTypeTableItemDetails(item)) {
    return null;
  }

  return (
    <TypeTableDetailsFrame>
      {hasValue(item.description) ? (
        <DetailValue>{renderValue(item.description)}</DetailValue>
      ) : null}
      {hasValue(item.typeDescription) ? (
        <DetailRow>
          <DetailLabel>Type</DetailLabel>
          <DetailValue>{renderCode(item.typeDescription, true)}</DetailValue>
        </DetailRow>
      ) : null}
      {hasValue(item.default) ? (
        <DetailRow>
          <DetailLabel>Default</DetailLabel>
          <DetailValue>{renderCode(item.default)}</DetailValue>
        </DetailRow>
      ) : null}
      {item.parameters && item.parameters.length > 0 ? (
        // the label lines up with the first parameter's name
        <DetailRow alignItems="baseline">
          <DetailLabel>Parameters</DetailLabel>
          <View flex={1} gap="2xl">
            {/* the name and type on one line, the description under them, all flush left */}
            {item.parameters.map(parameter => (
              <View key={parameter.name} gap="xs">
                <View flexDirection="row" flexWrap="wrap" alignItems="baseline">
                  <ParameterCode color="emphasis" fontWeight="700">
                    {parameter.name}
                  </ParameterCode>
                  {hasValue(parameter.type) ? (
                    <ParameterCode color="subtle" fontWeight="400">
                      {": "}
                      {typeof parameter.type === "string" ? (
                        <HighlightedCode code={parameter.type} type={true} />
                      ) : (
                        renderValue(parameter.type)
                      )}
                    </ParameterCode>
                  ) : null}
                </View>
                {hasValue(parameter.description) ? (
                  <DetailValue>
                    {renderValue(parameter.description)}
                  </DetailValue>
                ) : null}
              </View>
            ))}
          </View>
        </DetailRow>
      ) : null}
      {hasValue(item.returns) ? (
        <DetailRow>
          <DetailLabel>Returns</DetailLabel>
          <DetailValue>{renderCode(item.returns, true)}</DetailValue>
        </DetailRow>
      ) : null}
      {hasValue(item.children) ? <View>{item.children}</View> : null}
    </TypeTableDetailsFrame>
  );
};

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
import { InlineCodeText } from "@cyclone-ui/inline-code-text";
import { styled, View } from "@tamagui/core";
import type { ReactNode } from "react";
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
          <DetailValue>{renderValue(item.typeDescription)}</DetailValue>
        </DetailRow>
      ) : null}
      {hasValue(item.default) ? (
        <DetailRow>
          <DetailLabel>Default</DetailLabel>
          <DetailValue>{renderValue(item.default)}</DetailValue>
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
                      {renderValue(parameter.type)}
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
          <DetailValue>{renderValue(item.returns)}</DetailValue>
        </DetailRow>
      ) : null}
      {hasValue(item.children) ? <View>{item.children}</View> : null}
    </TypeTableDetailsFrame>
  );
};

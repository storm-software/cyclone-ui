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
import { Collapsible } from "@cyclone-ui/collapsible";
import { Container } from "@cyclone-ui/container";
import { InlineCodeText } from "@cyclone-ui/inline-code-text";
import { Link } from "@cyclone-ui/link";
import type { ViewProps } from "@tamagui/core";
import { isWeb, styled, View } from "@tamagui/core";
import type { ReactNode } from "react";
import { useCallback, useEffect, useState } from "react";
import {
  hasTypeTableItemDetails,
  TypeTableItemDetails
} from "./TypeTableItemDetails";

export interface ParameterNode {
  name: string;
  /** Shown after the name, such as `OrderStatus`. */
  type?: ReactNode;
  description: ReactNode;
}

export interface TypeNode {
  description?: ReactNode;
  type: ReactNode;
  typeDescription?: ReactNode;
  typeDescriptionLink?: string;
  default?: ReactNode;
  required?: boolean;
  deprecated?: boolean;
  parameters?: ParameterNode[];
  returns?: ReactNode;
  /** Block content shown below the details, such as a nested `TypeTable`. */
  children?: ReactNode;
}

export interface TypeTableProps extends ViewProps {
  type: Record<string, TypeNode>;
  /** The heading of the name column. @defaultValue "Prop" */
  label?: ReactNode;
}

const TypeTableFrame = styled(Container, {
  displayName: "TypeTable",
  // matches the details background so rounded row tops show against it
  variant: "surface",
  width: "100%",
  overflow: "hidden"
});

const TypeTableRow = styled(View, {
  displayName: "TypeTableRow",
  flexDirection: "row",
  alignItems: "center",
  paddingHorizontal: "3xl",
  paddingVertical: "2xl"
});

const PropertyColumn = styled(InlineCodeText, {
  displayName: "TypeTablePropertyColumn",
  width: "25%",
  minWidth: "fit-content",
  paddingRight: "2xl",
  paddingVertical: 0,
  paddingLeft: 0,
  backgroundColor: "transparent",
  borderWidth: 0,
  display: "flex",
  flexShrink: 0,
  color: "primary",

  variants: {
    deprecated: {
      true: {
        color: "subtle",
        textDecorationLine: "line-through"
      }
    }
  } as const
});

const TypeColumn = styled(BodyText, {
  displayName: "TypeTableTypeColumn",
  color: "emphasis",
  fontFamily: "display",
  fontSize: "sm",
  lineHeight: "sm",
  fontWeight: "medium",
  display: "max-sm:none"
});

const TypeLink = styled(Link, {
  displayName: "TypeTableTypeLink",
  color: "emphasis",
  textDecorationLine: "underline",
  display: "max-sm:none"
});

const ColumnLabel = styled(BodyText, {
  displayName: "TypeTableColumnLabel",
  color: "subtle",
  fontFamily: "display",
  size: "xxs",
  fontWeight: "medium",
  textTransform: "uppercase",
});

const getItemId = (parentId: string | undefined, name: string) =>
  parentId ? `${parentId}-${name}` : undefined;

/** Matches the Collapsible chevron so columns line up when a row has none. */
const CHEVRON_SLOT = 24;

interface TypeTableWindow {
  history: {
    replaceState: (data: unknown, unused: string, url?: string) => void;
  };
  location: {
    hash: string;
  };
}

// React Native has a `window` too, but without a location or history.
const getWindow = () =>
  isWeb
    ? (globalThis as typeof globalThis & { window?: TypeTableWindow }).window
    : undefined;

const TypeTableItem = ({
  item,
  name,
  parentId,
  open,
  rounded,
  onOpenChange
}: {
  item: TypeNode;
  name: string;
  parentId?: string;
  open: boolean;
  rounded: boolean;
  onOpenChange: (name: string, open: boolean) => void;
}) => {
  const id = getItemId(parentId, name);
  const expandable = hasTypeTableItemDetails(item);

  useEffect(() => {
    if (!expandable) {
      return undefined;
    }

    const currentWindow = getWindow();

    if (id && currentWindow?.location.hash === `#${id}`) {
      const timeoutId = setTimeout(() => onOpenChange(name, true), 0);

      return () => clearTimeout(timeoutId);
    }

    return undefined;
  }, [expandable, id, name, onOpenChange]);

  const handleValueChange = useCallback(
    (value: string | string[]) => {
      const nextOpen = Array.isArray(value) ? value.length > 0 : Boolean(value);
      const currentWindow = getWindow();

      if (nextOpen && id && currentWindow) {
        currentWindow.history.replaceState(null, "", `#${id}`);
      }

      onOpenChange(name, nextOpen);
    },
    [id, name, onOpenChange]
  );

  const heading = (
    <TypeTableRow padding={0} flex={1}>
      <PropertyColumn deprecated={item.deprecated}>
        {`${name}${item.required ? "" : "?"}`}
      </PropertyColumn>
      {item.typeDescriptionLink ? (
        <TypeLink href={item.typeDescriptionLink}>{item.type}</TypeLink>
      ) : (
        <TypeColumn>{item.type}</TypeColumn>
      )}
    </TypeTableRow>
  );

  // Only the first row and rows directly below an expanded row round their
  // top corners; bottom corners stay square so stacked rows read as one block.
  return (
    <View
      overflow="hidden"
      borderTopLeftRadius={rounded ? "container" : 0}
      borderTopRightRadius={rounded ? "container" : 0}>
      {expandable ? (
        <Collapsible
          id={id}
          borderRadius={0}
          borderless={true}
          value={open}
          variant="ghost"
          onValueChange={handleValueChange}>
          <Collapsible.Header
            paddingHorizontal="3xl"
            paddingVertical="2xl"
            borderColor="hairline"
            borderTopWidth={rounded ? 1 : 0}
            borderBottomWidth={open ? 1 : 0}
            borderTopLeftRadius={rounded ? "container" : 0}
            borderTopRightRadius={rounded ? "container" : 0}
            backgroundColor="floating hover:floating-hovered">
            {heading}
          </Collapsible.Header>
          <Collapsible.Content padding={0} backgroundColor="surface">
            <TypeTableItemDetails item={item} />
          </Collapsible.Content>
        </Collapsible>
      ) : (
        <TypeTableRow
          id={id}
          cursor="default"
          borderColor="hairline"
          borderTopWidth={rounded ? 1 : 0}
          borderTopLeftRadius={rounded ? "container" : 0}
          borderTopRightRadius={rounded ? "container" : 0}
          backgroundColor="floating">
          {heading}
          <View width={CHEVRON_SLOT} />
        </TypeTableRow>
      )}
    </View>
  );
};

export const TypeTable = ({
  id,
  type,
  label = "Prop",
  ...props
}: TypeTableProps) => {
  const [openNames, setOpenNames] = useState<string[]>([]);

  const handleOpenChange = useCallback((name: string, open: boolean) => {
    setOpenNames(prev =>
      open
        ? prev.includes(name)
          ? prev
          : [...prev, name]
        : prev.filter(item => item !== name)
    );
  }, []);

  const names = Object.keys(type);
  const isRowOpen = (rowName: string | undefined) =>
    rowName != null &&
    openNames.includes(rowName) &&
    hasTypeTableItemDetails(type[rowName]!);

  return (
    <TypeTableFrame id={id} tight {...props}>
      <TypeTableRow>
        <TypeTableRow padding={0} flex={1}>
          <ColumnLabel width="25%" flexShrink={0}>
            {label}
          </ColumnLabel>
          <ColumnLabel display="max-sm:none">Type</ColumnLabel>
        </TypeTableRow>
        <View width={CHEVRON_SLOT} />
      </TypeTableRow>
      {names.map((name, index) => (
        <TypeTableItem
          key={name}
          item={type[name]!}
          name={name}
          parentId={id}
          open={isRowOpen(name)}
          rounded={index === 0 || isRowOpen(names[index - 1])}
          onOpenChange={handleOpenChange}
        />
      ))}
    </TypeTableFrame>
  );
};

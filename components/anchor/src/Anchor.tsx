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

import { Link as LinkIcon, Anchor as AnchorIcon } from "@cyclone-ui/icons";
import type { GetProps } from "@tamagui/core";
import { createStyledHOC, styled, View } from "@tamagui/core";
import { useState } from "react";
import { Linking, Platform } from "react-native";

const isWeb = Platform.OS === "web";

const AnchorFrame = styled(View, {
  displayName: "Anchor",
  render: "span",

  alignItems: "center",
  display: "flex",
  flexDirection: "row",
  position: "relative",
  // Long headings wrap instead of running past their row.
  flexShrink: 1,
  minWidth: 0
});

const PermalinkRight = styled(View, {
  displayName: "AnchorPermalink",
  render: "a",
  alignItems: "center",
  marginLeft: "lg",
  opacity: "0 focus:1 group-hover/anchor:1 touchable:1",
  transition: "opacity 250ms ease-out, transform 250ms ease-out",
  x: "0 focus:10px group-hover/anchor:10px touchable:10px"
});

const PermalinkLeft = styled(View, {
  displayName: "AnchorPermalink",
  render: "a",
  alignItems: "center",
  position: "absolute",
  top: 0,
  bottom: 0,
  right: "100%",
  marginRight: "lg",
  opacity: "0 focus:1 group-hover/anchor:1 touchable:1",
  transition: "opacity 250ms ease-out, transform 250ms ease-out",
  x: "0 focus:-10px group-hover/anchor:-10px touchable:-10px"
});

export interface AnchorExtraProps {
  href?: string;
  target?: string;
  rel?: string;
  download?: string;
  permalinkLabel?: string;
  icon?: "link" | "anchor";
  /** Side the permalink sits on, and the way it slides on hover. */
  direction?: "left" | "right";
}

export const Anchor = createStyledHOC(
  AnchorFrame,
  (
    {
      children,
      href,
      target,
      rel,
      download,
      permalinkLabel,
      icon = "link",
      direction = "right",
      ...props
    }: Omit<GetProps<typeof AnchorFrame>, "direction"> & AnchorExtraProps,
    forwardedRef
  ) => {
    // Themed icons don't accept flat state clauses (e.g.
    // `group-hover/anchorIcon:primary`), so track the permalink hover here.
    const [isIconHovered, setIconHovered] = useState(false);

    const Permalink = direction === "left" ? PermalinkLeft : PermalinkRight;
    // A percentage height grows without limit where native has no fixed one,
    // and Android can't draw the icon.
    const iconSize = isWeb
      ? { height: "90%", maxHeight: "7xl" }
      : { size: 20 };
    const permalink = (
      <Permalink
        aria-label={href ? permalinkLabel : undefined}
        {...(href &&
          ({
            cursor: "pointer",
            title: permalinkLabel,
            ...(isWeb
              ? { href, target, rel, download }
              : {
                  onPress: (
                    event: Parameters<NonNullable<typeof props.onPress>>[0]
                  ) => {
                    props.onPress?.(event);
                    void Linking.openURL(href);
                  }
                })
          } as any))}
        group="anchorIcon"
        onMouseEnter={() => setIconHovered(true)}
        onMouseLeave={() => setIconHovered(false)}>
        {icon === "link" ? (
          <LinkIcon
            aria-hidden={true}
            transition="200ms"
            color={isIconHovered ? "primary" : "neutral7"}
            {...iconSize}
          />
        ) : (
          <AnchorIcon
            aria-hidden={true}
            transition="200ms"
            color={isIconHovered ? "primary" : "neutral7"}
            {...iconSize}
          />
        )}
      </Permalink>
    );

    return (
      <AnchorFrame group="anchor" ref={forwardedRef} {...props}>
        {direction === "left" && permalink}
        {children}
        {direction === "right" && permalink}
      </AnchorFrame>
    );
  },
  { displayName: "Anchor" }
);

export type AnchorProps = GetProps<typeof Anchor>;

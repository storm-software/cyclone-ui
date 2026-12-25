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
import { View } from "@tamagui/core";
import { useMemo } from "react";
import { Linking } from "react-native";
import type { EmailBodyProps } from "./EmailBody";
import { getEmailText } from "./utils";

export type { EmailBodyProps };

/**
 * An email's text with its links. Native has no sandboxed frame or DOM to
 * sanitize the HTML with, so its images, styles and layout aren't shown.
 */
export const EmailBody = ({
  html,
  title = "Email content",
  blockContent = false,
  ...props
}: EmailBodyProps) => {
  const parts = useMemo(() => getEmailText(html), [html]);

  return (
    <View aria-label={title} {...props}>
      <BodyText size="sm">
        {parts.map(({ text, href }, index) =>
          href && !blockContent ? (
            <BodyText
              // The parts only change together with the email.
              // eslint-disable-next-line react/no-array-index-key
              key={index}
              role="link"
              size="sm"
              color="primary"
              textDecorationLine="underline"
              onPress={() => {
                // Rejects without an app for the link, such as for `tel:`.
                Linking.openURL(href).catch(() => {});
              }}>
              {text}
            </BodyText>
          ) : (
            text
          )
        )}
      </BodyText>
    </View>
  );
};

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

import { MessageProvider } from "@cyclone-ui/state/message";
import { ThemeProvider } from "@cyclone-ui/state/theme";
import { config } from "@cyclone-ui/tokens/tamagui";
import type { Decorator, Preview } from "@storybook/react-native";
import { Theme } from "@tamagui/core";
import { PortalProvider } from "@tamagui/portal";
import { YStack } from "@tamagui/stacks";
import type { PropsWithChildren } from "react";
import { useColorScheme } from "react-native";

/**
 * The web Storybook's `withCycloneTheme`, for native. The device's color
 * scheme picks the mode (see the README to switch it on the emulator).
 */
const CycloneTheme = ({ children }: PropsWithChildren) => {
  const mode = useColorScheme() === "light" ? "light" : "dark";

  return (
    <ThemeProvider key={mode} config={config} defaultMode={mode}>
      <Theme name={`${mode}_base`}>
        {/* Dialog, Sheet and Popover mount into the root host on native. */}
        <PortalProvider shouldAddRootHost>
          <MessageProvider>
            <YStack flex={1} width="100%" backgroundColor="canvas">
              {children}
            </YStack>
          </MessageProvider>
        </PortalProvider>
      </Theme>
    </ThemeProvider>
  );
};

const withCycloneTheme: Decorator = Story => (
  <CycloneTheme>
    <Story />
  </CycloneTheme>
);

const preview: Preview = {
  decorators: [withCycloneTheme]
};

export default preview;

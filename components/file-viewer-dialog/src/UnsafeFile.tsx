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

import { AlertDialog } from "@cyclone-ui/alert-dialog";
import { ActionButtons } from "@cyclone-ui/button";
import { isWeb } from "@tamagui/core";
import { useState } from "react";
import { Linking } from "react-native";

/**
 * Downloads a file from script, as an `<a download>` click would. On native
 * the system opens it.
 */
export const downloadFile = (uri: string, name?: string) => {
  if (!isWeb) {
    Linking.openURL(uri).catch(() => {});

    return;
  }

  const link = document.createElement("a");
  link.href = uri;
  link.download = name ?? "";
  link.click();
};

/**
 * Asks before an `unsafe` file is opened or downloaded.
 *
 * @remarks
 * `confirm(action)` runs `action` straight away for a safe file, and only
 * once a `warning` `AlertDialog` is confirmed for an unsafe one. Render
 * `dialog` alongside the component.
 */
export const useUnsafeFileConfirmation = (unsafe = false) => {
  const [pending, setPending] = useState<() => void>();

  return {
    confirm: (action: () => void) => {
      if (unsafe) {
        setPending(() => action);
      } else {
        action();
      }
    },
    dialog: unsafe ? (
      <AlertDialog
        theme="warning"
        open={Boolean(pending)}
        onOpenChange={(next: boolean) => !next && setPending(undefined)}>
        <AlertDialog.Container maxWidth={480}>
          <AlertDialog.Container.Icon />
          <AlertDialog.Container.Content>
            <AlertDialog.Container.Content.Heading>
              Potentially unsafe file
            </AlertDialog.Container.Content.Heading>
            <AlertDialog.Container.Content.Body>
              This file potentially may be unsafe. Please ensure you trust its
              source before continuing.
            </AlertDialog.Container.Content.Body>
            <ActionButtons gap="xl" marginTop="xl">
              <ActionButtons.Secondary>
                <AlertDialog.Container.Close>
                  <AlertDialog.Container.Close.Text>
                    Cancel
                  </AlertDialog.Container.Close.Text>
                </AlertDialog.Container.Close>
              </ActionButtons.Secondary>
              <ActionButtons.Primary>
                <AlertDialog.Container.Action
                  onPress={() => {
                    setPending(undefined);
                    pending?.();
                  }}>
                  <AlertDialog.Container.Action.Text>
                    Continue
                  </AlertDialog.Container.Action.Text>
                </AlertDialog.Container.Action>
              </ActionButtons.Primary>
            </ActionButtons>
          </AlertDialog.Container.Content>
        </AlertDialog.Container>
      </AlertDialog>
    ) : null
  };
};

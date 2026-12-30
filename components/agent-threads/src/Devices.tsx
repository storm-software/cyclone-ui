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
import { CopyButton } from "@cyclone-ui/copy-button";
import { Computer } from "@cyclone-ui/icons";
import { Modal } from "@cyclone-ui/modal";
import { Tag } from "@cyclone-ui/tag";
import { View } from "@tamagui/core";
import { useState } from "react";
import { ActionButton, ThemedIcon, useAgentThreads } from "./parts";

const STATUSES = {
  online: { label: "Online", theme: "success" },
  connecting: { label: "Connecting", theme: "warning" },
  offline: { label: "Offline", theme: undefined }
} as const;

/** The machines threads run on, and how to connect or pair one. */
export const DevicesDialog = ({
  open,
  onOpenChange
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const { props } = useAgentThreads();
  const { devices = [], onDeviceConnectedChange, onPairDevice } = props;
  const [code, setCode] = useState<string>();

  return (
    <Modal
      open={open}
      onOpenChange={next => {
        // A code is for one pairing.
        setCode(undefined);
        onOpenChange(next);
      }}>
      <Modal.Frame maxWidth={520}>
        <Modal.Content>
          <Modal.Header closable={true}>
            <Modal.Title>Devices</Modal.Title>
            <Modal.Description>
              Threads run on these machines. The relay reaches those that aren't
              on your network.
            </Modal.Description>
          </Modal.Header>
          <View gap="xl">
            {devices.map(device => {
              const status = STATUSES[device.status];

              return (
                <View
                  key={device.id}
                  role="group"
                  aria-label={device.name}
                  flexDirection="row"
                  alignItems="center"
                  gap="xl"
                  minHeight={40}>
                  <ThemedIcon size={20}>
                    <Computer />
                  </ThemedIcon>
                  <View flex={1} minWidth={0} gap="xs">
                    <BodyText size="sm" color="primary" numberOfLines={1}>
                      {device.name}
                    </BodyText>
                    <BodyText size="xs" color="subtle">
                      {device.relay ? "Remote relay" : "Direct connection"}
                    </BodyText>
                  </View>
                  <View
                    // Phones have no room for both beside the name.
                    flexDirection="row max-sm:column-reverse"
                    alignItems="center max-sm:flex-end"
                    gap="xl">
                    {device.relay && onDeviceConnectedChange ? (
                      <ActionButton
                        aria-label={
                          device.status === "offline"
                            ? `Connect ${device.name}`
                            : `Disconnect ${device.name}`
                        }
                        onAction={() =>
                          onDeviceConnectedChange(
                            device,
                            device.status === "offline"
                          )
                        }>
                        {device.status === "offline" ? "Connect" : "Disconnect"}
                      </ActionButton>
                    ) : null}
                    {/* Last, and as wide in every row, so the statuses line up
                        whether or not a row has a button. */}
                    <Tag
                      size="sm"
                      variant="secondary"
                      circular={true}
                      minWidth={104}
                      justifyContent="center"
                      theme={status.theme}>
                      <Tag.Text>{status.label}</Tag.Text>
                    </Tag>
                  </View>
                </View>
              );
            })}
            {devices.length === 0 ? (
              <BodyText size="sm" color="subtle">
                No devices yet.
              </BodyText>
            ) : null}
            {code ? (
              <View role="status" gap="xl" marginTop="7xl">
                <BodyText size="sm" color="subtle" textAlign="center">
                  Enter this code on the other device
                </BodyText>
                <View
                  position="relative"
                  alignItems="center"
                  justifyContent="center"
                  paddingVertical="5xl"
                  borderWidth={1}
                  borderColor="hairline"
                  borderRadius="md">
                  <BodyText size="3xl" color="primary" fontFamily="code">
                    {code}
                  </BodyText>
                  {/* Out of the row, so the code is centered in the box. */}
                  <View
                    position="absolute"
                    top={0}
                    bottom={0}
                    right={13}
                    justifyContent="center">
                    <CopyButton value={code} aria-label="Copy code" />
                  </View>
                </View>
              </View>
            ) : onPairDevice ? (
              <ActionButton
                variant="ghost"
                alignSelf="center"
                onAction={async () => setCode(await onPairDevice())}>
                Pair a device
              </ActionButton>
            ) : null}
          </View>
        </Modal.Content>
      </Modal.Frame>
    </Modal>
  );
};

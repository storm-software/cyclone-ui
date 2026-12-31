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
import { Button } from "@cyclone-ui/button";
import { CopyButton } from "@cyclone-ui/copy-button";
import { Field } from "@cyclone-ui/field";
import { Form, FormSubmitError } from "@cyclone-ui/form";
import { Edit, Plus, Trash } from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { Modal } from "@cyclone-ui/modal";
import { Tag } from "@cyclone-ui/tag";
import { isWeb, View } from "@tamagui/core";
import type { ReactNode } from "react";
import { useEffect, useId, useRef, useState } from "react";
import { MessageEditor } from "./Composer";
import {
  ActionButton,
  Choices,
  DEVICE_STATUSES,
  DeviceIcon,
  useAgentThreads
} from "./parts";
import { OptionsMenu } from "./ThreadMenu";
import type {
  AgentThreadsDevice,
  AgentThreadsNewDevice,
  AgentThreadsPairing
} from "./types";
import { formatTime, isSshTarget } from "./utils";

const METHODS = [
  { id: "ssh", name: "Over SSH" },
  { id: "code", name: "With a code" }
];

const SSH_TARGET = {
  onChange: [
    (value: unknown) => {
      const text = String(value ?? "").trim();

      return text && !isSshTarget(text)
        ? [
            {
              type: "danger" as const,
              message: "Enter it as you would for ssh, such as user@host."
            }
          ]
        : [];
    }
  ]
};

/** Sets a device up over SSH, which can take as long as an install. */
const SshForm = ({
  onAdd,
  onAdded
}: {
  onAdd: (device: AgentThreadsNewDevice) => unknown;
  onAdded: () => void;
}) => {
  const { run } = useAgentThreads();
  const [pending, setPending] = useState(false);
  const formName = `agent-threads-device-${useId()}`;
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    // On native it would open the keyboard over the dialog.
    if (isWeb) ref.current?.querySelector("input")?.focus();
  }, []);

  return (
    <View ref={ref as never}>
      <Form
        name={formName}
        initialValues={{ target: "", deviceName: "" }}
        onSubmit={async ({ get, atoms }) => {
          const values = get(atoms.values) as Record<string, unknown>;
          setPending(true);
          const added = await run(() =>
            onAdd({
              target: String(values.target).trim(),
              name: String(values.deviceName ?? "").trim() || undefined
            })
          );
          setPending(false);
          // Keeps what was typed, to try again.
          if (!added) throw new FormSubmitError();
          onAdded();
        }}>
        <View gap="4xl">
          <Field
            size="sm"
            name="target"
            required={true}
            disabled={pending}
            validate={SSH_TARGET}>
            <Field.Label variant="above">SSH destination</Field.Label>
            <Input>
              <Input.TextBox>
                <Input.TextBox.Value
                  placeholder="user@host"
                  autoCapitalize="none"
                  spellCheck={false}
                />
              </Input.TextBox>
            </Input>
            <Field.Details>
              Signs in with your SSH key. It can't ask for a password.
            </Field.Details>
          </Field>
          <Field size="sm" name="deviceName" disabled={pending}>
            <Field.Label variant="above">Name (optional)</Field.Label>
            <Input>
              <Input.TextBox>
                <Input.TextBox.Value placeholder="Build box" />
              </Input.TextBox>
            </Input>
          </Field>
          <Button
            variant="primary"
            size="sm"
            type="submit"
            flexGrow={0}
            alignSelf="flex-start"
            disabled={pending}
            {...{ form: formName }}>
            <Button.Text>{pending ? "Setting up…" : "Add device"}</Button.Text>
          </Button>
          {pending ? (
            <BodyText role="status" size="xs" color="subtle">
              This can take a minute.
            </BodyText>
          ) : null}
        </View>
      </Form>
    </View>
  );
};

/** The code or command that lets one more device join. */
const Pairing = ({
  pairing: { code, command, expiresAt }
}: {
  pairing: AgentThreadsPairing;
}) => {
  const { now } = useAgentThreads();

  return (
    <View role="status" gap="xl">
      <BodyText size="sm" color="subtle" textAlign="center">
        {command
          ? "Run this command on the other device"
          : "Enter this code on the other device"}
      </BodyText>
      <View
        position="relative"
        alignItems="center"
        justifyContent="center"
        paddingVertical="5xl"
        // Room for the copy button.
        paddingHorizontal={52}
        borderWidth={1}
        borderColor="hairline"
        borderRadius="md">
        <BodyText
          size={command ? "sm" : "3xl"}
          color="primary"
          fontFamily="code"
          wordBreak="break-word">
          {command ?? code}
        </BodyText>
        {/* Out of the row, so the code is centered in the box. */}
        <View
          position="absolute"
          top={0}
          bottom={0}
          right={13}
          justifyContent="center">
          <CopyButton
            value={command ?? code}
            aria-label={command ? "Copy command" : "Copy code"}
          />
        </View>
      </View>
      {expiresAt === undefined ? null : (
        <BodyText size="xs" color="subtle" textAlign="center">
          {`Works once, until ${formatTime(expiresAt, now)}.`}
        </BodyText>
      )}
    </View>
  );
};

/** Adds a remote device: over SSH, or with a code it joins with. */
const AddDevice = ({ onDone }: { onDone: () => void }) => {
  const { props } = useAgentThreads();
  const { devices = [], onAddDevice, onPairDevice } = props;
  const [method, setMethod] = useState(onAddDevice ? "ssh" : "code");
  // With the devices there were, to notice the one that joins.
  const [pairing, setPairing] = useState<
    AgentThreadsPairing & { known: string[] }
  >();
  const joined =
    pairing && devices.find(({ id }) => !pairing.known.includes(id));

  return (
    <View
      role="group"
      aria-label="Add a device"
      gap="4xl"
      paddingTop="4xl"
      borderTopWidth={1}
      borderTopColor="hairline">
      {onAddDevice && onPairDevice ? (
        <Choices
          label="Add a device"
          options={METHODS}
          selected={[method]}
          onSelect={setMethod}
        />
      ) : null}
      {method === "ssh" && onAddDevice ? (
        <SshForm onAdd={onAddDevice} onAdded={onDone} />
      ) : joined ? (
        <BodyText role="status" size="sm" color="primary" textAlign="center">
          {`${joined.name} joined.`}
        </BodyText>
      ) : pairing ? (
        <Pairing pairing={pairing} />
      ) : onPairDevice ? (
        <View gap="xl" alignItems="flex-start">
          <BodyText size="sm" color="subtle">
            For a device you can't reach over SSH: it joins by itself, with a
            code that works once.
          </BodyText>
          <ActionButton
            onAction={async () => {
              const result = await onPairDevice();
              setPairing({
                ...(typeof result === "string" ? { code: result } : result),
                known: devices.map(({ id }) => id)
              });
            }}>
            Get a code
          </ActionButton>
        </View>
      ) : null}
    </View>
  );
};

/** A device's menu: rename it, or remove a remote one. */
const DeviceMenu = ({
  device,
  onRename
}: {
  device: AgentThreadsDevice;
  onRename: () => void;
}) => {
  const { props, confirm } = useAgentThreads();
  const { onDeviceRename, onDeviceRemove } = props;
  const [open, setOpen] = useState(false);
  const removable =
    onDeviceRemove && (device.relay === true || Boolean(device.ssh));
  if (!onDeviceRename && !removable) return null;

  return (
    <OptionsMenu
      label={`Options for ${device.name}`}
      open={open}
      onOpenChange={setOpen}
      items={[
        ...(onDeviceRename
          ? [
              {
                id: "rename",
                label: "Rename",
                icon: <Edit />,
                movesFocus: true,
                onSelect: onRename
              }
            ]
          : []),
        ...(removable
          ? [
              {
                id: "remove",
                label: "Remove",
                icon: <Trash />,
                danger: true,
                movesFocus: true,
                onSelect: () =>
                  confirm({
                    title: `Remove "${device.name}"?`,
                    description:
                      "Threads can't run on it until you add it again. Its files stay on it.",
                    action: "Remove",
                    onConfirm: () => onDeviceRemove(device)
                  })
              }
            ]
          : [])
      ]}
    />
  );
};

/** The machines threads run on, and how to connect, change or add one. */
export const DevicesDialog = ({
  open,
  onOpenChange,
  alert
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The error of the last action, which the page under it shows too. */
  alert: ReactNode;
}) => {
  const { props, run } = useAgentThreads();
  const {
    devices = [],
    onDeviceConnectedChange,
    onDeviceRename,
    onDeviceRemove,
    onAddDevice,
    onPairDevice
  } = props;
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState<{ id: string; name: string }>();
  // The device whose menu gets the focus back from the name's editor.
  const renamedRef = useRef<string>(undefined);

  return (
    <Modal
      open={open}
      onOpenChange={next => {
        // A code is for one pairing.
        setAdding(false);
        setRenaming(undefined);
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
            {alert}
            {devices.map(device => {
              const status = DEVICE_STATUSES[device.status];

              if (onDeviceRename && renaming?.id === device.id) {
                return (
                  <MessageEditor
                    key={device.id}
                    label={`Name of ${device.name}`}
                    text={renaming.name}
                    onTextChange={name => setRenaming({ id: device.id, name })}
                    onSave={() =>
                      run(() =>
                        onDeviceRename(
                          device,
                          // The editor takes several lines; a name is one.
                          renaming.name.trim().replaceAll(/\s+/g, " ")
                        )
                      )
                    }
                    onClose={() => {
                      renamedRef.current = device.id;
                      setRenaming(undefined);
                    }}
                  />
                );
              }

              return (
                <View
                  key={device.id}
                  role="group"
                  aria-label={device.name}
                  flexDirection="row"
                  alignItems="center"
                  gap="xl"
                  minHeight={40}>
                  <DeviceIcon device={device} size={20} />
                  <View flex={1} minWidth={0} gap="xs">
                    <BodyText size="sm" color="primary" numberOfLines={1}>
                      {device.name}
                    </BodyText>
                    <BodyText size="xs" color="subtle" numberOfLines={1}>
                      {device.ssh
                        ? `SSH · ${device.ssh}`
                        : device.relay
                          ? "Remote relay"
                          : "Direct connection"}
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
                  {onDeviceRename || onDeviceRemove ? (
                    // As wide without a menu, for the statuses to line up.
                    <View
                      ref={
                        ((node: HTMLElement | null) => {
                          if (!isWeb || !node) return;
                          if (renamedRef.current !== device.id) return;
                          renamedRef.current = undefined;
                          node.querySelector("button")?.focus();
                        }) as never
                      }
                      minWidth={32}
                      alignItems="center">
                      <DeviceMenu
                        device={device}
                        onRename={() =>
                          setRenaming({ id: device.id, name: device.name })
                        }
                      />
                    </View>
                  ) : null}
                </View>
              );
            })}
            {devices.length === 0 ? (
              <BodyText size="sm" color="subtle">
                No devices yet.
              </BodyText>
            ) : null}
            {adding ? (
              <AddDevice onDone={() => setAdding(false)} />
            ) : onAddDevice || onPairDevice ? (
              <Button
                variant="ghost"
                size="sm"
                flexGrow={0}
                alignSelf="center"
                onPress={() => setAdding(true)}>
                <Button.Icon>
                  <Plus />
                </Button.Icon>
                <Button.Text>Add a device</Button.Text>
              </Button>
            ) : null}
          </View>
        </Modal.Content>
      </Modal.Frame>
    </Modal>
  );
};

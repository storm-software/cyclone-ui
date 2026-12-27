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

import { Avatar } from "@cyclone-ui/avatar";
import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import { HeadingLargeText } from "@cyclone-ui/heading-text";
import { Email, Inbox, Mail, Plus, Trash } from "@cyclone-ui/icons";
import { getInputSize, Input } from "@cyclone-ui/input";
import { MobilePage } from "@cyclone-ui/mobile-page";
import { Modal } from "@cyclone-ui/modal";
import { Select } from "@cyclone-ui/select";
import { Spinner } from "@cyclone-ui/spinner";
import type { ViewProps } from "@tamagui/core";
import { useMedia, View } from "@tamagui/core";
import type { ReactNode } from "react";
import { useId, useState } from "react";
import type { EmailClientChromeProps } from "./parts";
import {
  EmailClientChromeBackground,
  EmailClientConfirm,
  EmailClientEmptyState,
  EmailClientFocusFirstField,
  EmailClientIconButton,
  getFrameEdges
} from "./parts";
import type { EmailClientMailbox } from "./types";

const NO_DOMAINS: string[] = [];

// The height of a small text box with a floating label, so the "@" between
// the address fields lines up with their boxes, not with their messages.
const CONTROL_HEIGHT = getInputSize("sm").height;

const MailboxButton = ({
  onPress,
  children
}: {
  onPress?: () => void;
  children: ReactNode;
}) => (
  <View
    render="button"
    flex={1}
    minWidth={0}
    flexDirection="row"
    alignItems="center"
    gap="3xl"
    paddingHorizontal="4xl"
    paddingVertical="3xl"
    cursor="pointer"
    backgroundColor="transparent"
    borderWidth={0}
    outlineStyle="solid"
    outlineColor="primary"
    outlineOffset={-2}
    outlineWidth="0px focus-visible:2px"
    {...({ type: "button" } as object)}
    onPress={onPress}>
    {children}
  </View>
);

export interface EmailClientMailboxesProps
  extends ViewProps, EmailClientChromeProps {
  mailboxes: EmailClientMailbox[];
  /** The domains mailboxes can be created on, listed under the title. */
  domains?: string[];
  /** Shows a spinner instead of the list. */
  loading?: boolean;
  onOpen?: (mailbox: EmailClientMailbox) => void;
  /**
   * Adds an "All Mailboxes" row above the others (with two or more
   * mailboxes), to open one inbox with every mailbox's mail. Give that view's
   * `Compose` the `mailboxes`, so it asks which address to send from.
   */
  onOpenAll?: () => void;
  /**
   * Shows New Mailbox buttons, which open a dialog for the address (on one of
   * `domains`) and display name. A rejection's message shows in the dialog.
   */
  onCreate?: (mailbox: { email: string; name: string }) => void | Promise<void>;
  /** Shows a delete button on each mailbox, which asks to confirm. */
  onDelete?: (mailbox: EmailClientMailbox) => void | Promise<void>;
  /**
   * Custom actions, such as `EmailClient.HeaderAction`s, beside the title
   * before the New Mailbox button.
   */
  children?: ReactNode;
  /**
   * Drops the page's own background (`chromeColor`, `chromeBackground`) and
   * border, so it sits on whatever is behind it. The list of mailboxes stays
   * a card, on `surface`.
   *
   * @defaultValue false
   */
  transparent?: boolean;
}

/**
 * The list of mailboxes to open, with New Mailbox and delete buttons, their
 * dialogs, and an empty state, on the same chrome (`chromeColor`,
 * `chromeBackground`) as the client.
 */
export const Mailboxes = ({
  chromeColor = "sunken",
  chromeBackground,
  fullScreen = false,
  mailboxes,
  domains = NO_DOMAINS,
  loading = false,
  onOpen,
  onOpenAll,
  onCreate,
  onDelete,
  children,
  transparent = false,
  ...props
}: EmailClientMailboxesProps) => {
  const formName = `email-client-mailbox-${useId()}`;
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  // Kept after the dialog closes, so its text doesn't change as it fades.
  const [deleting, setDeleting] = useState<EmailClientMailbox | null>(null);
  const [confirming, setConfirming] = useState(false);
  // The heading's font size (`3xl`, `2xl` on small screens); icon `size`
  // isn't media-aware.
  const iconSize = (useMedia()["max-sm"] ?? false) ? 32 : 42;
  const create = onCreate ? (
    <Button
      variant="primary"
      size="sm"
      flexGrow={0}
      onPress={() => setCreating(true)}>
      <Button.Icon>
        <Plus variant="filled" />
      </Button.Icon>
      <Button.Text>New Mailbox</Button.Text>
    </Button>
  ) : null;

  const edges = getFrameEdges(fullScreen);
  const all = Boolean(onOpenAll) && mailboxes.length > 1;

  return (
    <View
      position="relative"
      // A stacking context, so the background paints under the page.
      zIndex={0}
      flex={1}
      {...edges}
      borderColor="hairline"
      backgroundColor={(transparent ? "transparent" : chromeColor) as never}
      {...(transparent && { borderWidth: 0 })}
      alignItems="center"
      paddingHorizontal="4xl"
      paddingVertical="12xl max-md:7xl"
      {...props}>
      {/* The page doesn't clip its overflow, so round the background too. */}
      <EmailClientChromeBackground borderRadius={edges.borderRadius}>
        {transparent ? null : chromeBackground}
      </EmailClientChromeBackground>
      <View width="100%" maxWidth={672} gap="7xl">
        <View gap="lg">
          <View
            flexDirection="row"
            flexWrap="wrap"
            alignItems="center"
            justifyContent="space-between"
            gap="2xl">
            <View flexDirection="row" alignItems="center" gap="2xl">
              <MobilePage.BackButton />
              <Mail size={iconSize} color="primary" />
              <HeadingLargeText>Mailboxes</HeadingLargeText>
            </View>
            {children ? (
              <View flexDirection="row" alignItems="center" gap="md">
                {children}
                {create}
              </View>
            ) : (
              create
            )}
          </View>
          {domains.length > 0 ? (
            <BodyText size="sm" color="subtle">
              {domains.join(", ")}
            </BodyText>
          ) : null}
        </View>
        {loading ? (
          <View alignItems="center" paddingVertical="12xl">
            {/* Spinner only resolves `$` tokens, so pass the variable. */}
            <Spinner size="large" color="var(--subtle)" />
          </View>
        ) : (
          <View
            borderWidth={1}
            borderColor="hairline"
            borderRadius="xl"
            // On a transparent page, still a card apart from what's behind.
            backgroundColor={transparent ? "surface" : "canvas"}
            overflow="hidden">
            {mailboxes.length > 0 ? (
              <View role="list" aria-label="Mailboxes">
                {all ? (
                  <View
                    role="listitem"
                    flexDirection="row"
                    backgroundColor="transparent hover:primary/5">
                    <MailboxButton onPress={onOpenAll}>
                      <Avatar
                        name="All Mailboxes"
                        color="primary"
                        fallback={<Inbox size={20} color="on-primary" />}
                        size="md"
                        showName={true}
                        description={`${mailboxes.length} mailboxes`}
                        flex={1}
                      />
                    </MailboxButton>
                  </View>
                ) : null}
                {mailboxes.map((mailbox, index) => (
                  <View
                    key={mailbox.id}
                    role="listitem"
                    flexDirection="row"
                    alignItems="center"
                    borderTopWidth={index === 0 && !all ? 0 : 1}
                    borderTopColor="hairline"
                    paddingRight={onDelete ? "3xl" : 0}
                    backgroundColor="transparent hover:primary/5">
                    <MailboxButton onPress={() => onOpen?.(mailbox)}>
                      <Avatar
                        src={mailbox.image}
                        name={mailbox.name}
                        size="md"
                        showName={true}
                        description={mailbox.email}
                        flex={1}
                      />
                    </MailboxButton>
                    {onDelete ? (
                      <EmailClientIconButton
                        theme="danger"
                        label={`Delete mailbox ${mailbox.email}`}
                        onPress={() => {
                          setDeleting(mailbox);
                          setConfirming(true);
                        }}>
                        <Trash />
                      </EmailClientIconButton>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : (
              <EmailClientEmptyState
                icon={Email}
                title="No mailboxes yet"
                description={
                  onCreate
                    ? "Create a mailbox to start sending and receiving emails with your domain."
                    : "Your email routing is configured but no mailboxes have been created yet. They will appear here automatically."
                }
                action={
                  onCreate ? (
                    <Button
                      variant="primary"
                      size="sm"
                      flexGrow={0}
                      onPress={() => setCreating(true)}>
                      <Button.Icon>
                        <Plus variant="bold" />
                      </Button.Icon>
                      <Button.Text>Create Mailbox</Button.Text>
                    </Button>
                  ) : null
                }
              />
            )}
          </View>
        )}
      </View>
      {onCreate ? (
        <Modal
          open={creating}
          onOpenChange={open => {
            setCreating(open);
            setCreateError(null);
          }}>
          <Modal.Frame>
            <Modal.Content>
              <Modal.Header closable={true}>
                <Modal.Title>Create New Mailbox</Modal.Title>
              </Modal.Header>
              <EmailClientFocusFirstField />
              <Form
                name={formName}
                initialValues={{
                  prefix: "",
                  domain: domains[0] ?? "",
                  name: ""
                }}
                // A failed create is caught and shown, and keeps the values.
                resetOnSubmit={false}
                onSubmit={async ({ get, atoms }) => {
                  const values = get(atoms.values);
                  const prefix = String(values.prefix).trim();
                  setCreateError(null);
                  try {
                    await onCreate({
                      email: `${prefix}@${String(values.domain)}`,
                      name: String(values.name).trim() || prefix
                    });
                    setCreating(false);
                  } catch (error) {
                    setCreateError(
                      (error instanceof Error && error.message) ||
                        "Failed to create mailbox"
                    );
                  }
                }}>
                <View gap="4xl" width="100%">
                  {createError ? (
                    <BodyText
                      theme="danger"
                      size="sm"
                      color="primary"
                      role="alert">
                      {createError}
                    </BodyText>
                  ) : null}
                  {/* Top aligned, so a message under one field doesn't move
                      the other. */}
                  <View flexDirection="row" alignItems="flex-start" gap="xl">
                    <View flex={1} minWidth={0}>
                      <Field name="prefix" size="sm" required={true}>
                        <Field.Label>Email Address</Field.Label>
                        <Input>
                          <Input.TextBox>
                            <Input.TextBox.Value
                              aria-label="Address prefix"
                              placeholder="info"
                            />
                          </Input.TextBox>
                        </Input>
                      </Field>
                    </View>
                    <View height={CONTROL_HEIGHT} justifyContent="center">
                      <BodyText size="sm" color="subtle">
                        @
                      </BodyText>
                    </View>
                    <View flex={1} minWidth={0}>
                      {domains.length > 1 ? (
                        <Field name="domain" size="sm" required={true}>
                          <Field.Label>Domain</Field.Label>
                          <Select>
                            <Select.TextBox>
                              <Select.TextBox.Value />
                            </Select.TextBox>
                            <Select.Items>
                              {domains.map((domain, index) => (
                                <Select.Items.Item
                                  key={domain}
                                  index={index}
                                  value={domain}
                                  selected={false}>
                                  {domain}
                                </Select.Items.Item>
                              ))}
                            </Select.Items>
                          </Select>
                        </Field>
                      ) : (
                        <View height={CONTROL_HEIGHT} justifyContent="center">
                          <BodyText size="sm" color="subtle">
                            {domains[0] ?? "no domain"}
                          </BodyText>
                        </View>
                      )}
                    </View>
                  </View>
                  <Field name="name" size="sm">
                    <Field.Label>Display Name (optional)</Field.Label>
                    <Input>
                      <Input.TextBox>
                        <Input.TextBox.Value placeholder="Info" />
                      </Input.TextBox>
                    </Input>
                  </Field>
                </View>
              </Form>
            </Modal.Content>
            <Modal.Footer>
              <Modal.Footer.Actions.Secondary>
                <Button
                  variant="quaternary"
                  size="sm"
                  onPress={() => setCreating(false)}>
                  <Button.Text>Cancel</Button.Text>
                </Button>
              </Modal.Footer.Actions.Secondary>
              <Modal.Footer.Actions.Primary>
                <Button
                  variant="primary"
                  size="sm"
                  type="submit"
                  disabled={domains.length === 0}
                  {...({ form: formName } as object)}>
                  <Button.Text>Create</Button.Text>
                </Button>
              </Modal.Footer.Actions.Primary>
            </Modal.Footer>
          </Modal.Frame>
        </Modal>
      ) : null}
      {onDelete ? (
        <EmailClientConfirm
          open={confirming}
          onOpenChange={setConfirming}
          title="Delete Mailbox"
          description={`Are you sure you want to delete ${deleting?.email ?? "this mailbox"}? This action cannot be undone.`}
          action="Delete"
          onConfirm={async () => {
            if (deleting) {
              await onDelete(deleting);
            }
          }}
        />
      ) : null}
    </View>
  );
};

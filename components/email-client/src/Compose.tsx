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

import { Alert } from "@cyclone-ui/alert";
import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import { Close, Save, Send, Trash } from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { Modal } from "@cyclone-ui/modal";
import { RichTextEditor } from "@cyclone-ui/rich-text-editor";
import { ScrollView } from "@cyclone-ui/scroll-view";
import type { ViewProps } from "@tamagui/core";
import { View } from "@tamagui/core";
import { useId, useRef, useState } from "react";
import {
  EmailClientBar,
  EmailClientConfirm,
  EmailClientFocusFirstField,
  EmailClientIconButton
} from "./parts";
import type { EmailClientComposeMode, EmailClientComposeValues } from "./types";

const TITLES: Record<EmailClientComposeMode, string> = {
  new: "New Message",
  reply: "Reply",
  "reply-all": "Reply All",
  forward: "Forward"
};

const errorMessage = (error: unknown, fallback: string) =>
  (error instanceof Error && error.message) || fallback;

const TextField = ({
  name,
  label,
  placeholder,
  required = false
}: {
  name: keyof EmailClientComposeValues;
  label: string;
  placeholder?: string;
  required?: boolean;
}) => (
  <Field name={name} size="sm" required={required}>
    <Field.Label>{label}</Field.Label>
    <Input>
      <Input.TextBox>
        <Input.TextBox.Value placeholder={placeholder} />
      </Input.TextBox>
    </Input>
  </Field>
);

export interface EmailClientComposeProps extends ViewProps {
  /**
   * `panel` fills the split view's panel; `modal` is a dialog, shown while
   * `open`.
   *
   * @defaultValue "panel"
   */
  variant?: "panel" | "modal";
  /** Whether the modal is open. */
  open?: boolean;
  /** Picks the title, such as "Reply". */
  mode?: EmailClientComposeMode;
  /** Overrides the title, such as "Edit Draft". */
  title?: string;
  /** The starting values, such as from `getComposeValues` or a draft. */
  initialValues?: Partial<EmailClientComposeValues>;
  /**
   * Sends the email. Return a promise to show "Sending..." until it settles;
   * a rejection's message shows above the form.
   */
  onSend: (values: EmailClientComposeValues) => void | Promise<void>;
  /** Shows a Save as Draft button. */
  onSaveDraft?: (values: EmailClientComposeValues) => void | Promise<void>;
  /** Closes the form, from Discard, the close button or the modal. */
  onDiscard?: () => void;
}

/**
 * A form to write an email: To (with CC and BCC behind a button) and Subject
 * fields, a rich text editor for the message, and Discard, Save as Draft and
 * Send buttons. It sits in the split view's panel or opens as a modal.
 */
export const Compose = ({
  variant = "panel",
  open = true,
  mode = "new",
  title = TITLES[mode],
  initialValues,
  onSend,
  onSaveDraft,
  onDiscard,
  ...props
}: EmailClientComposeProps) => {
  const formName = `email-client-compose-${useId()}`;
  const [body, setBody] = useState(initialValues?.body ?? "");
  const [showCopies, setShowCopies] = useState(
    Boolean(initialValues?.cc || initialValues?.bcc)
  );
  const [pending, setPending] = useState<"send" | "draft" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [discarding, setDiscarding] = useState(false);
  const [initial] = useState(() => ({
    to: initialValues?.to ?? "",
    cc: initialValues?.cc ?? "",
    bcc: initialValues?.bcc ?? "",
    subject: initialValues?.subject ?? ""
  }));
  // The latest field values, for Save as Draft.
  const fieldsRef = useRef({ ...initial });

  const run = async (
    kind: "send" | "draft",
    action: (values: EmailClientComposeValues) => void | Promise<void>,
    fallback: string
  ) => {
    setPending(kind);
    setError(null);
    try {
      await action({ ...fieldsRef.current, body });
    } catch (caught) {
      setError(errorMessage(caught, fallback));
    } finally {
      setPending(null);
    }
  };

  const form = (
    <Form
      name={formName}
      initialValues={initial}
      onChange={context => {
        if ("atoms" in context) {
          Object.assign(fieldsRef.current, context.get(context.atoms.values));
        }
      }}
      onSubmit={async ({ get, atoms }) => {
        Object.assign(fieldsRef.current, get(atoms.values));
        await run("send", onSend, "Failed to send email.");
      }}>
      <View gap="4xl" width="100%">
        {error ? (
          <Alert type="danger">
            <Alert.Content>
              <Alert.Content.Body>{error}</Alert.Content.Body>
            </Alert.Content>
          </Alert>
        ) : null}
        <View gap="lg">
          <TextField
            name="to"
            label="To"
            placeholder="recipient@example.com, another@example.com"
            required={true}
          />
          {showCopies ? null : (
            <Button
              variant="link"
              size="sm"
              tight={true}
              alignSelf="flex-end"
              flexGrow={0}
              onPress={() => setShowCopies(true)}>
              <Button.Text>CC / BCC</Button.Text>
            </Button>
          )}
        </View>
        {showCopies ? (
          <>
            <TextField
              name="cc"
              label="CC"
              placeholder="Separate multiple addresses with commas"
            />
            <TextField
              name="bcc"
              label="BCC"
              placeholder="Separate multiple addresses with commas"
            />
          </>
        ) : null}
        <TextField
          name="subject"
          label="Subject"
          placeholder="Email subject"
          required={true}
        />
        <View gap="xl">
          <BodyText size="sm" color="emphasis" fontWeight="500">
            Message
          </BodyText>
          <RichTextEditor
            label="Message"
            placeholder="Write your message…"
            defaultValue={initialValues?.body}
            onValueChange={setBody}
          />
        </View>
      </View>
    </Form>
  );

  // Buttons grow to fill a modal's footer groups, not the panel's bar.
  const grow = variant === "modal" ? undefined : 0;
  const discard = (
    <Button
      theme="danger"
      variant={variant === "modal" ? "secondary" : "ghost"}
      size="sm"
      flexGrow={grow}
      disabled={pending === "send"}
      onPress={() => setDiscarding(true)}>
      <Button.Icon>
        <Trash />
      </Button.Icon>
      <Button.Text>Discard</Button.Text>
    </Button>
  );
  const discardConfirm = (
    <EmailClientConfirm
      open={discarding}
      onOpenChange={setDiscarding}
      title="Discard Email"
      description="Are you sure you want to discard this email? Anything you haven't saved as a draft will be lost."
      action="Discard"
      onConfirm={() => onDiscard?.()}
    />
  );
  const actions = (
    <>
      {onSaveDraft ? (
        <Button
          variant="secondary"
          size="sm"
          flexGrow={grow}
          disabled={pending !== null}
          onPress={() => run("draft", onSaveDraft, "Failed to save draft.")}>
          <Button.Icon>
            <Save />
          </Button.Icon>
          <Button.Text>
            {pending === "draft" ? "Saving..." : "Save as Draft"}
          </Button.Text>
        </Button>
      ) : null}
      <Button
        variant="primary"
        size="sm"
        flexGrow={grow}
        type="submit"
        disabled={pending !== null}
        {...({ form: formName } as object)}>
        <Button.Icon>
          <Send />
        </Button.Icon>
        <Button.Text>{pending === "send" ? "Sending..." : "Send"}</Button.Text>
      </Button>
    </>
  );

  if (variant === "modal") {
    return (
      <Modal
        open={open}
        onOpenChange={next => {
          if (!next && pending !== "send") {
            onDiscard?.();
          }
        }}>
        <Modal.Frame maxWidth={720}>
          <Modal.Content>
            <Modal.Header closable={true}>
              <Modal.Title>{title}</Modal.Title>
            </Modal.Header>
            <EmailClientFocusFirstField />
            {form}
          </Modal.Content>
          <Modal.Footer>
            <Modal.Footer.Actions.Secondary>
              {discard}
            </Modal.Footer.Actions.Secondary>
            <Modal.Footer.Actions.Primary>
              {actions}
            </Modal.Footer.Actions.Primary>
          </Modal.Footer>
        </Modal.Frame>
        {discardConfirm}
      </Modal>
    );
  }

  return (
    <View flex={1} minHeight={0} flexDirection="column" {...props}>
      <EmailClientBar justifyContent="space-between">
        <BodyText render="h2" size="md" color="emphasis" fontWeight="600">
          {title}
        </BodyText>
        {onDiscard ? (
          <EmailClientIconButton
            label="Close compose"
            disabled={pending === "send"}
            onPress={onDiscard}>
            <Close />
          </EmailClientIconButton>
        ) : null}
      </EmailClientBar>
      <ScrollView size="lg" flex={1} minHeight={0} backgroundColor="canvas">
        <View padding="4xl" paddingBottom="7xl">
          {form}
        </View>
      </ScrollView>
      <View
        flexDirection="row"
        alignItems="center"
        gap="xl"
        flexShrink={0}
        paddingHorizontal="4xl"
        paddingVertical="2xl"
        borderTopWidth={1}
        borderTopColor="hairline">
        {onDiscard ? discard : null}
        <View flex={1} />
        {actions}
      </View>
      {onDiscard ? discardConfirm : null}
    </View>
  );
};

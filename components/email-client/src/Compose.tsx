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
import { Collapsible } from "@cyclone-ui/collapsible";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import { Close, Save, Send, Trash } from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { Modal } from "@cyclone-ui/modal";
import { RichTextEditor } from "@cyclone-ui/rich-text-editor";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { Select } from "@cyclone-ui/select";
import { Skeleton } from "@cyclone-ui/skeleton";
import type { ViewProps } from "@tamagui/core";
import { View } from "@tamagui/core";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { EmailBody } from "./EmailBody";
import {
  EmailClientBar,
  EmailClientConfirm,
  EmailClientFocusFirstField,
  EmailClientIconButton
} from "./parts";
import type {
  EmailClientComposeMode,
  EmailClientComposeValues,
  EmailClientTemplate,
  EmailClientTemplateField
} from "./types";
import { getTemplateFields, getTemplateProps } from "./utils";

/** The form-control focus ring's reach (ring-offset), in px. */
const RING_INSET = 7;

const TITLES: Record<EmailClientComposeMode, string> = {
  new: "New Message",
  reply: "Reply",
  "reply-all": "Reply All",
  forward: "Forward"
};

/** How long the preview waits for typing to stop before rendering, in ms. */
const PREVIEW_DELAY = 300;

const errorMessage = (error: unknown, fallback: string) =>
  (error instanceof Error && error.message) || fallback;

const readTemplateFields = (
  template: EmailClientTemplate
): { fields: EmailClientTemplateField[]; error?: string } => {
  try {
    return { fields: getTemplateFields(template) };
  } catch (caught) {
    return {
      fields: [],
      error: errorMessage(
        caught,
        `Couldn't read the ${template.label} template's fields.`
      )
    };
  }
};

interface ComposeFieldProps {
  name: string;
  label: string;
  required?: boolean;
  /** Shown under the field. */
  details?: string;
}

const TextField = ({
  name,
  label,
  placeholder,
  type,
  required = false,
  details
}: ComposeFieldProps & {
  placeholder?: string;
  type?: EmailClientTemplateField["inputType"];
}) => (
  <Field name={name} size="sm" required={required}>
    <Field.Label>{label}</Field.Label>
    <Input>
      <Input.TextBox>
        <Input.TextBox.Value placeholder={placeholder} type={type} />
      </Input.TextBox>
    </Input>
    {details ? <Field.Details>{details}</Field.Details> : null}
  </Field>
);

const SelectField = ({
  name,
  label,
  options,
  required = false,
  details
}: ComposeFieldProps & {
  options: Array<{ value: string; label: string }>;
}) => (
  <Field name={name} size="sm" required={required}>
    <Field.Label>{label}</Field.Label>
    <Select>
      <Select.TextBox>
        <Select.TextBox.Value />
      </Select.TextBox>
      <Select.Items>
        {options.map((option, index) => (
          <Select.Items.Item
            key={option.value}
            index={index}
            value={option.value}
            selected={false}>
            {option.label}
          </Select.Items.Item>
        ))}
      </Select.Items>
    </Select>
    {details ? <Field.Details>{details}</Field.Details> : null}
  </Field>
);

const NONE = { value: "", label: "None" };

/** The template fields' values (named `template-…`), as JSON. */
const toTemplateValues = (values: Record<string, unknown>) =>
  JSON.stringify(
    Object.fromEntries(
      Object.entries(values).filter(([key]) => key.startsWith("template-"))
    )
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
   * Emails to pick from a Template field. A picked template adds a field for
   * each property of its `schema` and takes the message's place: its HTML,
   * rendered from the fields, shows as a preview, and Send passes it as the
   * `body`, with the template's id and props. Keep the array stable, as a new
   * one renders the picked template again.
   */
  templates?: EmailClientTemplate[];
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
 * A form to write an email: To (with CC and BCC in a collapsible) and Subject
 * fields, a rich text editor for the message, and Discard, Save as Draft and
 * Send buttons. It sits in the split view's panel or opens as a modal.
 */
export const Compose = ({
  variant = "panel",
  open = true,
  mode = "new",
  title = TITLES[mode],
  initialValues,
  templates,
  onSend,
  onSaveDraft,
  onDiscard,
  ...props
}: EmailClientComposeProps) => {
  const formName = `email-client-compose-${useId()}`;
  // A templated draft's body is the template's HTML, not a written message.
  const [body, setBody] = useState(
    initialValues?.template ? "" : (initialValues?.body ?? "")
  );
  const [pending, setPending] = useState<"send" | "draft" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [discarding, setDiscarding] = useState(false);
  const [initial] = useState(() => {
    const values: Record<string, string> = {
      to: initialValues?.to ?? "",
      cc: initialValues?.cc ?? "",
      bcc: initialValues?.bcc ?? "",
      subject: initialValues?.subject ?? "",
      template: initialValues?.template ?? ""
    };
    // Every template's fields start at their defaults, or a draft's props.
    for (const item of templates ?? []) {
      const props =
        item.id === initialValues?.template
          ? initialValues.templateProps
          : undefined;
      for (const field of readTemplateFields(item).fields) {
        const value = props?.[field.key];
        values[field.name] =
          value === undefined || value === null
            ? (field.defaultValue ?? "")
            : String(value);
      }
    }

    return values;
  });
  // The latest field values, for Save as Draft.
  const fieldsRef = useRef<Record<string, unknown>>({ ...initial });
  const [templateId, setTemplateId] = useState(initial.template);
  const template = templates?.find(item => item.id === templateId);
  const { fields, error: fieldsError } = useMemo(
    () => (template ? readTemplateFields(template) : { fields: [] }),
    [template]
  );
  // The template fields' values, as JSON so an unchanged value doesn't
  // render again.
  const [templateValues, setTemplateValues] = useState(() =>
    toTemplateValues(initial)
  );
  const templateProps = useMemo(
    () =>
      getTemplateProps(
        fields,
        JSON.parse(templateValues) as Record<string, unknown>
      ),
    [fields, templateValues]
  );
  // The preview waits for the required fields, so `render` always gets them.
  const missing = fields.filter(
    field => field.required && !(field.key in templateProps)
  );
  const [rendered, setRendered] = useState<{
    id: string;
    html?: string;
    error?: string;
  }>();
  // The last preview stays up while the next one renders.
  const preview = template && rendered?.id === template.id ? rendered : null;
  const html = preview?.html ?? null;

  useEffect(() => {
    if (!template || fieldsError || missing.length > 0) {
      return;
    }
    let current = true;
    const timer = setTimeout(() => {
      void Promise.resolve()
        .then(() => template.render(templateProps))
        .then(
          next => current && setRendered({ id: template.id, html: next }),
          (caught: unknown) =>
            current &&
            setRendered({
              id: template.id,
              error: errorMessage(caught, "Failed to render the template.")
            })
        );
    }, PREVIEW_DELAY);

    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [template, fieldsError, missing.length, templateProps]);

  const run = async (
    kind: "send" | "draft",
    action: (values: EmailClientComposeValues) => void | Promise<void>,
    fallback: string
  ) => {
    setPending(kind);
    setError(null);
    try {
      if (fieldsError) {
        throw new Error(fieldsError);
      }
      const values = fieldsRef.current;
      // Rendered again from the submitted values, which can be newer than
      // the preview's.
      const props = getTemplateProps(fields, values);
      // Send checks the required fields first; a draft can leave them out,
      // and is saved without a body until they're filled.
      const complete = fields.every(
        field => !field.required || field.key in props
      );
      await action({
        to: String(values.to ?? ""),
        cc: String(values.cc ?? ""),
        bcc: String(values.bcc ?? ""),
        subject: String(values.subject ?? ""),
        body: template ? (complete ? await template.render(props) : "") : body,
        template: template?.id,
        templateProps: template ? props : undefined
      });
    } catch (caught) {
      setError(errorMessage(caught, fallback));
    } finally {
      setPending(null);
    }
  };
  // `Form` keeps the `onSubmit` it mounted with, so it sends through this,
  // which always holds the latest message, template and `onSend`.
  const sendRef = useRef<() => Promise<void>>(undefined);
  useEffect(() => {
    sendRef.current = () => run("send", onSend, "Failed to send email.");
  });

  const form = (
    <Form
      name={formName}
      initialValues={initial}
      onChange={context => {
        if ("atoms" in context) {
          const values = context.get(context.atoms.values);
          Object.assign(fieldsRef.current, values);
          setTemplateId(String(values.template ?? ""));
          setTemplateValues(toTemplateValues(values));
        }
      }}
      onSubmit={async ({ get, atoms }) => {
        Object.assign(fieldsRef.current, get(atoms.values));
        await sendRef.current?.();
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
          {/* The item clips overflow, so the header and fields sit inset by
              the focus ring's width and the wrapper takes it back. */}
          <View margin={-RING_INSET}>
            <Collapsible
              variant="ghost"
              bordered={false}
              size="xs"
              direction="up"
              defaultValue={Boolean(initialValues?.cc || initialValues?.bcc)}>
              <Collapsible.Header margin={RING_INSET} iconSize="2xl">
                <Collapsible.Header.Heading fontSize="xxs" lineHeight="none" fontWeight="medium" >
                  CC / BCC
                </Collapsible.Header.Heading>
              </Collapsible.Header>
              <Collapsible.Content padding={RING_INSET} paddingBottom="md">
                <View gap="4xl">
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
                </View>
              </Collapsible.Content>
            </Collapsible>
          </View>
        </View>
        <TextField
          name="subject"
          label="Subject"
          placeholder="Email subject"
          required={true}
        />
        {templates?.length ? (
          <SelectField
            name="template"
            label="Template"
            options={[
              NONE,
              ...templates.map(item => ({ value: item.id, label: item.label }))
            ]}
          />
        ) : null}
        {fieldsError ? (
          <Alert type="danger">
            <Alert.Content>
              <Alert.Content.Body>{fieldsError}</Alert.Content.Body>
            </Alert.Content>
          </Alert>
        ) : null}
        {fields.map(field =>
          field.options ? (
            <SelectField
              key={field.name}
              name={field.name}
              label={field.label}
              required={field.required}
              details={field.description}
              options={
                field.required ? field.options : [NONE, ...field.options]
              }
            />
          ) : (
            <TextField
              key={field.name}
              name={field.name}
              label={field.label}
              type={field.inputType}
              required={field.required}
              details={field.description}
            />
          )
        )}
        <View gap="xl">
          <BodyText size="sm" color="emphasis" fontWeight="500">
            {template ? "Preview" : "Message"}
          </BodyText>
          {!template ? (
            <RichTextEditor
              label="Message"
              placeholder="Write your message…"
              defaultValue={body}
              onValueChange={setBody}
            />
          ) : missing.length > 0 ? (
            <BodyText size="sm" color="subtle">
              Fill in {missing.map(field => field.label).join(", ")} to see the
              preview.
            </BodyText>
          ) : preview?.error ? (
            <Alert type="danger">
              <Alert.Content>
                <Alert.Content.Body>{preview.error}</Alert.Content.Body>
              </Alert.Content>
            </Alert>
          ) : html === null ? (
            <Skeleton
              aria-label={`Rendering ${template.label}`}
              height={240}
              borderRadius="lg"
            />
          ) : (
            <EmailBody html={html} title={`${template.label} preview`} />
          )}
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

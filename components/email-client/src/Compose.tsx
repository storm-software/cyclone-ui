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
// React Compiler doesn't see the molecules' `.get()`s and `.set()`s as hooks: it
// caches them, so re-renders skip hooks and React throws (hook order changed).
"use no memo";

import { Alert } from "@cyclone-ui/alert";
import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { Collapsible } from "@cyclone-ui/collapsible";
import { ContextMenu } from "@cyclone-ui/context-menu";
import { DatePicker, parse as parseDate } from "@cyclone-ui/date-picker";
import { DropdownButton } from "@cyclone-ui/dropdown-button";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import { submitForm } from "@cyclone-ui/helpers/form-submit";
import type { IconProps } from "@cyclone-ui/icons";
import {
  Clock,
  Close,
  Pencil,
  Reply,
  ReplyAll,
  Save,
  Send,
  Share,
  Trash
} from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { Modal } from "@cyclone-ui/modal";
import { RichTextEditor } from "@cyclone-ui/rich-text-editor";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { Select } from "@cyclone-ui/select";
import { Skeleton } from "@cyclone-ui/skeleton";
import { FormApi } from "@cyclone-ui/state/form";
import { parse as parseTime, TimePicker } from "@cyclone-ui/time-picker";
import { UserPicker } from "@cyclone-ui/user-picker";
import type { ViewProps } from "@tamagui/core";
import { isWeb, View } from "@tamagui/core";
import type { ComponentType, ReactNode } from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { EmailClientComposeAIProps } from "./ComposeAI";
import { ComposeAI } from "./ComposeAI";
import { EmailBody } from "./EmailBody";
import {
  EmailClientBar,
  EmailClientBarTitle,
  EmailClientConfirm,
  EmailClientFocusFirstField,
  EmailClientIconButton
} from "./parts";
import type {
  EmailClientComposeMode,
  EmailClientComposeValues,
  EmailClientContact,
  EmailClientEmail,
  EmailClientMailbox,
  EmailClientTemplate,
  EmailClientTemplateField
} from "./types";
import {
  getQuotedText,
  getRecipientNames,
  getTemplateFields,
  getTemplateProps,
  getWrittenText,
  replaceWrittenText,
  splitEmailList
} from "./utils";

/** The form-control focus ring's reach (ring-offset), in px. */
const RING_INSET = 7;

const TITLES: Record<EmailClientComposeMode, string> = {
  new: "New Message",
  reply: "Reply",
  "reply-all": "Reply All",
  forward: "Forward"
};

const ICONS: Record<EmailClientComposeMode, ComponentType<IconProps>> = {
  new: Pencil,
  reply: Reply,
  "reply-all": ReplyAll,
  forward: Share
};

const PENDING_LABELS = {
  send: "Sending...",
  schedule: "Scheduling...",
  draft: "Saving..."
} as const;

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

const NO_CONTACTS: EmailClientContact[] = [];

const RecipientField = ({
  name,
  label,
  placeholder,
  required = false,
  contacts
}: ComposeFieldProps & {
  placeholder?: string;
  contacts: readonly EmailClientContact[];
}) => (
  <Field name={name} size="sm" required={required}>
    <Field.Label>{label}</Field.Label>
    <UserPicker placeholder={placeholder} users={contacts} tagSize="lg" />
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

/** The picked day at the picked time, or null until both are set. */
const getSendAt = (date: unknown, time: unknown) => {
  const day = parseDate(date);
  const at = parseTime(time);
  if (!day || !at) {
    return null;
  }
  const [hours, minutes] = at.split(":").map(Number);
  const next = new Date(day);
  next.setHours(hours!, minutes, 0, 0);

  return next;
};

// The time has to be in the future, so its check reruns as the day changes.
const SendTimeField = () => {
  const { sendDate } = FormApi.use().values.get() as Record<string, unknown>;
  const validate = useMemo(
    () => ({
      onChange: [
        (time: unknown) =>
          (getSendAt(sendDate, time)?.getTime() ?? Infinity) <= Date.now()
            ? [
                {
                  type: "danger" as const,
                  message: "Pick a time in the future"
                }
              ]
            : []
      ]
    }),
    [sendDate]
  );

  return (
    <Field name="sendTime" size="sm" required={true} validate={validate}>
      <Field.Label>Time</Field.Label>
      <TimePicker />
    </Field>
  );
};

/** A template's properties for who the email is to, filled from To. */
const RECIPIENT_NAME_KEYS = new Set(["name", "recipientName"]);

// Picking a template fills its empty recipient name field from To. A draft's
// template, picked before Compose opened, keeps its saved props.
const RecipientNameDefault = ({
  templateId,
  fields
}: {
  templateId: string;
  fields: EmailClientTemplateField[];
}) => {
  const setValues = FormApi.use().values.set();
  const pickedRef = useRef(templateId);
  useEffect(() => {
    if (pickedRef.current === templateId) {
      return;
    }
    pickedRef.current = templateId;
    const field = fields.find(item => RECIPIENT_NAME_KEYS.has(item.key));
    if (!field) {
      return;
    }
    setValues(values => {
      const to = (values.to as string[] | undefined) ?? [];

      return to.length === 0 || values[field.name]
        ? values
        : { ...values, [field.name]: getRecipientNames(to) };
    });
  }, [templateId, fields, setValues]);

  return null;
};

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
   * Sends the email, or schedules it for its `scheduledAt` when it comes from
   * Schedule Send. Return a promise to show "Sending..." until it settles; a
   * rejection's message shows above the form.
   */
  onSend: (values: EmailClientComposeValues) => void | Promise<void>;
  /** Adds Save as Draft to the Send button's menu. */
  onSaveDraft?: (values: EmailClientComposeValues) => void | Promise<void>;
  /** Closes the form, from Discard, the close button or the modal. */
  onDiscard?: () => void;
  /**
   * People the To field suggests as the user types a name or address. A
   * recipient that is a contact's address shows their avatar, which opens a
   * card about them on hover.
   */
  contacts?: EmailClientContact[];
  /**
   * The mailboxes the user can send from, such as in All Mailboxes. With more
   * than one, a From field picks one (starting at `initialValues.from`, else
   * the first); the values' `from` is the picked address.
   */
  mailboxes?: EmailClientMailbox[];
  /** The email being replied to or forwarded, for `onGenerate`. */
  original?: EmailClientEmail | null;
  /**
   * Writes the message with AI. While set (and no template is picked), the
   * message's toolbar has a Write with AI button whose popover offers
   * `onSuggest`'s short replies and a prompt for instructions. The result
   * (text or HTML) replaces what the user wrote above the quote.
   */
  onGenerate?: EmailClientComposeAIProps["onGenerate"];
  /** Short replies the Write with AI popover offers, such as "Thanks". */
  onSuggest?: EmailClientComposeAIProps["onSuggest"];
  /**
   * Shown over the form, under the title's bar (or the modal's header), such
   * as a notice or your own attachments.
   */
  children?: ReactNode;
}

/**
 * A form to write an email: To (with CC and BCC in a collapsible) and Subject
 * fields, a rich text editor for the message, Discard, and a Send button whose
 * menu has Save as Draft and Schedule Send (a dialog with the day and time to
 * send it). It sits in the split view's panel or opens as a modal.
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
  contacts = NO_CONTACTS,
  mailboxes,
  original,
  onGenerate,
  onSuggest,
  children,
  ...props
}: EmailClientComposeProps) => {
  const formName = `email-client-compose-${useId()}`;
  // A templated draft's body is the template's HTML, not a written message.
  const [body, setBody] = useState(
    initialValues?.template ? "" : (initialValues?.body ?? "")
  );
  // The native editor edits plain text, so the quoted email, which it would
  // flatten, stays out of it and shows below.
  const [quote] = useState(() => (isWeb ? "" : getQuotedText(body)));
  const [pending, setPending] = useState<"send" | "schedule" | "draft" | null>(
    null
  );
  const sending = pending === "send" || pending === "schedule";
  const [error, setError] = useState<string | null>(null);
  const [discarding, setDiscarding] = useState(false);
  // Schedule Send's dialog, opened once the email itself is valid.
  const [scheduling, setScheduling] = useState(false);
  const scheduleIntentRef = useRef(false);
  // The menu's last pick, read once as it closes.
  const pickRef = useRef<string | null>(null);
  const [schedule] = useState(() => {
    const scheduled = initialValues?.scheduledAt
      ? new Date(initialValues.scheduledAt)
      : null;
    // Starts at tomorrow, 8:00 AM.
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    return {
      sendDate: scheduled ?? tomorrow,
      sendTime: (scheduled && parseTime(scheduled)) ?? "08:00"
    };
  });
  const [initial] = useState(() => {
    const values: Record<string, unknown> = {
      from: initialValues?.from ?? mailboxes?.[0]?.email ?? "",
      // One recipient per pill.
      to: splitEmailList(initialValues?.to),
      cc: splitEmailList(initialValues?.cc),
      bcc: splitEmailList(initialValues?.bcc),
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
  const [templateId, setTemplateId] = useState(String(initial.template));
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
    kind: "send" | "schedule" | "draft",
    action: (values: EmailClientComposeValues) => void | Promise<void>,
    fallback: string,
    sendAt?: Date | null
  ) => {
    setPending(kind);
    setError(null);
    try {
      if (fieldsError) {
        throw new Error(fieldsError);
      }
      const values = fieldsRef.current;
      // The time can pass while the dialog is open.
      if (kind === "schedule" && (sendAt?.getTime() ?? 0) <= Date.now()) {
        throw new Error("Pick a time in the future to schedule the email.");
      }
      // Rendered again from the submitted values, which can be newer than
      // the preview's.
      const props = getTemplateProps(fields, values);
      // Send checks the required fields first; a draft can leave them out,
      // and is saved without a body until they're filled.
      const complete = fields.every(
        field => !field.required || field.key in props
      );
      await action({
        ...(values.from ? { from: String(values.from) } : {}),
        to: ((values.to as string[] | undefined) ?? []).join(", "),
        cc: ((values.cc as string[] | undefined) ?? []).join(", "),
        bcc: ((values.bcc as string[] | undefined) ?? []).join(", "),
        subject: String(values.subject ?? ""),
        body: template ? (complete ? await template.render(props) : "") : body,
        template: template?.id,
        templateProps: template ? props : undefined,
        scheduledAt: sendAt?.toISOString()
      });
    } catch (caught) {
      setError(errorMessage(caught, fallback));
    } finally {
      setPending(null);
    }
  };
  // `Form` keeps the `onSubmit` it mounted with, so it sends through this,
  // which always holds the latest message, template and `onSend`.
  const sendRef = useRef<(sendAt?: Date | null) => Promise<void>>(undefined);
  useEffect(() => {
    sendRef.current = sendAt =>
      sendAt === undefined
        ? run("send", onSend, "Failed to send email.")
        : run("schedule", onSend, "Failed to schedule email.", sendAt);
  });

  const form = (
    <Form
      name={formName}
      initialValues={initial}
      // A failed send is caught and shown here, and must keep the draft.
      resetOnSubmit={false}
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
        // Schedule Send submits first, so the dialog opens on a valid email.
        if (scheduleIntentRef.current) {
          scheduleIntentRef.current = false;
          setScheduling(true);
          return;
        }
        await sendRef.current?.();
      }}>
      <View gap="4xl" width="100%">
        {error ? (
          <Alert type="danger">
            <Alert.Icon />
            <Alert.Content>
              <Alert.Content.Heading>
                Unable to send or save this email
              </Alert.Content.Heading>
              <Alert.Content.Body>{error}</Alert.Content.Body>
            </Alert.Content>
          </Alert>
        ) : null}
        {mailboxes && mailboxes.length > 1 ? (
          <SelectField
            name="from"
            label="From"
            required={true}
            options={mailboxes.map(mailbox => ({
              value: mailbox.email,
              label: `${mailbox.name} <${mailbox.email}>`
            }))}
          />
        ) : null}
        {/* Spaced like the other fields: To, CC, BCC and the CC / BCC
            toggle under them. */}
        <View gap="4xl">
          <RecipientField
            name="to"
            label="To"
            placeholder="recipient@example.com"
            required={true}
            contacts={contacts}
          />
          {/* The item clips overflow, so the header and fields sit inset by
              the focus ring's width and the wrapper takes it back. */}
          <View margin={-RING_INSET}>
            <Collapsible
              variant="ghost"
              borderless={true}
              size="xs"
              direction="up"
              defaultValue={Boolean(initialValues?.cc || initialValues?.bcc)}>
              <Collapsible.Header margin={RING_INSET} iconSize="2xl">
                <Collapsible.Header.Heading
                  fontSize="xxs"
                  lineHeight="none"
                  fontWeight="medium">
                  CC / BCC
                </Collapsible.Header.Heading>
              </Collapsible.Header>
              <Collapsible.Content padding={RING_INSET}>
                <View gap="4xl">
                  <RecipientField name="cc" label="CC" contacts={contacts} />
                  <RecipientField name="bcc" label="BCC" contacts={contacts} />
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
        <RecipientNameDefault templateId={templateId} fields={fields} />
        {fieldsError ? (
          <Alert type="danger">
            <Alert.Icon />
            <Alert.Content>
              <Alert.Content.Heading>Invalid template</Alert.Content.Heading>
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
          <BodyText
            size="sm"
            color="emphasis"
            fontWeight="medium"
            paddingBottom="lg"
            paddingHorizontal="2xl">
            {template ? "Preview" : "Message"}
          </BodyText>
          {!template ? (
            <>
              <RichTextEditor
                label="Message"
                placeholder="Write your message…"
                value={quote ? body.slice(0, -quote.length) : body}
                onValueChange={html => setBody(html + quote)}
                toolbarActions={
                  onGenerate ? (
                    <ComposeAI
                      getContext={() => {
                        const values = fieldsRef.current;
                        const list = (value: unknown) =>
                          ((value as string[] | undefined) ?? []).join(", ");

                        return {
                          mode,
                          original,
                          values: {
                            ...(values.from
                              ? { from: String(values.from) }
                              : {}),
                            to: list(values.to),
                            cc: list(values.cc),
                            bcc: list(values.bcc),
                            subject: String(values.subject ?? ""),
                            body: getWrittenText(body)
                          }
                        };
                      }}
                      onSuggest={onSuggest}
                      onGenerate={onGenerate}
                      onGenerated={html =>
                        setBody(current => replaceWrittenText(current, html))
                      }
                    />
                  ) : undefined
                }
              />
              {quote ? (
                <EmailBody
                  title="Quoted email"
                  html={quote}
                  paddingLeft="3xl"
                  borderLeftWidth={2}
                  borderLeftColor="hairline"
                />
              ) : null}
            </>
          ) : missing.length > 0 ? (
            <BodyText size="sm" color="subtle">
              Fill in {missing.map(field => field.label).join(", ")} to see the
              preview.
            </BodyText>
          ) : preview?.error ? (
            <Alert type="danger">
              <Alert.Icon />
              <Alert.Content>
                <Alert.Content.Heading>Preview failed</Alert.Content.Heading>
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

  const scheduleName = `${formName}-schedule`;
  const scheduleDialog = (
    <Modal open={scheduling} onOpenChange={setScheduling}>
      <Modal.Frame>
        <Modal.Content>
          <Modal.Header closable={true}>
            <Modal.Title>Schedule Send</Modal.Title>
            <Modal.Description>
              Schedule your email to be sent at a later time.
            </Modal.Description>
          </Modal.Header>
          <EmailClientFocusFirstField />
          <Form
            name={scheduleName}
            initialValues={schedule}
            // Keeps the pick if scheduling fails.
            resetOnSubmit={false}
            onSubmit={({ get, atoms }) => {
              const values = get(atoms.values);
              setScheduling(false);
              void sendRef.current?.(
                getSendAt(values.sendDate, values.sendTime)
              );
            }}>
            <View flexDirection="row" alignItems="flex-start" gap="4xl">
              <View flex={1} minWidth={0}>
                <Field name="sendDate" size="sm" required={true}>
                  <Field.Label>Date</Field.Label>
                  <DatePicker />
                </Field>
              </View>
              <View flex={1} minWidth={0}>
                <SendTimeField />
              </View>
            </View>
          </Form>
        </Modal.Content>
        <Modal.Footer>
          <Modal.Footer.Actions.Secondary>
            <Button
              variant="quaternary"
              size="sm"
              onPress={() => setScheduling(false)}>
              <Button.Text>Cancel</Button.Text>
            </Button>
          </Modal.Footer.Actions.Secondary>
          <Modal.Footer.Actions.Primary>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              {...({ form: scheduleName } as object)}>
              <Button.Icon>
                <Clock animated={true} />
              </Button.Icon>
              <Button.Text>Schedule</Button.Text>
            </Button>
          </Modal.Footer.Actions.Primary>
        </Modal.Footer>
      </Modal.Frame>
    </Modal>
  );

  // Buttons grow to fill a modal's footer groups, not the panel's bar.
  const grow = variant === "modal" ? undefined : 0;
  const discard = (
    <Button
      theme="danger"
      variant="ghost"
      size="sm"
      flexGrow={grow}
      disabled={sending}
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
  const requestSchedule = () => {
    scheduleIntentRef.current = true;
    submitForm(formName);
  };
  const actions = (
    <DropdownButton
      variant="primary"
      size="sm"
      flexGrow={grow}
      type="submit"
      disabled={pending !== null}
      menuLabel="More send options"
      {...({ form: formName } as object)}
      // A Schedule Send the form rejected mustn't turn Send into one.
      onPress={() => {
        scheduleIntentRef.current = false;
      }}
      // Schedule Send submits once the menu is gone, so focus can move to
      // the first invalid field or the dialog instead of the chevron (which
      // could close the dialog).
      onCloseAutoFocus={event => {
        if (pickRef.current === "schedule") {
          event.cancel();
          requestSchedule();
        }
        pickRef.current = null;
      }}
      onValueChange={value => {
        pickRef.current = value;
        if (value === "draft" && onSaveDraft) {
          void run("draft", onSaveDraft, "Failed to save draft.");
        }
        // Native menus don't move the focus, so they don't call
        // `onCloseAutoFocus`.
        if (value === "schedule" && !isWeb) {
          requestSchedule();
        }
      }}
      items={[
        onSaveDraft ? (
          <ContextMenu.Item key="draft" value="draft">
            <ContextMenu.Item.Icon display="flex" alignItems="center">
              <Save size="2xl" color="currentColor" animated={true} />
            </ContextMenu.Item.Icon>
            <ContextMenu.Item.Label>Save as Draft</ContextMenu.Item.Label>
          </ContextMenu.Item>
        ) : null,
        <ContextMenu.Item key="schedule" value="schedule">
          <ContextMenu.Item.Icon display="flex" alignItems="center">
            <Clock size="2xl" color="currentColor" animated={true} />
          </ContextMenu.Item.Icon>
          <ContextMenu.Item.Label>Schedule Send</ContextMenu.Item.Label>
        </ContextMenu.Item>
      ]}>
      <Button.Icon>
        <Send variant="regular" />
      </Button.Icon>
      <Button.Text>{pending ? PENDING_LABELS[pending] : "Send"}</Button.Text>
    </DropdownButton>
  );

  if (variant === "modal") {
    return (
      <Modal
        open={open}
        onOpenChange={next => {
          if (!next && !sending) {
            onDiscard?.();
          }
        }}>
        <Modal.Frame maxWidth={720}>
          <Modal.Content>
            <Modal.Header closable={true}>
              <Modal.Title>{title}</Modal.Title>
            </Modal.Header>
            <EmailClientFocusFirstField />
            {children}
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
        {scheduleDialog}
      </Modal>
    );
  }

  return (
    <View flex={1} minHeight={0} flexDirection="column" {...props}>
      <EmailClientBar pageHeader={true}>
        <EmailClientBarTitle icon={ICONS[mode]} render="h2" size="md">
          {title}
        </EmailClientBarTitle>
        {onDiscard ? (
          <EmailClientIconButton
            label="Close compose"
            marginLeft="auto"
            disabled={sending}
            onPress={onDiscard}>
            <Close />
          </EmailClientIconButton>
        ) : null}
      </EmailClientBar>
      {children}
      <ScrollView size="lg" flex={1} minHeight={0} backgroundColor="canvas">
        <View padding="4xl" paddingBottom="7xl">
          {form}
        </View>
      </ScrollView>
      {/* A narrow panel wraps Send to its own row, on the right. */}
      <View
        flexDirection="row"
        flexWrap="wrap"
        justifyContent="flex-end"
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
      {scheduleDialog}
    </View>
  );
};

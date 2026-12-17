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

import type { UserPickerUser } from "@cyclone-ui/user-picker";

/**
 * How cautiously an open email treats what others sent. Quarantined emails
 * are always restricted, whatever the level.
 */
export enum SecurityLevel {
  /** No restrictions outside the Quarantine folder. */
  LOW = "low",
  /** Received attachments are marked unsafe, unless a file says otherwise. */
  MEDIUM = "medium",
  /**
   * As medium, and received emails' links, images and attachments are
   * blocked until the user shows them.
   */
  HIGH = "high"
}

/** A file attached to an email. */
export interface EmailClientAttachment {
  id: string;
  filename: string;
  mimetype: string;
  /** In bytes. */
  size: number;
  /** Where the file can be downloaded or previewed from. */
  url?: string;
  /** `inline` attachments are images shown in the body, not in the list. */
  disposition?: string;
  /**
   * Marks the file as potentially unsafe: no thumbnail is shown, and opening
   * or downloading it asks for confirmation first.
   */
  unsafe?: boolean;
}

/** One email, or a conversation in a list. */
export interface EmailClientEmail {
  id: string;
  subject: string;
  /** An address, or a name and address such as `Ada Lovelace <ada@example.com>`. */
  sender: string;
  /** Comma-separated addresses (each may have a name, as `sender`). */
  recipient: string;
  cc?: string;
  bcc?: string;
  /** An ISO date string. */
  date: string;
  read: boolean;
  starred: boolean;
  /** Pinned emails show at the top of the list, with a pin marker. */
  pinned?: boolean;
  /** The email's HTML. */
  body?: string | null;
  /** A short preview of the body, which may contain HTML. */
  snippet?: string | null;
  /**
   * The email's files. In a threaded list, give the conversation's files so
   * its row shows the attachment indicator.
   */
  attachments?: EmailClientAttachment[];
  /**
   * The address of the mailbox the email belongs to, in a view of several
   * mailboxes (such as All Mailboxes). `getComposeValues` replies from it.
   */
  mailbox?: string | null;
  /** The folder the email is in, such as `inbox` or `draft`. */
  folder?: string | null;
  threadId?: string | null;
  /** The id of the email this one replies to. */
  inReplyTo?: string | null;
  messageId?: string | null;
  references?: string | null;
  /** The raw headers, as JSON of `[{ key, value }]` or `{ key: value }`. */
  rawHeaders?: string | null;
  /** The number of emails in the conversation, in a threaded list. */
  threadCount?: number;
  /** The number of unread emails in the conversation, in a threaded list. */
  threadUnreadCount?: number;
  /** Comma-separated addresses of everyone in the conversation. */
  participants?: string;
  /** The id of the template a draft was written with, to reopen it on it. */
  template?: string | null;
  /** The template's props a draft was written with. */
  templateProps?: Record<string, unknown> | null;
  /**
   * The conversation was read and its last email, received and not answered,
   * expects an answer: leave it unset for automated, list or bulk mail and
   * for mail that only copies (Cc) the mailbox. The List shows a reply arrow.
   */
  needsReply?: boolean;
  /** The conversation has an unsent reply. */
  hasDraft?: boolean;
  /**
   * When a scheduled email goes out, as an ISO date string. An Outbox email
   * with one shows it; Compose's Schedule Send dialog starts at it.
   */
  scheduledAt?: string | null;
  /**
   * An Outbox email's last failed try, such as a refusal it's retried after.
   * The thread shows it under the subject.
   */
  sendError?: string | null;
  /** An Outbox email that was given up on: it waits for Retry or Edit. */
  sendFailed?: boolean;
}

/**
 * Creates a folder from its name and optional icon color (a theme key such as
 * `data-blue-emphasis`). Return the new folder's id (or a promise of it) for
 * the Create filter drawer to move emails to it.
 */
export type EmailClientCreateFolder = (
  name: string,
  color?: string
) => string | void | Promise<string | void>;

/** A folder in the sidebar. */
export interface EmailClientFolder {
  id: string;
  name: string;
  unreadCount?: number;
  /**
   * The folder icon's color: a theme key (such as `data-blue-emphasis`) or any
   * CSS color. Uncolored folders use the sidebar's text color.
   */
  color?: string | null;
}

/** A person Compose suggests as a recipient. */
export type EmailClientContact = UserPickerUser;

/** A mailbox (an email address the client sends and receives for). */
export interface EmailClientMailbox {
  id: string;
  email: string;
  name: string;
  /** Its picture's URL, in place of initials. */
  image?: string | null;
}

/** What a compose form sends or saves as a draft. */
export interface EmailClientComposeValues {
  /** The address to send from, when Compose has `mailboxes` to pick from. */
  from?: string;
  /** Comma-separated addresses. */
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  /** The message's HTML, or the picked template's. */
  body: string;
  /** The id of the picked template, if any. */
  template?: string;
  /** The props the picked template was rendered with, from its fields. */
  templateProps?: Record<string, unknown>;
  /** When to send the email, as an ISO date string, from Schedule Send. */
  scheduledAt?: string;
}

/** What Compose knows when asking AI for suggestions or a message. */
export interface EmailClientAIContext {
  mode: EmailClientComposeMode;
  /** The email being replied to or forwarded. */
  original?: EmailClientEmail | null;
  /** The form's current values; `body` is only what the user wrote, without the quote. */
  values: EmailClientComposeValues;
}

/** A request to write the message with AI. */
export interface EmailClientAIRequest extends EmailClientAIContext {
  /** A picked suggestion, such as "Thanks", or the user's own instructions. */
  prompt: string;
}

/**
 * A [Standard JSON Schema](https://standardschema.dev/json-schema), such as a
 * Zod (4.2 or later) or ArkType schema, or a Valibot schema through
 * `toStandardJsonSchema`. This is the part of the interface Compose reads.
 */
export interface EmailClientTemplateSchema<Props = Record<string, any>> {
  readonly "~standard": {
    readonly types?: { readonly input: Props } | undefined;
    readonly jsonSchema: {
      readonly input: (options: {
        readonly target: string;
      }) => Record<string, unknown>;
    };
  };
}

/**
 * A pre-configured email the compose form can send in place of a written
 * message, such as a React Email template.
 */
// Each template has its own props, so a list of them takes any.
export interface EmailClientTemplate<Props = any> {
  id: string;
  /** The name in the Template field, such as "Welcome". */
  label: string;
  /**
   * The template's props, as an object schema. Picking the template adds a
   * field for each string, number, boolean or enum property (its `title`, or
   * the property's name, is the label and its `description` the details);
   * `required` properties are required and `default`s fill the fields. A
   * `name` or `recipientName` property, when empty, is filled with the To
   * recipients' names as the template is picked.
   */
  schema?: EmailClientTemplateSchema<Props>;
  /**
   * Returns the email's HTML from the fields' values, such as React Email's
   * `props => render(<WelcomeEmail {...props} />)` or a request to a server
   * that renders it. Empty fields are left out of `props`. Its result is the
   * preview, and it runs again on Send for the body that's sent.
   */
  render: (props: Props) => string | Promise<string>;
}

/** A field Compose adds for a property of a template's `schema`. */
export interface EmailClientTemplateField {
  /** The property's name. */
  key: string;
  /** The form field's name. */
  name: string;
  label: string;
  description?: string;
  required: boolean;
  /** What the field's text becomes in the template's props. */
  type: "string" | "number" | "boolean";
  /** The text input's type, from the property's `type` or `format`. */
  inputType?: "email" | "url" | "number";
  /** A select's options: the property's `enum`, or Yes and No for a boolean. */
  options?: Array<{ value: string; label: string }>;
  /** The property's `default`, as the field's text. */
  defaultValue?: string;
}

export type EmailClientComposeMode = "new" | "reply" | "reply-all" | "forward";

/** What a list filter tests. */
export type EmailClientFilterField =
  "status" | "from" | "subject" | "date" | "messages";

/**
 * One condition of a list's filters, such as "Status is Unread". Every
 * filter must match for an email to show.
 */
export interface EmailClientFilter {
  field: EmailClientFilterField;
  /** One of the field's operators, such as `is` or `is-not`. */
  operator: string;
  /** One of the field's options, the text to look for, or a number. */
  value: string;
}

/** A named set of filters, shown as a view above the list. */
export interface EmailClientFilterPreset {
  label: string;
  filters: EmailClientFilter[];
}

/** What a filter rule's condition tests. */
export type EmailClientFilterRuleField =
  "sender" | "recipient" | "subject" | "attachments";

/** One condition of a filter rule, such as "Sender contains `news@`". */
export interface EmailClientFilterRuleCondition {
  field: EmailClientFilterRuleField;
  /** One of the field's comparators, such as `contains` or `starts`. */
  operator: string;
  /** The text to compare with. `attachments` conditions have none. */
  value: string;
}

/** What a filter rule can mark the emails it matches as. */
export type EmailClientFilterRuleMark = "read" | "starred" | "pinned";

/**
 * A filter rule: what to do with incoming emails that match its conditions,
 * created from an email's Create filter button.
 */
export interface EmailClientFilterRule {
  /** Identifies a saved filter. New filters have none until the app saves them. */
  id?: string;
  name: string;
  /** Whether the filter runs on new emails. Defaults to `true`. */
  enabled?: boolean;
  /** Whether every condition has to match, or any one of them. */
  match: "all" | "any";
  conditions: EmailClientFilterRuleCondition[];
  /** The id of the folder to move matching emails to. */
  moveTo?: string;
  /** What to mark matching emails as. */
  markAs: EmailClientFilterRuleMark[];
}

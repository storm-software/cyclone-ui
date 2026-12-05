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
}

/** One email, or a conversation in a list. */
export interface EmailClientEmail {
  id: string;
  subject: string;
  sender: string;
  /** Comma-separated addresses. */
  recipient: string;
  cc?: string;
  bcc?: string;
  /** An ISO date string. */
  date: string;
  read: boolean;
  starred: boolean;
  /** The email's HTML. */
  body?: string | null;
  /** A short preview of the body, which may contain HTML. */
  snippet?: string | null;
  attachments?: EmailClientAttachment[];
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
  /** The last email in the conversation was received and not answered. */
  needsReply?: boolean;
  /** The conversation has an unsent reply. */
  hasDraft?: boolean;
}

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

/** A mailbox (an email address the client sends and receives for). */
export interface EmailClientMailbox {
  id: string;
  email: string;
  name: string;
}

/** What a compose form sends or saves as a draft. */
export interface EmailClientComposeValues {
  /** Comma-separated addresses. */
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  /** The message's HTML. */
  body: string;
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

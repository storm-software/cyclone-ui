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

import {
  decodeEntities,
  escapeHtml,
  htmlToText
} from "@cyclone-ui/rich-text-editor/utils";
import { isSameAddress, parseAddress } from "@cyclone-ui/user-picker/utils";
import { list } from "@stryke/string-format/list";
import { titleCase } from "@stryke/string-format/title-case";
import DOMPurify from "dompurify";
import type {
  EmailClientComposeMode,
  EmailClientComposeValues,
  EmailClientEmail,
  EmailClientFilter,
  EmailClientFilterField,
  EmailClientFilterPreset,
  EmailClientFilterRule,
  EmailClientFilterRuleCondition,
  EmailClientFilterRuleField,
  EmailClientFilterRuleMark,
  EmailClientTemplate,
  EmailClientTemplateField
} from "./types";

/** The ids of the folders every mailbox has, in sidebar order. */
export const EMAIL_CLIENT_SYSTEM_FOLDERS = [
  { id: "inbox", name: "Inbox" },
  { id: "sent", name: "Sent" },
  { id: "draft", name: "Drafts" },
  { id: "outbox", name: "Outbox" },
  { id: "archive", name: "Archive" },
  { id: "trash", name: "Trash" }
] as const;

/**
 * The optional folder for emails the system flagged as suspicious, listed
 * before Trash when the sidebar's `quarantine` prop is set.
 */
export const EMAIL_CLIENT_QUARANTINE_FOLDER = {
  id: "quarantine",
  name: "Quarantine"
} as const;

/** A folder's display name, such as `Drafts` for `draft`. */
export const getFolderName = (id: string) =>
  [...EMAIL_CLIENT_SYSTEM_FOLDERS, EMAIL_CLIENT_QUARANTINE_FOLDER].find(
    folder => folder.id === id.toLowerCase()
  )?.name ?? id.charAt(0).toUpperCase() + id.slice(1);

const parseDate = (value: string) => {
  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

/** For list rows: `3:42 PM` today, `Apr 15` this year, else `Apr 15, 2024`. */
export const formatListDate = (value: string, now = new Date()) => {
  const date = parseDate(value);
  if (!date) {
    return value;
  }
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit"
    });
  }

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric"
  });
};

/**
 * For wide list rows: `Today, 3:42 PM`, `Apr 15, 3:42 PM` this year, else
 * `Apr 15, 2024, 3:42 PM`.
 */
export const formatListDateTime = (value: string, now = new Date()) => {
  const date = parseDate(value);
  if (!date) {
    return value;
  }
  const time = date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit"
  });
  if (date.toDateString() === now.toDateString()) {
    return `Today, ${time}`;
  }

  return `${date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric"
  })}, ${time}`;
};

/** For message headers: `Tue, Apr 15, 3:42 PM`. */
export const formatDetailDate = (value: string) =>
  parseDate(value)?.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }) ?? value;

/** For an open thread message: `3:42 PM`. */
export const formatShortDate = (value: string) =>
  parseDate(value)?.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit"
  }) ?? value;

/** For quoted replies, in a fixed locale: `Tue, Apr 15, 2026, 3:42 PM`. */
export const formatQuotedDate = (value: string) =>
  parseDate(value)?.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  }) ?? value;

/** Split a comma-separated address list. */
export const splitEmailList = (value?: string | null) =>
  (value ?? "")
    .split(",")
    .map(entry => entry.trim())
    .filter(Boolean);

/** An HTML fragment's text on one line, with styles and tags removed. */
export const stripHtml = (html?: string | null) =>
  decodeEntities(
    (html ?? "")
      .replace(/<style[^>]*>[\s\S]*?(?:<\/style>|$)/gi, "")
      .replace(/<[^>]*(?:>|$)/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();

/** A piece of an email's text, and where it links to. */
export interface EmailTextPart {
  text: string;
  href?: string;
}

// Marks the links while the tags around them are removed.
const LINK_MARKS = /[\uE000-\uE002]/g;

/**
 * An email's HTML as text with its paragraphs and web, email and phone links,
 * for where the HTML itself can't be shown safely, such as on native.
 */
export const getEmailText = (html?: string | null): EmailTextPart[] => {
  const hrefs: string[] = [];
  const marked = (html ?? "")
    .replace(LINK_MARKS, "")
    .replace(
      /<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi,
      (_, attributes: string, content: string) => {
        const match = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(
          attributes
        );
        const href = decodeEntities(
          match?.[1] ?? match?.[2] ?? match?.[3] ?? ""
        ).trim();

        // Any other scheme, such as `javascript:`, stays plain text.
        return /^(?:https?:\/\/|mailto:|tel:)/i.test(href)
          ? `\uE000${hrefs.push(href) - 1}\uE001${content}\uE002`
          : content;
      }
    );

  return (
    htmlToText(marked, "\n\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
      .split(/(\uE000\d+\uE001[^\uE002]*\uE002)/)
      .map(part => {
        const link = /^\uE000(\d+)\uE001([^\uE002]*)\uE002$/.exec(part);

        return link
          ? { text: link[2]!, href: hrefs[Number(link[1])] }
          : { text: part };
      })
      // An image's link has no text.
      .filter(part => (part.href ? part.text.trim() : part.text))
  );
};

// cspell:ignore bgcolor
// Backgrounds, `bgcolor`, `<font color>` and CSS `color` declarations.
const OWN_COLORS =
  /\bbgcolor\s*=|background(?:-color|-image)?\s*:|<font[^>]+color\s*=|[\s;"'{]color\s*:/i;

/**
 * Whether an email's HTML sets its own colors or backgrounds, so it was
 * written for a particular page color (and keeps a light sheet).
 */
export const hasOwnColors = (html?: string | null) =>
  OWN_COLORS.test(html ?? "");

/**
 * An email's CSS with its `prefers-color-scheme` media queries pinned to
 * light: `dark` never matches and `light` always does. Inside the frame those
 * queries follow the browser's scheme, not the light sheet the email is shown
 * on, so its dark-mode rules (light text, dark blocks) would land on white.
 */
export const forceLightScheme = (html: string) =>
  html.replace(
    /prefers-color-scheme\s*:\s*(dark|light)/gi,
    (_, scheme: string) =>
      scheme.toLowerCase() === "dark"
        ? "prefers-color-scheme: never"
        : "min-width: 0px"
  );

/** A body or snippet as one line of text, cut to `maxLength`. */
export const getSnippetText = (html?: string | null, maxLength = 100) => {
  const text = stripHtml(html);

  return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text;
};

export { escapeHtml, isSameAddress, parseAddress };

/** The local part of an address: `john` for `john@example.com`. */
export const getLocalPart = (value: string) => {
  const { address } = parseAddress(value);

  return address.split("@")[0]?.trim() ?? address;
};

/** A mailbox's display name, or its address's local part without one. */
export const getDisplayName = (value: string) =>
  parseAddress(value).name ?? getLocalPart(value);

/**
 * What to call a mailbox in an email: its display name, or its address's
 * local part without a `+tag`, title cased (`Mike.Johnson+x@gmail.com` is
 * `Mike Johnson`).
 */
export const getRecipientName = (value: string) =>
  parseAddress(value).name ??
  titleCase(getLocalPart(value).replace(/\+.*$/, "").replaceAll(".", " "));

/** Every recipient's name as a list: `Ada, Mike Johnson, and Grace`. */
export const getRecipientNames = (values: string[]) =>
  list(values.map(getRecipientName));

/** A comma-separated address list by display name: `Ada Lovelace, john`. */
export const formatRecipients = (value?: string | null) =>
  splitEmailList(value).map(getDisplayName).join(", ");

/** Pinned emails first, otherwise in the same order. */
export const sortPinnedFirst = <
  TEmail extends Pick<EmailClientEmail, "pinned">
>(
  emails: TEmail[]
) =>
  [...emails].sort(
    (a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))
  );

/** Whether an email has files that aren't shown inline in its body. */
export const hasAttachments = (email: Pick<EmailClientEmail, "attachments">) =>
  (email.attachments ?? []).some(file => file.disposition !== "inline");

/**
 * A list row's sender line: the sender's name, or the conversation's
 * participants by first name (or local part), such as `John, thomas`, or
 * `John, thomas +2` past three.
 */
export const formatParticipants = (
  email: Pick<EmailClientEmail, "participants" | "sender">
) => {
  const list = splitEmailList(email.participants);
  if (list.length <= 1) {
    return getDisplayName(list[0] ?? email.sender);
  }
  const names = [
    ...new Set(list.map(entry => getDisplayName(entry).split(" ")[0]!))
  ];

  return names.length <= 3
    ? names.join(", ")
    : `${names.slice(0, 2).join(", ")} +${names.length - 2}`;
};

/** Whether the email, or any email in its conversation, is unread. */
export const hasUnread = (
  email: Pick<EmailClientEmail, "read" | "threadUnreadCount">
) =>
  email.threadUnreadCount === undefined
    ? !email.read
    : email.threadUnreadCount > 0;

const SEARCH_OPERATOR =
  /\b(?:from|to|subject|in|is|has|before|after):(?:"[^"]*"|\S+)/gi;

/**
 * Split text around the free-text words of a search query (operators such as
 * `from:` are left out), so the matches can be highlighted.
 */
export const splitHighlights = (text: string, query: string) => {
  const term = query.replace(SEARCH_OPERATOR, "").trim();
  if (!term || !text) {
    return [{ text, match: false }];
  }
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  return text
    .split(new RegExp(`(${escaped})`, "gi"))
    .filter(Boolean)
    .map(part => ({
      text: part,
      match: part.toLowerCase() === term.toLowerCase()
    }));
};

/** The headers to show in the view source dialog. */
export const getSourceHeaders = (email: EmailClientEmail) => {
  if (email.rawHeaders) {
    try {
      const parsed: unknown = JSON.parse(email.rawHeaders);
      if (Array.isArray(parsed)) {
        return parsed.map((header: Record<string, unknown>) => ({
          key: String(header.key ?? header.name ?? ""),
          value: String(header.value ?? "")
        }));
      }
      if (parsed && typeof parsed === "object") {
        return Object.entries(parsed).map(([key, value]) => ({
          key,
          value: String(value)
        }));
      }
    } catch {
      // Fall back to the email's fields.
    }
  }

  return (
    [
      ["From", email.sender],
      ["To", email.recipient],
      ["Cc", email.cc],
      ["Bcc", email.bcc],
      ["Subject", email.subject],
      ["Date", email.date],
      ["Message-ID", email.messageId],
      ["In-Reply-To", email.inReplyTo],
      ["References", email.references],
      ["X-Thread-ID", email.threadId]
    ] as const
  )
    .filter(([, value]) => Boolean(value))
    .map(([key, value]) => ({ key, value: String(value) }));
};

const prefixSubject = (subject: string, prefix: "Re" | "Fwd") =>
  subject.startsWith(`${prefix}: `) ? subject : `${prefix}: ${subject}`;

// The original's formatting (paragraphs, links, lists), sanitized. Without a
// DOM to sanitize in, or for a plain-text body, it's quoted as escaped text.
const quoteBody = (body?: string | null) => {
  if (!body || !/<[a-z][\s\S]*>/i.test(body)) {
    return escapeHtml(body ?? "").replaceAll("\n", "<br>");
  }

  return DOMPurify.isSupported
    ? DOMPurify.sanitize(body, { FORBID_TAGS: ["style"] })
        // The editor has no tables: a row becomes a line, its cells words.
        .replace(/<(\/?)tr\b[^>]*>/gi, "<$1p>")
        .replace(/<t[dh]\b[^>]*>/gi, "<span>")
        .replace(/<\/t[dh]>/gi, " </span>")
    : escapeHtml(stripHtml(body));
};

/**
 * The compose form's starting values for a reply, reply all or forward of
 * `original`: the recipients (reply all leaves out `self`), a `Re:` or `Fwd:`
 * subject and a quoted body. The quote keeps the original's formatting and is
 * sanitized, so it can't inject scripts.
 */
export const getComposeValues = (
  mode: EmailClientComposeMode,
  original?: EmailClientEmail | null,
  self?: string
): EmailClientComposeValues => {
  const empty = { to: "", cc: "", bcc: "", subject: "", body: "" };
  if (!original || mode === "new") {
    return empty;
  }

  if (mode === "forward") {
    return {
      ...empty,
      ...(original.mailbox && { from: original.mailbox }),
      subject: prefixSubject(original.subject, "Fwd"),
      body: `<p></p><blockquote><strong>Forwarded message:</strong><br><strong>From:</strong> ${escapeHtml(original.sender)}<br><strong>Date:</strong> ${formatQuotedDate(original.date)}<br><strong>Subject:</strong> ${escapeHtml(original.subject)}<br><br>${quoteBody(original.body)}</blockquote>`
    };
  }

  const exclude = new Set(
    [self, original.mailbox].map(
      address => address && parseAddress(address).address.toLowerCase()
    )
  );
  const unique = (addresses: string[]) =>
    addresses.filter(address => {
      const key = parseAddress(address).address.toLowerCase();
      if (exclude.has(key)) {
        return false;
      }
      exclude.add(key);
      return true;
    });
  const to =
    mode === "reply"
      ? [original.sender]
      : unique([original.sender, ...splitEmailList(original.recipient)]);
  const cc = mode === "reply-all" ? unique(splitEmailList(original.cc)) : [];

  return {
    ...empty,
    ...(original.mailbox && { from: original.mailbox }),
    to: to.join(", "),
    cc: cc.join(", "),
    subject: prefixSubject(original.subject, "Re"),
    body: `<p></p><p>On ${formatQuotedDate(original.date)}, ${escapeHtml(original.sender)} wrote:</p><blockquote>${quoteBody(original.body)}</blockquote>`
  };
};

// The quote Reply/Forward adds: an optional "On …, X wrote:" line, then the
// first blockquote. ponytail: a blockquote the user wrote themselves above
// the quote counts as the quote; mark the quote with a class if that matters.
const QUOTE_START =
  /(?:<p[^>]*>(?:(?!<\/p>)[^\n])*wrote:<\/p>\s*)?<blockquote/i;

const splitQuote = (body: string) => {
  const index = QUOTE_START.exec(body)?.index ?? body.length;

  return [body.slice(0, index), body.slice(index)] as const;
};

/** A message body's HTML without the quoted email under it. */
export const getWrittenText = (body: string) => splitQuote(body)[0];

/** The quoted email under a message body, or `""` without one. */
export const getQuotedText = (body: string) => splitQuote(body)[1];

/** Replaces what the user wrote above the quote with `html`. */
export const replaceWrittenText = (body: string, html: string) =>
  html + splitQuote(body)[1];

/**
 * AI output as message HTML: HTML is sanitized (in a browser), and plain
 * text becomes escaped paragraphs, one per blank-line-separated block.
 */
export const toMessageHtml = (text: string) =>
  /<[a-z][\s\S]*>/i.test(text)
    ? DOMPurify.isSupported
      ? DOMPurify.sanitize(text, { FORBID_TAGS: ["style"] })
      : `<p>${escapeHtml(stripHtml(text))}</p>`
    : text
        .trim()
        .split(/\n\s*\n/)
        .map(
          block => `<p>${escapeHtml(block.trim()).replaceAll("\n", "<br>")}</p>`
        )
        .join("");

type Choice = readonly [value: string, label: string];

const TEXT_OPERATORS: readonly Choice[] = [
  ["contains", "contains"],
  ["excludes", "doesn't contain"]
];

/**
 * The fields a list can be filtered by: each one's label, operators (the
 * first is the default), and either its options or the kind of value typed.
 */
export const EMAIL_CLIENT_FILTER_FIELDS: Record<
  EmailClientFilterField,
  {
    label: string;
    operators: readonly Choice[];
    options?: readonly Choice[];
    type?: "text" | "number";
  }
> = {
  status: {
    label: "Status",
    operators: [
      ["is", "is"],
      ["is-not", "is not"]
    ],
    options: [
      ["unread", "Unread"],
      ["starred", "Starred"],
      ["needs-reply", "Needs reply"],
      ["draft", "Has draft"],
      ["attachments", "Has attachments"]
    ]
  },
  from: { label: "From", operators: TEXT_OPERATORS, type: "text" },
  subject: { label: "Subject", operators: TEXT_OPERATORS, type: "text" },
  date: {
    label: "Date",
    operators: [
      ["within", "within the last"],
      ["older", "older than"]
    ],
    options: [
      ["1", "1 day"],
      ["7", "7 days"],
      ["30", "30 days"],
      ["365", "1 year"]
    ]
  },
  messages: {
    label: "Messages",
    operators: [
      ["more", "more than"],
      ["fewer", "fewer than"]
    ],
    type: "number"
  }
};

const choiceLabel = (choices: readonly Choice[] | undefined, value: string) =>
  choices?.find(([key]) => key === value)?.[1] ?? value;

/** A filter's parts as text, such as `["Status", "is not", "Unread"]`. */
export const describeFilter = ({
  field,
  operator,
  value
}: EmailClientFilter) => {
  const spec = EMAIL_CLIENT_FILTER_FIELDS[field];

  return [
    spec.label,
    choiceLabel(spec.operators, operator),
    choiceLabel(spec.options, value)
  ] as const;
};

/** A new filter on the field, with its first operator and option. */
export const createFilter = (
  field: EmailClientFilterField
): EmailClientFilter => {
  const spec = EMAIL_CLIENT_FILTER_FIELDS[field];

  return {
    field,
    operator: spec.operators[0]![0],
    value: spec.options?.[0]?.[0] ?? ""
  };
};

/** Whether the filter has a value to test; blank ones match everything. */
export const isFilterComplete = ({ field, value }: EmailClientFilter) =>
  EMAIL_CLIENT_FILTER_FIELDS[field].type === "number"
    ? value.trim() !== "" && Number.isFinite(Number(value))
    : value.trim() !== "";

const STATUS: Record<string, (email: EmailClientEmail) => boolean> = {
  unread: hasUnread,
  starred: email => email.starred,
  "needs-reply": email => Boolean(email.needsReply),
  draft: email => Boolean(email.hasDraft),
  attachments: hasAttachments
};

const DAY = 86_400_000;

const matchesFilter = (
  email: EmailClientEmail,
  filter: EmailClientFilter,
  now: number
) => {
  if (!isFilterComplete(filter)) {
    return true;
  }
  const { field, operator, value } = filter;
  switch (field) {
    case "status":
      return (STATUS[value]?.(email) ?? false) !== (operator === "is-not");
    case "from":
    case "subject": {
      const text =
        field === "from"
          ? `${email.sender} ${email.participants ?? ""}`
          : email.subject;

      return (
        text.toLowerCase().includes(value.trim().toLowerCase()) !==
        (operator === "excludes")
      );
    }
    case "date":
      return (
        now - Date.parse(email.date) <= Number(value) * DAY !==
        (operator === "older")
      );
    case "messages": {
      const count = email.threadCount ?? 1;

      return operator === "fewer"
        ? count < Number(value)
        : count > Number(value);
    }
    default:
      return true;
  }
};

/**
 * The emails that match every filter. A list filters the emails it's given;
 * one that's paged elsewhere should filter before paging, with this.
 */
export const filterEmails = <TEmail extends EmailClientEmail>(
  emails: TEmail[],
  filters: EmailClientFilter[],
  now = Date.now()
) =>
  filters.length === 0
    ? emails
    : emails.filter(email =>
        filters.every(filter => matchesFilter(email, filter, now))
      );

/** Whether two sets of filters are the same, in the same order. */
export const isSameFilters = (a: EmailClientFilter[], b: EmailClientFilter[]) =>
  a.length === b.length &&
  a.every(
    (filter, index) =>
      filter.field === b[index]?.field &&
      filter.operator === b[index].operator &&
      filter.value === b[index].value
  );

const RULE_TEXT_OPERATORS: readonly Choice[] = [
  ["contains", "contains"],
  ["excludes", "doesn't contain"],
  ["is", "is"],
  ["is-not", "is not"],
  ["starts", "begins with"],
  ["ends", "ends with"]
];

/**
 * The fields a filter rule's conditions can test: each one's label and
 * comparators (the first is the default). `text` fields compare with a value.
 */
export const EMAIL_CLIENT_FILTER_RULE_FIELDS: Record<
  EmailClientFilterRuleField,
  { label: string; operators: readonly Choice[]; type?: "text" }
> = {
  sender: { label: "Sender", operators: RULE_TEXT_OPERATORS, type: "text" },
  recipient: {
    label: "Recipient",
    operators: RULE_TEXT_OPERATORS,
    type: "text"
  },
  subject: { label: "Subject", operators: RULE_TEXT_OPERATORS, type: "text" },
  attachments: {
    label: "Attachments",
    operators: [
      ["has", "are included"],
      ["has-not", "aren't included"]
    ]
  }
};

/** What a filter rule can mark emails as, with their labels. */
export const EMAIL_CLIENT_FILTER_RULE_MARKS: readonly (readonly [
  EmailClientFilterRuleMark,
  string
])[] = [
  ["read", "Read"],
  ["starred", "Starred"],
  ["pinned", "Pinned"]
];

/** A rule condition's parts as text, such as `["Sender", "contains", "news@"]`. */
export const describeFilterRuleCondition = ({
  field,
  operator,
  value
}: EmailClientFilterRuleCondition) => {
  const spec = EMAIL_CLIENT_FILTER_RULE_FIELDS[field];

  return [
    spec.label,
    choiceLabel(spec.operators, operator),
    spec.type ? value : ""
  ] as const;
};

/** The steps of the Create filter dialog, in order. */
export const EMAIL_CLIENT_FILTER_RULE_STEPS = [
  "name",
  "conditions",
  "actions",
  "preview"
] as const;

export type EmailClientFilterRuleStep =
  (typeof EMAIL_CLIENT_FILTER_RULE_STEPS)[number];

/**
 * The first step of the Create filter dialog the rule isn't complete for:
 * `name` without a name, `conditions` without any (or with an unknown field
 * or a text condition missing its value), `actions` without a folder to move
 * to or a mark; `preview` once it is complete.
 */
export const getFilterRuleStep = (
  rule: EmailClientFilterRule
): EmailClientFilterRuleStep => {
  if (!rule.name.trim()) {
    return "name";
  }
  if (
    rule.conditions.length === 0 ||
    rule.conditions.some(condition => {
      const spec = EMAIL_CLIENT_FILTER_RULE_FIELDS[condition.field] as
        | (typeof EMAIL_CLIENT_FILTER_RULE_FIELDS)[EmailClientFilterRuleField]
        | undefined;

      return (
        !spec?.operators.some(([key]) => key === condition.operator) ||
        (spec.type === "text" && !condition.value.trim())
      );
    })
  ) {
    return "conditions";
  }

  return rule.moveTo || rule.markAs.length > 0 ? "preview" : "actions";
};

/** The views shown above a filterable list by default. */
export const EMAIL_CLIENT_FILTER_PRESETS: EmailClientFilterPreset[] = [
  { label: "All mail", filters: [] },
  ...(["unread", "starred", "needs-reply"] as const).map(value => ({
    label: choiceLabel(EMAIL_CLIENT_FILTER_FIELDS.status.options, value),
    filters: [{ field: "status" as const, operator: "is", value }]
  }))
];

interface JsonSchemaProperty {
  type?: string | string[];
  title?: string;
  description?: string;
  format?: string;
  enum?: unknown[];
  default?: unknown;
}

const YES_NO = [
  { value: "true", label: "Yes" },
  { value: "false", label: "No" }
];

/** "firstName" or "first_name" as "First name". */
const toLabel = (key: string) => {
  const words = key
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .toLowerCase();

  return words.charAt(0).toUpperCase() + words.slice(1);
};

/**
 * The fields for a template's `schema`: one per string, number, boolean or
 * enum property, in the schema's order. Throws if the schema can't be
 * converted to JSON Schema.
 *
 * @remarks
 * ponytail: flat properties only. Objects, arrays and `anyOf` unions get no
 * field (and no prop); add nested fields when a template needs them.
 */
export const getTemplateFields = (
  template: EmailClientTemplate
): EmailClientTemplateField[] => {
  if (!template.schema) {
    return [];
  }
  const json = template.schema["~standard"].jsonSchema.input({
    target: "draft-2020-12"
  }) as {
    properties?: Record<string, JsonSchemaProperty>;
    required?: string[];
  };
  const required = new Set(json.required);

  return Object.entries(json.properties ?? {}).flatMap(([key, property]) => {
    const types = [property.type ?? typeof property.enum?.[0]].flat();
    const type = types.find(item => item !== "null");
    if (
      type !== "string" &&
      type !== "number" &&
      type !== "integer" &&
      type !== "boolean"
    ) {
      return [];
    }

    return [
      {
        key,
        // `.` and brackets would make a nested form path.
        name: `template-${template.id}-${key.replace(/[.[\]]/g, "_")}`,
        label: property.title ?? toLabel(key),
        description: property.description,
        required: required.has(key),
        type: type === "integer" ? "number" : type,
        inputType:
          type === "number" || type === "integer"
            ? "number"
            : property.format === "email"
              ? "email"
              : property.format === "uri"
                ? "url"
                : undefined,
        options: property.enum
          ? property.enum.map(value => ({
              value: String(value),
              label: String(value)
            }))
          : type === "boolean"
            ? YES_NO
            : undefined,
        defaultValue:
          property.default === undefined ? undefined : String(property.default)
      } satisfies EmailClientTemplateField
    ];
  });
};

/**
 * A template's props from its fields' values (as text, by field name). Empty
 * fields are left out, numbers and booleans are converted.
 */
export const getTemplateProps = (
  fields: EmailClientTemplateField[],
  values: Record<string, unknown>
): Record<string, unknown> => {
  const props: Record<string, unknown> = {};
  for (const field of fields) {
    const value = values[field.name];
    if (value === undefined || value === null || value === "") {
      continue;
    }
    if (field.type === "number") {
      if (!Number.isNaN(Number(value))) {
        props[field.key] = Number(value);
      }
    } else if (field.type === "boolean") {
      props[field.key] = value === true || value === "true";
    } else {
      props[field.key] = String(value);
    }
  }

  return props;
};

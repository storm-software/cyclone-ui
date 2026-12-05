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

import type {
  EmailClientComposeMode,
  EmailClientComposeValues,
  EmailClientEmail,
  EmailClientFilter,
  EmailClientFilterField,
  EmailClientFilterPreset
} from "./types";

/** The ids of the folders every mailbox has, in sidebar order. */
export const EMAIL_CLIENT_SYSTEM_FOLDERS = [
  { id: "inbox", name: "Inbox" },
  { id: "sent", name: "Sent" },
  { id: "draft", name: "Drafts" },
  { id: "archive", name: "Archive" },
  { id: "trash", name: "Trash" }
] as const;

/** A folder's display name, such as `Drafts` for `draft`. */
export const getFolderName = (id: string) =>
  EMAIL_CLIENT_SYSTEM_FOLDERS.find(folder => folder.id === id.toLowerCase())
    ?.name ?? id.charAt(0).toUpperCase() + id.slice(1);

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

/** Escape text for HTML text and attribute positions. */
export const escapeHtml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

// cspell:ignore apos

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " "
};

const decodeEntities = (text: string) =>
  text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, entity: string) =>
    entity[0] === "#"
      ? String.fromCodePoint(
          entity[1]?.toLowerCase() === "x"
            ? Number.parseInt(entity.slice(2), 16)
            : Number(entity.slice(1))
        )
      : (ENTITIES[entity.toLowerCase()] ?? match)
  );

/** An HTML fragment's text on one line, with styles and tags removed. */
export const stripHtml = (html?: string | null) =>
  decodeEntities(
    (html ?? "")
      .replace(/<style[^>]*>[\s\S]*?(?:<\/style>|$)/gi, "")
      .replace(/<[^>]*(?:>|$)/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();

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

/** A body or snippet as one line of text, cut to `maxLength`. */
export const getSnippetText = (html?: string | null, maxLength = 100) => {
  const text = stripHtml(html);

  return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text;
};

/** The local part of an address: `john` for `john@example.com`. */
export const getLocalPart = (address: string) =>
  address.split("@")[0]?.trim() ?? address;

/**
 * A list row's sender line: the conversation's participants by local part,
 * such as `john, thomas`, or `john, thomas +2` past three.
 */
export const formatParticipants = (
  email: Pick<EmailClientEmail, "participants" | "sender">
) => {
  if (!email.participants) {
    return getLocalPart(email.sender);
  }
  const names = [
    ...new Set(splitEmailList(email.participants).map(getLocalPart))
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

const quoteBody = (body?: string | null) => escapeHtml(stripHtml(body));

/**
 * The compose form's starting values for a reply, reply all or forward of
 * `original`: the recipients (reply all leaves out `self`), a `Re:` or `Fwd:`
 * subject and a quoted body. Quoted text is escaped, so it can't inject HTML.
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
      subject: prefixSubject(original.subject, "Fwd"),
      body: `<p><br></p><blockquote><strong>Forwarded message:</strong><br><strong>From:</strong> ${escapeHtml(original.sender)}<br><strong>Date:</strong> ${formatQuotedDate(original.date)}<br><strong>Subject:</strong> ${escapeHtml(original.subject)}<br><br>${quoteBody(original.body)}</blockquote>`
    };
  }

  const exclude = new Set([self?.toLowerCase()]);
  const unique = (addresses: string[]) =>
    addresses.filter(address => {
      const key = address.toLowerCase();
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
    to: to.join(", "),
    cc: cc.join(", "),
    subject: prefixSubject(original.subject, "Re"),
    body: `<p><br></p><blockquote>On ${formatQuotedDate(original.date)}, ${escapeHtml(original.sender)} wrote:<br><br>${quoteBody(original.body)}</blockquote>`
  };
};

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
  attachments: email =>
    (email.attachments ?? []).some(file => file.disposition !== "inline")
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

/** The views shown above a filterable list by default. */
export const EMAIL_CLIENT_FILTER_PRESETS: EmailClientFilterPreset[] = [
  { label: "All mail", filters: [] },
  ...(["unread", "starred", "needs-reply"] as const).map(value => ({
    label: choiceLabel(EMAIL_CLIENT_FILTER_FIELDS.status.options, value),
    filters: [{ field: "status" as const, operator: "is", value }]
  }))
];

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

import { AVATAR_COLORS } from "@cyclone-ui/avatar";
import { BodyText } from "@cyclone-ui/body-text";
import { Field } from "@cyclone-ui/field";
import { Bell } from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { MobilePage } from "@cyclone-ui/mobile-page";
import type { ChatStatus } from "@cyclone-ui/prompt-input";
import { TopographicBackground } from "@cyclone-ui/topographic-background";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { View } from "@tamagui/core";
import type { ReactNode } from "react";
import { useState } from "react";
import * as Email from "react-email";
import {
  expect,
  fireEvent,
  fn,
  userEvent,
  waitFor,
  within
} from "storybook/test";
import { z } from "zod";
import type { EmailClientAgentMessage } from "./Agent";
import type { EmailClientProps } from "./EmailClient";
import { EmailClient } from "./EmailClient";
import type {
  EmailClientAIContext,
  EmailClientAIRequest,
  EmailClientComposeMode,
  EmailClientComposeValues,
  EmailClientContact,
  EmailClientEmail,
  EmailClientFilter,
  EmailClientFilterRule,
  EmailClientFolder,
  EmailClientMailbox,
  EmailClientTemplate
} from "./types";
import {
  filterEmails,
  formatListDateTime,
  getComposeValues,
  getDisplayName,
  getFolderName,
  sortPinnedFirst,
  splitHighlights
} from "./utils";

// cspell:ignore Priya Raman kwame amara

const minutesAgo = (minutes: number) =>
  new Date(Date.now() - minutes * 60_000).toISOString();

const SELF = "dana@northwind.example";

const PRIYA = "Priya Raman <priya@vendorco.example>";

// The people Compose suggests in its To field.
const CONTACTS: EmailClientContact[] = [
  {
    name: "Priya Raman",
    email: "priya@vendorco.example",
    details: {
      statusEmoji: "🌴",
      statusMessage: "Out of office until Monday",
      description: "Account manager at VendorCo."
    }
  },
  {
    name: "Marcus Chen",
    email: "marcus@northwind.example",
    details: { description: "Finance lead at Northwind." }
  },
  { name: "Jordan Lee", email: "jordan@northwind.example" },
  { name: "Amara Okafor", email: "amara@northwind.example" }
];

const MAILBOX: EmailClientMailbox = {
  id: SELF,
  email: SELF,
  name: "Dana Mireles"
};

const MAILBOXES: EmailClientMailbox[] = [
  MAILBOX,
  {
    id: "support@northwind.example",
    email: "support@northwind.example",
    name: "Support"
  },
  {
    id: "billing@northwind.example",
    email: "billing@northwind.example",
    name: "Billing"
  }
];

const CUSTOM_FOLDERS: EmailClientFolder[] = [
  {
    id: "receipts",
    name: "Receipts",
    unreadCount: 1,
    color: "data-green-emphasis"
  }
];

// A 1×1 PNG, so the image attachment previews without the network.
const PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const paragraphs = (...lines: string[]) =>
  lines.map(line => `<p>${line}</p>`).join("");

const request = (id: string, name: string, minutes: number, read: boolean) => ({
  id,
  threadId: id,
  folder: "inbox",
  subject: "Requesting access to the Email Service beta",
  sender: `${name.charAt(0).toUpperCase()}${name.slice(1)} <${name}@appsinprogress.example>`,
  recipient: SELF,
  date: minutesAgo(minutes),
  read,
  starred: false,
  body: paragraphs(
    "Hi,",
    `My name is ${name.charAt(0).toUpperCase()}${name.slice(1)} and I would like to request access to the Email Service private beta. I'm excited about the product and would love to try it out.`,
    "Thanks!"
  )
});

const EMAILS: EmailClientEmail[] = [
  {
    ...request("t1", "john", 4, false),
    needsReply: true,
    messageId: "<t1@appsinprogress.example>"
  },
  {
    id: "t1-draft",
    threadId: "t1",
    folder: "draft",
    inReplyTo: "t1",
    subject: "Re: Requesting access to the Email Service beta",
    sender: SELF,
    recipient: "john@appsinprogress.example",
    date: minutesAgo(2),
    read: true,
    starred: false,
    body: paragraphs(
      "Hey John,",
      "Thanks for reaching out. What's your account ID? I'll get you enabled as soon as I have it.",
      "Dana"
    )
  },
  {
    id: "t2-1",
    threadId: "t2",
    folder: "inbox",
    subject: "Q3 vendor renewal",
    sender: PRIYA,
    recipient: SELF,
    cc: "finance@northwind.example",
    date: minutesAgo(300),
    read: true,
    starred: true,
    body: paragraphs(
      "Hi Dana,",
      "Our contract renews on the 1st. I've attached the updated order form and the <strong>new pricing</strong> for next year.",
      "Best,<br>Priya"
    ),
    attachments: [
      {
        id: "a1",
        filename: "order-form.pdf",
        mimetype: "application/pdf",
        size: 182_340
      },
      {
        id: "a2",
        filename: "pricing.png",
        mimetype: "image/png",
        size: 68,
        url: PIXEL,
        // Scanned and clean, so it's safe at the medium security level too.
        unsafe: false
      }
    ]
  },
  {
    id: "t2-2",
    threadId: "t2",
    folder: "sent",
    subject: "Re: Q3 vendor renewal",
    sender: SELF,
    recipient: PRIYA,
    date: minutesAgo(240),
    read: true,
    starred: false,
    body: paragraphs("Thanks Priya, I'll review it with finance this week.")
  },
  {
    id: "t2-3",
    threadId: "t2",
    folder: "inbox",
    subject: "Re: Q3 vendor renewal",
    sender: PRIYA,
    recipient: SELF,
    date: minutesAgo(60),
    read: false,
    starred: false,
    body: paragraphs(
      "Sounds good! Let me know if finance has questions about the order form."
    )
  },
  {
    id: "t3",
    threadId: "t3",
    folder: "inbox",
    subject: "Your weekly product digest",
    sender: "news@productdigest.example",
    recipient: SELF,
    date: minutesAgo(60 * 26),
    read: true,
    starred: false,
    snippet: "<style>p{}</style>This week: faster builds, a new CLI &amp; more",
    body: `<h2>This week</h2><p>Faster builds, a new CLI &amp; more.</p><table border="1"><tr><th>Release</th><th>Notes</th></tr><tr><td>v2.4</td><td>Incremental builds</td></tr><tr><td>v2.5</td><td>New <code>init</code> command</td></tr></table><blockquote>“The fastest release yet.”</blockquote><p><a href="https://example.com/digest">Read the full digest</a></p><img src="x" onerror="alert('xss')"><script>alert('xss')</script>`
  },
  ...["nadia", "elena", "kwame", "amara", "wei", "sofia", "carlos"].map(
    (name, index) =>
      request(`r${index}`, name, 60 * 30 + index * 90, index % 2 === 1)
  ),
  {
    id: "s1",
    threadId: "s1",
    folder: "sent",
    subject: "Offsite agenda",
    sender: SELF,
    recipient: "team@northwind.example",
    date: minutesAgo(60 * 50),
    read: true,
    starred: false,
    body: paragraphs("Here's the agenda for next week's offsite.")
  },
  {
    id: "ar1",
    threadId: "ar1",
    folder: "archive",
    subject: "Welcome to Northwind",
    sender: "hello@northwind.example",
    recipient: SELF,
    date: minutesAgo(60 * 24 * 400),
    read: true,
    starred: false,
    body: paragraphs("Welcome aboard!")
  },
  {
    id: "q1",
    threadId: "q1",
    folder: "quarantine",
    subject: "Action required: verify your payroll account",
    sender: "Payroll Team <payroll@n0rthwind-hr.example>",
    recipient: SELF,
    date: minutesAgo(60 * 5),
    read: false,
    starred: false,
    body: `<img src="${PIXEL}" alt="Northwind Payroll" width="120" height="32">${paragraphs(
      "Your payroll account will be suspended in 24 hours.",
      'Sign in at <a href="https://n0rthwind-hr.example/login">northwind.example/payroll</a> to keep receiving payments.'
    )}`,
    attachments: [
      {
        id: "q1a",
        filename: "payroll-statement.png",
        mimetype: "image/png",
        size: 68,
        url: PIXEL
      }
    ]
  },
  {
    id: "rc1",
    threadId: "rc1",
    folder: "receipts",
    subject: "Your receipt #4821",
    sender: "billing@cloudhost.example",
    recipient: SELF,
    date: minutesAgo(60 * 24 * 3),
    read: false,
    starred: false,
    body: paragraphs("Thanks for your payment of $42.00.")
  }
];

// The other mailboxes' mail, shown on their own or in All Mailboxes.
const OTHER_EMAILS: EmailClientEmail[] = [
  {
    id: "support-1",
    threadId: "support-1",
    mailbox: "support@northwind.example",
    folder: "inbox",
    subject: "Can't reset my password",
    sender: "Lena Fischer <lena@acme.example>",
    recipient: "support@northwind.example",
    date: minutesAgo(45),
    read: false,
    starred: false,
    body: paragraphs(
      "Hi,",
      "The password reset link says it has expired every time I open it.",
      "Lena"
    )
  },
  {
    id: "billing-1",
    threadId: "billing-1",
    mailbox: "billing@northwind.example",
    folder: "inbox",
    subject: "Invoice #4821 is overdue",
    sender: "Accounts <ap@globex.example>",
    recipient: "billing@northwind.example",
    date: minutesAgo(130),
    read: false,
    starred: false,
    body: paragraphs("Hello,", "Invoice #4821 was due last Friday.")
  }
];

const AGENT_MESSAGES: EmailClientAgentMessage[] = [
  {
    id: "m1",
    role: "user",
    createdAt: new Date(Date.now() - 4 * 60_000).toISOString(),
    parts: [
      {
        type: "text",
        text: '[Auto-triggered] New email from john@appsinprogress.example: "Requesting access to the Email Service beta"'
      }
    ]
  },
  {
    id: "m2",
    role: "assistant",
    createdAt: new Date(Date.now() - 3 * 60_000).toISOString(),
    parts: [
      { type: "tool-get_email", state: "output-available" },
      { type: "tool-draft_reply", state: "output-available" },
      {
        type: "text",
        text: "Created draft reply to john@appsinprogress.example."
      }
    ]
  }
];

/** One row per conversation in `folder`: its newest email, with thread totals. */
const toConversations = (emails: EmailClientEmail[], folder: string) => {
  const threads = new Map<string, EmailClientEmail[]>();
  for (const email of emails) {
    const key = email.threadId ?? email.id;
    threads.set(key, [...(threads.get(key) ?? []), email]);
  }

  return [...threads.values()]
    .filter(thread => thread.some(email => email.folder === folder))
    .map(thread => {
      const sorted = [...thread].sort((a, b) => b.date.localeCompare(a.date));
      const inFolder = sorted.find(email => email.folder === folder)!;
      const visible = sorted.filter(email => email.folder !== "draft");

      return {
        ...inFolder,
        date: (visible[0] ?? inFolder).date,
        threadCount: visible.length,
        threadUnreadCount: visible.filter(email => !email.read).length,
        participants: [...new Set(visible.map(email => email.sender))].join(
          ", "
        ),
        attachments: visible.flatMap(email => email.attachments ?? []),
        pinned: thread.some(email => email.pinned),
        hasDraft:
          folder !== "draft" && sorted.some(email => email.folder === "draft")
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
};

/** A folder's rows, pinned first (before paging, as a server would). */
const toListRows = (
  emails: EmailClientEmail[],
  folder: string,
  filters: EmailClientFilter[]
) => sortPinnedFirst(filterEmails(toConversations(emails, folder), filters));

const delay = (ms: number) =>
  new Promise<void>(resolve => {
    setTimeout(resolve, ms);
  });

// A stand-in for an AI model: canned suggestions, expanded with the email's
// details. Instructions containing "fail" reject, to show the error.
const suggestMessages = async ({ mode }: EmailClientAIContext) => {
  await delay(500);

  return mode === "forward"
    ? ["FYI", "Can you take a look?", "Please handle this"]
    : ["Thanks!", "Sounds good", "Glad I could help", "Let me check"];
};

const EXPANSIONS: Record<string, (topic: string) => string> = {
  "Thanks!": topic =>
    `Thanks for the update on ${topic}. I appreciate you keeping me in the loop.`,
  "Sounds good": topic =>
    `That sounds good to me. Let's go ahead with ${topic} as you described.`,
  "Glad I could help": () =>
    "I'm glad I could help! Don't hesitate to reach out if anything else comes up.",
  "Let me check": topic =>
    `Let me check on ${topic} with the team, and I'll get back to you by the end of the week.`,
  FYI: topic =>
    `Forwarding this for your awareness about ${topic}. No action needed.`,
  "Can you take a look?": topic =>
    `Could you take a look at the message below about ${topic} and let me know what you think?`,
  "Please handle this": topic =>
    `Could you please handle the request below about ${topic}? Thanks for taking it on.`
};

const generateMessage = async ({
  mode,
  original,
  values,
  prompt
}: EmailClientAIRequest) => {
  await delay(800);
  if (/fail/i.test(prompt)) {
    throw new Error("The AI service is unavailable. Try again.");
  }
  const topic = `"${(original?.subject ?? values.subject).replace(/^(?:Re|Fwd): /, "")}"`;
  const to =
    mode === "forward" ? values.to.split(",")[0] : (original?.sender ?? "");
  const name = to ? getDisplayName(to).split(" ")[0] : "there";
  const text =
    EXPANSIONS[prompt]?.(topic) ??
    `About ${topic}: ${prompt.trim().replace(/\.?$/, ".")}`;

  return `Hi ${name || "there"},\n\n${text}\n\nBest,\nDana`;
};

const paragraph = { margin: "0 0 12px", fontSize: 15, lineHeight: "24px" };

/** A React Email template's layout: a heading, the copy and a button. */
const TemplateEmail = ({
  preview,
  heading,
  action,
  children
}: {
  preview: string;
  heading: string;
  action?: { label: string; href: string };
  children: ReactNode;
}) => (
  <Email.Html>
    <Email.Head />
    <Email.Preview>{preview}</Email.Preview>
    <Email.Body
      style={{
        margin: 0,
        backgroundColor: "#f4f4f5",
        color: "#27272a",
        fontFamily: '-apple-system, "Segoe UI", Roboto, sans-serif'
      }}>
      <Email.Container
        style={{
          maxWidth: 560,
          margin: "32px auto",
          padding: 32,
          borderRadius: 12,
          border: "1px solid #e4e4e7",
          backgroundColor: "#ffffff"
        }}>
        <Email.Heading
          style={{ margin: "0 0 16px", fontSize: 24, color: "#18181b" }}>
          {heading}
        </Email.Heading>
        {children}
        {action ? (
          <Email.Button
            href={action.href}
            style={{
              marginTop: 12,
              padding: "12px 20px",
              borderRadius: 8,
              backgroundColor: "#18181b",
              color: "#ffffff",
              fontWeight: 600
            }}>
            {action.label}
          </Email.Button>
        ) : null}
        <Email.Hr style={{ margin: "32px 0 16px", borderColor: "#e4e4e7" }} />
        <Email.Text style={{ margin: 0, fontSize: 12, color: "#71717a" }}>
          Storm Software, 123 Market Street, Tech City, CA 94102
        </Email.Text>
      </Email.Container>
    </Email.Body>
  </Email.Html>
);

const welcomeSchema = z.object({
  name: z.string().meta({ title: "Recipient name" }),
  workspaceUrl: z
    .url()
    .default("https://stormsoftware.com")
    .describe("Where the button goes.")
});

const followUpSchema = z.object({
  name: z.string().meta({ title: "Recipient name" }),
  topic: z.string().default("our roadmap"),
  bookFollowUp: z
    .boolean()
    .default(true)
    .meta({ title: "Book a follow-up" })
    .describe("Adds a button to pick a time.")
});

const invoiceSchema = z.object({
  invoiceNumber: z.string().default("INV-1042"),
  amount: z.number().positive().meta({ title: "Amount due" }),
  currency: z.enum(["USD", "EUR", "GBP"]).default("USD"),
  dueDate: z.string().default("December 15").meta({ title: "Due date" })
});

/**
 * Pre-configured React Email templates, rendered in the browser. Each
 * `schema` (Zod, a Standard JSON Schema) adds Compose fields for its props.
 */
const TEMPLATES: EmailClientTemplate[] = [
  {
    id: "welcome",
    label: "Welcome",
    schema: welcomeSchema,
    render: async ({ name, workspaceUrl }: z.input<typeof welcomeSchema>) =>
      Email.render(
        <TemplateEmail
          preview="Your Storm Software workspace is ready"
          heading={`Welcome aboard, ${name}`}
          action={{ label: "Set up your workspace", href: workspaceUrl ?? "" }}>
          <Email.Text style={paragraph}>
            Thanks for signing up. Your workspace is ready: set it up, then
            invite your team when you are.
          </Email.Text>
        </TemplateEmail>
      )
  },
  {
    id: "meeting-follow-up",
    label: "Meeting follow-up",
    schema: followUpSchema,
    render: async ({
      name,
      topic,
      bookFollowUp
    }: z.input<typeof followUpSchema>) =>
      Email.render(
        <TemplateEmail
          preview={`Notes and next steps on ${topic}`}
          heading={`Thanks for meeting with us, ${name}`}
          action={
            bookFollowUp
              ? {
                  label: "Book a follow-up",
                  href: "https://stormsoftware.com/contact"
                }
              : undefined
          }>
          <Email.Text style={paragraph}>
            Thanks for your time today talking about {topic}. The notes and next
            steps are in the shared folder.
          </Email.Text>
        </TemplateEmail>
      )
  },
  {
    id: "invoice-reminder",
    label: "Invoice reminder",
    schema: invoiceSchema,
    render: async ({
      invoiceNumber,
      amount,
      currency = "USD",
      dueDate
    }: z.input<typeof invoiceSchema>) => {
      const total = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency
      }).format(amount);

      return Email.render(
        <TemplateEmail
          preview={`Invoice ${invoiceNumber} is due on ${dueDate}`}
          heading={`Invoice ${invoiceNumber} is due soon`}
          action={{
            label: "View invoice",
            href: "https://stormsoftware.com/billing"
          }}>
          <Email.Text style={paragraph}>
            A friendly reminder that invoice {invoiceNumber} for {total} is due
            on {dueDate}. If you've already paid it, you can ignore this email.
          </Email.Text>
        </TemplateEmail>
      );
    }
  }
];

const OPERATOR = /\b(from|is|has):(\S+)/gi;

// A small search: free text plus `from:`, `is:unread`, `is:starred` and
// `has:attachment`.
const matches = (email: EmailClientEmail, query: string) => {
  for (const [, key, value] of query.matchAll(OPERATOR)) {
    const operator = `${key!.toLowerCase()}:${value!.toLowerCase()}`;
    if (
      key!.toLowerCase() === "from" &&
      !email.sender.includes(value!.toLowerCase())
    )
      return false;
    if (operator === "is:unread" && email.read) return false;
    if (operator === "is:starred" && !email.starred) return false;
    if (operator === "has:attachment" && !email.attachments?.length)
      return false;
  }

  return (
    splitHighlights(
      `${email.sender} ${email.subject} ${email.body ?? ""}`,
      query
    ).some(part => part.match) || !query.replace(OPERATOR, "").trim()
  );
};

interface ComposeState {
  key: number;
  mode: EmailClientComposeMode;
  title?: string;
  values: Partial<EmailClientComposeValues>;
  draftId?: string;
  threadId?: string | null;
  original?: EmailClientEmail | null;
}

interface DemoProps extends Pick<
  EmailClientProps,
  "chromeColor" | "chromeBackground" | "fullScreen" | "securityLevel"
> {
  screen?: "mailboxes" | "mailbox";
  /** Opens All Mailboxes, every mailbox's mail in one inbox. */
  allMailboxes?: boolean;
  folder?: string;
  query?: string;
  settings?: boolean;
  /** Custom header actions. */
  headerActions?: ReactNode;
  /** Passes `transparent` to the mailboxes page. */
  transparentMailboxes?: boolean;
}

const MCP_URL = "https://inbox.northwind.example/mcp";

/** The whole client, wired to in-memory sample data. */
/** How long a sent email waits in the Outbox before it is delivered. */
const DELIVERY_DELAY = 4000;

// A server would start applying the rule to incoming email.
const onFilterRuleSaved = fn();
const onSettingsSaved = fn();
const onFilterRuleApplied = fn();

const FILTER_RULES: EmailClientFilterRule[] = [
  {
    id: "github",
    name: "GitHub notifications",
    match: "all",
    conditions: [
      {
        field: "sender",
        operator: "contains",
        value: "notifications@github.com"
      }
    ],
    moveTo: "receipts",
    markAs: ["read"]
  },
  {
    id: "npm",
    name: "npm publish notices",
    match: "any",
    conditions: [
      { field: "sender", operator: "contains", value: "npmjs.com" },
      {
        field: "subject",
        operator: "contains",
        value: "Successfully published"
      }
    ],
    markAs: ["read"]
  },
  {
    id: "invoices",
    name: "Invoices",
    enabled: false,
    match: "all",
    conditions: [{ field: "subject", operator: "contains", value: "Invoice" }],
    moveTo: "receipts",
    markAs: ["starred"]
  }
];

const Demo = (props: DemoProps) => {
  const [screen, setScreen] = useState(props.screen ?? "mailbox");
  const [mailboxes, setMailboxes] = useState(MAILBOXES);
  const [allEmails, setEmails] = useState(() => [...EMAILS, ...OTHER_EMAILS]);
  // The open mailbox, or null for All Mailboxes.
  const [current, setCurrent] = useState<EmailClientMailbox | null>(
    props.allMailboxes ? null : MAILBOX
  );
  const emails = current
    ? allEmails.filter(email => (email.mailbox ?? SELF) === current.email)
    : allEmails;
  // The address an email was sent or received at.
  const mailboxOf = (email?: EmailClientEmail | null) => email?.mailbox ?? SELF;
  const [folders, setFolders] = useState(CUSTOM_FOLDERS);
  const [folder, setFolder] = useState(props.folder ?? "inbox");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [compose, setCompose] = useState<ComposeState | null>(null);
  const [query, setQuery] = useState(props.query ?? "");
  const [settings, setSettings] = useState(props.settings ?? false);
  const [profile, setProfile] = useState({
    displayName: MAILBOX.name,
    agentPrompt: "",
    signature: "",
    replyTo: ""
  });
  const [agentOpen, setAgentOpen] = useState(true);
  const [messages, setMessages] = useState(AGENT_MESSAGES);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const [pageIndex, setPageIndex] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [filters, setFilters] = useState<EmailClientFilter[]>([]);
  const [filterRules, setFilterRules] = useState(FILTER_RULES);

  const update = (ids: string[], patch: Partial<EmailClientEmail>) =>
    setEmails(list =>
      list.map(email =>
        ids.includes(email.id) ? { ...email, ...patch } : email
      )
    );
  // Sent emails wait in the Outbox until the (simulated) server delivers
  // them, at their scheduled time if they have one. One taken back to
  // Drafts first stays there; one to a "bounce" address fails, for Retry.
  const deliver = (id: string, scheduledAt?: string) =>
    setTimeout(
      () =>
        setEmails(list =>
          list.map(email =>
            email.id !== id || email.folder !== "outbox"
              ? email
              : email.recipient.includes("bounce") && !email.sendFailed
                ? {
                    ...email,
                    sendFailed: true,
                    sendError: "The recipient's server refused it"
                  }
                : {
                    ...email,
                    folder: "sent",
                    date: new Date().toISOString(),
                    scheduledAt: null,
                    sendFailed: false,
                    sendError: null
                  }
          )
        ),
      // ponytail: capped at setTimeout's ~24.8 day max, past which it fires at once.
      Math.min(
        Math.max(
          scheduledAt ? Date.parse(scheduledAt) - Date.now() : 0,
          DELIVERY_DELAY
        ),
        2 ** 31 - 1
      )
    );
  const remove = (id: string) =>
    setEmails(list => list.filter(email => email.id !== id));
  const createFolder = (name: string, color?: string) => {
    const id = name.toLowerCase().replaceAll(/\W+/g, "-");
    setFolders(list => [...list, { id, name, color }]);

    return id;
  };
  const createFilterRule = async (
    rule: EmailClientFilterRule,
    email: EmailClientEmail,
    applyToExisting: boolean
  ) => {
    await delay(400);
    onFilterRuleSaved(rule, email, applyToExisting);
    setFilterRules(list => [...list, { ...rule, id: crypto.randomUUID() }]);
  };
  const threadOf = (email: EmailClientEmail) =>
    emails.filter(
      item =>
        (item.threadId ?? item.id) === (email.threadId ?? email.id) &&
        item.folder !== "trash"
    );
  const selected = emails.find(email => email.id === selectedId) ?? null;
  const close = () => {
    setSelectedId(null);
    setCompose(null);
  };
  const startCompose = (
    mode: EmailClientComposeMode,
    original?: EmailClientEmail | null,
    draft?: EmailClientEmail
  ) => {
    setSelectedId(null);
    setSettings(false);
    setCompose({
      key: Date.now(),
      mode,
      title: draft ? "Edit Draft" : undefined,
      draftId: draft?.id,
      threadId: draft?.threadId ?? original?.threadId,
      original,
      values: draft
        ? {
            to: draft.recipient,
            cc: draft.cc,
            bcc: draft.bcc,
            subject: draft.subject,
            body: draft.body ?? "",
            template: draft.template ?? undefined,
            templateProps: draft.templateProps ?? undefined,
            scheduledAt: draft.scheduledAt ?? undefined,
            from: mailboxOf(draft)
          }
        : getComposeValues(mode, original, mailboxOf(original))
    });
  };
  const unreadIn = (id: string) =>
    emails.filter(email => email.folder === id && !email.read).length;
  const allFolders: EmailClientFolder[] = [
    ...[
      "inbox",
      "sent",
      "draft",
      "outbox",
      "archive",
      "quarantine",
      "trash"
    ].map(id => ({
      id,
      name: getFolderName(id),
      unreadCount:
        id === "draft" || id === "outbox"
          ? emails.filter(email => email.folder === id).length
          : unreadIn(id)
    })),
    ...folders.map(item => ({ ...item, unreadCount: unreadIn(item.id) }))
  ];

  if (screen === "mailboxes") {
    return (
      <EmailClient.Mailboxes
        chromeColor={props.chromeColor}
        chromeBackground={props.chromeBackground}
        transparent={props.transparentMailboxes}
        // The stories fill the viewport.
        fullScreen={props.fullScreen ?? true}
        mailboxes={mailboxes}
        domains={["northwind.example", "northwind.dev"]}
        onOpen={mailbox => {
          setCurrent(mailbox);
          setScreen("mailbox");
        }}
        onOpenAll={() => {
          setCurrent(null);
          setScreen("mailbox");
        }}
        onCreate={async mailbox => {
          await delay(300);
          if (mailboxes.some(item => item.email === mailbox.email)) {
            throw new Error(`${mailbox.email} already exists`);
          }
          setMailboxes(list => [...list, { id: mailbox.email, ...mailbox }]);
        }}
        onDelete={mailbox =>
          setMailboxes(list => list.filter(item => item.id !== mailbox.id))
        }>
        {props.headerActions}
      </EmailClient.Mailboxes>
    );
  }

  const panel = compose ? (
    <EmailClient.Compose
      key={compose.key}
      mode={compose.mode}
      title={compose.title}
      initialValues={compose.values}
      templates={TEMPLATES}
      contacts={CONTACTS}
      original={compose.original}
      onSuggest={suggestMessages}
      onGenerate={generateMessage}
      // All Mailboxes asks which address to send from.
      mailboxes={current ? undefined : mailboxes}
      onDiscard={() => setCompose(null)}
      onSaveDraft={async values => {
        await delay(400);
        const id = compose.draftId ?? `draft-${Date.now()}`;
        setEmails(list => [
          ...list.filter(email => email.id !== id),
          {
            id,
            threadId: compose.threadId ?? id,
            folder: "draft",
            mailbox: values.from ?? current?.email,
            sender: values.from ?? current?.email ?? SELF,
            recipient: values.to,
            cc: values.cc,
            bcc: values.bcc,
            subject: values.subject,
            body: values.body,
            template: values.template,
            templateProps: values.templateProps,
            scheduledAt: values.scheduledAt,
            date: new Date().toISOString(),
            read: true,
            starred: false
          }
        ]);
        setCompose(state => (state ? { ...state, draftId: id } : state));
      }}
      onSend={async values => {
        await delay(600);
        if (values.to.includes("fail")) {
          throw new Error("Couldn't reach the mail server. Try again.");
        }
        const id = `sent-${Date.now()}`;
        setEmails(list => [
          ...list.filter(email => email.id !== compose.draftId),
          {
            id,
            threadId: compose.threadId ?? id,
            folder: "outbox",
            mailbox: values.from ?? current?.email,
            sender: values.from ?? current?.email ?? SELF,
            recipient: values.to,
            subject: values.subject,
            body: values.body,
            scheduledAt: values.scheduledAt,
            date: values.scheduledAt ?? new Date().toISOString(),
            read: true,
            starred: false
          }
        ]);
        deliver(id, values.scheduledAt);
        setCompose(null);
      }}
    />
  ) : selected ? (
    <EmailClient.Thread
      email={selected}
      messages={threadOf(selected)}
      self={mailboxOf(selected)}
      draftFolder={folder === "draft"}
      folders={allFolders}
      onClose={close}
      onReply={email => startCompose("reply", email)}
      onReplyAll={email => startCompose("reply-all", email)}
      onForward={email => startCompose("forward", email)}
      onToggleStar={email => update([email.id], { starred: !email.starred })}
      onToggleRead={email => update([email.id], { read: !email.read })}
      onTogglePin={email =>
        update(
          threadOf(email).map(item => item.id),
          { pinned: !email.pinned }
        )
      }
      onMove={(email, target) => {
        update([email.id], { folder: target });
        close();
      }}
      onQuarantine={email => {
        update(
          threadOf(email).map(item => item.id),
          { folder: "quarantine" }
        );
        close();
      }}
      onCreateFilterRule={createFilterRule}
      onCreateFolder={createFolder}
      onDelete={email => {
        if (email.folder === "trash") remove(email.id);
        else update([email.id], { folder: "trash" });
        close();
      }}
      onSendDraft={async draft => {
        // Long enough for the play to see "Sending..." on a busy machine.
        await delay(1500);
        // The draft's Send sends it now, even if it was saved scheduled.
        update([draft.id], {
          folder: "outbox",
          date: new Date().toISOString(),
          scheduledAt: null
        });
        deliver(draft.id);
      }}
      onEditDraft={draft =>
        startCompose(
          "reply",
          emails.find(email => email.id === draft.inReplyTo),
          draft
        )
      }
      onDiscardDraft={draft => remove(draft.id)}
      onSendNow={async email => {
        await delay(600);
        // A retry goes through; Send now skips the wait.
        update([email.id], {
          scheduledAt: null,
          sendError: null,
          recipient: email.sendFailed
            ? email.recipient.replace("bounce", "")
            : email.recipient
        });
        deliver(email.id);
        close();
      }}
      onCancelSend={email => {
        update([email.id], {
          folder: "draft",
          sendFailed: false,
          sendError: null
        });
        startCompose(
          "reply",
          emails.find(item => item.id === email.inReplyTo),
          { ...email, folder: "draft" }
        );
      }}
    />
  ) : null;

  const content = settings ? (
    <EmailClient.Settings
      mailbox={MAILBOX}
      displayName={profile.displayName}
      agentPrompt={profile.agentPrompt}
      signature={profile.signature}
      initialValues={{ replyTo: profile.replyTo }}
      filterRules={filterRules}
      folders={allFolders}
      onCreateFolder={createFolder}
      onApplyFilterRule={onFilterRuleApplied}
      onSave={async values => {
        await delay(400);
        onSettingsSaved(values);
        setFilterRules(
          (values.filterRules ?? []).map(rule => ({
            ...rule,
            id: rule.id ?? crypto.randomUUID()
          }))
        );
        setProfile({
          displayName: values.displayName,
          agentPrompt: values.agentPrompt,
          signature: values.signature,
          replyTo: String(values.replyTo ?? "")
        });
      }}>
      {/* A custom field: its value reaches onSave as `replyTo`. */}
      <EmailClient.Settings.Card title="Reply-To">
        <Field name="replyTo" size="sm">
          <Field.Label>Reply-To Address</Field.Label>
          <Input>
            <Input.TextBox>
              <Input.TextBox.Value />
            </Input.TextBox>
          </Input>
          <Field.Details>
            Where replies go, if not to this mailbox.
          </Field.Details>
        </Field>
      </EmailClient.Settings.Card>
    </EmailClient.Settings>
  ) : (
    <EmailClient.SplitView panel={panel}>
      {query ? (
        <EmailClient.SearchResults
          query={query}
          results={emails.filter(
            email => email.folder !== "draft" && matches(email, query)
          )}
          selectedId={selectedId}
          onSelect={email => setSelectedId(email.id)}
          onBack={() => setQuery("")}
        />
      ) : (
        <EmailClient.List
          folder={folder}
          title={allFolders.find(item => item.id === folder)?.name}
          // Filtered before paging, as a server would.
          emails={toListRows(emails, folder, filters).slice(
            pageIndex * 8,
            pageIndex * 8 + 8
          )}
          totalCount={toListRows(emails, folder, filters).length}
          pageIndex={pageIndex}
          pageSize={8}
          onPageChange={setPageIndex}
          selectedId={selectedId}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            setTimeout(() => setRefreshing(false), 1200);
          }}
          onCompose={() => startCompose("new")}
          onSelect={email => {
            setCompose(null);
            setSelectedId(email.id);
            update(
              threadOf(email).map(item => item.id),
              { read: true }
            );
          }}
          onToggleStar={email =>
            update([email.id], { starred: !email.starred })
          }
          onToggleRead={email =>
            update(
              threadOf(email).map(item => item.id),
              { read: !email.read }
            )
          }
          onTogglePin={email =>
            update(
              threadOf(email).map(item => item.id),
              { pinned: !email.pinned }
            )
          }
          onDelete={email => update([email.id], { folder: "trash" })}
          onQuarantine={email =>
            update(
              threadOf(email).map(item => item.id),
              { folder: "quarantine" }
            )
          }
          onCreateFilterRule={createFilterRule}
          onCreateFolder={createFolder}
          folders={allFolders}
        />
      )}
    </EmailClient.SplitView>
  );

  return (
    <EmailClient
      chromeColor={props.chromeColor}
      chromeBackground={props.chromeBackground}
      // The stories fill the viewport.
      fullScreen={props.fullScreen ?? true}
      securityLevel={props.securityLevel}
      filters={filters}
      onFiltersChange={next => {
        setFilters(next);
        setPageIndex(0);
      }}>
      <EmailClient.Sidebar
        mailbox={
          current
            ? {
                name:
                  current.email === SELF ? profile.displayName : current.name,
                email: current.email
              }
            : { name: "All Mailboxes", email: `${mailboxes.length} mailboxes` }
        }
        folders={allFolders}
        folder={folder}
        quarantine={true}
        onBack={() => setScreen("mailboxes")}
        onCompose={() => startCompose("new")}
        onFolderChange={id => {
          setFolder(id);
          setPageIndex(0);
          setQuery("");
          setSettings(false);
          close();
        }}
        onCreateFolder={createFolder}
      />
      <EmailClient.Main>
        <EmailClient.Header
          filterable={true}
          defaultQuery={query}
          onSearch={value => {
            setQuery(value);
            setSettings(false);
            close();
          }}
          agentOpen={agentOpen}
          onAgentOpenChange={setAgentOpen}
          settingsActive={settings}
          onSettings={() => {
            setSettings(value => !value);
            close();
          }}>
          {props.headerActions}
        </EmailClient.Header>
        {content}
      </EmailClient.Main>
      {agentOpen ? (
        <EmailClient.Agent
          messages={messages}
          user={`${profile.displayName} <${MAILBOX.email}>`}
          status={status}
          mcpUrl={MCP_URL}
          onClear={() => setMessages([])}
          onStop={() => setStatus("ready")}
          onEditDraft={() => {
            const draft = emails.find(email => email.folder === "draft");
            if (draft) {
              startCompose(
                "reply",
                emails.find(email => email.id === draft.inReplyTo),
                draft
              );
            }
          }}
          onSend={async text => {
            const id = Date.now();
            setMessages(list => [
              ...list,
              {
                id: `u${id}`,
                role: "user",
                createdAt: new Date().toISOString(),
                parts: [{ type: "text", text }]
              }
            ]);
            setStatus("submitted");
            await delay(900);
            const unread = emails.filter(
              email => email.folder === "inbox" && !email.read
            );
            setMessages(list => [
              ...list,
              {
                id: `a${id}`,
                role: "assistant",
                createdAt: new Date().toISOString(),
                parts: [
                  { type: "tool-list_emails", state: "output-available" },
                  {
                    type: "text",
                    text: `You have ${unread.length} unread emails. The latest is "${unread[0]?.subject ?? "none"}" from ${unread[0]?.sender ?? "nobody"}.`
                  }
                ]
              }
            ]);
            setStatus("ready");
          }}
        />
      ) : null}
    </EmailClient>
  );
};

const meta: Meta<typeof EmailClient> = {
  title: "Blocks/EmailClient",
  component: EmailClient,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen"
  },
  decorators: [
    Story => (
      <View height="100vh" minHeight={640} flexDirection="column">
        <Story />
      </View>
    )
  ],
  render: () => <Demo />
} satisfies Meta<typeof EmailClient>;

export default meta;

type Story = StoryObj<typeof EmailClient>;

/**
 * The inbox beside the agent panel. Open a conversation to read it, reply,
 * star it or move it, and try the search operators and the agent.
 */
export const Base: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Opening a conversation shows its messages, newest (the draft) first.
    await userEvent.click(canvas.getByRole("button", { name: /^Priya, dana/ }));
    await expect(
      await canvas.findByRole("heading", { name: "Re: Q3 vendor renewal" })
    ).toBeVisible();
    await expect(canvas.getByText("3 messages in this thread")).toBeVisible();

    // Star from the toolbar.
    const toolbarStar = canvas
      .getAllByRole("button", { name: "Star" })
      .find(button => !button.closest('[role="listitem"]'))!;
    await userEvent.click(toolbarStar);
    await waitFor(async () =>
      expect(
        canvas
          .getAllByRole("button", { name: "Remove star" })
          .some(button => !button.closest('[role="listitem"]'))
      ).toBe(true)
    );

    // Reply opens the compose panel addressed to the last sender.
    await userEvent.click(canvas.getByRole("button", { name: "Reply" }));
    await expect(
      await canvas.findByRole("heading", { name: "Reply" })
    ).toBeVisible();
    // The recipient is a pill. Its ghost remove button stays hidden until
    // hover, so it is in the document but not visible.
    await expect(
      canvas.getByRole("button", { name: `Remove ${PRIYA}` })
    ).toBeInTheDocument();
    await expect(
      canvas.getByDisplayValue("Re: Q3 vendor renewal")
    ).toBeVisible();
  }
};

/**
 * The chrome (sidebar, header, footers and agent tabs) over a topographic
 * map: one `chromeBackground` runs through all of it, around the panes.
 */
export const TopographicChrome: Story = {
  render: () => (
    <Demo chromeBackground={<TopographicBackground variant="dark" />} />
  ),
  play: async ({ canvasElement }) => {
    // The chrome is transparent over the client's background.
    await expect(
      getComputedStyle(canvasElement.querySelector("header")!).backgroundColor
    ).toBe("rgba(0, 0, 0, 0)");
  }
};

/**
 * Deleting, discarding and clearing ask first, in a `danger` dialog about 30%
 * of the screen wide. Cancel keeps the email; Delete moves it to the trash.
 */
/**
 * Create filter, in an email's hover buttons or the open email's toolbar,
 * opens a drawer that steps through the filter's name, its conditions
 * (starting from the email's sender), its actions (with a New folder
 * button) and a preview to save. Next stays on a step until it's complete,
 * and closing past the name asks first.
 */
export const FilterRules: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    // The list's pages have a Next button too.
    const drawer = () =>
      within(body.getByRole("dialog", { name: "Create filter" }));
    const tab = (name: string) => drawer().getByRole("tab", { name });
    const next = () => drawer().getByRole("button", { name: "Next" });

    onFilterRuleSaved.mockClear();
    const row = canvas
      .getAllByRole("listitem")
      .find(item => item.textContent?.includes("Q3 vendor renewal"))!;
    await userEvent.click(
      within(row).getByRole("button", { name: "Create filter" })
    );
    await expect(
      await body.findByRole("dialog", { name: "Create filter" })
    ).toBeInTheDocument();

    // A name is required before the conditions.
    await userEvent.click(next());
    await expect(tab("Name")).toHaveAttribute("aria-selected", "true");
    await userEvent.type(
      await drawer().findByRole("textbox", { name: /Filter name/ }),
      "Vendor mail"
    );
    await userEvent.click(next());
    await waitFor(async () =>
      expect(tab("Conditions")).toHaveAttribute("aria-selected", "true")
    );
    // The first condition matches the email's sender. The only condition
    // can't be removed.
    await expect(
      await drawer().findByDisplayValue("priya@vendorco.example")
    ).toBeVisible();
    await expect(
      drawer().queryByRole("button", { name: "Remove condition" })
    ).not.toBeInTheDocument();

    // Closing past the name asks first; Cancel keeps the filter.
    await userEvent.click(drawer().getByRole("button", { name: "Close" }));
    await userEvent.click(await body.findByRole("button", { name: "Cancel" }));
    await waitFor(async () =>
      expect(
        body.queryByRole("button", { name: "Discard" })
      ).not.toBeInTheDocument()
    );
    await expect(tab("Conditions")).toHaveAttribute("aria-selected", "true");

    // Something has to happen to the emails.
    await userEvent.click(next());
    await waitFor(async () =>
      expect(tab("Actions")).toHaveAttribute("aria-selected", "true")
    );
    await userEvent.click(next());
    await expect(await drawer().findByRole("alert")).toHaveTextContent(
      /Pick a folder/
    );
    await userEvent.click(drawer().getByRole("button", { name: "Starred" }));
    await expect(
      drawer().getByRole("checkbox", { name: /Apply to existing messages/ })
    ).toHaveAttribute("aria-checked", "true");
    // A new folder becomes the one the emails move to.
    await userEvent.click(drawer().getByRole("button", { name: "New folder" }));
    const folderDialog = within(
      await body.findByRole("dialog", { name: "Create folder" })
    );
    await userEvent.type(
      await folderDialog.findByRole("textbox", { name: /Folder name/ }),
      "Vendors{Enter}"
    );
    await waitFor(async () =>
      expect(
        body.queryByRole("dialog", { name: "Create folder" })
      ).not.toBeInTheDocument()
    );
    // Still on Actions: the folder's form didn't submit the filter's.
    await expect(tab("Actions")).toHaveAttribute("aria-selected", "true");
    await userEvent.click(next());
    await waitFor(async () =>
      expect(tab("Preview")).toHaveAttribute("aria-selected", "true")
    );
    await expect(await drawer().findByText("Mark as Starred")).toBeVisible();
    await expect(drawer().getByText("Move to Vendors")).toBeVisible();

    await userEvent.click(
      drawer().getByRole("button", { name: "Save filter" })
    );
    await waitFor(async () =>
      expect(onFilterRuleSaved).toHaveBeenCalledWith(
        {
          name: "Vendor mail",
          match: "all",
          conditions: [
            {
              field: "sender",
              operator: "contains",
              value: "priya@vendorco.example"
            }
          ],
          moveTo: "vendors",
          markAs: ["starred"]
        },
        expect.objectContaining({ subject: "Re: Q3 vendor renewal" }),
        true
      )
    );
    await waitFor(async () =>
      expect(
        body.queryByRole("dialog", { name: "Create filter" })
      ).not.toBeInTheDocument()
    );
  }
};

/**
 * Pin an email from its row's hover buttons or the open email's toolbar: it
 * lists first, on the first page, with a pin marker, until it's unpinned.
 */
export const Pinning: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = () => canvas.getByRole("list", { name: "Inbox" });
    const firstRow = () => within(list()).getAllByRole("listitem")[0]!;

    // Sofia is on the second page.
    await userEvent.click(canvas.getByRole("button", { name: "2" }));
    const sofia = (await canvas.findByText("Sofia")).closest(
      '[role="listitem"]'
    ) as HTMLElement;
    await userEvent.click(within(sofia).getByRole("button", { name: "Pin" }));
    // A click leaves no focus in the row.
    await expect(
      sofia.contains(canvasElement.ownerDocument.activeElement)
    ).toBe(false);

    await userEvent.click(canvas.getByRole("button", { name: "1" }));
    await waitFor(() =>
      expect(within(firstRow()).getByText("Sofia")).toBeVisible()
    );
    await expect(
      within(firstRow()).getByRole("img", { name: "Pinned" })
    ).toBeInTheDocument();

    // Unpin from the open email's toolbar (after the list, whose row has
    // its own Unpin).
    await userEvent.click(
      within(firstRow()).getByRole("button", { name: /^Sofia/ })
    );
    await canvas.findByRole("heading", {
      level: 2,
      name: /Email Service beta/
    });
    await userEvent.click(
      canvas.getAllByRole("button", { name: "Unpin" }).at(-1)!
    );
    await waitFor(() =>
      expect(canvas.queryByRole("button", { name: "Unpin" })).toBeNull()
    );
    await expect(canvas.queryByRole("img", { name: "Pinned" })).toBeNull();
  }
};

export const DeleteConfirmation: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const row = () =>
      canvas.queryByText("news")?.closest('[role="listitem"]') ?? null;
    const deleteFromRow = async () =>
      userEvent.click(
        within(row() as HTMLElement).getByRole("button", { name: "Delete" })
      );

    await deleteFromRow();
    let dialog = await body.findByRole("dialog", { name: "Delete Email" });
    // Once it has faded in.
    await waitFor(
      async () =>
        expect(
          within(dialog).getByText(
            /Are you sure you want to delete "Your weekly product digest/
          )
        ).toBeVisible(),
      { timeout: 5000 }
    );
    // About 30% of the window wide on a large screen.
    await expect(dialog.getBoundingClientRect().width).toBeLessThanOrEqual(
      window.innerWidth * 0.3 + 1
    );

    // Cancel keeps it.
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Cancel" })
    );
    await waitFor(
      async () =>
        expect(body.queryByRole("dialog", { name: "Delete Email" })).toBeNull(),
      { timeout: 5000 }
    );
    await expect(row()).not.toBeNull();

    // Delete moves it to the trash.
    await deleteFromRow();
    dialog = await body.findByRole("dialog", { name: "Delete Email" });
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Delete" })
    );
    await waitFor(async () => expect(row()).toBeNull(), { timeout: 5000 });
  }
};

/** A custom chrome color. */
export const CustomChromeColor: Story = {
  render: () => <Demo chromeColor="elevated" />
};

/** The mailboxes page on the same topographic chrome as the client. */
export const MailboxesTopographicChrome: Story = {
  render: () => (
    <Demo screen="mailboxes" chromeBackground={<TopographicBackground />} />
  )
};

/**
 * Drag the edge of the sidebar, the list (beside an open email) or the agent
 * panel to resize it, or focus the edge and use the arrow keys, Home and End.
 * Each panel keeps a minimum width, and so do the main column and the email.
 */
export const ResizePanels: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const widthOf = (element: Element) => element.getBoundingClientRect().width;
    const panelOf = (separator: HTMLElement) => separator.parentElement!;

    // The sidebar: 16px a key press, from 200px (Home) to 400px (End).
    const sidebar = canvas.getByRole("separator", { name: "Resize sidebar" });
    sidebar.focus();
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(async () => expect(widthOf(panelOf(sidebar))).toBe(272));
    await userEvent.keyboard("{Home}");
    await waitFor(async () => expect(widthOf(panelOf(sidebar))).toBe(200));
    await userEvent.keyboard("{End}");
    await waitFor(async () => expect(widthOf(panelOf(sidebar))).toBe(400));
    await expect(sidebar).toHaveAttribute("aria-valuenow", "400");

    // The agent panel, dragged 100px wider from its edge.
    const agent = canvas.getByRole("separator", { name: "Resize agent panel" });
    const { left, top } = agent.getBoundingClientRect();
    await fireEvent.pointerDown(agent, {
      button: 0,
      pointerId: 1,
      clientX: left,
      clientY: top + 200
    });
    await fireEvent.pointerMove(agent, {
      pointerId: 1,
      clientX: left - 100,
      clientY: top + 200
    });
    await fireEvent.pointerUp(agent, {
      pointerId: 1,
      clientX: left - 100,
      clientY: top + 200
    });
    // As far as the main column's 540px minimum allows (1440 - 400 - 540).
    await waitFor(async () =>
      expect(widthOf(panelOf(agent))).toBe(
        Math.min(480, widthOf(canvasElement.firstElementChild!) - 400 - 540)
      )
    );

    // The list widens only as far as the open email's 300px minimum allows.
    await userEvent.keyboard("{Escape}");
    await userEvent.click(canvas.getByRole("button", { name: /^Priya, dana/ }));
    const list = await canvas.findByRole("separator", { name: "Resize list" });
    list.focus();
    await userEvent.keyboard("{End}");
    await waitFor(async () =>
      expect(widthOf(panelOf(list).nextElementSibling!)).toBe(300)
    );

    // Home takes every panel back to its minimum.
    await userEvent.keyboard("{Home}");
    await waitFor(async () => expect(widthOf(panelOf(list))).toBe(240));
    agent.focus();
    await userEvent.keyboard("{Home}");
    await waitFor(async () => expect(widthOf(panelOf(agent))).toBe(280));
  }
};

/**
 * Write with AI, in the message's toolbar, offers suggested short replies and
 * a prompt for instructions. AI writes the message from the pick and the
 * email, above the quote.
 */
export const AIReply: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole("button", { name: /^Priya, dana/ }));
    await canvas.findByRole("heading", { name: "Re: Q3 vendor renewal" });
    await userEvent.click(canvas.getByRole("button", { name: "Reply" }));
    await userEvent.click(
      await canvas.findByRole("button", { name: "Write with AI" })
    );

    // A suggestion writes the message, keeping the quote under it.
    const suggestions = await page.findByRole("group", { name: "Suggestions" });
    await userEvent.click(
      await within(suggestions).findByRole("button", { name: "Thanks!" })
    );
    const message = canvas
      .getAllByRole("textbox", { name: "Message" })
      .find(box => box.isContentEditable)!;
    await waitFor(
      async () => expect(message).toHaveTextContent(/^Hi Priya,Thanks for/),
      { timeout: 5000 }
    );
    await expect(message).toHaveTextContent("wrote:");

    // A failed request shows why and keeps the instructions to retry.
    await userEvent.click(
      canvas.getByRole("button", { name: "Write with AI" })
    );
    const instructions = await page.findByRole("textbox", {
      name: "Instructions"
    });
    await userEvent.type(instructions, "fail please{Enter}");
    const failure = await page.findByText(
      "The AI service is unavailable. Try again."
    );
    // The alert fades in.
    await waitFor(async () => expect(failure).toBeVisible());
    await expect(instructions).toHaveValue("fail please");

    // Instructions replace what was written, not the quote.
    await userEvent.type(
      instructions,
      "{Control>}a{/Control}Ask for the signed copy{Enter}"
    );
    await waitFor(
      async () => expect(message).toHaveTextContent("Ask for the signed copy."),
      { timeout: 5000 }
    );
    await expect(message).not.toHaveTextContent("Thanks for");
    await expect(message).toHaveTextContent("wrote:");
  }
};

/** A thread with an unsent draft reply, which can be sent, edited or discarded. */
export const DraftReply: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /^John/ }));
    const draft = within(
      await canvas.findByRole("group", { name: "Draft reply" })
    );
    await userEvent.click(draft.getByRole("button", { name: "Send" }));
    await expect(
      draft.getByRole("button", { name: "Sending..." })
    ).toBeDisabled();
    // Once sent, it is no longer a draft.
    await waitFor(
      async () =>
        expect(canvas.queryByRole("group", { name: "Draft reply" })).toBeNull(),
      { timeout: 10_000 }
    );
  }
};

/** A sent email waits in the Outbox until it is delivered, then moves to Sent. */
export const Outbox: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /^John/ }));
    const draft = within(
      await canvas.findByRole("group", { name: "Draft reply" })
    );
    await userEvent.click(draft.getByRole("button", { name: "Send" }));
    await waitFor(
      async () =>
        expect(canvas.queryByRole("group", { name: "Draft reply" })).toBeNull(),
      { timeout: 10_000 }
    );

    await userEvent.click(canvas.getByRole("button", { name: /^Outbox/ }));
    await expect(
      await canvas.findByRole("heading", { name: "Outbox" })
    ).toBeVisible();
    await userEvent.click(
      await canvas.findByRole("button", { name: /^dana, John/ })
    );
    // The pending message is marked in the open conversation.
    await expect(
      within(await canvas.findByRole("group", { name: "You" })).getByText(
        "Outbox"
      )
    ).toBeVisible();
    // Once delivered, it leaves the Outbox.
    await expect(
      await canvas.findByText("Outbox is empty", {}, { timeout: 10_000 })
    ).toBeVisible();
  }
};

/**
 * The optional Quarantine folder (the sidebar's `quarantine` prop) holds
 * emails the system flagged as suspicious, apart from the inbox. An open
 * quarantined email warns and blocks its links and images until the user
 * shows them. Filters can move mail to Quarantine when it's in their
 * `folders`. Its attachments are held back until then, and stay marked
 * unsafe afterwards, so opening or downloading one still asks for
 * confirmation. Any email can be quarantined by hand from its Quarantine
 * button.
 */
export const Quarantine: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.queryByRole("button", { name: /^Payroll Team/ })
    ).toBeNull();

    // Any email can be quarantined by hand, from its hover buttons.
    const row = canvas
      .getAllByRole("listitem")
      .find(item => item.textContent?.includes("Q3 vendor renewal"))!;
    await userEvent.click(
      within(row).getByRole("button", { name: "Quarantine" })
    );
    await waitFor(async () =>
      expect(
        canvas
          .getAllByRole("listitem")
          .some(item => item.textContent?.includes("Q3 vendor renewal"))
      ).toBe(false)
    );
    const sidebar = within(canvas.getByRole("navigation", { name: "Folders" }));
    await userEvent.click(sidebar.getByRole("button", { name: /^Quarantine/ }));
    await expect(
      await canvas.findByRole("heading", { name: "Quarantine" })
    ).toBeVisible();
    await expect(
      await canvas.findByText("Q3 vendor renewal", { exact: false })
    ).toBeVisible();
    await userEvent.click(
      await canvas.findByRole("button", { name: /^Payroll Team/ })
    );
    // Already quarantined, it has no Quarantine button (only the sidebar's).
    await expect(
      canvas
        .queryAllByRole("button", { name: "Quarantine" })
        .filter(button => !button.closest("nav"))
    ).toHaveLength(0);
    // The open email warns that it was flagged.
    const warning = await canvas.findByText(/flagged as suspicious/);
    await expect(warning).toBeVisible();
    await expect(warning.closest('[role="alert"]')).not.toBeNull();

    // Its links and images are blocked until the user shows them.
    const frame = () =>
      canvasElement.querySelector<HTMLIFrameElement>(
        'iframe[title="Email content"]'
      )!.contentDocument!;
    const loaded = () => {
      const image = frame().querySelector("img");

      return Boolean(image?.complete && image.naturalWidth > 0);
    };
    await waitFor(async () => {
      expect(frame().querySelector("a")).not.toBeNull();
      expect(frame().querySelector("a")).not.toHaveAttribute("href");
    });
    await expect(frame().querySelector("a")).toHaveAttribute(
      "title",
      "https://n0rthwind-hr.example/login"
    );
    await expect(loaded()).toBe(false);
    // Its attachment can't be opened or downloaded.
    await expect(
      canvas.queryByLabelText(/^Download payroll-statement/)
    ).toBeNull();
    await expect(
      canvas.queryByRole("button", { name: /^Open payroll-statement/ })
    ).toBeNull();

    await userEvent.click(
      canvas.getByRole("button", { name: "Show links, images and attachments" })
    );
    await waitFor(async () => {
      expect(frame().querySelector("a")).toHaveAttribute(
        "href",
        "https://n0rthwind-hr.example/login"
      );
      expect(loaded()).toBe(true);
    });
    await expect(
      canvas.getByLabelText(/^Download payroll-statement/)
    ).toBeVisible();
    await expect(
      canvas.queryByRole("button", {
        name: "Show links, images and attachments"
      })
    ).toBeNull();

    // Shown, but still unsafe: no thumbnail, and opening asks first.
    const open = canvas.getByRole("button", {
      name: /^Open payroll-statement/
    });
    await expect(open.parentElement?.querySelector("img")).toBeNull();
    await userEvent.click(open);
    const body = within(canvasElement.ownerDocument.body);
    const unsafeWarning = await body.findByText(
      /This file potentially may be unsafe/
    );
    await waitFor(async () => expect(unsafeWarning).toBeVisible());
    await userEvent.click(body.getByRole("button", { name: "Cancel" }));
    await waitFor(async () =>
      expect(body.queryByText(/This file potentially may be unsafe/)).toBeNull()
    );
  }
};

/**
 * The `high` `securityLevel` blocks received emails' links, images and
 * attachments until the user shows them, as in Quarantine; the mailbox's own
 * messages aren't blocked. At `medium` (the default) received attachments are
 * marked unsafe unless a file says otherwise, and at `low` only quarantined
 * emails are restricted.
 */
export const HighSecurityLevel: Story = {
  render: () => <Demo securityLevel="high" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: /^Priya, dana/ }));
    const notice = await canvas.findByText(/blocked for your security/);
    await expect(notice).toBeVisible();
    // Not a quarantine warning.
    await expect(notice.closest('[role="alert"]')).toBeNull();

    // The first message, which has the attachments, starts collapsed.
    const first = (
      await canvas.findAllByRole("group", { name: "Priya Raman" })
    ).at(-1)!;
    await userEvent.click(
      within(first).getByRole("button", { expanded: false, name: /renews/ })
    );
    await expect(
      await canvas.findByText("pricing.png", { exact: false })
    ).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "Open pricing.png" })
    ).toBeNull();

    await userEvent.click(
      canvas.getByRole("button", { name: "Show links, images and attachments" })
    );
    await expect(
      await canvas.findByRole("button", { name: "Open pricing.png" })
    ).toBeVisible();
    await expect(canvas.queryByText(/blocked for your security/)).toBeNull();
  }
};

/** The `low` `securityLevel` restricts only quarantined emails. */
export const LowSecurityLevel: Story = {
  render: () => <Demo securityLevel="low" />
};

/**
 * Schedule Send, from the Send button's menu, here on a reply: pick the day
 * and time in its dialog, and Schedule puts the email in the Outbox, marked
 * Scheduled, with when it goes out.
 */
export const ScheduledSend: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      within(canvas.getByRole("list", { name: "Inbox" })).getByRole("button", {
        name: /Q3 vendor renewal/
      })
    );
    await userEvent.click(await canvas.findByRole("button", { name: "Reply" }));
    await expect(
      await canvas.findByRole("heading", { name: "Reply" })
    ).toBeVisible();

    // The dialog asks for the day and time, tomorrow at 8:00 AM to start.
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      canvas.getByRole("button", { name: "More send options" })
    );
    await userEvent.click(
      await body.findByRole("button", { name: "Schedule Send" })
    );
    const dialog = within(
      await body.findByRole("dialog", { name: "Schedule Send" })
    );
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(8, 0, 0, 0);
    // Waits for the dialog to fade in.
    await waitFor(
      async () => {
        await expect(dialog.getByLabelText("Date")).toBeVisible();
        await expect(dialog.getByLabelText("Time")).toBeVisible();
      },
      { timeout: 5000 }
    );
    await userEvent.click(dialog.getByRole("button", { name: "Schedule" }));
    await waitFor(
      async () =>
        expect(canvas.queryByRole("heading", { name: "Reply" })).toBeNull(),
      { timeout: 5000 }
    );

    await userEvent.click(canvas.getByRole("button", { name: /^Outbox/ }));
    await userEvent.click(
      within(await canvas.findByRole("list", { name: "Outbox" })).getByRole(
        "button",
        { name: /Q3 vendor renewal/ }
      )
    );
    // The open email is marked, with when it goes out.
    const pill = await canvas.findByText("Scheduled");
    await expect(pill).toBeVisible();
    const sent = within(pill.closest<HTMLElement>('[role="group"]')!);
    await expect(sent.getByText("You")).toBeVisible();
    await expect(
      sent.getByText(formatListDateTime(tomorrow.toISOString()))
    ).toBeVisible();
  }
};

/** Search results, with the matched words highlighted and each email's folder. */
/**
 * Filter the list with a view (such as Unread) or Add filter, then press a
 * filter's chip to change its operator or value.
 */
export const Filtering: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const list = () => within(canvas.getByRole("list", { name: "Inbox" }));

    await expect(
      list().getByRole("button", { name: /weekly product digest/ })
    ).toBeVisible();

    // A view replaces the filters.
    await userEvent.click(canvas.getByRole("button", { name: "Unread" }));
    await expect(
      await canvas.findByRole("button", {
        name: "Edit filter: Status is Unread"
      })
    ).toBeVisible();
    await waitFor(() =>
      expect(
        list().queryByRole("button", { name: /weekly product digest/ })
      ).toBeNull()
    );

    // Add a subject filter and type its value.
    await userEvent.click(canvas.getByRole("button", { name: "Add filter" }));
    await userEvent.click(await body.findByRole("button", { name: "Subject" }));
    const value = await body.findByRole("textbox", { name: "Subject value" });
    await waitFor(() => expect(value).toHaveFocus());
    await userEvent.type(value, "renewal");
    await waitFor(() =>
      expect(
        list().queryByRole("button", { name: /Requesting access/ })
      ).toBeNull()
    );
    await expect(
      list().getByRole("button", { name: /Q3 vendor renewal/ })
    ).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect(
      await canvas.findByRole("button", {
        name: "Edit filter: Subject contains renewal"
      })
    ).toBeVisible();

    // No view matches two filters; Unread did, until a filter was added.
    await expect(
      canvas.getByRole("button", { name: "Unread" })
    ).toHaveAttribute("aria-pressed", "false");

    // Change the status filter's operator.
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit filter: Status is Unread" })
    );
    await userEvent.click(await body.findByRole("button", { name: "is not" }));
    await expect(
      await canvas.findByRole("button", {
        name: "Edit filter: Status is not Unread"
      })
    ).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect(
      await canvas.findByRole("heading", { name: "No matching conversations" })
    ).toBeVisible();

    // Remove one, then clear the rest.
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove Status filter" })
    );
    await expect(
      await list().findByRole("button", { name: /Q3 vendor renewal/ })
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Clear all" }));
    await expect(
      await list().findByRole("button", { name: /weekly product digest/ })
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "All mail" })
    ).toHaveAttribute("aria-pressed", "true");
  }
};

export const Search: Story = {
  render: () => <Demo query="renewal" />
};

/** The Trash folder, with its empty state. Refresh spins its icon. */
export const EmptyFolder: Story = {
  render: () => <Demo folder="trash" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Refresh" }));
    const refreshing = await canvas.findByRole("button", {
      name: "Refreshing..."
    });
    await expect(
      getComputedStyle(refreshing.querySelector("svg")!).animationName
    ).toBe("cyclone-email-refresh");
    await expect(
      await canvas.findByRole(
        "button",
        { name: "Refresh" },
        { timeout: 10_000 }
      )
    ).toBeEnabled();
  }
};

/**
 * The mailbox's settings: display name, the agent's prompt, the signature
 * and a custom Reply-To field passed as children.
 */
export const Settings: Story = {
  render: () => <Demo settings={true} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const clear = canvas.getByRole("button", { name: "Clear the prompt" });
    const prompt = canvas.getByRole("textbox", { name: /System prompt/ });

    // An empty prompt is the default, so there's nothing to clear.
    await expect(clear).toBeDisabled();
    await userEvent.click(prompt);
    await userEvent.keyboard("Be brief.");
    await expect(prompt).toHaveValue("Be brief.");
    await waitFor(async () => expect(clear).toBeEnabled());
    await userEvent.click(clear);
    await waitFor(async () => expect(prompt).toHaveValue(""));
    await expect(clear).toBeDisabled();

    // The signature and the custom field are saved with the rest: reopening
    // Settings restores them.
    await userEvent.click(canvas.getByRole("textbox", { name: "Signature" }));
    await userEvent.keyboard("Ana");
    await userEvent.click(canvas.getByRole("textbox", { name: /Reply-To/ }));
    await userEvent.keyboard("ana@northwind.example");
    await userEvent.click(canvas.getByRole("button", { name: "Save Changes" }));
    await canvas.findByRole("button", { name: "Saving..." });
    await canvas.findByRole(
      "button",
      { name: "Save Changes" },
      { timeout: 3000 }
    );
    const toggle = canvas.getByRole("button", { name: "Settings" });
    await userEvent.click(toggle);
    await waitFor(async () =>
      expect(canvas.queryByRole("textbox", { name: /Reply-To/ })).toBeNull()
    );
    await userEvent.click(toggle);
    await expect(
      await canvas.findByRole("textbox", { name: /Reply-To/ })
    ).toHaveValue("ana@northwind.example");
    await expect(
      await canvas.findByRole("textbox", { name: "Signature" })
    ).toHaveTextContent("Ana");
  }
};

/**
 * The Filters section of the settings: filters reorder by their handles (or
 * the arrow keys), turn on and off, open in the filter drawer to edit, and
 * apply or delete from their menus. Changes save with the rest.
 */
export const SettingsFilters: Story = {
  render: () => <Demo settings={true} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const list = within(canvas.getByRole("list", { name: "Filters" }));
    const order = () =>
      list
        .getAllByRole("switch")
        .map(item => item.getAttribute("aria-label")?.replace("Enable ", ""));

    onSettingsSaved.mockClear();
    onFilterRuleApplied.mockClear();
    await expect(order()).toEqual([
      "GitHub notifications",
      "npm publish notices",
      "Invoices"
    ]);

    // The arrow keys move the focused handle's filter.
    list.getByRole("button", { name: "Move Invoices" }).focus();
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    await waitFor(async () =>
      expect(order()).toEqual([
        "Invoices",
        "GitHub notifications",
        "npm publish notices"
      ])
    );

    await userEvent.click(
      list.getByRole("switch", { name: "Enable npm publish notices" })
    );
    await expect(
      list.getByRole("switch", { name: "Enable npm publish notices" })
    ).toHaveAttribute("aria-checked", "false");

    await userEvent.click(
      list.getByRole("button", { name: "More options for npm publish notices" })
    );
    await userEvent.click(
      await body.findByRole("button", { name: "Apply to existing messages" })
    );
    await waitFor(async () =>
      expect(onFilterRuleApplied).toHaveBeenCalledWith(
        expect.objectContaining({ name: "npm publish notices" })
      )
    );

    await userEvent.click(
      list.getByRole("button", {
        name: "More options for GitHub notifications"
      })
    );
    await userEvent.click(await body.findByRole("button", { name: "Delete" }));
    await waitFor(async () =>
      expect(order()).toEqual(["Invoices", "npm publish notices"])
    );
    await waitFor(async () =>
      expect(canvas.getByRole("button", { name: "Add filter" })).toHaveFocus()
    );

    // Edit opens the filter drawer with the filter's values.
    await userEvent.click(list.getByRole("button", { name: "Edit Invoices" }));
    const drawer = within(
      await body.findByRole("dialog", { name: "Edit filter" })
    );
    const name = await drawer.findByRole("textbox", { name: /Filter name/ });
    await expect(name).toHaveValue("Invoices");
    await userEvent.clear(name);
    await userEvent.type(name, "Receipts");
    // Its steps are complete: Next goes through them to the preview.
    for (const step of ["Conditions", "Actions", "Preview"]) {
      await userEvent.click(drawer.getByRole("button", { name: "Next" }));
      await waitFor(async () =>
        expect(
          drawer.getByRole("tab", { name: new RegExp(step) })
        ).toHaveAttribute("aria-selected", "true")
      );
    }
    await userEvent.click(
      await drawer.findByRole("button", { name: "Save filter" })
    );
    await waitFor(async () =>
      expect(body.queryByRole("dialog", { name: "Edit filter" })).toBeNull()
    );
    await waitFor(async () =>
      expect(order()).toEqual(["Receipts", "npm publish notices"])
    );

    await userEvent.click(canvas.getByRole("button", { name: "Save Changes" }));
    await waitFor(
      async () =>
        expect(onSettingsSaved).toHaveBeenCalledWith(
          expect.objectContaining({
            filterRules: [
              expect.objectContaining({
                id: "invoices",
                name: "Receipts",
                enabled: false,
                moveTo: "receipts"
              }),
              expect.objectContaining({ id: "npm", enabled: false })
            ]
          })
        ),
      { timeout: 3000 }
    );
  }
};

/** The page that lists the mailboxes, with New Mailbox and delete dialogs. */
export const Mailboxes: Story = {
  render: () => <Demo screen="mailboxes" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(canvas.getByRole("button", { name: "New Mailbox" }));
    const prefix = await body.findByRole("textbox", { name: "Address prefix" });
    await waitFor(async () => expect(prefix).toHaveFocus());
    await userEvent.keyboard("sales");
    await userEvent.click(body.getByRole("button", { name: "Create" }));
    await expect(
      await canvas.findByText("sales@northwind.example")
    ).toBeVisible();

    await userEvent.click(
      canvas.getByRole("button", {
        name: "Delete mailbox billing@northwind.example"
      })
    );
    await userEvent.click(
      await body.findByRole("button", { name: "Delete" }, { timeout: 5000 })
    );
    await waitFor(async () =>
      expect(canvas.queryByText("billing@northwind.example")).toBeNull()
    );
  }
};

/**
 * All Mailboxes (`onOpenAll`): every mailbox's mail in one inbox. Compose gets
 * the `mailboxes`, so a From field picks the address to send from; a reply
 * starts from the mailbox the email came to.
 */
export const AllMailboxes: Story = {
  render: () => <Demo screen="mailboxes" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      canvas.getByRole("button", { name: /All Mailboxes/ })
    );
    // Mail from Dana's, Support's and Billing's inboxes.
    await expect(
      await canvas.findByText("Can't reset my password")
    ).toBeVisible();
    await expect(canvas.getByText("Invoice #4821 is overdue")).toBeVisible();
    await expect(canvas.getByText(/Q3 vendor renewal/)).toBeVisible();

    // A reply is sent from the mailbox the email came to.
    await userEvent.click(canvas.getByText("Can't reset my password"));
    await userEvent.click(
      (await body.findAllByRole("button", { name: "Reply" })).at(-1)!
    );
    const from = await body.findByRole("combobox", { name: /^From/ });
    await waitFor(async () =>
      expect((from as HTMLInputElement).value).toContain(
        "support@northwind.example"
      )
    );

    // Pick another address to send from.
    await userEvent.click(from);
    await userEvent.click(
      await body.findByRole("option", { name: /billing@northwind\.example/ })
    );
    await waitFor(async () =>
      expect((from as HTMLInputElement).value).toContain(
        "billing@northwind.example"
      )
    );
  }
};

/** Folder actions: create a folder, then move an email into it. */
export const Folders: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(canvas.getByRole("button", { name: "New folder" }));
    // The dialog focuses the name field once it opens.
    const name = await body.findByRole("textbox", { name: /Folder name/ });
    await waitFor(async () => expect(name).toHaveFocus());
    await userEvent.keyboard("Projects");
    const swatches = body.getByRole("radiogroup", { name: "Folder color" });
    // #3B82F6, from the avatar palette.
    await userEvent.click(
      within(swatches).getAllByRole("radio")[AVATAR_COLORS.indexOf("#3B82F6")]!
    );
    await userEvent.click(body.getByRole("button", { name: "Create" }));
    const projects = await canvas.findByRole("button", { name: "Projects" });
    await expect(projects).toBeVisible();
    // The new folder's icon takes the picked color.
    await expect(getComputedStyle(projects.querySelector("svg")!).color).toBe(
      "rgb(59, 130, 246)"
    );

    await userEvent.click(canvas.getByRole("button", { name: /^news/ }));
    await userEvent.click(
      await canvas.findByRole("button", { name: "Move to folder" })
    );
    // The menu's item, not the sidebar's folder.
    await waitFor(async () =>
      expect(body.getAllByRole("button", { name: "Projects" })).toHaveLength(2)
    );
    await userEvent.click(
      body
        .getAllByRole("button", { name: "Projects" })
        .find(button => !canvasElement.contains(button))!
    );
    await waitFor(async () =>
      expect(canvas.queryByRole("button", { name: /^news/ })).toBeNull()
    );
    await userEvent.click(canvas.getByRole("button", { name: "Projects" }));
    await expect(
      await canvas.findByRole("button", { name: /^news/ })
    ).toBeVisible();
  }
};

/** An attachment opens in a preview dialog. */
export const Attachments: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(canvas.getByRole("button", { name: /^Priya, dana/ }));
    // The first message, which has the attachments, starts collapsed.
    const first = (
      await canvas.findAllByRole("group", { name: "Priya Raman" })
    ).at(-1)!;
    await expect(
      within(first).getByRole("img", { name: "Has attachments" })
    ).toBeVisible();
    // The sender's avatar shows their address in a details card.
    await userEvent.hover(
      within(first).getByRole("button", { name: "Priya Raman" })
    );
    await waitFor(
      () => expect(body.getByText("priya@vendorco.example")).toBeVisible(),
      { timeout: 5000 }
    );
    await userEvent.unhover(
      within(first).getByRole("button", { name: "Priya Raman" })
    );
    await userEvent.click(
      // The avatar is a (details card) button too.
      within(first).getByRole("button", { expanded: false, name: /renews/ })
    );
    await userEvent.click(
      await canvas.findByRole("button", { name: "Open pricing.png" })
    );
    await expect(
      await body.findByRole("img", { name: "pricing.png" })
    ).toBeInTheDocument();
  }
};

/** Ask the agent, then see how to connect over MCP. */
export const Agent: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(
      canvas.getByPlaceholderText("Ask your email agent..."),
      "Any unread emails?{Enter}"
    );
    await expect(await canvas.findByText("Any unread emails?")).toBeVisible();
    await expect(
      await canvas.findByText(
        /^You have \d+ unread emails/,
        {},
        { timeout: 10_000 }
      )
    ).toBeVisible();

    const mcp = canvas.getByRole("tab", { name: "MCP" });
    await userEvent.click(mcp);
    await expect(mcp).toHaveAttribute("aria-selected", "true");
    await expect(
      canvas.getByRole("tabpanel", { name: "MCP" })
    ).toBeInTheDocument();
    await expect(await canvas.findByText("Connect via MCP")).toBeVisible();
    await expect(canvas.getByText(MCP_URL)).toBeVisible();
    await expect(canvas.getByText("send_email")).toBeVisible();
  }
};

/** On a phone, the sidebar opens over the page and the open email takes over the list. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile2" } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "Open folders" }));
    await userEvent.click(await canvas.findByRole("button", { name: /^Sent/ }));
    await expect(
      await canvas.findByRole("heading", { name: "Sent" })
    ).toBeVisible();
    await userEvent.click(canvas.getAllByRole("button", { name: /^dana/ })[0]!);
    await expect(
      await canvas.findByRole("button", { name: "Back to list" })
    ).toBeVisible();
  }
};

/**
 * Inside a `MobilePage` the header is the page's: the Back button comes
 * first, and the search box opens from its button.
 */
export const InMobilePage: Story = {
  globals: { viewport: { value: "mobile2" } },
  render: () => (
    <View height="100dvh">
      <MobilePage onBack={fn()} insets={{ top: 32, bottom: 24 }}>
        <Demo />
      </MobilePage>
    </View>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = (name: string) => canvas.queryByRole("button", { name });

    await expect(button("Back")).toBeVisible();
    await expect(canvas.queryByLabelText("Search emails")).toBeNull();

    // The search box takes the bar until it's closed.
    await userEvent.click(button("Search")!);
    await waitFor(() =>
      expect(canvas.getByLabelText("Search emails")).toHaveFocus()
    );
    await userEvent.keyboard("renewal{Enter}");
    await expect(button("Back")).toBeNull();
    await expect(
      await canvas.findByRole("heading", { name: "Search Results" })
    ).toBeVisible();

    // Closing it ends the search.
    await userEvent.click(button("Close search")!);
    await expect(
      await canvas.findByRole("heading", { name: "Inbox" })
    ).toBeVisible();
    await expect(button("Back")).toBeVisible();
  }
};

/** The compose form as a modal, which checks its required fields on Send. */
export const ComposeModal: Story = {
  render: () => {
    const [open, setOpen] = useState(true);
    const [sent, setSent] = useState<EmailClientComposeValues>();

    return (
      <View padding="4xl" gap="xl">
        <BodyText>{sent ? `Sent to ${sent.to}` : "Not sent"}</BodyText>
        <EmailClient.Compose
          variant="modal"
          open={open}
          onDiscard={() => setOpen(false)}
          onSaveDraft={() => delay(300)}
          onSend={async values => {
            await delay(300);
            setSent(values);
            setOpen(false);
          }}
        />
      </View>
    );
  },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    const canvas = within(canvasElement);
    await userEvent.click(await body.findByRole("button", { name: "Send" }));
    await expect(canvas.getByText("Not sent")).toBeVisible();

    // Once it could send, the editor's toolbar formats the message without
    // sending it.
    await userEvent.type(
      body.getByRole("combobox", { name: /^To/ }),
      "ana@example.com"
    );
    await userEvent.type(body.getByRole("textbox", { name: /^Subject/ }), "Hi");
    await userEvent.click(body.getByRole("button", { name: "Bold" }));
    await userEvent.click(body.getByRole("button", { name: "Italic" }));
    await new Promise(resolve => {
      setTimeout(resolve, 600);
    });
    await expect(canvas.getByText("Not sent")).toBeVisible();

    await userEvent.click(body.getByRole("button", { name: "Send" }));
    await waitFor(async () =>
      expect(canvas.getByText("Sent to ana@example.com")).toBeVisible()
    );
  }
};

/**
 * With `contacts`, To suggests people by name or address. Each recipient is a
 * pill; a contact's shows their avatar, which opens a card about them on
 * hover. Commas split typed or pasted lists, and text left in the field is
 * sent too.
 */
export const ComposeContacts: Story = {
  render: () => {
    const [open, setOpen] = useState(true);
    const [sent, setSent] = useState<EmailClientComposeValues>();

    return (
      <View padding="4xl" gap="xl">
        <BodyText>{sent ? `Sent to ${sent.to}` : "Not sent"}</BodyText>
        <EmailClient.Compose
          variant="modal"
          open={open}
          mode="reply"
          initialValues={{ to: PRIYA, subject: "Re: Order form" }}
          contacts={CONTACTS}
          onDiscard={() => setOpen(false)}
          onSend={async values => {
            await delay(300);
            setSent(values);
            setOpen(false);
          }}
        />
      </View>
    );
  },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    const canvas = within(canvasElement);
    const to = await body.findByRole("combobox", { name: /^To/ });
    // Menus, pills and the card animate in, slowly in a software-rendered
    // browser.
    const animated = { timeout: 5000 };

    // A reply's `Name <address>` recipient is a contact too. The modal can
    // still be opening.
    await waitFor(
      async () =>
        expect(body.getByRole("button", { name: "Priya Raman" })).toBeVisible(),
      animated
    );

    // A name finds the contact's address.
    await userEvent.type(to, "chen");
    await waitFor(
      async () =>
        expect(body.getByRole("option", { name: /Marcus Chen/ })).toBeVisible(),
      animated
    );
    await userEvent.keyboard("{ArrowDown}{Enter}");
    // The pill springs in.
    await waitFor(
      async () =>
        expect(
          body.getByRole("button", { name: "Remove marcus@northwind.example" })
        ).toBeInTheDocument(),
      animated
    );

    // A contact who is already a recipient isn't suggested again.
    await userEvent.type(to, "pri");
    // The menu the pick closed can still be leaving.
    await waitFor(
      async () => expect(body.queryByRole("option")).not.toBeInTheDocument(),
      animated
    );
    await userEvent.clear(to);

    // Hovering a contact's avatar opens their card.
    const avatar = body.getByRole("button", { name: "Marcus Chen" });
    await userEvent.hover(avatar);
    await waitFor(
      async () =>
        expect(body.getByText("Finance lead at Northwind.")).toBeVisible(),
      animated
    );
    await expect(avatar).toHaveAttribute("aria-expanded", "true");
    // Moves the pointer off the avatar within the modal: the body is inert.
    await userEvent.hover(to);

    // Commas split a typed (or pasted) list, and the text left over is sent.
    await userEvent.type(
      to,
      "jordan@northwind.example, someone@elsewhere.org, late@example.com"
    );
    await waitFor(async () => {
      await expect(
        body.getByRole("button", { name: "Jordan Lee" })
      ).toBeVisible();
      await expect(
        body.getByRole("button", { name: "Remove someone@elsewhere.org" })
      ).toBeInTheDocument();
    }, animated);
    await userEvent.click(body.getByRole("button", { name: "Send" }));
    await waitFor(
      async () =>
        expect(
          canvas.getByText(
            "Sent to Priya Raman <priya@vendorco.example>, marcus@northwind.example, jordan@northwind.example, someone@elsewhere.org, late@example.com"
          )
        ).toBeVisible(),
      animated
    );
  }
};

/**
 * With `templates`, a Template field adds the picked template's fields (from
 * its Zod schema) and swaps the message for its preview; Send passes its HTML
 * as the body, with its id and props.
 */
export const ComposeTemplate: Story = {
  render: () => {
    const [open, setOpen] = useState(true);
    const [sent, setSent] = useState<EmailClientComposeValues>();

    return (
      <View padding="4xl" gap="xl" maxWidth={720}>
        <BodyText>
          {sent
            ? `Sent ${sent.template ?? "a message"} to ${sent.to}`
            : "Not sent"}
        </BodyText>
        {sent ? (
          <>
            <BodyText render="pre" size="xs" data-testid="props">
              {JSON.stringify(sent.templateProps)}
            </BodyText>
            <EmailClient.Body html={sent.body} title="Sent email" />
          </>
        ) : null}
        <EmailClient.Compose
          variant="modal"
          open={open}
          templates={TEMPLATES}
          onDiscard={() => setOpen(false)}
          onSend={async values => {
            await delay(300);
            setSent(values);
            setOpen(false);
          }}
        />
      </View>
    );
  },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    const canvas = within(canvasElement);
    const frameText = (frame: HTMLElement) =>
      (frame as HTMLIFrameElement).contentDocument?.body.textContent ?? "";
    // A frame shows its email once its `srcdoc` loads, after the preview's
    // debounce.
    const frameTimeout = { timeout: 5000 };
    const expectFrame = async (title: string, text: string) =>
      waitFor(
        async () => expect(frameText(body.getByTitle(title))).toContain(text),
        frameTimeout
      );
    const pick = async (label: RegExp, name: string) => {
      await userEvent.click(body.getByRole("combobox", { name: label }));
      await userEvent.click(await body.findByRole("option", { name }));
      // On small screens the menu unmounts after the sheet slides out.
      await waitFor(
        async () => expect(body.queryByRole("listbox")).not.toBeInTheDocument(),
        { timeout: 3000 }
      );
    };

    await userEvent.type(
      await body.findByRole("combobox", { name: /^To/ }),
      "ana@example.com"
    );
    await userEvent.type(
      body.getByRole("textbox", { name: /^Subject/ }),
      "Welcome"
    );
    await userEvent.type(
      body.getByRole("textbox", { name: "Message" }),
      "Hello Ana"
    );

    // The template's fields come with their defaults, and the preview waits
    // for the required ones.
    await pick(/^Template/, "Welcome");
    await expect(
      await body.findByRole("textbox", { name: /^Workspace url/ })
    ).toHaveValue("https://stormsoftware.com");
    await expect(
      body.queryByRole("textbox", { name: "Message" })
    ).not.toBeInTheDocument();
    // Recipient name starts as the To recipient's name.
    const recipientName = body.getByRole("textbox", {
      name: /^Recipient name/
    });
    await expect(recipientName).toHaveValue("Ana");
    await expectFrame("Welcome preview", "Welcome aboard, Ana");
    await userEvent.clear(recipientName);
    await expect(
      await body.findByText("Fill in Recipient name to see the preview.")
    ).toBeVisible();
    await userEvent.type(recipientName, "Ana");
    await expectFrame("Welcome preview", "Welcome aboard, Ana");

    // Numbers and enums reach the template converted.
    await pick(/^Template/, "Invoice reminder");
    const amount = await body.findByRole("spinbutton", {
      name: /^Amount due/
    });
    await expect(
      body.queryByRole("textbox", { name: /^Recipient name/ })
    ).not.toBeInTheDocument();
    await userEvent.type(amount, "1280");
    await expectFrame("Invoice reminder preview", "$1,280.00");
    await pick(/^Currency/, "EUR");
    await expectFrame("Invoice reminder preview", "€1,280.00");
    // Another template's empty required field doesn't hold up Send.
    await userEvent.clear(amount);
    await expect(
      await body.findByText("Fill in Amount due to see the preview.")
    ).toBeVisible();

    // None brings the message back; a template keeps its fields' values.
    await pick(/^Template/, "None");
    await expect(
      await body.findByRole("textbox", { name: "Message" })
    ).toHaveTextContent("Hello Ana");
    await pick(/^Template/, "Welcome");
    await expect(
      await body.findByRole("textbox", { name: /^Recipient name/ })
    ).toHaveValue("Ana");
    await expectFrame("Welcome preview", "Welcome aboard, Ana");

    await userEvent.click(body.getByRole("button", { name: "Send" }));
    await waitFor(async () =>
      expect(canvas.getByText("Sent welcome to ana@example.com")).toBeVisible()
    );
    await expect(canvas.getByTestId("props")).toHaveTextContent(
      JSON.stringify({ name: "Ana", workspaceUrl: "https://stormsoftware.com" })
    );
    await expectFrame("Sent email", "Welcome aboard, Ana");
  }
};

/** Placeholders while a folder and an email load. */
export const Loading: Story = {
  render: () => (
    <EmailClient>
      <EmailClient.Main>
        <EmailClient.SplitView panel={<EmailClient.Thread />}>
          <EmailClient.List emails={[]} loading={true} />
        </EmailClient.SplitView>
      </EmailClient.Main>
    </EmailClient>
  )
};

/** The rich text editor on its own. */
export const Editor: Story = {
  render: () => {
    const [html, setHtml] = useState("<p>Hello <b>world</b></p>");

    return (
      <View padding="4xl" gap="xl" maxWidth={720}>
        <EmailClient.Editor
          label="Message"
          defaultValue={html}
          onValueChange={setHtml}
        />
        <BodyText render="pre" size="xs" data-testid="html">
          {html}
        </BodyText>
      </View>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    const html = () => canvas.getByTestId("html").textContent;
    const editor = await canvas.findByRole("textbox", { name: "Message" });
    await userEvent.click(editor);
    await userEvent.keyboard("{Control>}a{/Control}");
    await userEvent.click(canvas.getByRole("button", { name: "Italic" }));
    await waitFor(async () => expect(html()).toContain("<em>Hello </em>"));
    await expect(
      canvas.getByRole("button", { name: "Italic" })
    ).toHaveAttribute("aria-pressed", "true");

    // Switching list types leaves one list.
    await userEvent.click(canvas.getByRole("button", { name: "Paragraph" }));
    await userEvent.click(
      await page.findByRole("button", { name: "Bulleted list" })
    );
    await waitFor(async () => expect(html()).toContain("<ul>"));
    await userEvent.click(
      canvas.getByRole("button", { name: "Bulleted list" })
    );
    await userEvent.click(
      await page.findByRole("button", { name: "Numbered list" })
    );
    await waitFor(async () => expect(html()).toContain("<ol>"));
    await expect(html()).not.toContain("<ul>");
  }
};

/** An email's HTML is sanitized and shown in a frame that can't run scripts. */
export const SanitizedBody: Story = {
  render: () => (
    <View padding="4xl" maxWidth={720}>
      <EmailClient.Body html={EMAILS.find(email => email.id === "t3")!.body!} />
    </View>
  ),
  play: async ({ canvasElement }) => {
    const frame = canvasElement.querySelector("iframe")!;
    await expect(frame.getAttribute("sandbox")).not.toContain("allow-scripts");
    await waitFor(async () =>
      expect(frame.srcdoc).toContain("Read the full digest")
    );
    await expect(frame.srcdoc).not.toMatch(/<script>alert|onerror/);
    await waitFor(async () => expect(frame.offsetHeight).toBeGreaterThan(150));
    await expect(
      frame.contentDocument!.querySelector("a")!.getAttribute("rel")
    ).toBe("noopener noreferrer");
  }
};

/** An email wider than the frame, such as a fixed-width newsletter, scrolls sideways. */
export const WideBody: Story = {
  globals: { viewport: { value: "mobile2" } },
  render: () => (
    <View padding="4xl" maxWidth={720}>
      <EmailClient.Body
        html={`<div style="width: 900px"><h2>Quarterly report</h2><p>A fixed-width layout that is wider than the frame.</p><table width="900" border="1"><tr><td>First column</td><td align="right">Last column</td></tr></table></div>`}
      />
    </View>
  ),
  play: async ({ canvasElement }) => {
    const frame = canvasElement.querySelector("iframe")!;
    await waitFor(
      async () =>
        expect(frame.contentDocument?.querySelector("table")).toBeTruthy(),
      { timeout: 5000 }
    );
    const { body } = frame.contentDocument!;
    await waitFor(async () =>
      expect(frame.offsetHeight).toBe(
        Math.ceil(body.getBoundingClientRect().height)
      )
    );
    body.scrollLeft = body.scrollWidth;
    await expect(body.scrollLeft).toBeGreaterThan(0);
    await expect(
      body.querySelector("table")!.getBoundingClientRect().right
    ).toBeLessThanOrEqual(body.clientWidth);
    // Only sideways: the frame grows to fit the height.
    await expect(body.scrollHeight).toBeLessThanOrEqual(body.clientHeight);
    body.scrollLeft = 0;
  }
};

const onNotifications = fn();

/**
 * A custom header action, passed to `Header` as a child, before the agent and
 * settings buttons.
 */
export const HeaderActions: Story = {
  render: () => (
    <Demo
      headerActions={
        <EmailClient.HeaderAction
          label="Notifications"
          onPress={onNotifications}>
          <Bell />
        </EmailClient.HeaderAction>
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "Notifications" });

    // In the main header, beside the search box.
    await expect(button.closest("header")).toContainElement(
      canvas.getByRole("search")
    );
    onNotifications.mockClear();
    await userEvent.click(button);
    await expect(onNotifications).toHaveBeenCalledTimes(1);
  }
};

/**
 * Without `fullScreen` (which the other stories pass, as they fill the
 * viewport), the client draws a border and rounded corners, to sit inside a
 * page.
 */
export const Framed: Story = {
  decorators: [
    Story => (
      <View flex={1} minHeight={0} padding="xl">
        <Story />
      </View>
    )
  ],
  render: () => <Demo fullScreen={false} />
};

/** The mailboxes page without `fullScreen`, inside a page. */
export const FramedMailboxes: Story = {
  decorators: Framed.decorators,
  render: () => <Demo screen="mailboxes" fullScreen={false} />
};

/** A `transparent` mailboxes page, on the page's own background. */
export const TransparentMailboxes: Story = {
  decorators: Framed.decorators,
  render: () => (
    <Demo screen="mailboxes" fullScreen={false} transparentMailboxes />
  )
};

/** Custom actions on the mailboxes page, before the New Mailbox button. */
export const MailboxesHeaderActions: Story = {
  render: () => (
    <Demo
      screen="mailboxes"
      headerActions={
        <EmailClient.HeaderAction
          label="Notifications"
          onPress={onNotifications}>
          <Bell />
        </EmailClient.HeaderAction>
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "Notifications" });

    // In the title row, beside New Mailbox.
    await expect(
      canvas.getByRole("button", { name: "New Mailbox" }).parentElement
    ).toContainElement(button);
    onNotifications.mockClear();
    await userEvent.click(button);
    await expect(onNotifications).toHaveBeenCalledTimes(1);
  }
};

// Story tsconfigs have no DOM lib.
const borderWidth = (element: unknown) =>
  (
    globalThis as unknown as {
      getComputedStyle: (element: unknown) => { borderTopWidth: string };
    }
  ).getComputedStyle(element).borderTopWidth;

/**
 * `fullScreen="max-sm"`: framed on wider screens and edge to edge on phones,
 * in CSS, so server-rendered HTML already matches. The client takes the same
 * values.
 */
export const ResponsiveFullScreen: Story = {
  decorators: [
    Story => (
      <View flex={1} minHeight={0} padding="xl max-sm:0px">
        <Story />
      </View>
    )
  ],
  render: () => (
    <EmailClient.Mailboxes
      mailboxes={MAILBOXES}
      fullScreen="max-sm"
      testID="mailboxes"
    />
  ),
  play: async ({ canvasElement }) => {
    await expect(
      borderWidth(within(canvasElement).getByTestId("mailboxes"))
    ).toBe("1px");
  }
};

/** `fullScreen="max-sm"` on a phone: no border or rounded corners. */
export const ResponsiveFullScreenMobile: Story = {
  ...ResponsiveFullScreen,
  globals: { viewport: { value: "mobile2" } },
  play: async ({ canvasElement }) => {
    await expect(
      borderWidth(within(canvasElement).getByTestId("mailboxes"))
    ).toBe("0px");
  }
};

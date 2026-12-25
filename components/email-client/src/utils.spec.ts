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

import type { EmailClientEmail, EmailClientFilter } from "./types";
import {
  createFilter,
  describeFilter,
  describeFilterRuleCondition,
  EMAIL_CLIENT_FILTER_PRESETS,
  filterEmails,
  forceLightScheme,
  formatListDateTime,
  formatParticipants,
  getComposeValues,
  getDisplayName,
  getEmailText,
  getFilterRuleStep,
  getQuotedText,
  getRecipientNames,
  getSnippetText,
  getSourceHeaders,
  getTemplateFields,
  getTemplateProps,
  getWrittenText,
  hasOwnColors,
  isSameAddress,
  isSameFilters,
  parseAddress,
  replaceWrittenText,
  splitHighlights,
  toMessageHtml
} from "./utils";

const original = {
  id: "1",
  subject: "Access <beta>",
  sender: "john@example.com",
  recipient: "me@example.com, ana@example.com",
  cc: "Ana@example.com, lee@example.com",
  date: "2026-04-15T13:37:00Z",
  read: true,
  starred: false,
  body: "<p>Hi &amp; <b>hello</b></p><script>x</script>"
};

describe("email client utils", () => {
  it("formats wide list dates with the time, and today as Today", () => {
    const now = new Date(2026, 3, 15, 18, 0);
    const time = (date: Date) =>
      date.toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit"
      });
    const today = new Date(2026, 3, 15, 9, 5);
    const earlier = new Date(2026, 0, 2, 9, 5);
    const lastYear = new Date(2025, 0, 2, 9, 5);

    expect(formatListDateTime(today.toISOString(), now)).toBe(
      `Today, ${time(today)}`
    );
    expect(formatListDateTime(earlier.toISOString(), now)).toMatch(
      new RegExp(`2.*, ${time(earlier)}$`)
    );
    expect(formatListDateTime(earlier.toISOString(), now)).not.toMatch(/2026/);
    expect(formatListDateTime(lastYear.toISOString(), now)).toMatch(/2025/);
    expect(formatListDateTime("not a date", now)).toBe("not a date");
  });

  it("lists participants by local part", () => {
    expect(formatParticipants({ sender: "a@x.io" })).toBe("a");
    expect(
      formatParticipants({
        sender: "a@x.io",
        participants: "a@x.io, b@x.io, a@y.io, c@x.io, d@x.io"
      })
    ).toBe("a, b +2");
    expect(formatParticipants({ sender: '"Priya Raman" <priya@x.io>' })).toBe(
      "Priya Raman"
    );
    expect(
      formatParticipants({
        sender: "a@x.io",
        participants: "Priya Raman <priya@x.io>, dana@x.io"
      })
    ).toBe("Priya, dana");
  });

  it("parses display names and compares addresses", () => {
    expect(parseAddress("Priya Raman <Priya@x.io>")).toEqual({
      name: "Priya Raman",
      address: "Priya@x.io"
    });
    expect(parseAddress(" a@x.io ")).toEqual({ address: "a@x.io" });
    expect(getDisplayName("a@x.io")).toBe("a");
    expect(isSameAddress("Dana <dana@x.io>", "DANA@x.io")).toBe(true);
    expect(isSameAddress("dana@x.io", undefined)).toBe(false);
    expect(
      getComposeValues(
        "reply-all",
        {
          ...original,
          sender: "Priya <p@x.io>",
          recipient: "Dana <d@x.io>, e@x.io"
        },
        "d@x.io"
      ).to
    ).toBe("Priya <p@x.io>, e@x.io");
  });

  it("strips tags and decodes entities in snippets", () => {
    expect(
      getSnippetText("<style>p{}</style><p>Tom &amp; Jerry&#39;s</p>")
    ).toBe("Tom & Jerry's");
    expect(getSnippetText("abcdef", 3)).toBe("abc...");
  });

  it("highlights free text, not search operators", () => {
    expect(splitHighlights("Hello world", 'from:"john doe" world')).toEqual([
      { text: "Hello ", match: false },
      { text: "world", match: true }
    ]);
    expect(splitHighlights("Hello", "is:unread")).toEqual([
      { text: "Hello", match: false }
    ]);
  });

  it("builds reply all recipients without self or duplicates", () => {
    const values = getComposeValues("reply-all", original, "ME@example.com");
    expect(values.to).toBe("john@example.com, ana@example.com");
    expect(values.cc).toBe("lee@example.com");
    expect(values.subject).toBe("Re: Access <beta>");
    expect(values.body).toContain("john@example.com wrote:");
    expect(values.body).toContain("Hi &amp; hello");
    expect(values.body).not.toContain("<b>");
  });

  it("forwards with an escaped quote and keeps an existing prefix", () => {
    const values = getComposeValues("forward", {
      ...original,
      subject: "Fwd: Access"
    });
    expect(values.to).toBe("");
    expect(values.subject).toBe("Fwd: Access");
    expect(values.body).toContain("Fwd: Access");
  });

  it("tells styled emails from plain ones", () => {
    expect(hasOwnColors("<p>Hi <b>there</b></p>")).toBe(false);
    expect(hasOwnColors('<table border="1"><tr><td>x</td></tr></table>')).toBe(
      false
    );
    expect(hasOwnColors('<table bgcolor="#eee"></table>')).toBe(true);
    expect(hasOwnColors('<div style="background-color: #fff">')).toBe(true);
    expect(hasOwnColors('<p style="color:#333">')).toBe(true);
    expect(hasOwnColors("<style>p{color:red}</style>")).toBe(true);
    expect(hasOwnColors('<font color="red">x</font>')).toBe(true);
  });

  it("pins prefers-color-scheme media queries to light", () => {
    expect(
      forceLightScheme(
        "<style>@media (prefers-color-scheme: dark){p{color:#eee}} @media (PREFERS-COLOR-SCHEME:light){p{color:#111}}</style>"
      )
    ).toBe(
      "<style>@media (prefers-color-scheme: never){p{color:#eee}} @media (min-width: 0px){p{color:#111}}</style>"
    );
  });

  it("falls back to the email's fields for source headers", () => {
    expect(getSourceHeaders(original).map(header => header.key)).toEqual([
      "From",
      "To",
      "Cc",
      "Subject",
      "Date"
    ]);
    expect(
      getSourceHeaders({ ...original, rawHeaders: '[{"name":"X","value":1}]' })
    ).toEqual([{ key: "X", value: "1" }]);
  });
});

describe("email client filters", () => {
  const now = Date.parse("2026-12-05T12:00:00Z");
  const email = (id: string, extra: Partial<EmailClientEmail> = {}) => ({
    id,
    subject: `Subject ${id}`,
    sender: `${id}@example.com`,
    recipient: "me@example.com",
    date: "2026-12-05T10:00:00Z",
    read: true,
    starred: false,
    ...extra
  });
  const emails = [
    email("ana", { read: false, threadCount: 3 }),
    email("bo", { starred: true, date: "2026-11-01T10:00:00Z" }),
    email("cy", {
      subject: "Invoice due",
      attachments: [{ id: "1", filename: "a.pdf", mimetype: "", size: 1 }]
    })
  ];
  const ids = (filters: EmailClientFilter[]) =>
    filterEmails(emails, filters, now).map(item => item.id);

  it("matches every filter", () => {
    expect(ids([])).toEqual(["ana", "bo", "cy"]);
    expect(ids([{ field: "status", operator: "is", value: "unread" }])).toEqual(
      ["ana"]
    );
    expect(
      ids([
        { field: "status", operator: "is-not", value: "unread" },
        { field: "status", operator: "is-not", value: "starred" }
      ])
    ).toEqual(["cy"]);
    expect(
      ids([{ field: "status", operator: "is", value: "attachments" }])
    ).toEqual(["cy"]);
    expect(
      ids([{ field: "subject", operator: "contains", value: " INVOICE " }])
    ).toEqual(["cy"]);
    expect(
      ids([{ field: "from", operator: "excludes", value: "bo@" }])
    ).toEqual(["ana", "cy"]);
    expect(ids([{ field: "date", operator: "older", value: "7" }])).toEqual([
      "bo"
    ]);
    expect(ids([{ field: "messages", operator: "more", value: "1" }])).toEqual([
      "ana"
    ]);
  });

  it("ignores filters without a value", () => {
    expect(ids([{ field: "from", operator: "excludes", value: " " }])).toEqual([
      "ana",
      "bo",
      "cy"
    ]);
    expect(ids([{ field: "messages", operator: "fewer", value: "x" }])).toEqual(
      ["ana", "bo", "cy"]
    );
  });

  it("describes filters and matches presets", () => {
    expect(
      describeFilter({ field: "status", operator: "is-not", value: "unread" })
    ).toEqual(["Status", "is not", "Unread"]);
    expect(createFilter("date")).toEqual({
      field: "date",
      operator: "within",
      value: "1"
    });
    expect(
      isSameFilters(EMAIL_CLIENT_FILTER_PRESETS[1]!.filters, [
        { field: "status", operator: "is", value: "unread" }
      ])
    ).toBe(true);
  });

  it("adds a field per flat template prop and converts the values", () => {
    const template = {
      id: "invoice",
      label: "Invoice",
      render: () => "",
      schema: {
        "~standard": {
          jsonSchema: {
            input: () => ({
              type: "object",
              properties: {
                invoiceNumber: { type: "string", default: "INV-1" },
                amount: { type: "number", title: "Amount due" },
                currency: { type: "string", enum: ["USD", "EUR"] },
                paid: { type: "boolean", description: "Already paid" },
                link: { type: ["string", "null"], format: "uri" },
                "a.b": { type: "integer" },
                lines: { type: "array", items: { type: "string" } }
              },
              required: ["amount"]
            })
          }
        }
      }
    };
    const fields = getTemplateFields(template);

    expect(fields.map(field => [field.key, field.name, field.label])).toEqual([
      ["invoiceNumber", "template-invoice-invoiceNumber", "Invoice number"],
      ["amount", "template-invoice-amount", "Amount due"],
      ["currency", "template-invoice-currency", "Currency"],
      ["paid", "template-invoice-paid", "Paid"],
      ["link", "template-invoice-link", "Link"],
      ["a.b", "template-invoice-a_b", "A.b"]
    ]);
    expect(fields[0]).toMatchObject({ required: false, defaultValue: "INV-1" });
    expect(fields[1]).toMatchObject({ required: true, inputType: "number" });
    expect(fields[2]?.options?.map(option => option.value)).toEqual([
      "USD",
      "EUR"
    ]);
    expect(fields[3]).toMatchObject({
      type: "boolean",
      description: "Already paid"
    });
    expect(fields[4]?.inputType).toBe("url");
    expect(
      getTemplateProps(fields, {
        "template-invoice-invoiceNumber": "INV-7",
        "template-invoice-amount": "12.5",
        "template-invoice-currency": "",
        "template-invoice-paid": "false",
        "template-invoice-a_b": "nope",
        to: "ana@example.com"
      })
    ).toEqual({ invoiceNumber: "INV-7", amount: 12.5, paid: false });
    expect(getTemplateFields({ ...template, schema: undefined })).toEqual([]);
  });
});

describe("email client filter rules", () => {
  const rule = {
    name: "Newsletters",
    match: "all" as const,
    conditions: [
      { field: "sender" as const, operator: "contains", value: "news@" },
      { field: "attachments" as const, operator: "has-not", value: "" }
    ],
    moveTo: "archive",
    markAs: []
  };

  it("finds the first step the rule isn't complete for", () => {
    expect(getFilterRuleStep(rule)).toBe("preview");
    expect(getFilterRuleStep({ ...rule, name: " " })).toBe("name");
    expect(getFilterRuleStep({ ...rule, conditions: [] })).toBe("conditions");
    // A text condition needs a value; the operator must be the field's.
    expect(
      getFilterRuleStep({
        ...rule,
        conditions: [{ field: "subject", operator: "is", value: "" }]
      })
    ).toBe("conditions");
    expect(
      getFilterRuleStep({
        ...rule,
        conditions: [{ field: "sender", operator: "has", value: "x" }]
      })
    ).toBe("conditions");
    expect(getFilterRuleStep({ ...rule, moveTo: undefined })).toBe("actions");
    expect(
      getFilterRuleStep({ ...rule, moveTo: undefined, markAs: ["read"] })
    ).toBe("preview");
  });

  it("describes conditions", () => {
    expect(describeFilterRuleCondition(rule.conditions[0]!)).toEqual([
      "Sender",
      "contains",
      "news@"
    ]);
    expect(describeFilterRuleCondition(rule.conditions[1]!)).toEqual([
      "Attachments",
      "aren't included",
      ""
    ]);
  });
});

describe("getRecipientNames", () => {
  it("uses display names, else the title-cased local part without a +tag", () => {
    expect(getRecipientNames(["Ada Lovelace <ada@example.com>"])).toBe(
      "Ada Lovelace"
    );
    expect(getRecipientNames(["Mike.Johnson+twitter@Gmail.com"])).toBe(
      "Mike Johnson"
    );
    expect(
      getRecipientNames([
        "Ada Lovelace <ada@example.com>",
        "news@productdigest.example",
        "priya+work@example.com"
      ])
    ).toBe("Ada Lovelace, News, and Priya");
  });
});

describe("AI message helpers", () => {
  const reply = getComposeValues("reply", original).body;

  it("splits what the user wrote from the reply quote", () => {
    const body = `<p>Hi</p><p>Thanks!</p>${reply.slice("<p></p>".length)}`;
    expect(getWrittenText(body)).toBe("<p>Hi</p><p>Thanks!</p>");
    const replaced = replaceWrittenText(body, "<p>New</p>");
    expect(replaced.startsWith("<p>New</p><p>On ")).toBe(true);
    expect(replaced).toContain("wrote:</p><blockquote>");
  });

  it("keeps the forward quote and handles bodies without one", () => {
    const forward = getComposeValues("forward", original).body;
    expect(replaceWrittenText(forward, "<p>FYI</p>")).toBe(
      `<p>FYI</p>${forward.slice("<p></p>".length)}`
    );
    expect(getWrittenText("<p>Just text</p>")).toBe("<p>Just text</p>");
    expect(replaceWrittenText("<p>Old</p>", "<p>New</p>")).toBe("<p>New</p>");
  });

  it("turns plain text into escaped paragraphs", () => {
    expect(toMessageHtml("Hi Ana,\n\nThanks <3\nBest")).toBe(
      "<p>Hi Ana,</p><p>Thanks &lt;3<br>Best</p>"
    );
  });
});

describe("getEmailText", () => {
  it("keeps paragraphs and safe links", () => {
    expect(
      getEmailText(
        '<p>Hi,</p><p>See <a href="https://example.com/?a=1&amp;b=2">the <b>plan</b></a>.</p>'
      )
    ).toEqual([
      { text: "Hi,\n\nSee " },
      { text: "the plan", href: "https://example.com/?a=1&b=2" },
      { text: "." }
    ]);
  });

  it("never links to an unsafe scheme", () => {
    for (const href of [
      "javascript:alert(1)",
      " JavaScript:alert(1)",
      "&#106;avascript:alert(1)",
      "intent://scan/#Intent;end",
      "file:///etc/hosts"
    ]) {
      expect(getEmailText(`<a href="${href}">Pay</a>`)).toEqual([
        { text: "Pay" }
      ]);
    }
  });

  it("ignores link marks already in the email", () => {
    expect(getEmailText("<p>\uE0000\uE001Pay\uE002</p>")).toEqual([
      { text: "0Pay" }
    ]);
  });

  it("is empty without a body", () => {
    expect(getEmailText(null)).toEqual([]);
  });
});

describe("getQuotedText", () => {
  it("is the part getWrittenText leaves out", () => {
    const body = "<p>Thanks!</p><blockquote>Original</blockquote>";

    expect(getWrittenText(body) + getQuotedText(body)).toBe(body);
    expect(getQuotedText(body)).toContain("Original");
    expect(getQuotedText("<p>Thanks!</p>")).toBe("");
  });
});

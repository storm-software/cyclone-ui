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
  EMAIL_CLIENT_FILTER_PRESETS,
  filterEmails,
  formatParticipants,
  getComposeValues,
  getSnippetText,
  getSourceHeaders,
  hasOwnColors,
  isSameFilters,
  splitHighlights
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
  it("lists participants by local part", () => {
    expect(formatParticipants({ sender: "a@x.io" })).toBe("a");
    expect(
      formatParticipants({
        sender: "a@x.io",
        participants: "a@x.io, b@x.io, a@y.io, c@x.io, d@x.io"
      })
    ).toBe("a, b +2");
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
});

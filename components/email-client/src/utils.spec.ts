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
  formatParticipants,
  getComposeValues,
  getSnippetText,
  getSourceHeaders,
  hasOwnColors,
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

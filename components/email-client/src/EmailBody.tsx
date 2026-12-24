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

import { BodyText } from "@cyclone-ui/body-text";
import type { ViewProps } from "@tamagui/core";
import { isWeb, useThemeName, View } from "@tamagui/core";
import DOMPurify from "dompurify";
import { useEffect, useRef, useState } from "react";
import { forceLightScheme, hasOwnColors, stripHtml } from "./utils";

// An email that sets its own colors is written for a light page, so it gets
// a light sheet even in dark mode; the palette below themes the rest.
const SHEET = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<base target="_blank">
<style>
* { box-sizing: border-box; }
html { color-scheme: light; background: #fff; overflow: hidden; }
body {
  display: flow-root;
  margin: 0;
  padding: 16px;
  font: 14px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: #1a1a1a;
  overflow-wrap: break-word;
  /* Wide emails scroll sideways here, not on the root, so the measured height
     includes the scrollbar. */
  overflow-x: auto;
}
a { color: #2563eb; }
img { max-width: 100%; height: auto; }
blockquote { border-left: 3px solid #d1d5db; margin: 8px 0; padding-left: 1em; color: #6b7280; }
pre { background: #f3f4f6; padding: 12px; border-radius: 6px; overflow-x: auto; font-size: 13px; }
table { border-collapse: collapse; max-width: 100%; }
p { margin: 4px 0; }
ul, ol { padding-left: 20px; margin: 4px 0; }
[style*="position: fixed"], [style*="position:fixed"], [style*="position: absolute"], [style*="position:absolute"] { position: relative !important; }
</style>
`;

// Remote images (and CSS backgrounds) load unless the content is blocked.
const getPolicy = (blocked: boolean) =>
  `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src ${blocked ? "'none'" : "'self' data: cid: https:"};">`;

// Blocked links keep their text, without an href, so they can't be
// followed or focused.
const BLOCKED_STYLE = `<style>
a:not([href]) { color: inherit; text-decoration: underline dotted; cursor: not-allowed; }
</style>`;

// Theme colors for an email without its own, read from the frame element,
// which inherits the theme's variables.
const getPalette = (frame: HTMLElement) => {
  const style = getComputedStyle(frame);
  const token = (name: string, fallback: string) =>
    style.getPropertyValue(`--${name}`).trim() || fallback;

  return `<style>
html { color-scheme: normal; background: ${token("floating", "#fff")}; }
body { color: ${token("emphasis", "#1a1a1a")}; scrollbar-color: ${token("subtle", "#6b7280")} transparent; }
a { color: ${token("link", token("primary", "#2563eb"))}; }
blockquote { border-left-color: ${token("hairline", "#d1d5db")}; color: ${token("subtle", "#6b7280")}; }
pre { background: ${token("elevated", "#f3f4f6")}; }
</style>`;
};

export interface EmailBodyProps extends ViewProps {
  /** The email's HTML. It is sanitized, then shown in a sandboxed frame. */
  html: string;
  /** The frame's accessible name. */
  title?: string;
  /**
   * Blocks the email's images and links, such as for a suspicious email:
   * images don't load and links can't be followed (each keeps its address
   * as a tooltip).
   */
  blockContent?: boolean;
}

/**
 * An email's HTML, sanitized with DOMPurify and shown in a sandboxed
 * `iframe` that grows to fit it. An email without its own colors takes the
 * theme's (the `floating` background and `emphasis` text); one with them
 * keeps the light sheet it was written for. An email wider than the frame
 * scrolls sideways.
 *
 * @remarks
 * The frame's sandbox leaves out `allow-scripts`, so nothing in the email
 * runs, even if it gets past the sanitizer; `allow-same-origin` only lets this
 * page measure the email's height. A Content Security Policy blocks remote
 * scripts, frames, fonts and stylesheets (remote images still load unless
 * `blockContent` is set), and
 * links open in a new tab. On native, the email shows as plain text.
 */
export const EmailBody = ({
  html,
  title = "Email content",
  blockContent = false,
  ...props
}: EmailBodyProps) => {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(0);
  // Re-themes a plain email when the theme changes.
  const theme = useThemeName();
  const plain = !hasOwnColors(html);

  useEffect(() => {
    const frame = ref.current;
    if (!frame) {
      return;
    }
    let observer: ResizeObserver | undefined;
    const handleLoad = () => {
      const body = frame.contentDocument?.body;
      if (!body) {
        return;
      }
      for (const link of body.querySelectorAll("a")) {
        if (blockContent) {
          const href = link.getAttribute("href");
          if (href) {
            link.title = href;
          }
          link.removeAttribute("href");
        } else {
          link.target = "_blank";
          link.rel = "noopener noreferrer";
        }
      }
      observer?.disconnect();
      observer = new ResizeObserver(() =>
        setHeight(Math.ceil(body.getBoundingClientRect().height))
      );
      observer.observe(body);
    };

    frame.addEventListener("load", handleLoad);
    // DOMPurify returns its input unchanged without a DOM, so this only runs
    // in the browser.
    frame.srcdoc = `${SHEET}${getPolicy(blockContent)}${blockContent ? BLOCKED_STYLE : ""}${plain ? getPalette(frame) : ""}</head><body>${forceLightScheme(
      DOMPurify.sanitize(html, {
        USE_PROFILES: { html: true },
        FORCE_BODY: true
      })
    )}</body></html>`;

    return () => {
      frame.removeEventListener("load", handleLoad);
      observer?.disconnect();
    };
  }, [html, plain, theme, blockContent]);

  if (!isWeb) {
    return (
      <View {...props}>
        <BodyText size="sm">{stripHtml(html)}</BodyText>
      </View>
    );
  }

  return (
    <View
      borderWidth={1}
      borderColor="hairline"
      borderRadius="lg"
      overflow="hidden"
      backgroundColor={plain ? "floating" : "white"}
      {...props}>
      <iframe
        ref={ref}
        title={title}
        sandbox={
          blockContent
            ? "allow-same-origin"
            : "allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        }
        style={{
          display: "block",
          width: "100%",
          height: height || 96,
          border: 0
        }}
      />
    </View>
  );
};

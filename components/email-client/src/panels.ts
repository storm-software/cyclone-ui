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

import { createContext, use } from "react";

/**
 * The resizable panels' widths in pixels: where each starts and the range it
 * resizes in. The minimums fit the sidebar, list, thread and agent panel side
 * by side at 1024px, the smallest width that shows them all.
 */
export const EMAIL_CLIENT_PANEL_WIDTHS = {
  sidebar: { initial: 256, min: 200, max: 400 },
  list: { initial: 380, min: 240, max: 640 },
  agent: { initial: 380, min: 280, max: 640 }
} as const;

export type EmailClientPanel = keyof typeof EMAIL_CLIENT_PANEL_WIDTHS;

/** The open email's narrowest width, beside the list. */
export const EMAIL_CLIENT_THREAD_MIN_WIDTH = 300;

/** The column beside the sidebar keeps room for the list and the thread. */
export const EMAIL_CLIENT_MAIN_MIN_WIDTH =
  EMAIL_CLIENT_PANEL_WIDTHS.list.min + EMAIL_CLIENT_THREAD_MIN_WIDTH;

interface EmailClientWidths {
  widths: Partial<Record<EmailClientPanel, number>>;
  setWidth: (panel: EmailClientPanel, width: number) => void;
}

/**
 * The resized panels' widths, kept by the client so a panel that closes (the
 * agent panel, or the list when settings open) comes back at its width.
 */
const NO_CLIENT: EmailClientWidths = { widths: {}, setWidth: () => {} };

export const EmailClientWidthsContext =
  createContext<EmailClientWidths>(NO_CLIENT);

/** Whether a pane is inside an `EmailClient`, not shown by itself. */
export const useInEmailClient = () =>
  use(EmailClientWidthsContext) !== NO_CLIENT;

/** A panel's current width, and the splitter that resizes it. */
export const useEmailClientPanelWidth = (
  panel: EmailClientPanel,
  initial: number = EMAIL_CLIENT_PANEL_WIDTHS[panel].initial
) => {
  const { widths, setWidth } = use(EmailClientWidthsContext);

  return [
    widths[panel] ?? initial,
    (width: number) => setWidth(panel, width)
  ] as const;
};

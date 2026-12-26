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

import { Button } from "@cyclone-ui/button";
import { ContextMenu } from "@cyclone-ui/context-menu";
import { CopyButton } from "@cyclone-ui/copy-button";
import type { DropdownButtonProps } from "@cyclone-ui/dropdown-button";
import { DropdownButton } from "@cyclone-ui/dropdown-button";
import {
  Claude,
  ClipboardCheck,
  ClipboardText,
  CursorAi,
  LanguageMarkdown,
  OpenAI
} from "@cyclone-ui/icons";
import { isWeb, View } from "@tamagui/core";
import type { JSX, ReactNode } from "react";
import { Linking } from "react-native";

export type CopyPageDropdownButtonProps = Omit<
  DropdownButtonProps,
  "items" | "value" | "onValueChange" | "children" | "renderButton"
> & {
  /**
   * The URL of the page's Markdown source: the main button copies it, "View
   * as Markdown" opens it, and the AI chats are asked to read it. On native it
   * must be absolute.
   */
  markdownUrl: string;
};

const ask = (url: string) =>
  encodeURIComponent(`Read ${url}, I want to ask questions about it.`);

const TARGETS: {
  value: string;
  label: string;
  description: string;
  icon: ReactNode;
  href: (url: string) => string;
}[] = [
  {
    value: "markdown",
    label: "View as Markdown",
    description: "Open this page in Markdown",
    icon: <LanguageMarkdown size="4xl" color="currentColor" />,
    href: url => url
  },
  {
    value: "claude",
    label: "Open in Claude",
    description: "Ask questions about this page",
    icon: <Claude size="4xl" color="currentColor" />,
    href: url => `https://claude.ai/new?q=${ask(url)}`
  },
  {
    value: "chatgpt",
    label: "Open in ChatGPT",
    description: "Ask questions about this page",
    icon: <OpenAI size="4xl" color="currentColor" />,
    href: url => `https://chatgpt.com/?hints=search&q=${ask(url)}`
  },
  {
    value: "t3",
    label: "Open in T3 Chat",
    description: "Ask questions about this page",
    // No logo icon: the wordmark's letters.
    icon: "T3",
    href: url => `https://t3.chat/new?q=${ask(url)}`
  },
  {
    value: "cursor",
    label: "Open in Cursor",
    description: "Ask questions about this page",
    icon: <CursorAi size="4xl" color="currentColor" />,
    href: url => `https://cursor.com/link/prompt?text=${ask(url)}`
  }
];

/**
 * A docs "Copy page" `DropdownButton`: the main button copies the page's
 * Markdown source, and its menu opens that Markdown or asks an AI chat about
 * the page.
 */
export const CopyPageDropdownButton = ({
  markdownUrl,
  menuLabel = "More page options",
  onPress,
  ...props
}: CopyPageDropdownButtonProps): JSX.Element => {
  return (
    <DropdownButton
      {...props}
      menuLabel={menuLabel}
      renderButton={buttonProps => (
        <CopyButton
          {...buttonProps}
          circular={false}
          aria-label="Copy page"
          onPress={onPress}
          value={() =>
            fetch(markdownUrl).then(async response => {
              if (!response.ok)
                throw new Error(`${response.status} ${markdownUrl}`);
              return response.text();
            })
          }>
          {copied => (
            <>
              <Button.Icon>
                {copied ? (
                  <ClipboardCheck animated={true} />
                ) : (
                  <ClipboardText animated={true} />
                )}
              </Button.Icon>
              {/* An invisible "Copy page" shares the label's grid cell, so the
              button keeps its width while it shows "Copied". The label's key
              and class replay CopyButton's label fade, which only finds direct
              `Button.Text` children. */}
              <View display="grid">
                {/* Native has no grid, where this would take a second line. */}
                {isWeb && (
                  <Button.Text
                    gridColumn="1"
                    gridRow="1"
                    opacity={0}
                    aria-hidden={true}>
                    Copy page
                  </Button.Text>
                )}
                <Button.Text
                  key={String(copied)}
                  gridColumn="1"
                  gridRow="1"
                  textAlign="center"
                  className="cyclone-copy-label">
                  {copied ? "Copied" : "Copy page"}
                </Button.Text>
              </View>
            </>
          )}
        </CopyButton>
      )}
      onValueChange={value => {
        const target = TARGETS.find(item => item.value === value);
        if (target && isWeb) {
          // The chats fetch the page themselves, so it must be absolute.
          window.open(
            target.href(new URL(markdownUrl, window.location.href).href),
            "_blank",
            "noopener,noreferrer"
          );
        } else if (target) {
          // An app has no page to resolve a relative `markdownUrl` against.
          void Linking.openURL(target.href(markdownUrl)).catch(() => {});
        }
      }}
      items={TARGETS.map(target => (
        <ContextMenu.Item
          key={target.value}
          value={target.value}
          aria-label={target.label}>
          <ContextMenu.Item.Icon
            marginRight="3xl"
            // Fixed: the "T3" letters are wider than the logos.
            width="1.75em"
            display="flex"
            alignItems="center"
            justifyContent="center"
            fontWeight="semibold"
            letterSpacing={-1}>
            {target.icon}
          </ContextMenu.Item.Icon>
          <View flex={1} minWidth={0} paddingVertical="sm">
            <ContextMenu.Item.Text
              color="primary"
              fontWeight="medium"
              paddingVertical={0}>
              {target.label}
            </ContextMenu.Item.Text>
            <ContextMenu.Item.Text
              fontSize="0.875em"
              paddingVertical={0}
              color="subtle">
              {target.description}
            </ContextMenu.Item.Text>
          </View>
        </ContextMenu.Item>
      ))}
    />
  );
};

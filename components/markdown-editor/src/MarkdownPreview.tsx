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

/* eslint-disable react/no-array-index-key --
 * Markdown tokens have no ids: a token's position in the source is its identity.
 */

import { BodyText } from "@cyclone-ui/body-text";
import { Checkbox } from "@cyclone-ui/checkbox";
import { CodeBlock, CodeElement } from "@cyclone-ui/code-block";
import { Divider } from "@cyclone-ui/divider";
import { HeadingText } from "@cyclone-ui/heading-text";
import { InlineCodeText } from "@cyclone-ui/inline-code-text";
import { Link } from "@cyclone-ui/link";
import { Table } from "@cyclone-ui/table";
import type { GetProps, ViewProps } from "@tamagui/core";
import { isWeb, styled, Text, View } from "@tamagui/core";
import type { Token, Tokens } from "marked";
import { lexer } from "marked";
import type { ReactNode } from "react";
import { useMemo } from "react";
import { getSafeMarkdownUrl } from "./utils";

// The heading sizes, kept small enough for a pane: `#` is a section title.
const HEADING_LEVELS = { 1: "md", 2: "sm" } as const;

// Body text with room between wrapped lines, as tall as a line with inline
// code so that lines are evenly spaced. After `size`, whose variant
// writes its own leading and a bold weight.
const Prose = styled(BodyText, {
  size: "sm",
  fontWeight: "normal",
  lineHeight: "26px"
});

// Bold, italic and struck-through runs keep their paragraph's font; a bare
// `Text` would reset it to the default size.
// Native text has no `inherit` (it crashes there); nested text does it anyway.
const Inline = styled(
  Text,
  isWeb ? { fontSize: "inherit", lineHeight: "inherit" } : {}
);

// Raw HTML is never rendered; its tags are dropped and its text kept.
const stripTags = (html: string) => html.replaceAll(/<[^>]*>/g, "");

const renderInline = (tokens: Token[] = []): ReactNode[] =>
  tokens.map((token, index) => {
    switch (token.type) {
      case "strong":
        return (
          <Inline
            key={index}
            render="strong"
            fontWeight="bold"
            color="emphasis">
            {renderInline(token.tokens)}
          </Inline>
        );
      case "em":
        return (
          <Inline key={index} render="em" fontStyle="italic">
            {renderInline(token.tokens)}
          </Inline>
        );
      case "del":
        return (
          <Inline key={index} render="del" textDecorationLine="line-through">
            {renderInline(token.tokens)}
          </Inline>
        );
      case "codespan":
        return (
          // Taller than its box, whose padding doesn't grow the line, so that
          // code on neighbouring lines doesn't overlap.
          <InlineCodeText key={index} lineHeight={1.6}>
            {token.text}
          </InlineCodeText>
        );
      case "br":
        return (
          <Inline key={index} whiteSpace="pre-line">
            {"\n"}
          </Inline>
        );
      case "link": {
        const href = getSafeMarkdownUrl(token.href);

        return href ? (
          <Link
            key={index}
            href={href}
            target="_blank"
            rel="noreferrer"
            size="sm"
            // After `size`, which sets a bold weight.
            fontWeight="normal"
            whiteSpace="normal">
            {renderInline(token.tokens)}
          </Link>
        ) : (
          renderInline(token.tokens)
        );
      }
      case "image": {
        const src = getSafeMarkdownUrl(token.href, true);

        return src ? (
          <View
            key={index}
            render="img"
            {...({ src, alt: token.text } as object)}
            maxWidth="100%"
            borderRadius="md"
          />
        ) : (
          token.text
        );
      }
      case "html":
        return stripTags(token.text);
      case "text":
        return "tokens" in token && token.tokens
          ? renderInline(token.tokens)
          : token.text;
      default:
        return "text" in token ? (token.text as string) : null;
    }
  });

const renderBlocks = (
  tokens: Token[] = [],
  color?: MarkdownPreviewProps["color"]
): ReactNode[] =>
  tokens.map((token, index) => {
    switch (token.type) {
      case "heading":
        return (
          <HeadingText
            key={index}
            level={
              HEADING_LEVELS[token.depth as keyof typeof HEADING_LEVELS] ?? "xs"
            }
            render={`h${token.depth}`}>
            {renderInline(token.tokens)}
          </HeadingText>
        );
      case "paragraph":
      case "text":
        return (
          <Prose key={index} color={color}>
            {renderInline(
              ("tokens" in token ? token.tokens : undefined) ?? [token]
            )}
          </Prose>
        );
      case "blockquote":
        return (
          <View
            key={index}
            render="blockquote"
            gap="2xl"
            margin={0}
            paddingVertical="2xl"
            paddingHorizontal="4xl"
            borderLeftWidth={2}
            borderColor="hairline"
            borderRadius="sm"
            backgroundColor="sunken">
            {renderBlocks(token.tokens, color)}
          </View>
        );
      case "list":
        return (
          <View
            key={index}
            render={token.ordered ? "ol" : "ul"}
            // A list element lays out in a row by default.
            flexDirection="column"
            gap="xl"
            margin={0}
            padding={0}>
            {(token as Tokens.List).items.map((item, itemIndex) => (
              <View
                key={itemIndex}
                render="li"
                flexDirection="row"
                alignItems="flex-start"
                gap="2xl">
                {item.task ? (
                  <Checkbox
                    size="sm"
                    checked={item.checked ?? false}
                    readOnly={true}
                    aria-label={item.checked ? "Done" : "To do"}
                  />
                ) : (
                  <Prose
                    aria-hidden={true}
                    color="subtle"
                    minWidth={token.ordered ? 20 : undefined}>
                    {token.ordered
                      ? `${Number(token.start || 1) + itemIndex}.`
                      : "•"}
                  </Prose>
                )}
                <View flex={1} minWidth={0} gap="xl">
                  {renderBlocks(item.tokens, color)}
                </View>
              </View>
            ))}
          </View>
        );
      case "code":
        return (
          <CodeBlock key={index} title={token.lang || undefined} margin={0}>
            <CodeBlock.Pre color="emphasis">
              <CodeElement>{token.text}</CodeElement>
            </CodeBlock.Pre>
          </CodeBlock>
        );
      case "table":
        return (
          <Table
            key={index}
            sizing="content"
            uppercase={false}
            alignCells={{ x: "start", y: "start" }}>
            <Table.Header>
              <Table.Row header={true}>
                {(token as Tokens.Table).header.map((cell, cellIndex) => (
                  <Table.HeaderCell
                    key={cellIndex}
                    textAlign={cell.align ?? undefined}>
                    <Table.HeaderText>
                      {renderInline(cell.tokens)}
                    </Table.HeaderText>
                  </Table.HeaderCell>
                ))}
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {(token as Tokens.Table).rows.map((row, rowIndex) => (
                <Table.Row key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <Table.Cell
                      key={cellIndex}
                      textAlign={cell.align ?? undefined}>
                      <BodyText render="span" size="xs" color={color}>
                        {renderInline(cell.tokens)}
                      </BodyText>
                    </Table.Cell>
                  ))}
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        );
      case "hr":
        return <Divider key={index} size="sm" />;
      case "html":
        return token.block ? (
          <Prose key={index} color={color}>
            {stripTags(token.text)}
          </Prose>
        ) : null;
      default:
        // `space` and link definitions draw nothing.
        return null;
    }
  });

export interface MarkdownPreviewProps extends Omit<
  ViewProps,
  "children" | "color"
> {
  /** The Markdown to render, with GitHub's tables, task lists and ~~strikethrough~~. */
  source: string;
  /** The text's color, such as `emphasis` for an agent's reply. @defaultValue "ink" */
  color?: GetProps<typeof BodyText>["color"];
}

/**
 * Renders Markdown with Cyclone UI's text, list, code block and table
 * components. Raw HTML is shown as its text, and links or images that would
 * run script (such as `javascript:` URLs) are dropped.
 */
export const MarkdownPreview = ({
  source,
  color,
  ...props
}: MarkdownPreviewProps) => {
  const blocks = useMemo(
    () => renderBlocks(lexer(source), color),
    [source, color]
  );

  return (
    <View gap="3xl" {...props}>
      {blocks}
    </View>
  );
};

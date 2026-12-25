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
import { useTheme, View } from "@tamagui/core";
import { useState } from "react";
import { TextInput } from "react-native";
import type { RichTextEditorProps } from "./RichTextEditor";
import { getReadingMinutes, htmlToText, textToHtml } from "./utils";

export type { RichTextEditorProps };

const plural = (count: number, noun: string) =>
  `${count} ${count === 1 ? noun : `${noun}s`}`;

/**
 * The document as plain text: Tiptap edits a browser document. It takes and
 * reports the same HTML as on the web, with a paragraph per line. Formatting
 * in `value` is kept until the text is edited, which drops it.
 */
export const RichTextEditor = ({
  value,
  defaultValue = "",
  onValueChange,
  label = "Document body",
  placeholder = "Start writing…",
  readOnly = false,
  status,
  toolbarActions,
  header,
  fullScreen = false,
  ...props
}: RichTextEditorProps) => {
  const theme = useTheme();
  const [doc, setDoc] = useState(() => {
    const html = value ?? defaultValue;

    return { html, text: htmlToText(html) };
  });
  // Replaces the text only for a `value` that isn't the last edit echoed back,
  // which would lose what HTML can't hold, such as a trailing space.
  if (value !== undefined && value !== doc.html) {
    setDoc({ html: value, text: htmlToText(value) });
  }
  const words = doc.text.split(/\s+/).filter(Boolean).length;
  const actions = readOnly ? null : toolbarActions;

  return (
    <View
      minHeight={320}
      overflow="hidden"
      borderWidth={fullScreen ? 0 : 1}
      borderColor="hairline"
      borderRadius={fullScreen ? 0 : "container"}
      backgroundColor="surface"
      {...props}>
      {actions || status ? (
        <View
          flexDirection="row"
          flexWrap="wrap"
          alignItems="center"
          gap="xl"
          paddingHorizontal="3xl"
          paddingVertical="lg"
          borderBottomWidth={1}
          borderBottomColor="hairline">
          {actions}
          {status ? (
            <View marginLeft="auto" aria-live="polite">
              <BodyText size="xs" color="subtle">
                {status}
              </BodyText>
            </View>
          ) : null}
        </View>
      ) : null}
      <View
        flexGrow={1}
        gap="4xl"
        paddingHorizontal="5xl"
        paddingVertical="4xl">
        {header}
        <TextInput
          accessibilityLabel={label}
          multiline={true}
          editable={!readOnly}
          placeholder={placeholder}
          placeholderTextColor={theme.subtle?.get()}
          value={doc.text}
          onChangeText={text => {
            const html = textToHtml(text);
            setDoc({ html, text });
            onValueChange?.(html);
          }}
          style={{
            flexGrow: 1,
            padding: 0,
            fontSize: 16,
            lineHeight: 24,
            color: theme.ink?.get(),
            // Android centers the text of a tall input.
            textAlignVertical: "top"
          }}
        />
      </View>
      <View
        flexDirection="row"
        flexWrap="wrap"
        gap="3xl"
        paddingHorizontal="5xl"
        paddingVertical="2xl"
        borderTopWidth={1}
        borderTopColor="hairline">
        {[
          plural(words, "word"),
          plural(doc.text.length, "character"),
          `${getReadingMinutes(words)} min read`
        ].map(text => (
          <BodyText key={text} size="xxs" fontWeight="normal" color="subtle">
            {text}
          </BodyText>
        ))}
      </View>
    </View>
  );
};

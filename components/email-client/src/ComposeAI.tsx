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

import { Alert } from "@cyclone-ui/alert";
import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { AiGenerate2, AiGenerate2Alt } from "@cyclone-ui/icons";
import { Popover } from "@cyclone-ui/popover";
import type { PromptInputMessage } from "@cyclone-ui/prompt-input";
import { PromptInput } from "@cyclone-ui/prompt-input";
import { Skeleton } from "@cyclone-ui/skeleton";
import { Text, View } from "@tamagui/core";
import { useState } from "react";
import type { EmailClientAIContext, EmailClientAIRequest } from "./types";
import { toMessageHtml } from "./utils";

export interface EmailClientComposeAIProps {
  /** The form's current state, read when the popover asks AI. */
  getContext: () => EmailClientAIContext;
  /** Short replies to offer, such as "Thanks"; fetched on first open. */
  onSuggest?: (context: EmailClientAIContext) => string[] | Promise<string[]>;
  /** Writes the message (text or HTML) for a suggestion or instructions. */
  onGenerate: (request: EmailClientAIRequest) => string | Promise<string>;
  /** Called with the generated message as sanitized HTML. */
  onGenerated: (html: string) => void;
}

const errorMessage = (caught: unknown) =>
  caught instanceof Error ? caught.message : "Failed to write the message.";

/**
 * A "Write with AI" toolbar button. Its popover offers AI-suggested short
 * replies and a prompt for custom instructions; either one asks AI to write
 * the message from it and the email's details.
 */
export const ComposeAI = ({
  getContext,
  onSuggest,
  onGenerate,
  onGenerated
}: EmailClientComposeAIProps) => {
  const [open, setOpen] = useState(false);
  // null until the first open asks for them.
  const [suggestions, setSuggestions] = useState<string[] | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openChange = (next: boolean) => {
    setOpen(next);
    if (next && onSuggest && suggestions === null) {
      void Promise.resolve()
        .then(() => onSuggest(getContext()))
        .then(setSuggestions, () => setSuggestions([]));
    }
  };

  // Rejects on failure, so PromptInput keeps the instructions to retry.
  const generate = async (prompt: string) => {
    setGenerating(true);
    setError(null);
    try {
      const text = await onGenerate({ ...getContext(), prompt });
      onGenerated(toMessageHtml(text));
      setOpen(false);
    } catch (caught) {
      setError(errorMessage(caught));
      throw caught;
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Popover
      size="sm"
      placement="bottom-end"
      open={open}
      onOpenChange={openChange}>
      <Popover.Trigger asChild={true}>
        <Button
          aria-label="Write with AI"
          theme="discovery"
          variant="ghost"
          size="sm"
          tight={true}
          aspectRatio={1}
          flexGrow={0}>
          <Button.Icon>
            <AiGenerate2 />
          </Button.Icon>
        </Button>
      </Popover.Trigger>
      <Popover.Content>
        {/* Width and gap on an inner View, as a max-sm sheet drops the
            content frame's. A submit in this portal would otherwise bubble
            (through React) to the compose form. */}
        <View
          width={360}
          maxWidth="90vw"
          gap="2xl"
          {...({
            onSubmit: (event: Event) => event.stopPropagation(),
            onReset: (event: Event) => event.stopPropagation()
          } as object)}>
          <View flexDirection="row" alignItems="center" gap="xl">
            <Text theme="discovery" display="flex" color="primary">
              <AiGenerate2Alt size={24} color="currentColor" animated={true} />
            </Text>
            <BodyText size="md" color="emphasis" fontWeight="medium">
              Write with AI
            </BodyText>
          </View>
          {onSuggest ? (
            <View
              role="group"
              aria-label="Suggestions"
              flexDirection="row"
              flexWrap="wrap"
              gap="lg">
              {suggestions === null
                ? [72, 96, 84].map(width => (
                    <Skeleton
                      key={width}
                      width={width}
                      height={28}
                      borderRadius="tag"
                    />
                  ))
                : suggestions.map(suggestion => (
                    <Button
                      key={suggestion}
                      variant="secondary"
                      size="xs"
                      flexGrow={0}
                      disabled={generating}
                      onPress={() => void generate(suggestion).catch(() => {})}>
                      <Button.Text>{suggestion}</Button.Text>
                    </Button>
                  ))}
            </View>
          ) : null}
          <PromptInput
            status={generating ? "submitted" : "ready"}
            onSubmit={async ({ text }: PromptInputMessage) => generate(text)}>
            <PromptInput.Textarea
              aria-label="Instructions"
              placeholder="Describe the message you want…"
            />
            <PromptInput.Footer justifyContent="flex-end">
              <PromptInput.Submit tooltip="Write" />
            </PromptInput.Footer>
          </PromptInput>
          {error ? (
            <Alert type="danger">
              <Alert.Icon />
              <Alert.Content>
                <Alert.Content.Body>{error}</Alert.Content.Body>
              </Alert.Content>
            </Alert>
          ) : null}
        </View>
      </Popover.Content>
    </Popover>
  );
};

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
import { ContextMenu } from "@cyclone-ui/context-menu";
import type { PromptInputTextareaProps } from "@cyclone-ui/prompt-input";
import { PromptInput, usePromptInput } from "@cyclone-ui/prompt-input";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { isWeb, useEvent, View } from "@tamagui/core";
import type { KeyboardEvent } from "react";
import { useEffect, useId, useRef, useState } from "react";
import { useAgentThreads } from "./parts";
import type {
  AgentThreadsCompletion,
  AgentThreadsCompletionRequest
} from "./types";
import type { CompletedWord } from "./utils";
import { getCompletedWord } from "./utils";

const DELAY = 100;
const MAX_OPTIONS = 50;

/**
 * The composer's text box, with a menu that completes commands and files: the
 * arrow keys move through it, Enter or Tab picks, and Escape closes it. On
 * native it is a list above the text box, to tap.
 */
export const CompletionTextarea = ({
  destination,
  onKeyDown,
  ...props
}: PromptInputTextareaProps & {
  /** Where the message goes. */
  destination: Pick<
    AgentThreadsCompletionRequest,
    "agent" | "projectId" | "thread"
  >;
}) => {
  const { onComplete } = useAgentThreads().props;
  const { text, setText, textareaRef } = usePromptInput();
  const id = useId();
  const [word, setWord] = useState<CompletedWord>();
  // Where the word starts that Escape closed the menu of.
  const [closed, setClosed] = useState<number>();
  const [found, setFound] = useState<{
    word: CompletedWord;
    options: AgentThreadsCompletion[];
  }>();
  const [active, setActive] = useState(0);
  const complete = useEvent(async (next: CompletedWord) => {
    const { trigger, query } = next;

    return (await onComplete?.({ ...destination, trigger, query })) ?? [];
  });

  const { trigger, query, start } = word ?? {};
  const { agent, projectId, thread } = destination;
  useEffect(() => {
    if (trigger === undefined || query === undefined || start === undefined) {
      return undefined;
    }
    const next = { trigger, query, start };
    let current = true;
    const timer = setTimeout(() => {
      // Completing is a convenience, so a failure only leaves the menu empty.
      void complete(next)
        .catch(() => [])
        .then(options => {
          if (current) {
            setFound({ word: next, options: options.slice(0, MAX_OPTIONS) });
            setActive(0);
          }
        });
    }, DELAY);

    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [trigger, query, start, agent, projectId, thread?.id, complete]);

  // Until the next ones arrive, the last options that still match stay.
  const options =
    word &&
    found &&
    found.word.trigger === trigger &&
    found.word.start === start
      ? found.word.query === query
        ? found.options
        : found.options.filter(({ value }) =>
            value.toLowerCase().includes(word.query.toLowerCase())
          )
      : [];
  const open = options.length > 0 && start !== closed;
  const activeOption = open ? options[active] : undefined;

  // A native text input only tells its selection as it changes.
  const selectionRef = useRef({ start: 0, end: 0 });
  const getSelection = () => {
    const box = textareaRef.current;

    return isWeb && box
      ? { start: box.selectionStart, end: box.selectionEnd }
      : selectionRef.current;
  };

  // Reads the word at the caret, after a key or a click moved it.
  const track = useEvent(() => {
    const box = textareaRef.current;
    if (!onComplete || !box) return;
    const selection = getSelection();
    const next =
      selection.start === selection.end
        ? getCompletedWord(isWeb ? box.value : text, selection.start)
        : undefined;
    setWord(next);
    if (next?.query !== query || next?.start !== start) setActive(0);
    if (next?.start !== closed) setClosed(undefined);
  });
  // A native selection can arrive before the text it belongs to.
  useEffect(() => {
    if (!isWeb) track();
  }, [text, track]);
  const pick = (option: AgentThreadsCompletion) => {
    const box = textareaRef.current;
    if (!box || !word) return;
    const before = `${text.slice(0, word.start)}${word.trigger}${option.value} `;
    // The rest of the word goes too, if the caret is inside it.
    const after = text.slice(getSelection().start).replace(/^\S*\s?/, "");
    setText(before + after);
    setWord(undefined);
    requestAnimationFrame(() => {
      box.focus();
      if (isWeb) {
        box.setSelectionRange(before.length, before.length);
      } else {
        (
          box as unknown as {
            setSelection: (start: number, end: number) => void;
          }
        ).setSelection(before.length, before.length);
      }
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const move = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (
      !activeOption ||
      event.nativeEvent.isComposing ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey
    ) {
      onKeyDown?.(event as never);

      return;
    }
    if (move) {
      setActive((active + move + options.length) % options.length);
    } else if (event.key === "Enter" || event.key === "Tab") {
      pick(activeOption);
    } else if (event.key === "Escape") {
      setClosed(start);
    } else {
      onKeyDown?.(event as never);

      return;
    }
    event.preventDefault();
  };

  useEffect(() => {
    if (open) {
      globalThis.document
        ?.getElementById(`${id}-${active}`)
        ?.scrollIntoView({ block: "nearest" });
    }
  }, [active, id, open]);

  if (!isWeb) {
    // A native popover is a modal, which would take the keyboard away.
    return (
      <>
        {open ? (
          <ScrollView
            size="lg"
            maxHeight={200}
            flexGrow={0}
            keyboardShouldPersistTaps="always"
            nestedScrollEnabled={true}
            aria-label={trigger === "@" ? "Files" : "Commands"}
            borderBottomWidth={1}
            borderBottomColor="hairline">
            {options.map(option => (
              <View
                key={option.value}
                role="button"
                gap="xs"
                paddingHorizontal="3xl"
                paddingVertical="xl"
                backgroundColor="transparent press:floating-active"
                onPress={() => pick(option)}>
                <BodyText size="sm" color="emphasis" numberOfLines={1}>
                  {`${trigger}${option.value}`}
                </BodyText>
                {option.description ? (
                  <BodyText size="xs" color="subtle" numberOfLines={1}>
                    {option.description}
                  </BodyText>
                ) : null}
              </View>
            ))}
          </ScrollView>
        ) : null}
        <PromptInput.Textarea
          {...props}
          {...({
            onKeyDown,
            onSelectionChange: ({
              nativeEvent
            }: {
              nativeEvent: { selection: { start: number; end: number } };
            }) => {
              selectionRef.current = nativeEvent.selection;
              track();
            }
          } as object)}
          onBlur={() => setWord(undefined)}
        />
      </>
    );
  }

  // Focus stays in the text box, so the menu never adapts to a sheet.
  return (
    <ContextMenu
      size="sm"
      placement="top-start"
      open={open}
      onOpenChange={(next: boolean) => {
        if (!next) setClosed(start);
      }}
      onValueChange={(value: string) => {
        const option = options.find(item => item.value === value);
        if (option) pick(option);
      }}
      shouldAdapt={false}>
      <ContextMenu.Anchor asChild={true}>
        <View width="100%">
          <PromptInput.Textarea
            {...props}
            {...({
              "aria-autocomplete": onComplete ? "list" : undefined,
              "aria-controls": open ? id : undefined,
              "aria-activedescendant": activeOption
                ? `${id}-${active}`
                : undefined,
              onKeyDown: handleKeyDown,
              onKeyUp: track,
              onClick: track
            } as object)}
            onBlur={() => setWord(undefined)}
          />
        </View>
      </ContextMenu.Anchor>
      <ContextMenu.Content disableFocusScope={true} maxWidth={520}>
        <ContextMenu.Content.ScrollView
          id={id}
          aria-label={trigger === "@" ? "Files" : "Commands"}
          {...({ role: "listbox" } as object)}>
          {options.map((option, index) => (
            <ContextMenu.Item
              key={option.value}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === active}
              tabIndex={-1}
              value={option.value}
              highlighted={index === active}
              // Keeps the focus in the text box.
              onMouseDown={event => event.preventDefault()}>
              <View flex={1} minWidth={0}>
                <ContextMenu.Item.Text numberOfLines={1}>
                  {`${trigger}${option.value}`}
                </ContextMenu.Item.Text>
                {option.description ? (
                  <BodyText size="xs" color="subtle" numberOfLines={1}>
                    {option.description}
                  </BodyText>
                ) : null}
              </View>
            </ContextMenu.Item>
          ))}
        </ContextMenu.Content.ScrollView>
      </ContextMenu.Content>
    </ContextMenu>
  );
};

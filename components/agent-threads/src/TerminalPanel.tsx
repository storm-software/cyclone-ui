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

import { Close, ConsoleLine } from "@cyclone-ui/icons";
import { InputValue } from "@cyclone-ui/input/InputValue";
import { useKeyboardOverlap } from "@cyclone-ui/prompt-input";
import { ScrollView, useNativeFollowEnd } from "@cyclone-ui/scroll-view";
import { Terminal } from "@cyclone-ui/terminal";
import type { TamaguiElement } from "@tamagui/core";
import { isWeb, View } from "@tamagui/core";
import type { KeyboardEvent } from "react";
import { useLayoutEffect, useRef, useState } from "react";
import {
  ActionButton,
  DeviceLabel,
  IconButton,
  PaneHeader,
  PANEL_SIZES,
  PaneTitle,
  ThemedIcon,
  useAgentThreads
} from "./parts";
import { Splitter } from "./Splitter";
import type { AgentThread } from "./types";
import { getDevice } from "./utils";

const NO_COMMANDS: NonNullable<AgentThread["terminal"]> = [];

/**
 * The thread's shell: each command with its output, and a line to type the
 * next one, or to answer the one that runs.
 */
export const TerminalPanel = ({
  thread,
  height,
  onHeightChange,
  onClose
}: {
  thread: AgentThread;
  height: number;
  onHeightChange: (height: number) => void;
  onClose: () => void;
}) => {
  const { props, run } = useAgentThreads();
  const { onTerminalInput } = props;
  const device = getDevice(props, thread);
  const commands = thread.terminal ?? NO_COMMANDS;
  const last = commands.at(-1);
  const running = last !== undefined && last.exitCode === undefined;
  const [text, setText] = useState("");
  // How far back the arrow keys are: 0 is the line being typed.
  const historyRef = useRef(0);
  const scrollRef = useRef<TamaguiElement>(null);

  // Keeps the latest output and the input line in view.
  useLayoutEffect(() => {
    const scroller = scrollRef.current as HTMLElement | null;
    if (isWeb && scroller) scroller.scrollTop = scroller.scrollHeight;
  }, [commands]);
  const followProps = useNativeFollowEnd(scrollRef);

  // Lifts the panel over the composer while the keyboard would cover its input.
  const rootRef = useRef<TamaguiElement>(null);
  const [focused, setFocused] = useState(false);
  const keyboardOverlap = useKeyboardOverlap(rootRef);

  const send = async () => {
    const line = text;
    historyRef.current = 0;
    setText("");
    // Puts the line back, unless another was typed since.
    if (!(await run(() => onTerminalInput?.(thread, `${line}\n`)))) {
      setText(current => current || line);
    }
  };
  const interrupt = () => onTerminalInput?.(thread, "\x03");

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    const input = event.currentTarget;
    if (event.key === "Enter") {
      event.preventDefault();
      void send();
    } else if (
      event.key === "c" &&
      event.ctrlKey &&
      // Ctrl+C copies a selection.
      input.selectionStart === input.selectionEnd
    ) {
      event.preventDefault();
      setText("");
      void run(interrupt);
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      historyRef.current = Math.min(
        Math.max(historyRef.current + (event.key === "ArrowUp" ? 1 : -1), 0),
        commands.length
      );
      setText(
        historyRef.current === 0
          ? ""
          : (commands.at(-historyRef.current)?.command ?? "")
      );
    }
  };

  return (
    <View
      ref={rootRef}
      role="region"
      aria-label="Terminal"
      // Positions its splitter.
      position="relative"
      height={height}
      // Gives way to the messages, down to its least height.
      {...(isWeb
        ? { minHeight: PANEL_SIZES.terminal.min, flexShrink: 1 }
        : { maxHeight: "50%", flexShrink: 0 })}
      borderTopWidth={1}
      borderTopColor="hairline"
      // Not a transform: gaining one moves the input to another native parent,
      // so it loses the focus.
      {...(focused && keyboardOverlap > 0
        ? { top: -keyboardOverlap, backgroundColor: "canvas" }
        : {})}>
      <Splitter
        panel="terminal"
        label="Resize terminal"
        size={height}
        onSizeChange={onHeightChange}
      />
      <PaneHeader minHeight={44}>
        <PaneTitle>Terminal</PaneTitle>
        {device ? <DeviceLabel device={device} /> : null}
        {running ? (
          <ActionButton onAction={interrupt}>Stop command</ActionButton>
        ) : null}
        <IconButton label="Close terminal" onPress={onClose}>
          <Close />
        </IconButton>
      </PaneHeader>
      <ScrollView
        size="lg"
        ref={scrollRef as never}
        {...followProps}
        flex={1}
        minHeight={0}
        role="log"
        aria-label="Terminal output"
        tabIndex={0}>
        <View padding="3xl" gap="xl">
          {commands.map(command => (
            <Terminal
              key={command.id}
              defaultOpen={true}
              command={command.command}
              output={command.output}
              exitCode={command.exitCode}
              isStreaming={command.exitCode === undefined}
            />
          ))}
        </View>
      </ScrollView>
      <View
        flexDirection="row"
        alignItems="center"
        flexShrink={0}
        height={52}
        paddingLeft="3xl"
        borderTopWidth={1}
        borderTopColor="hairline focus-within:primary">
        <ThemedIcon size={20}>
          <ConsoleLine animated={false} />
        </ThemedIcon>
        <InputValue
          aria-label={running ? `Input for ${last.command}` : "Command"}
          placeholder={running ? "Type to answer the command" : "Run a command"}
          placeholderTextColor="primary-disabled"
          fontFamily="code"
          autoCapitalize="none"
          spellCheck={false}
          value={text}
          onChange={(event: CustomEvent<string>) => setText(event.detail)}
          {...(isWeb
            ? ({ autoCorrect: "off", onKeyDown: handleKeyDown } as object)
            : {
                onSubmitEditing: () => void send(),
                submitBehavior: "submit",
                onFocus: () => setFocused(true),
                onBlur: () => setFocused(false)
              })}
        />
      </View>
    </View>
  );
};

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
import { Button } from "@cyclone-ui/button";
import { CodeBlock, Pre } from "@cyclone-ui/code-block";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import { HeadingSmallText } from "@cyclone-ui/heading-text";
import { Input } from "@cyclone-ui/input";
import { MarkdownPreview } from "@cyclone-ui/markdown-editor/MarkdownPreview";
import { Modal } from "@cyclone-ui/modal";
import { CodeTag } from "@cyclone-ui/openapi-docs/MethodLabel";
import { TextArea } from "@cyclone-ui/text-area";
import { View } from "@tamagui/core";
import { XStack, YStack } from "@tamagui/stacks";
import type { ReactNode } from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";

type Status = "idle" | "connecting" | "open" | "closed";

interface LogEntry {
  id: number;
  kind: "sent" | "received" | "info" | "error";
  text: string;
  time: string;
}

const LOG_THEMES = {
  sent: "info",
  received: "success",
  info: "base",
  error: "danger"
} as const;

const formatData = (text: string) => {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
};

const GroupTitle = ({ children }: { children: ReactNode }) => (
  <HeadingSmallText marginVertical={0} fontSize="md" lineHeight="xs">
    {children}
  </HeadingSmallText>
);

export interface AsyncAPIPlaygroundProps {
  /** The server's protocol: `ws`/`wss` use `WebSocket`, `http`/`https`/`sse` use `EventSource`. */
  protocol: string;
  /** The initial channel URL. */
  url: string;
  /** The operation's title, shown as the dialog title. */
  title: string;
  /** Markdown shown under the title. */
  description?: string;
  /** The initial message to send, over WebSocket. */
  message?: string;
}

/**
 * A "Try it" button that opens a dialog to connect to the channel with
 * `WebSocket` or `EventSource`, send messages (WebSocket only) and watch
 * what arrives.
 */
export const AsyncAPIPlayground = ({
  protocol,
  url,
  title,
  description,
  message = ""
}: AsyncAPIPlaygroundProps) => {
  const webSocket = /^wss?$/i.test(protocol);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [log, setLog] = useState<LogEntry[]>([]);
  const connection = useRef<WebSocket | EventSource | null>(null);
  const nextId = useRef(0);
  const id = useId();
  const connectForm = `asyncapi-connect-${id}`;
  const messageForm = `asyncapi-message-${id}`;
  const connectValues = useMemo(() => ({ url }), [url]);
  const messageValues = useMemo(() => ({ message }), [message]);

  const append = (kind: LogEntry["kind"], text: string) =>
    setLog(current => [
      ...current,
      {
        id: nextId.current++,
        kind,
        text,
        time: new Date().toLocaleTimeString()
      }
    ]);

  const disconnect = () => {
    if (connection.current) {
      connection.current.close();
      connection.current = null;
      setStatus("closed");
      append("info", "Disconnected");
    }
  };

  const connect = (target: string) => {
    disconnect();
    setStatus("connecting");
    append("info", `Connecting to ${target}`);
    try {
      const socket = webSocket
        ? new WebSocket(target)
        : new EventSource(target);
      connection.current = socket;
      // the union's overloads don't merge; listen through EventTarget
      const events: EventTarget = socket;
      events.addEventListener("open", () => {
        setStatus("open");
        append("info", "Connected");
      });
      events.addEventListener("message", event =>
        append("received", formatData(String((event as MessageEvent).data)))
      );
      events.addEventListener("error", () =>
        append(
          "error",
          "The connection failed. The server may be unreachable or may need credentials."
        )
      );
      if (socket instanceof EventSource) {
        // ponytail: EventSource has no close event; an error with CLOSED readyState is the end
        socket.addEventListener("error", () => {
          if (socket.readyState === EventSource.CLOSED) {
            setStatus("closed");
          }
        });
      } else {
        socket.addEventListener("close", event => {
          if (connection.current === socket) {
            connection.current = null;
            setStatus("closed");
            append("info", `Closed (${event.code})`);
          }
        });
      }
    } catch (error) {
      setStatus("closed");
      append("error", error instanceof Error ? error.message : String(error));
    }
  };

  const send = (text: string) => {
    if (connection.current instanceof WebSocket && status === "open") {
      connection.current.send(text);
      append("sent", formatData(text));
    }
  };

  // `Form` keeps its mount-time `onSubmit`, so it calls the latest handlers through a ref.
  const handlers = useRef({ connect, send });
  useEffect(() => {
    handlers.current = { connect, send };
  });
  useEffect(() => () => connection.current?.close(), []);

  const connected = status === "open" || status === "connecting";

  return (
    <Modal
      open={open}
      onOpenChange={next => {
        setOpen(next);
        if (!next) {
          disconnect();
        }
      }}>
      <Modal.Trigger asChild={true}>
        <Button variant="secondary" size="sm" flexGrow={0}>
          <Button.Text>Try it</Button.Text>
        </Button>
      </Modal.Trigger>
      <Modal.Frame maxWidth={1080}>
        <Modal.Content>
          <Modal.Header closable={true}>
            <Modal.Title>{title}</Modal.Title>
            {description ? (
              // a div: the Markdown renders blocks, which a <p> can't hold
              <Modal.Description render="div">
                <MarkdownPreview source={description} gap="xl" />
              </Modal.Description>
            ) : null}
          </Modal.Header>
          <XStack
            flexDirection="row max-md:column"
            alignItems="flex-start max-md:stretch"
            gap="7xl max-md:6xl">
            <YStack
              flexGrow={1}
              flexShrink={1}
              flexBasis="0% max-md:auto"
              minWidth={0}
              gap="5xl">
              <Form
                name={connectForm}
                initialValues={connectValues}
                resetOnSubmit={false}
                onSubmit={({ get, atoms }) =>
                  handlers.current.connect(
                    String((get(atoms.values) as { url?: unknown }).url ?? "")
                  )
                }>
                <YStack gap="xl">
                  <Field name="url" required={true}>
                    <Field.Label>URL</Field.Label>
                    <Input>
                      <Input.TextBox>
                        <Input.TextBox.Value />
                      </Input.TextBox>
                    </Input>
                  </Field>
                  <XStack gap="lg">
                    {connected ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        flexGrow={0}
                        onPress={disconnect}>
                        <Button.Text>Disconnect</Button.Text>
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        flexGrow={0}
                        type="submit"
                        {...({ form: connectForm } as object)}>
                        <Button.Text>Connect</Button.Text>
                      </Button>
                    )}
                  </XStack>
                </YStack>
              </Form>
              {webSocket ? (
                <Form
                  name={messageForm}
                  initialValues={messageValues}
                  resetOnSubmit={false}
                  onSubmit={({ get, atoms }) =>
                    handlers.current.send(
                      String(
                        (get(atoms.values) as { message?: unknown }).message ??
                          ""
                      )
                    )
                  }>
                  <YStack gap="xl">
                    <Field name="message">
                      <Field.Label>Message</Field.Label>
                      <TextArea rows={8} fontFamily="code" fontSize="sm" />
                    </Field>
                  </YStack>
                </Form>
              ) : null}
            </YStack>
            <YStack
              flexGrow={1}
              flexShrink={1}
              flexBasis="0% max-md:auto"
              minWidth={0}
              gap="3xl"
              role="log"
              aria-label="Events"
              aria-live="polite">
              <XStack alignItems="center" flexWrap="wrap" gap="3xl">
                <GroupTitle>Events</GroupTitle>
                <CodeTag
                  theme={
                    status === "open"
                      ? "success"
                      : status === "connecting"
                        ? "warning"
                        : "base"
                  }>
                  {status === "open"
                    ? "Connected"
                    : status === "connecting"
                      ? "Connecting"
                      : "Disconnected"}
                </CodeTag>
                {log.length > 0 ? (
                  <Button
                    variant="quaternary"
                    size="sm"
                    flexGrow={0}
                    marginLeft="auto"
                    onPress={() => setLog([])}>
                    <Button.Text>Clear</Button.Text>
                  </Button>
                ) : null}
              </XStack>
              {log.length === 0 ? (
                <View
                  padding="5xl"
                  borderWidth={1}
                  borderStyle="dashed"
                  borderColor="hairline"
                  borderRadius="container"
                  alignItems="center">
                  <BodyText
                    color="subtle"
                    paddingVertical={0}
                    textAlign="center">
                    Connect to see the channel's events here.
                  </BodyText>
                </View>
              ) : (
                log.map(entry => (
                  <YStack key={entry.id} gap="md">
                    <XStack alignItems="center" gap="xl">
                      <CodeTag theme={LOG_THEMES[entry.kind]}>
                        {entry.kind.toUpperCase()}
                      </CodeTag>
                      <BodyText size="sm" color="subtle" paddingVertical={0}>
                        {entry.time}
                      </BodyText>
                    </XStack>
                    {entry.kind === "sent" || entry.kind === "received" ? (
                      <CodeBlock allowCopy={true} margin={0}>
                        <Pre>
                          <code>{entry.text}</code>
                        </Pre>
                      </CodeBlock>
                    ) : (
                      <BodyText
                        color={entry.kind === "error" ? "primary" : "subtle"}
                        theme={entry.kind === "error" ? "danger" : undefined}
                        paddingVertical={0}>
                        {entry.text}
                      </BodyText>
                    )}
                  </YStack>
                ))
              )}
            </YStack>
          </XStack>
        </Modal.Content>
        <Modal.Footer>
          <Modal.Footer.Actions.Secondary>
            <Button
              variant="quaternary"
              size="sm"
              onPress={() => {
                disconnect();
                setOpen(false);
              }}>
              <Button.Text>Close</Button.Text>
            </Button>
          </Modal.Footer.Actions.Secondary>
          {/* Server-Sent Events only receive: nothing to send */}
          {webSocket ? (
            <Modal.Footer.Actions.Primary>
              <Button
                variant="primary"
                size="sm"
                type="submit"
                disabled={status !== "open"}
                {...({ form: messageForm } as object)}>
                <Button.Text>Send</Button.Text>
              </Button>
            </Modal.Footer.Actions.Primary>
          ) : null}
        </Modal.Footer>
      </Modal.Frame>
    </Modal>
  );
};

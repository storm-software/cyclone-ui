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

import { Avatar } from "@cyclone-ui/avatar";
import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { Chat } from "@cyclone-ui/chat";
import { CopyButton } from "@cyclone-ui/copy-button";
import { Empty } from "@cyclone-ui/empty";
import {
  AiGenerate2Alt,
  ConfirmCircle,
  Email,
  Magnify,
  ModelContextProtocol,
  Pencil,
  Search,
  Send,
  Trash,
  Undo2,
  Wrench
} from "@cyclone-ui/icons";
import { SpinCube } from "@cyclone-ui/icons/vectors/SpinCube";
import type { ChatStatus, PromptInputMessage } from "@cyclone-ui/prompt-input";
import { PromptInput } from "@cyclone-ui/prompt-input";
import { PromptMessage } from "@cyclone-ui/prompt-message";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { Suggestion } from "@cyclone-ui/suggestion";
import { Trace } from "@cyclone-ui/trace";
import type { ViewProps } from "@tamagui/core";
import { Text, View } from "@tamagui/core";
import { useId, useState } from "react";
import { EMAIL_CLIENT_PANEL_WIDTHS, useEmailClientPanelWidth } from "./panels";
import {
  EmailClientAvatar,
  EmailClientBar,
  EmailClientConfirm,
  EmailClientIconButton
} from "./parts";
import { EmailClientSplitter } from "./Splitter";
import { formatListDateTime } from "./utils";

/**
 * One part of an agent message. An AI SDK `UIMessage` part fits: text parts
 * have `text`, and tool parts have a `tool-<name>` type (or `dynamic-tool`
 * with `toolName`) and a `state`.
 */
export interface EmailClientAgentMessagePart {
  type: string;
  text?: string;
  toolName?: string;
  state?: string;
}

export interface EmailClientAgentMessage {
  id: string;
  role: "user" | "assistant" | "system";
  parts: EmailClientAgentMessagePart[];
  /** When it was sent (an ISO date), shown above the message. */
  createdAt?: string;
}

export interface EmailClientMcpTool {
  name: string;
  description: string;
}

/** The tools of Agentic Inbox's MCP server. */
export const EMAIL_CLIENT_MCP_TOOLS: EmailClientMcpTool[] = [
  { name: "list_mailboxes", description: "List all mailboxes" },
  { name: "list_emails", description: "List emails in a folder" },
  { name: "get_email", description: "Read a full email with body" },
  { name: "get_thread", description: "Load a conversation thread" },
  { name: "search_emails", description: "Search emails by query" },
  { name: "draft_reply", description: "Draft a reply to an email" },
  { name: "send_reply", description: "Send a reply" },
  { name: "send_email", description: "Send a new email" },
  { name: "mark_email_read", description: "Mark email as read/unread" },
  { name: "move_email", description: "Move email to a folder" }
];

const TOOLS: Record<string, { label: string; icon: typeof Email }> = {
  list_emails: { label: "Fetching emails", icon: Email },
  get_email: { label: "Reading email", icon: Magnify },
  get_thread: { label: "Loading thread", icon: Undo2 },
  search_emails: { label: "Searching", icon: Search },
  draft_email: { label: "Drafting email", icon: Send },
  draft_reply: { label: "Drafting reply", icon: Send },
  discard_draft: { label: "Discarding draft", icon: Trash },
  mark_email_read: { label: "Updating status", icon: ConfirmCircle },
  move_email: { label: "Moving email", icon: Email }
};

const DONE = new Set(["output-available", "output-error", "result"]);

const toolName = (part: EmailClientAgentMessagePart) =>
  part.type === "dynamic-tool"
    ? part.toolName
    : part.type.startsWith("tool-")
      ? part.type.slice(5)
      : undefined;

const SUGGESTIONS = [
  "Show me the latest inbox emails",
  "Any unread emails?",
  "Draft a response to the latest email"
];

const ANONYMOUS = <Avatar size="xs" aria-hidden={true} />;

const AgentAvatar = (
  <Avatar
    size="xs"
    aria-hidden={true}
    color="transparent"
    fallback={
      <Text display="flex" color="emphasis">
        <AiGenerate2Alt size={24} color="currentColor" variant="filled" />
      </Text>
    }
  />
);

export interface EmailClientAgentChatProps extends ViewProps {
  messages: EmailClientAgentMessage[];
  /** While `submitted` or `streaming`, a "Thinking..." line shows and sending is off. */
  status?: ChatStatus;
  onSend: (text: string) => void | Promise<void>;
  /** Stops the reply, from the submit button while it streams. */
  onStop?: () => void;
  /** Shows a Clear chat button, which asks to confirm. */
  onClear?: () => void;
  /**
   * Shows "Edit & send in composer" under replies that drafted a reply (a
   * `draft_reply` tool call).
   */
  onEditDraft?: (message: EmailClientAgentMessage) => void;
  /** Prompts offered before the first message. */
  suggestions?: string[];
  /**
   * The person chatting, such as `Ada Lovelace <ada@example.com>`: their
   * messages' avatar shows their initials and address on hover.
   */
  user?: string;
}

/**
 * The email agent's chat: a header with Clear chat, the messages (tool calls
 * as lines that tick once done, and a button to open a drafted reply in the
 * composer), suggested prompts before the first message and the prompt box.
 */
export const AgentChat = ({
  messages,
  status = "ready",
  onSend,
  onStop,
  onClear,
  onEditDraft,
  suggestions = SUGGESTIONS,
  user: mailbox,
  ...props
}: EmailClientAgentChatProps) => {
  const userAvatar = mailbox ? (
    <EmailClientAvatar mailbox={mailbox} size="xs" />
  ) : (
    ANONYMOUS
  );
  const [clearing, setClearing] = useState(false);
  const busy = status === "submitted" || status === "streaming";
  const last = messages.at(-1);

  return (
    <View flex={1} minHeight={0} flexDirection="column" {...props}>
      <EmailClientBar minHeight={52} gap="xl">
        <Text theme="discovery" display="flex" color="primary">
          <AiGenerate2Alt aria-hidden={true} size={26} color="currentColor" />
        </Text>
        <BodyText size="sm" color="emphasis" fontWeight="medium" flex={1}>
          Email Agent
        </BodyText>
        {onClear && messages.length > 0 ? (
          <EmailClientIconButton
            label="Clear chat"
            theme="danger"
            onPress={() => setClearing(true)}>
            <Trash animated={true} />
          </EmailClientIconButton>
        ) : null}
        {onClear ? (
          <EmailClientConfirm
            open={clearing}
            onOpenChange={setClearing}
            title="Clear Chat"
            description="Are you sure you want to clear your conversation with the email agent?"
            action="Clear"
            onConfirm={onClear}
          />
        ) : null}
      </EmailClientBar>
      <Chat backgroundColor="canvas">
        {messages.length === 0 ? (
          <Chat.EmptyState>
            <Empty.Header>
              <Empty.Media variant="icon" theme="discovery">
                <AiGenerate2Alt color="primary" animated={true} />
              </Empty.Media>
              <Empty.Description>
                I can read emails, search conversations, and draft replies.
              </Empty.Description>
            </Empty.Header>
            <Empty.Content alignItems="stretch" gap="lg">
              {suggestions.map(suggestion => (
                <Suggestion
                  key={suggestion}
                  suggestion={suggestion}
                  justifyContent="flex-start"
                  disabled={busy}
                  onClick={text => void onSend(text)}
                />
              ))}
            </Empty.Content>
          </Chat.EmptyState>
        ) : (
          <Chat.Content aria-busy={busy}>
            {messages.map(message => {
              const user = message.role === "user";
              const drafted = message.parts.some(
                part => toolName(part) === "draft_reply"
              );

              return (
                <Chat.Item key={message.id} scrollAnchor={user}>
                  <PromptMessage
                    from={user ? "user" : "assistant"}
                    avatar={user ? userAvatar : AgentAvatar}>
                    {message.createdAt ? (
                      <PromptMessage.Header>
                        <BodyText
                          render="time"
                          size="xs"
                          color="subtle"
                          numberOfLines={1}
                          {...({ dateTime: message.createdAt } as object)}>
                          {formatListDateTime(message.createdAt)}
                        </BodyText>
                      </PromptMessage.Header>
                    ) : null}
                    {/* Stretched, so a user bubble's 80% max width is of the
                        row, and aligned to the sender's side. */}
                    <View
                      flexDirection="column"
                      alignSelf="stretch"
                      alignItems={user ? "flex-end" : "flex-start"}
                      gap="4xl">
                      <View
                        flexDirection="column"
                        alignSelf="stretch"
                        alignItems={user ? "flex-end" : "stretch"}
                        gap="lg">
                        {message.parts.map((part, index) => {
                          const key = `${message.id}-${index}`;
                          const tool = toolName(part);
                          if (tool) {
                            const info = TOOLS[tool] ?? {
                              label: tool,
                              icon: Wrench
                            };
                            const done = DONE.has(part.state ?? "");

                            return (
                              <Trace.Line
                                key={key}
                                status={done ? undefined : "running"}>
                                <Trace.Icon>
                                  <info.icon animated={true} />
                                </Trace.Icon>
                                <Trace.Title>{info.label}</Trace.Title>
                                {done ? (
                                  <ConfirmCircle
                                    aria-label="Done"
                                    size={14}
                                    color="subtle"
                                    animated={true}
                                  />
                                ) : null}
                              </Trace.Line>
                            );
                          }

                          return part.type === "text" && part.text?.trim() ? (
                            <View
                              key={key}
                              marginTop={user ? 0 : "xl"}
                              alignSelf="stretch"
                              alignItems={user ? "flex-end" : "stretch"}>
                              <PromptMessage.Content>
                                {part.text}
                              </PromptMessage.Content>
                            </View>
                          ) : null;
                        })}
                      </View>
                      {!user && drafted && onEditDraft ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          flexGrow={0}
                          alignSelf="flex-start"
                          disabled={busy && message === last}
                          onPress={() => onEditDraft(message)}>
                          <Button.Icon>
                            <Pencil />
                          </Button.Icon>
                          <Button.Text>Edit & send in composer</Button.Text>
                        </Button>
                      ) : null}
                    </View>
                  </PromptMessage>
                </Chat.Item>
              );
            })}
            {status === "submitted" ? (
              <Chat.Item>
                <PromptMessage avatar={AgentAvatar}>
                  <Trace.Line status="running">
                    <Trace.Icon>
                      <SpinCube />
                    </Trace.Icon>
                    <Trace.Title>Thinking...</Trace.Title>
                  </Trace.Line>
                </PromptMessage>
              </Chat.Item>
            ) : null}
          </Chat.Content>
        )}
        <Chat.ScrollButton />
      </Chat>
      <View
        flexShrink={0}
        padding="2xl"
        borderTopWidth={1}
        borderTopColor="hairline">
        <PromptInput
          status={status}
          onStop={onStop}
          onSubmit={(message: PromptInputMessage) => onSend(message.text)}>
          <PromptInput.Textarea placeholder="Ask your email agent..." />
          <PromptInput.Footer>
            <View flex={1} />
            <PromptInput.Submit />
          </PromptInput.Footer>
        </PromptInput>
      </View>
    </View>
  );
};

export interface EmailClientMcpPanelProps extends ViewProps {
  /** The MCP server's URL. */
  url: string;
  /** @default EMAIL_CLIENT_MCP_TOOLS */
  tools?: EmailClientMcpTool[];
}

/** How to connect an AI assistant to the inbox's MCP server, and its tools. */
export const McpPanel = ({
  url,
  tools = EMAIL_CLIENT_MCP_TOOLS,
  ...props
}: EmailClientMcpPanelProps) => (
  <View flex={1} minHeight={0} backgroundColor="canvas" {...props}>
    <ScrollView size="lg" flex={1} minHeight={0}>
      <View padding="4xl" gap="7xl">
        <View gap="2xl">
          <View flexDirection="row" alignItems="center" gap="2xl">
            <View
              theme="discovery"
              width={40}
              height={40}
              alignItems="center"
              justifyContent="center"
              borderRadius="xl"
              backgroundColor="primary/10">
              <ModelContextProtocol
                aria-hidden={true}
                size={20}
                color="primary"
              />
            </View>
            <View>
              <BodyText
                render="h3"
                size="sm"
                color="emphasis"
                fontWeight="medium">
                Connect via MCP
              </BodyText>
              <BodyText size="xs" color="subtle">
                Model Context Protocol
              </BodyText>
            </View>
          </View>
          <BodyText size="xs" color="subtle">
            This email agent exposes an MCP server so AI coding assistants can
            manage your inbox directly — read emails, search, draft replies, and
            send messages using natural language.
          </BodyText>
        </View>
        <View gap="lg">
          <BodyText size="xs" color="ink" fontWeight="normal">
            Server URL
          </BodyText>
          <View
            flexDirection="row"
            alignItems="center"
            gap="xl"
            paddingLeft="2xl"
            paddingRight="lg"
            paddingVertical="lg"
            borderWidth={1}
            borderColor="hairline"
            borderRadius="lg"
            backgroundColor="sunken">
            <BodyText
              size="xs"
              fontFamily="code"
              fontWeight="normal"
              color="emphasis"
              flex={1}
              wordBreak="break-all">
              {url}
            </BodyText>
            <CopyButton value={url} aria-label="Copy server URL" />
          </View>
        </View>
        <View gap="xl">
          <BodyText
            render="h4"
            size="xs"
            color="subtle"
            fontWeight="medium"
            textTransform="uppercase"
            letterSpacing={1}>
            Available Tools
          </BodyText>
          <View
            role="list"
            borderWidth={1}
            borderColor="hairline"
            borderRadius="lg">
            {tools.map((tool, index) => (
              <View
                key={tool.name}
                role="listitem"
                flexDirection="row"
                alignItems="center"
                gap="xl"
                paddingHorizontal="2xl"
                paddingVertical="xl"
                borderTopWidth={index === 0 ? 0 : 1}
                borderTopColor="hairline">
                <View theme="discovery">
                  <Wrench
                    aria-hidden={true}
                    size={12}
                    color="primary"
                    variant="bold"
                  />
                </View>
                <BodyText
                  size="xs"
                  fontFamily="code"
                  color="emphasis"
                  fontWeight="medium"
                  flex={1}>
                  {tool.name}
                </BodyText>
                <BodyText size="xs" color="subtle" flexShrink={0}>
                  {tool.description}
                </BodyText>
              </View>
            ))}
          </View>
        </View>
      </View>
    </ScrollView>
  </View>
);

export interface EmailClientAgentProps extends EmailClientAgentChatProps {
  /** The MCP server's URL. Shows an MCP tab beside the agent's. */
  mcpUrl?: string;
  mcpTools?: EmailClientMcpTool[];
  /**
   * The panel's starting width in pixels. Drag its edge to resize it, from
   * 280 to 640 pixels.
   *
   * @defaultValue 380
   */
  width?: number;
}

/**
 * The agent panel beside the open view (hidden on small screens): the email
 * agent's chat and, with `mcpUrl`, an MCP tab on how to connect to it.
 */
export const Agent = ({
  mcpUrl,
  mcpTools,
  width: initialWidth,
  ...props
}: EmailClientAgentProps) => {
  const [width, setWidth] = useEmailClientPanelWidth("agent", initialWidth);
  const [tab, setTab] = useState<"agent" | "mcp">("agent");
  const [hovered, setHovered] = useState<"agent" | "mcp" | null>(null);
  const id = useId();
  const tabs = [
    { value: "agent", label: "Agent", icon: AiGenerate2Alt },
    { value: "mcp", label: "MCP", icon: ModelContextProtocol }
  ] as const;

  return (
    <View
      render="aside"
      aria-label="Email agent"
      display="flex max-lg:none"
      // Positions its splitter.
      position="relative"
      width={width}
      minWidth={EMAIL_CLIENT_PANEL_WIDTHS.agent.min}
      // Gives way to the main column, down to its minimum width.
      flexShrink={1}
      flexDirection="column"
      borderLeftWidth={1}
      borderLeftColor="hairline">
      <EmailClientSplitter
        panel="agent"
        edge="start"
        label="Resize agent panel"
        width={width}
        onWidthChange={setWidth}
      />
      {mcpUrl ? (
        <View
          role="tablist"
          aria-label="Agent panel"
          flexDirection="row"
          flexShrink={0}
          borderBottomWidth={1}
          borderBottomColor="hairline">
          {tabs.map(item => {
            const selected = tab === item.value;
            const Icon = item.icon;

            return (
              <Button
                key={item.value}
                id={`${id}-${item.value}-tab`}
                role="tab"
                aria-selected={selected}
                aria-controls={`${id}-${item.value}`}
                variant="ghost"
                size="md"
                borderRadius={0}
                borderBottomWidth={2}
                borderBottomColor={selected ? "primary" : "transparent"}
                // Hover by state, not Button.Text's `group-hover` clause: an
                // icon's SVG color drops state clauses, so it wouldn't follow.
                color={
                  selected
                    ? "emphasis"
                    : hovered === item.value
                      ? "primary"
                      : "ink-inactive"
                }
                onMouseEnter={() => setHovered(item.value)}
                onMouseLeave={() => setHovered(null)}
                onPress={() => setTab(item.value)}>
                <Button.Icon>
                  <Icon variant={selected ? "filled" : "regular"} />
                </Button.Icon>
                <Button.Text>{item.label}</Button.Text>
              </Button>
            );
          })}
        </View>
      ) : null}
      {/* Hidden, not unmounted, so a half-typed prompt survives. */}
      <View
        id={`${id}-agent`}
        role={mcpUrl ? "tabpanel" : undefined}
        aria-labelledby={mcpUrl ? `${id}-agent-tab` : undefined}
        display={tab === "agent" ? "flex" : "none"}
        flex={1}
        minHeight={0}>
        <AgentChat {...props} />
      </View>
      {mcpUrl && tab === "mcp" ? (
        <View
          id={`${id}-mcp`}
          role="tabpanel"
          aria-labelledby={`${id}-mcp-tab`}
          flex={1}
          minHeight={0}>
          <McpPanel url={mcpUrl} tools={mcpTools} />
        </View>
      ) : null}
    </View>
  );
};

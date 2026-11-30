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
import { BytesText } from "@cyclone-ui/bytes-text";
import { ContextMenu } from "@cyclone-ui/context-menu";
import { FileViewerDialog } from "@cyclone-ui/file-viewer-dialog";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Close,
  DocumentCode,
  Email,
  EmailOpened,
  File,
  FolderArrowRight,
  Image,
  Message as MessageIcon,
  Paperclip,
  Pencil,
  Reply,
  ReplyAll,
  Send,
  Share,
  Star,
  Trash
} from "@cyclone-ui/icons";
import { Modal } from "@cyclone-ui/modal";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { Skeleton } from "@cyclone-ui/skeleton";
import type { ViewProps } from "@tamagui/core";
import { Text, View } from "@tamagui/core";
import { useMemo, useState } from "react";
import { EmailBody } from "./EmailBody";
import {
  EmailClientBar,
  EmailClientBarDivider,
  EmailClientConfirm,
  EmailClientIconButton,
  EmailClientPill
} from "./parts";
import type {
  EmailClientAttachment,
  EmailClientEmail,
  EmailClientFolder
} from "./types";
import {
  formatDetailDate,
  formatShortDate,
  getSnippetText,
  getSourceHeaders
} from "./utils";

const NO_ATTACHMENTS: EmailClientAttachment[] = [];
const NO_FOLDERS: EmailClientFolder[] = [];

// A message's body lines up with its sender's name: the `sm` avatar (32px)
// and the gap after it (`2xl`, 10px).
const BODY_INDENT = "42px max-md:0px";

const Attachments = ({
  attachments = NO_ATTACHMENTS,
  heading = false,
  onOpen,
  ...props
}: ViewProps & {
  attachments?: EmailClientAttachment[];
  heading?: boolean;
  onOpen: (attachment: EmailClientAttachment) => void;
}) => {
  const files = attachments.filter(file => file.disposition !== "inline");
  if (files.length === 0) {
    return null;
  }

  return (
    <View gap="xl" {...props}>
      {heading ? (
        <View flexDirection="row" alignItems="center" gap="lg">
          <Text display="flex" color="subtle">
            <Paperclip aria-hidden={true} size={16} color="currentColor" />
          </Text>
          <BodyText size="sm" color="emphasis" fontWeight="500">
            {files.length} attachment{files.length === 1 ? "" : "s"}
          </BodyText>
        </View>
      ) : null}
      <View flexDirection="row" flexWrap="wrap" gap="xl">
        {files.map(file => (
          <Button
            key={file.id}
            variant="outlined"
            size="sm"
            flexGrow={0}
            aria-label={`Open ${file.filename}`}
            onPress={() => onOpen(file)}>
            <Button.Icon>
              {file.mimetype.startsWith("image/") ? <Image /> : <File />}
            </Button.Icon>
            <Button.Text maxWidth={160} numberOfLines={1}>
              {file.filename}
            </Button.Text>
            <BytesText size="xs" color="subtle">
              {file.size}
            </BytesText>
          </Button>
        ))}
      </View>
    </View>
  );
};

interface MessageProps {
  email: EmailClientEmail;
  self?: string;
  draft: boolean;
  sending: boolean;
  expanded: boolean;
  last: boolean;
  onToggle: () => void;
  onViewSource: () => void;
  onOpenAttachment: (attachment: EmailClientAttachment) => void;
  onSendDraft?: () => void;
  onEditDraft?: () => void;
  onDiscardDraft?: () => void;
}

const Message = ({
  email,
  self,
  draft,
  sending,
  expanded,
  last,
  onToggle,
  onViewSource,
  onOpenAttachment,
  onSendDraft,
  onEditDraft,
  onDiscardDraft
}: MessageProps) => {
  const [discarding, setDiscarding] = useState(false);
  const mine = email.sender === self;
  const label = draft ? "Draft reply" : mine ? "You" : email.sender;
  const avatar = <Avatar name={draft ? "Draft" : email.sender} size="sm" />;

  return (
    <View
      role="group"
      aria-label={label}
      position="relative"
      borderBottomWidth={last ? 0 : 1}
      borderBottomColor="hairline">
      {draft ? (
        <View
          theme="warning"
          position="absolute"
          inset={0}
          pointerEvents="none"
          borderLeftWidth={3}
          borderLeftColor="primary"
          backgroundColor="primary/5"
        />
      ) : null}
      {expanded ? (
        <View paddingHorizontal="4xl" paddingVertical="4xl" gap="3xl">
          <View flexDirection="row" alignItems="center" gap="2xl">
            <View
              render="button"
              aria-label="Collapse message"
              borderRadius="full"
              cursor="pointer"
              backgroundColor="transparent"
              borderWidth={0}
              padding={0}
              boxShadow="focus-visible:ring-offset"
              outlineWidth={0}
              {...({ type: "button" } as object)}
              onPress={onToggle}>
              {avatar}
            </View>
            <View flex={1} minWidth={0} gap="xs">
              <View flexDirection="row" alignItems="center" gap="xl">
                <BodyText
                  size="sm"
                  color="emphasis"
                  fontWeight="600"
                  numberOfLines={1}
                  flexShrink={1}>
                  {label}
                </BodyText>
                {draft ? (
                  <EmailClientPill theme="warning">Draft</EmailClientPill>
                ) : null}
              </View>
              <BodyText size="xs" color="subtle" numberOfLines={1}>
                To: {email.recipient}
              </BodyText>
            </View>
            <View
              flexDirection="row"
              alignItems="center"
              gap="lg"
              flexShrink={0}>
              <BodyText size="xs" color="subtle" marginRight="lg">
                {formatShortDate(email.date)}
              </BodyText>
              {/* Quieter than the toolbar; they brighten on hover. */}
              <EmailClientIconButton
                label="View source"
                color="ink-inactive"
                onPress={onViewSource}>
                <DocumentCode />
              </EmailClientIconButton>
              <EmailClientIconButton
                label="Collapse message"
                color="ink-inactive"
                onPress={onToggle}>
                <ChevronUp />
              </EmailClientIconButton>
            </View>
          </View>
          <View gap="3xl" marginLeft={BODY_INDENT}>
            <EmailBody html={email.body ?? ""} />
            {draft && (onSendDraft || onEditDraft || onDiscardDraft) ? (
              <View flexDirection="row" flexWrap="wrap" gap="xl">
                {onSendDraft ? (
                  <Button
                    variant="primary"
                    size="sm"
                    flexGrow={0}
                    disabled={sending}
                    onPress={onSendDraft}>
                    <Button.Icon>
                      <Send />
                    </Button.Icon>
                    <Button.Text>{sending ? "Sending..." : "Send"}</Button.Text>
                  </Button>
                ) : null}
                {onEditDraft ? (
                  <Button
                    variant="outlined"
                    size="sm"
                    flexGrow={0}
                    disabled={sending}
                    onPress={onEditDraft}>
                    <Button.Icon>
                      <Pencil />
                    </Button.Icon>
                    <Button.Text>Edit</Button.Text>
                  </Button>
                ) : null}
                {onDiscardDraft ? (
                  <Button
                    theme="danger"
                    variant="ghost"
                    size="sm"
                    flexGrow={0}
                    disabled={sending}
                    onPress={() => setDiscarding(true)}>
                    <Button.Icon>
                      <Trash />
                    </Button.Icon>
                    <Button.Text>Discard</Button.Text>
                  </Button>
                ) : null}
                {onDiscardDraft ? (
                  <EmailClientConfirm
                    open={discarding}
                    onOpenChange={setDiscarding}
                    title="Discard Draft"
                    description="Are you sure you want to discard this draft reply?"
                    action="Discard"
                    onConfirm={onDiscardDraft}
                  />
                ) : null}
              </View>
            ) : null}
            <Attachments
              attachments={email.attachments}
              onOpen={onOpenAttachment}
            />
          </View>
        </View>
      ) : (
        <View
          render="button"
          group="collapsed"
          aria-expanded={false}
          flexDirection="row"
          alignItems="center"
          gap="2xl"
          paddingHorizontal="4xl"
          paddingVertical="3xl"
          cursor="pointer"
          backgroundColor="transparent hover:primary/5"
          borderWidth={0}
          outlineStyle="solid"
          outlineColor="primary"
          outlineOffset={-2}
          outlineWidth="0px focus-visible:2px"
          {...({ type: "button" } as object)}
          onPress={onToggle}>
          {avatar}
          <View flex={1} minWidth={0} gap="xs">
            <View flexDirection="row" alignItems="center" gap="xl">
              <BodyText
                size="sm"
                color="emphasis"
                fontWeight="500"
                numberOfLines={1}
                flexShrink={1}>
                {label}
              </BodyText>
              <BodyText
                size="xs"
                color="subtle"
                marginLeft="auto"
                flexShrink={0}>
                {formatDetailDate(email.date)}
              </BodyText>
            </View>
            <BodyText
              size="xs"
              color="subtle"
              numberOfLines={1}
              textAlign="left">
              {getSnippetText(email.body, 80)}
            </BodyText>
          </View>
          <Text
            display="flex"
            color="ink-inactive group-hover/collapsed:ink"
            paddingLeft="lg">
            <ChevronDown aria-hidden={true} size={16} color="currentColor" />
          </Text>
        </View>
      )}
    </View>
  );
};

const ThreadSkeleton = () => (
  <View aria-busy={true} aria-label="Loading email" padding="4xl" gap="4xl">
    <Skeleton width="66%" height={20} />
    <View flexDirection="row" alignItems="center" gap="2xl">
      <Skeleton shape="circle" size={40} />
      <View flex={1} gap="xl">
        <Skeleton width={160} height={12} />
        <Skeleton width={96} height={10} />
      </View>
    </View>
    <View gap="xl" paddingTop="2xl">
      {["100%", "83%", "66%", "75%"].map(width => (
        <Skeleton key={width} width={width} height={10} />
      ))}
    </View>
  </View>
);

export interface EmailClientThreadProps extends ViewProps {
  /** The open email. Placeholders show until it is set. */
  email?: EmailClientEmail | null;
  /**
   * Every email in its conversation, including `email`, in any order. They
   * show newest first, the newest open and the rest collapsed.
   */
  messages?: EmailClientEmail[];
  /** The mailbox's address, so its own emails read "You". */
  self?: string;
  /** The open folder is Drafts: the toolbar sends or edits the draft. */
  draftFolder?: boolean;
  /** The folders the email can be moved to. */
  folders?: EmailClientFolder[];
  onClose?: () => void;
  /** Reply to the last email received in the conversation. */
  onReply?: (email: EmailClientEmail) => void;
  onReplyAll?: (email: EmailClientEmail) => void;
  onForward?: (email: EmailClientEmail) => void;
  onToggleStar?: (email: EmailClientEmail) => void;
  onToggleRead?: (email: EmailClientEmail) => void;
  onMove?: (email: EmailClientEmail, folder: string) => void;
  onDelete?: (email: EmailClientEmail) => void;
  /** Sends a draft (an email in the `draft` folder). Return a promise to show "Sending...". */
  onSendDraft?: (draft: EmailClientEmail) => void | Promise<void>;
  onEditDraft?: (draft: EmailClientEmail) => void;
  onDiscardDraft?: (draft: EmailClientEmail) => void;
}

/**
 * An open email or conversation: a toolbar (reply, reply all, forward, star,
 * mark read, move to a folder, view source, delete and close; send and edit
 * in Drafts), the subject and message count, and the messages, each with its
 * sender, date, sandboxed body, attachments (which open in a preview dialog)
 * and, for drafts, Send, Edit and Discard buttons.
 */
export const Thread = ({
  email,
  messages,
  self,
  draftFolder = false,
  folders = NO_FOLDERS,
  onClose,
  onReply,
  onReplyAll,
  onForward,
  onToggleStar,
  onToggleRead,
  onMove,
  onDelete,
  onSendDraft,
  onEditDraft,
  onDiscardDraft,
  ...props
}: EmailClientThreadProps) => {
  const sorted = useMemo(
    () =>
      [...(messages?.length ? messages : email ? [email] : [])].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
    [email, messages]
  );
  // Collapsed messages, by id; the newest starts open.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const [source, setSource] = useState<EmailClientEmail | null>(null);
  const [preview, setPreview] = useState<EmailClientAttachment | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  if (!email) {
    return (
      <View flex={1} minHeight={0} backgroundColor="canvas" {...props}>
        <ThreadSkeleton />
      </View>
    );
  }

  const isDraft = (message: EmailClientEmail) =>
    message.folder === "draft" || (draftFolder && message.id === email.id);
  const received = sorted.filter(message => !isDraft(message));
  const replyTo =
    received.find(message => message.sender !== self) ?? received[0] ?? email;
  const thread = sorted.length > 1;
  const sendDraft = onSendDraft
    ? async (draft: EmailClientEmail) => {
        setSendingId(draft.id);
        try {
          await onSendDraft(draft);
        } finally {
          setSendingId(null);
        }
      }
    : undefined;
  const moveTargets = folders.filter(folder => folder.id !== email.folder);

  return (
    <View
      flex={1}
      minHeight={0}
      flexDirection="column"
      backgroundColor="canvas"
      {...props}>
      <EmailClientBar role="toolbar" aria-label="Email actions">
        {onClose ? (
          <View display="none max-md:flex">
            <EmailClientIconButton label="Back to list" onPress={onClose}>
              <ArrowLeft />
            </EmailClientIconButton>
          </View>
        ) : null}
        {draftFolder ? (
          <View flexDirection="row" gap="xl">
            {sendDraft ? (
              <Button
                variant="primary"
                size="sm"
                flexGrow={0}
                disabled={sendingId !== null}
                onPress={() => void sendDraft(email)}>
                <Button.Icon>
                  <Send />
                </Button.Icon>
                <Button.Text>{sendingId ? "Sending..." : "Send"}</Button.Text>
              </Button>
            ) : null}
            {onEditDraft ? (
              <Button
                variant="outlined"
                size="sm"
                flexGrow={0}
                onPress={() => onEditDraft(email)}>
                <Button.Icon>
                  <Pencil />
                </Button.Icon>
                <Button.Text>Edit</Button.Text>
              </Button>
            ) : null}
          </View>
        ) : (
          <>
            {onReply ? (
              <EmailClientIconButton
                label="Reply"
                onPress={() => onReply(replyTo)}>
                <Reply />
              </EmailClientIconButton>
            ) : null}
            {onReplyAll ? (
              <EmailClientIconButton
                label="Reply All"
                onPress={() => onReplyAll(replyTo)}>
                <ReplyAll />
              </EmailClientIconButton>
            ) : null}
            {onForward ? (
              <EmailClientIconButton
                label="Forward"
                onPress={() => onForward(email)}>
                <Share />
              </EmailClientIconButton>
            ) : null}
          </>
        )}
        <EmailClientBarDivider />
        {onToggleStar ? (
          <View theme={email.starred ? "warning" : undefined}>
            <EmailClientIconButton
              label={email.starred ? "Remove star" : "Star"}
              aria-pressed={email.starred}
              color={email.starred ? "primary" : undefined}
              onPress={() => onToggleStar(email)}>
              <Star
                variant={email.starred ? "filled" : "regular"}
                animated={false}
              />
            </EmailClientIconButton>
          </View>
        ) : null}
        {onToggleRead ? (
          <EmailClientIconButton
            label={email.read ? "Mark as unread" : "Mark as read"}
            onPress={() => onToggleRead(email)}>
            {email.read ? <Email /> : <EmailOpened />}
          </EmailClientIconButton>
        ) : null}
        {onMove && moveTargets.length > 0 ? (
          <ContextMenu
            size="sm"
            placement="bottom-start"
            onValueChange={(folder: string) => onMove(email, folder)}>
            <ContextMenu.Trigger asChild={true}>
              <EmailClientIconButton label="Move to folder">
                <FolderArrowRight />
              </EmailClientIconButton>
            </ContextMenu.Trigger>
            <ContextMenu.Content>
              <ContextMenu.Content.ScrollView>
                {moveTargets.map(folder => (
                  <ContextMenu.Item
                    key={folder.id}
                    value={folder.id}
                    aria-label={folder.name}>
                    <ContextMenu.Item.Text>{folder.name}</ContextMenu.Item.Text>
                  </ContextMenu.Item>
                ))}
              </ContextMenu.Content.ScrollView>
            </ContextMenu.Content>
          </ContextMenu>
        ) : null}
        <View flex={1} />
        <EmailClientIconButton
          label="View source"
          onPress={() => setSource(email)}>
          <DocumentCode />
        </EmailClientIconButton>
        {onDelete ? (
          <>
            <EmailClientIconButton
              label="Delete"
              theme="danger"
              onPress={() => setDeleting(true)}>
              <Trash />
            </EmailClientIconButton>
            <EmailClientConfirm
              open={deleting}
              onOpenChange={setDeleting}
              title="Delete Email"
              description={`Are you sure you want to delete "${email.subject || "(no subject)"}"?`}
              action="Delete"
              onConfirm={() => onDelete(email)}
            />
          </>
        ) : null}
        {onClose ? (
          <View display="flex max-md:none">
            <EmailClientIconButton label="Close" onPress={onClose}>
              <Close />
            </EmailClientIconButton>
          </View>
        ) : null}
      </EmailClientBar>
      <View
        flexShrink={0}
        gap="xs"
        paddingHorizontal="4xl"
        paddingVertical="3xl"
        borderBottomWidth={1}
        borderBottomColor="hairline">
        <BodyText render="h2" size="md" color="emphasis" fontWeight="600">
          {email.subject}
        </BodyText>
        {thread ? (
          <View flexDirection="row" alignItems="center" gap="lg">
            <Text display="flex" color="subtle">
              <MessageIcon aria-hidden={true} size={14} color="currentColor" />
            </Text>
            <BodyText size="xs" color="subtle">
              {sorted.length} messages in this thread
            </BodyText>
          </View>
        ) : null}
      </View>
      <ScrollView size="lg" flex={1} minHeight={0}>
        {thread ? (
          sorted.map((message, index) => {
            const draft = isDraft(message);
            const expanded = toggled[message.id] ?? index === 0;

            return (
              <Message
                key={message.id}
                email={message}
                self={self}
                draft={draft}
                sending={sendingId === message.id}
                expanded={expanded}
                last={index === sorted.length - 1}
                onToggle={() =>
                  setToggled(state => ({ ...state, [message.id]: !expanded }))
                }
                onViewSource={() => setSource(message)}
                onOpenAttachment={setPreview}
                onSendDraft={
                  draft && sendDraft ? () => void sendDraft(message) : undefined
                }
                onEditDraft={
                  draft && onEditDraft ? () => onEditDraft(message) : undefined
                }
                onDiscardDraft={
                  draft && onDiscardDraft
                    ? () => onDiscardDraft(message)
                    : undefined
                }
              />
            );
          })
        ) : (
          <View padding="4xl" gap="4xl">
            <View flexDirection="row" alignItems="center" gap="2xl">
              <Avatar name={email.sender} size="sm" />
              <View flex={1} minWidth={0} gap="xs">
                <BodyText
                  size="sm"
                  color="emphasis"
                  fontWeight="600"
                  numberOfLines={1}>
                  {email.sender}
                </BodyText>
                <BodyText size="xs" color="subtle" numberOfLines={1}>
                  To: {email.recipient}
                </BodyText>
              </View>
              <BodyText size="xs" color="subtle" flexShrink={0}>
                {formatDetailDate(email.date)}
              </BodyText>
            </View>
            <EmailBody html={email.body ?? ""} />
            <Attachments
              attachments={email.attachments}
              heading={true}
              onOpen={setPreview}
            />
          </View>
        )}
      </ScrollView>
      <Modal
        open={source !== null}
        onOpenChange={open => !open && setSource(null)}>
        <Modal.Frame maxWidth={720}>
          <Modal.Content>
            <Modal.Header closable={true}>
              <Modal.Title>Email Source Headers</Modal.Title>
              <Modal.Description>{source?.subject}</Modal.Description>
            </Modal.Header>
            {source ? (
              <View
                render="dl"
                borderWidth={1}
                borderColor="hairline"
                borderRadius="lg"
                overflow="hidden">
                {getSourceHeaders(source).map((header, index) => (
                  <View
                    // eslint-disable-next-line react/no-array-index-key
                    key={`${header.key}-${index}`}
                    flexDirection="row max-sm:column"
                    gap="2xl max-sm:xs"
                    paddingHorizontal="2xl"
                    paddingVertical="xl"
                    backgroundColor={
                      index % 2 === 0 ? "sunken" : "transparent"
                    }>
                    <BodyText
                      render="dt"
                      size="xs"
                      fontFamily="code"
                      color="emphasis"
                      fontWeight="600"
                      width={160}
                      flexShrink={0}>
                      {header.key}
                    </BodyText>
                    <BodyText
                      render="dd"
                      size="xs"
                      fontFamily="code"
                      fontWeight="400"
                      color="subtle"
                      flex={1}
                      wordBreak="break-all"
                      margin={0}>
                      {header.value}
                    </BodyText>
                  </View>
                ))}
              </View>
            ) : null}
          </Modal.Content>
        </Modal.Frame>
      </Modal>
      <FileViewerDialog
        open={preview !== null}
        onOpenChange={open => !open && setPreview(null)}
        uri={preview?.url}
        name={preview?.filename}
        mimeType={preview?.mimetype}
        size={preview?.size}
      />
    </View>
  );
};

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

import { Attachment } from "@cyclone-ui/attachment";
import { Avatar } from "@cyclone-ui/avatar";
import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { ContextMenu } from "@cyclone-ui/context-menu";
import {
  ArrowLeft,
  ChatRound,
  ChevronDown,
  ChevronUp,
  Clock,
  Close,
  DocumentCode,
  Email,
  EmailOpenMultiple,
  EmailShield,
  Filter,
  FolderArrowRight,
  Paperclip,
  Pencil,
  Pin,
  PinOff,
  Reply,
  ReplyAll,
  Security,
  SecurityOff,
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
import { use, useMemo, useState } from "react";
import { EmailBody } from "./EmailBody";
import { FilterRuleDrawer } from "./FilterRule";
import {
  EmailClientAvatar,
  EmailClientBar,
  EmailClientBarDivider,
  EmailClientConfirm,
  EmailClientIconButton,
  EmailClientPill,
  EmailClientSecurityLevelContext
} from "./parts";
import type {
  EmailClientAttachment,
  EmailClientCreateFolder,
  EmailClientEmail,
  EmailClientFilterRule,
  EmailClientFolder
} from "./types";
import { SecurityLevel } from "./types";
import {
  EMAIL_CLIENT_QUARANTINE_FOLDER,
  formatDetailDate,
  formatListDateTime,
  formatRecipients,
  formatShortDate,
  getDisplayName,
  getSnippetText,
  getSourceHeaders,
  hasAttachments,
  isSameAddress
} from "./utils";

const NO_ATTACHMENTS: EmailClientAttachment[] = [];
const NO_FOLDERS: EmailClientFolder[] = [];

// A message's body lines up with its sender's name: the `sm` avatar (32px)
// and the gap after it (`2xl`, 10px).
const BODY_INDENT = "42px max-md:0px";

const Attachments = ({
  attachments = NO_ATTACHMENTS,
  heading = false,
  blocked = false,
  unsafe = false,
  ...props
}: ViewProps & {
  attachments?: EmailClientAttachment[];
  heading?: boolean;
  /** Withholds the files' URLs, so they can't be opened or downloaded. */
  blocked?: boolean;
  /**
   * Marks every file as potentially unsafe, such as on a quarantined email.
   * A file's own `unsafe` flag still applies when this is false.
   */
  unsafe?: boolean;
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
          <Attachment
            key={file.id}
            uri={blocked ? undefined : file.url}
            name={file.filename}
            mimeType={file.mimetype}
            size={file.size}
            unsafe={file.unsafe ?? unsafe}
          />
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
  /** Answer or forward this message, rather than the thread's latest. */
  onReply?: () => void;
  onReplyAll?: () => void;
  onForward?: () => void;
  onSendDraft?: () => void;
  onEditDraft?: () => void;
  onDiscardDraft?: () => void;
  /** Blocks the body's links and images, and withholds attachment URLs. */
  blockContent?: boolean;
  /** Marks the message's attachments as potentially unsafe. */
  unsafeAttachments?: boolean;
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
  onReply,
  onReplyAll,
  onForward,
  onSendDraft,
  onEditDraft,
  onDiscardDraft,
  blockContent,
  unsafeAttachments
}: MessageProps) => {
  const [discarding, setDiscarding] = useState(false);
  const mine = isSameAddress(email.sender, self);
  const attached = hasAttachments(email);
  // An Outbox email waiting for its scheduled time.
  const scheduledAt = email.folder === "outbox" ? email.scheduledAt : null;
  const label = draft
    ? "Draft reply"
    : mine
      ? "You"
      : getDisplayName(email.sender);
  const avatar = draft ? (
    <Avatar name="Draft" size="sm" />
  ) : (
    <EmailClientAvatar mailbox={email.sender} size="sm" />
  );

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
            {avatar}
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
                  <EmailClientPill
                    theme="warning"
                    iconVariant="filled"
                    color="primary">
                    Draft
                  </EmailClientPill>
                ) : email.folder === "outbox" && email.sendFailed ? (
                  <EmailClientPill theme="danger" color="primary">
                    Not sent
                  </EmailClientPill>
                ) : scheduledAt ? (
                  <EmailClientPill
                    icon={Clock}
                    backgroundColor="secondary"
                    borderWidth={1}
                    borderColor="hairline">
                    Scheduled
                  </EmailClientPill>
                ) : email.folder === "outbox" ? (
                  <EmailClientPill
                    backgroundColor="secondary"
                    borderWidth={1}
                    borderColor="hairline">
                    Outbox
                  </EmailClientPill>
                ) : null}
              </View>
              <BodyText size="xs" color="subtle" numberOfLines={1}>
                To: {formatRecipients(email.recipient)}
              </BodyText>
            </View>
            <View
              flexDirection="row"
              alignItems="center"
              gap="lg"
              flexShrink={0}>
              <BodyText size="xs" color="subtle" marginRight="lg">
                {scheduledAt
                  ? formatListDateTime(scheduledAt)
                  : formatShortDate(email.date)}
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
                <ChevronUp animated={true} />
              </EmailClientIconButton>
            </View>
          </View>
          <View gap="3xl" marginLeft={BODY_INDENT}>
            <EmailBody html={email.body ?? ""} blockContent={blockContent} />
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
                      <Send variant="regular" />
                    </Button.Icon>
                    <Button.Text>{sending ? "Sending..." : "Send"}</Button.Text>
                  </Button>
                ) : null}
                {onEditDraft ? (
                  <Button
                    variant="ghost"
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
              blocked={blockContent}
              unsafe={unsafeAttachments}
            />
            {onReply || onReplyAll || onForward ? (
              <View flexDirection="row" flexWrap="wrap" gap="lg">
                {onReply ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    flexGrow={0}
                    paddingHorizontal="xl"
                    aria-label="Reply to this message"
                    onPress={onReply}>
                    <Button.Icon>
                      <Reply />
                    </Button.Icon>
                    <Button.Text>Reply</Button.Text>
                  </Button>
                ) : null}
                {onReplyAll ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    flexGrow={0}
                    paddingHorizontal="xl"
                    aria-label="Reply all to this message"
                    onPress={onReplyAll}>
                    <Button.Icon>
                      <ReplyAll />
                    </Button.Icon>
                    <Button.Text>Reply all</Button.Text>
                  </Button>
                ) : null}
                {onForward ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    flexGrow={0}
                    paddingHorizontal="xl"
                    aria-label="Forward this message"
                    onPress={onForward}>
                    <Button.Icon>
                      <Share />
                    </Button.Icon>
                    <Button.Text>Forward</Button.Text>
                  </Button>
                ) : null}
              </View>
            ) : null}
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
          {/* The avatar is a button of its own (its details card), so it
              sits over this space rather than inside the row's button. */}
          <View width={32} height={32} flexShrink={0} />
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
              {attached ? (
                <Text
                  display="flex"
                  color="subtle"
                  marginLeft="auto"
                  role="img"
                  aria-label="Has attachments">
                  <Paperclip
                    aria-hidden={true}
                    size={14}
                    color="currentColor"
                  />
                </Text>
              ) : null}
              <BodyText
                size="xs"
                color="subtle"
                marginLeft={attached ? undefined : "auto"}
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
            <ChevronDown
              aria-hidden={true}
              size={16}
              color="currentColor"
              animated={true}
            />
          </Text>
        </View>
      )}
      {expanded ? null : (
        <View
          position="absolute"
          left="4xl"
          top={0}
          bottom={0}
          justifyContent="center">
          {avatar}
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
  /** Closes the email. */
  onClose?: () => void;
  /**
   * Reply to an email: from the toolbar, the last one received in the
   * conversation; from a message's header, that message.
   */
  onReply?: (email: EmailClientEmail) => void;
  onReplyAll?: (email: EmailClientEmail) => void;
  onForward?: (email: EmailClientEmail) => void;
  onToggleStar?: (email: EmailClientEmail) => void;
  onToggleRead?: (email: EmailClientEmail) => void;
  /** Shows a pin or unpin button, beside mark read. */
  onTogglePin?: (email: EmailClientEmail) => void;
  onMove?: (email: EmailClientEmail, folder: string) => void;
  /**
   * Shows a Quarantine button (not in the Quarantine folder), to move a
   * suspicious email there by hand.
   */
  onQuarantine?: (email: EmailClientEmail) => void;
  /**
   * Shows a Create filter button, which opens a drawer to create a filter
   * rule starting from the sender of the last email received in the
   * conversation. Return a promise to show "Saving..." until it settles; if
   * it rejects, its message shows. `applyToExisting` is the drawer's "Apply to existing
   * messages" checkbox.
   */
  onCreateFilterRule?: (
    rule: EmailClientFilterRule,
    email: EmailClientEmail,
    applyToExisting: boolean
  ) => void | Promise<void>;
  /**
   * Shows a New folder button in the Create filter drawer, under Move to.
   * Return the new folder's id to move the emails to it.
   */
  onCreateFolder?: EmailClientCreateFolder;
  onDelete?: (email: EmailClientEmail) => void;
  /** Sends a draft (an email in the `draft` folder). Return a promise to show "Sending...". */
  onSendDraft?: (draft: EmailClientEmail) => void | Promise<void>;
  onEditDraft?: (draft: EmailClientEmail) => void;
  onDiscardDraft?: (draft: EmailClientEmail) => void;
  /**
   * Sends an Outbox email now, or retries one that failed. Return a promise
   * to show "Sending...".
   */
  onSendNow?: (email: EmailClientEmail) => void | Promise<void>;
  /** Takes an Outbox email back to Drafts, to edit it or undo the send. */
  onCancelSend?: (email: EmailClientEmail) => void;
  /**
   * How cautiously received emails are treated: `low` restricts only
   * quarantined emails, `medium` also marks received attachments unsafe, and
   * `high` also blocks received emails' links, images and attachments until
   * the user shows them. Defaults to the `EmailClient`'s (`medium`).
   */
  securityLevel?: SecurityLevel | `${SecurityLevel}`;
}

/**
 * An open email or conversation: a toolbar (reply, reply all, forward, star,
 * mark read, move to a folder, create a filter, view source, delete and close; send and edit
 * in Drafts; Send now (or Retry) and Edit in the Outbox), the subject and
 * message count, why an Outbox email isn't sent yet, and the messages, each
 * with its sender, date, sandboxed body, attachments (which open in a preview
 * dialog; on a quarantined email, and on received ones from the `medium`
 * `securityLevel`, they're marked unsafe, so opening or downloading one asks
 * for confirmation) and, for drafts, Send, Edit and Discard buttons.
 */
export const Thread = ({
  email,
  messages,
  self,
  draftFolder = false,
  folders = NO_FOLDERS,
  securityLevel: securityLevelProp,
  onClose,
  onReply,
  onReplyAll,
  onForward,
  onToggleStar,
  onToggleRead,
  onTogglePin,
  onMove,
  onQuarantine,
  onCreateFilterRule,
  onCreateFolder,
  onDelete,
  onSendDraft,
  onEditDraft,
  onDiscardDraft,
  onSendNow,
  onCancelSend,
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
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [filtering, setFiltering] = useState(false);
  // The blocked email whose links and images the user chose to show.
  const [unblockedId, setUnblockedId] = useState<string | null>(null);
  const securityLevel =
    securityLevelProp ?? use(EmailClientSecurityLevelContext);

  if (!email) {
    return (
      <View flex={1} minHeight={0} backgroundColor="canvas" {...props}>
        <ThreadSkeleton />
      </View>
    );
  }

  const quarantined = email.folder === EMAIL_CLIENT_QUARANTINE_FOLDER.id;
  const isDraft = (message: EmailClientEmail) =>
    message.folder === "draft" || (draftFolder && message.id === email.id);
  // What the mailbox wrote itself isn't restricted, outside Quarantine.
  const isOwn = (message: EmailClientEmail) =>
    isDraft(message) ||
    message.folder === "sent" ||
    message.folder === "outbox" ||
    isSameAddress(message.sender, self);
  const isRestricted = (message: EmailClientEmail) =>
    quarantined || (securityLevel === SecurityLevel.HIGH && !isOwn(message));
  const hasUnsafeAttachments = (message: EmailClientEmail) =>
    quarantined || (securityLevel !== SecurityLevel.LOW && !isOwn(message));
  // Restricted only by the high security level, not by Quarantine.
  const guarded = !quarantined && sorted.some(isRestricted);
  const unblocked = unblockedId === email.id;
  const isBlocked = (message: EmailClientEmail) =>
    !unblocked && isRestricted(message);
  const blockContent = isBlocked(email);
  const received = sorted.filter(message => !isDraft(message));
  const replyTo =
    received.find(message => !isSameAddress(message.sender, self)) ??
    received[0] ??
    email;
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
  // An Outbox email is sent, retried or taken back, not answered.
  const outbox =
    email.folder === "outbox" &&
    (onSendNow !== undefined || onCancelSend !== undefined);
  const sendNow = onSendNow
    ? async () => {
        setSendingId(email.id);
        try {
          await onSendNow(email);
        } finally {
          setSendingId(null);
        }
      }
    : undefined;

  return (
    <View
      flex={1}
      minHeight={0}
      flexDirection="column"
      backgroundColor="canvas"
      {...props}>
      <EmailClientBar
        pageHeader={true}
        role="toolbar"
        aria-label="Email actions"
        // A phone fits about ten of its twelve buttons on a line.
        flexWrap="nowrap max-md:wrap"
        // Native packs a wrapping row's lines at the top.
        alignContent="center">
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
                  <Send variant="regular" />
                </Button.Icon>
                <Button.Text>{sendingId ? "Sending..." : "Send"}</Button.Text>
              </Button>
            ) : null}
            {onEditDraft ? (
              <Button
                variant="ghost"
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
        ) : outbox ? (
          <View flexDirection="row" gap="xl">
            {sendNow ? (
              <Button
                variant="primary"
                size="sm"
                flexGrow={0}
                disabled={sendingId !== null}
                onPress={() => void sendNow()}>
                <Button.Icon>
                  <Send variant="regular" />
                </Button.Icon>
                <Button.Text>
                  {sendingId
                    ? "Sending..."
                    : email.sendFailed
                      ? "Retry"
                      : "Send now"}
                </Button.Text>
              </Button>
            ) : null}
            {onCancelSend ? (
              <Button
                variant="ghost"
                size="sm"
                flexGrow={0}
                disabled={sendingId !== null}
                onPress={() => onCancelSend(email)}>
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
                animated={true}
              />
            </EmailClientIconButton>
          </View>
        ) : null}
        {onToggleRead ? (
          <EmailClientIconButton
            label={email.read ? "Mark as unread" : "Mark as read"}
            onPress={() => onToggleRead(email)}>
            {email.read ? (
              <Email animated={true} />
            ) : (
              <EmailOpenMultiple animated={true} />
            )}
          </EmailClientIconButton>
        ) : null}
        {onTogglePin ? (
          <EmailClientIconButton
            label={email.pinned ? "Unpin" : "Pin"}
            onPress={() => onTogglePin(email)}>
            {email.pinned ? (
              <PinOff variant="regular" animated={true} />
            ) : (
              <Pin variant="regular" animated={true} />
            )}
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
        {onCreateFilterRule ? (
          <EmailClientIconButton
            label="Create filter"
            onPress={() => setFiltering(true)}>
            <Filter />
          </EmailClientIconButton>
        ) : null}
        {onQuarantine && email.folder !== EMAIL_CLIENT_QUARANTINE_FOLDER.id ? (
          <EmailClientIconButton
            label="Quarantine"
            onPress={() => onQuarantine(email)}>
            <Security />
          </EmailClientIconButton>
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
              <ChatRound
                aria-hidden={true}
                size={14}
                color="currentColor"
                variant="filled"
              />
            </Text>
            <BodyText size="xs" color="subtle">
              {sorted.length} messages in this thread
            </BodyText>
          </View>
        ) : null}
        {quarantined ? (
          <View theme="warning" role="alert" gap="xl" marginTop="xl">
            <View flexDirection="row" alignItems="center" gap="2xl">
              <Text display="flex" color="primary">
                <EmailShield
                  aria-hidden={true}
                  size={14}
                  color="currentColor"
                  animated={true}
                />
              </Text>
              <BodyText size="xs" color="primary" flex={1} minWidth={0}>
                {blockContent
                  ? "This email was flagged as suspicious, so its links, images and attachments are blocked. Don't reply with personal details unless you trust the sender."
                  : "This email was flagged as suspicious. Don't open its links or attachments, or reply with personal details, unless you trust the sender."}
              </BodyText>
            </View>
            {blockContent ? (
              <View
                flexDirection="row"
                alignItems="center"
                justifyContent="center"
                gap="lg">
                <Button
                  theme="base"
                  variant="link"
                  size="xs"
                  flexGrow={0}
                  alignSelf="flex-start"
                  marginLeft={24}
                  onPress={() => setUnblockedId(email.id)}>
                  <Button.Icon>
                    <SecurityOff variant="filled" animated={true} />
                  </Button.Icon>
                  <Button.Text>Show links, images and attachments</Button.Text>
                </Button>
              </View>
            ) : null}
          </View>
        ) : guarded && !unblocked ? (
          <View
            role="status"
            flexDirection="row"
            flexWrap="wrap"
            alignItems="center"
            gap="xl"
            marginTop="xl">
            <View
              flexDirection="row"
              alignItems="center"
              gap="2xl"
              flex={1}
              minWidth={0}>
              <Text display="flex" color="subtle">
                <Security
                  aria-hidden={true}
                  size={14}
                  color="currentColor"
                  animated={true}
                />
              </Text>
              <BodyText size="xs" color="subtle" flex={1} minWidth={0}>
                Links, images and attachments are blocked for your security.
              </BodyText>
            </View>
            <Button
              theme="base"
              variant="link"
              size="xs"
              flexGrow={0}
              onPress={() => setUnblockedId(email.id)}>
              <Button.Icon>
                <SecurityOff variant="filled" animated={true} />
              </Button.Icon>
              <Button.Text>Show links, images and attachments</Button.Text>
            </Button>
          </View>
        ) : null}
        {email.folder === "outbox" && email.sendError ? (
          <View
            theme={email.sendFailed ? "danger" : "warning"}
            role={email.sendFailed ? "alert" : "status"}
            flexDirection="row"
            alignItems="center"
            gap="lg">
            <Text display="flex" color="primary">
              <Clock
                aria-hidden={true}
                size={14}
                color="currentColor"
                animated={true}
              />
            </Text>
            <BodyText size="xs" color="primary">
              {email.sendFailed
                ? `Not sent: ${email.sendError}`
                : `Not sent yet (${email.sendError}); it's retried${email.scheduledAt ? ` at ${formatListDateTime(email.scheduledAt)}` : ""}`}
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
                {...(!draft &&
                  message.folder !== "outbox" && {
                    onReply: onReply && (() => onReply(message)),
                    onReplyAll: onReplyAll && (() => onReplyAll(message)),
                    onForward: onForward && (() => onForward(message))
                  })}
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
                blockContent={isBlocked(message)}
                unsafeAttachments={hasUnsafeAttachments(message)}
              />
            );
          })
        ) : (
          <View padding="4xl" gap="4xl">
            <View flexDirection="row" alignItems="center" gap="2xl">
              <EmailClientAvatar mailbox={email.sender} size="sm" />
              <View flex={1} minWidth={0} gap="xs">
                <BodyText
                  size="sm"
                  color="emphasis"
                  fontWeight="600"
                  numberOfLines={1}>
                  {isSameAddress(email.sender, self)
                    ? "You"
                    : getDisplayName(email.sender)}
                </BodyText>
                <BodyText size="xs" color="subtle" numberOfLines={1}>
                  To: {formatRecipients(email.recipient)}
                </BodyText>
              </View>
              <BodyText size="xs" color="subtle" flexShrink={0}>
                {formatDetailDate(email.date)}
              </BodyText>
            </View>
            <EmailBody html={email.body ?? ""} blockContent={blockContent} />
            <Attachments
              attachments={email.attachments}
              heading={true}
              blocked={blockContent}
              unsafe={hasUnsafeAttachments(email)}
            />
          </View>
        )}
      </ScrollView>
      {onCreateFilterRule ? (
        <FilterRuleDrawer
          open={filtering}
          onOpenChange={setFiltering}
          email={replyTo}
          folders={folders.length > 0 ? folders : undefined}
          onCreateFolder={onCreateFolder}
          onSave={(rule, applyToExisting) =>
            onCreateFilterRule(rule, replyTo, applyToExisting)
          }
        />
      ) : null}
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
                      lineHeight={1.6}
                      overflowWrap="anywhere"
                      width={180}
                      flexShrink={0}>
                      {header.key}
                    </BodyText>
                    <BodyText
                      render="dd"
                      size="xs"
                      fontFamily="code"
                      fontWeight="400"
                      color="subtle"
                      lineHeight={1.6}
                      flex={1}
                      minWidth={0}
                      overflowWrap="anywhere"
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
    </View>
  );
};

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

import type { AttachmentProps } from "@cyclone-ui/attachment";
import { Attachment } from "@cyclone-ui/attachment";
import { Avatar } from "@cyclone-ui/avatar";
import type { BodyTextProps } from "@cyclone-ui/body-text";
import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { ContextMenu } from "@cyclone-ui/context-menu";
import { Drawer } from "@cyclone-ui/drawer";
import { EyebrowText } from "@cyclone-ui/eyebrow-text";
import { pickNativeFiles } from "@cyclone-ui/file-picker/pickNativeFiles";
import { Heading3Text } from "@cyclone-ui/heading-text";
import { formatRelativeTime } from "@cyclone-ui/helpers";
import {
  Alert,
  ChevronDoubleUp,
  ChevronDown,
  ChevronTripleUp,
  ChevronUp,
  ClipboardText,
  Close,
  Link as LinkIcon,
  Paperclip
} from "@cyclone-ui/icons";
import { Link } from "@cyclone-ui/link";
import type { PromptInputMessage } from "@cyclone-ui/prompt-input";
import { PromptInput } from "@cyclone-ui/prompt-input";
import { Tag } from "@cyclone-ui/tag";
import type { ColorTokens, ViewProps } from "@tamagui/core";
import { isWeb, Text, View } from "@tamagui/core";
import type { ReactNode } from "react";
import { useEffect, useId, useRef, useState } from "react";

type DateInput = Date | string | number;

// A stable empty default, so the props' identity doesn't change each render.
const NONE: never[] = [];

/** How soon the change needs doing. */
export type ChangeTicketPriority = "urgent" | "high" | "normal" | "low";

export interface ChangeTicketPerson {
  name: string;
  /** An image URL. The initials of `name` show without one. */
  avatar?: string;
}

/** A status the ticket can be moved to, such as a board's lane. */
export interface ChangeTicketStatusOption {
  value: string;
  label: string;
}

export interface ChangeTicketComment {
  id: string;
  author: ChangeTicketPerson;
  date: DateInput;
  message: ReactNode;
}

/** A file attached to the ticket, shown as an `Attachment` chip. */
export type ChangeTicketAttachment = Pick<
  AttachmentProps,
  | "uri"
  | "file"
  | "name"
  | "size"
  | "mimeType"
  | "progress"
  | "status"
  | "issues"
  | "unsafe"
> & {
  id: string;
};

export type ChangeTicketLinkKind = "ticket" | "incident";

/** Another ticket or an incident the change is linked to. */
export interface ChangeTicketLink {
  /**
   * The linked item's reference, such as "BUG-104" or "INC-2841"; unique
   * among the links.
   */
  reference: string;
  kind: ChangeTicketLinkKind;
  title: string;
  /** Opens the linked item. Without it, the title is plain text. */
  href?: string;
}

/** A ticket's details, and the callbacks that make parts of it editable. */
export interface ChangeTicketBaseProps {
  /** The ticket's reference, such as "BUG-118". */
  ticketId?: string;
  /** The headline, such as "Recover partial uploads after a dropped connection". */
  title: string;
  /** The `value` of the current status in `statuses`. */
  status?: string;
  /** The statuses the ticket can be in, in order. */
  statuses?: ChangeTicketStatusOption[];
  /** Adds Move to buttons, one per status, which call this with its value. */
  onStatusChange?: (status: string) => void;
  priority?: ChangeTicketPriority;
  /** The person who reported the change. */
  reporter?: ChangeTicketPerson;
  /** The date and time the change was created. */
  createdAt?: Date;
  /** Shows "Unassigned" without one. */
  assignee?: ChangeTicketPerson;
  /** The size of the change, in points. */
  estimate?: number;
  description?: ReactNode;
  attachments?: ChangeTicketAttachment[];
  /** Adds an Attach button (on the web) that calls this with the files picked. */
  onAttach?: (files: File[]) => void;
  /** Adds a remove button to each attachment. */
  onRemoveAttachment?: (attachment: ChangeTicketAttachment) => void;
  /** The tickets and incidents the change is linked to. */
  links?: ChangeTicketLink[];
  /**
   * The tickets and incidents the Link menu offers. Those already linked, and
   * the ticket itself, are left out.
   */
  linkOptions?: ChangeTicketLink[];
  /** Adds a Link menu of `linkOptions`, which calls this with the one picked. */
  onLink?: (link: ChangeTicketLink) => void;
  /** Adds an unlink button to each link. */
  onUnlink?: (link: ChangeTicketLink) => void;
  /** The activity on the ticket, oldest first. */
  comments?: ChangeTicketComment[];
  /**
   * Adds a box under the activity to post a comment. The box clears once this
   * returns, or once its promise resolves; a rejected promise keeps the text.
   */
  onComment?: (message: string) => void | Promise<void>;
}

export type ChangeTicketProps = ChangeTicketBaseProps &
  Omit<ViewProps, "children" | keyof ChangeTicketBaseProps>;

export type ChangeTicketDrawerProps = ChangeTicketBaseProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

interface Tone {
  label: string;
  theme?: string;
  color: ColorTokens;
  icon: typeof ChevronUp;
}

const PRIORITIES: Record<ChangeTicketPriority, Tone> = {
  // `danger`'s `primary` is under 4.5:1 on dark surfaces; its hovered shade
  // is over it on every surface in both modes.
  urgent: {
    label: "Urgent",
    theme: "danger",
    color: "primary-hovered",
    icon: ChevronTripleUp
  },
  high: {
    label: "High",
    theme: "warning",
    color: "primary",
    icon: ChevronDoubleUp
  },
  normal: { label: "Normal", color: "ink", icon: ChevronUp },
  low: { label: "Low", color: "ink", icon: ChevronDown }
};

/** A priority's label, such as "Urgent", and the theme and color it shows in. */
export const getChangeTicketPriorityTone = (
  priority: ChangeTicketPriority
): Omit<Tone, "icon"> => {
  const { label, theme, color } = PRIORITIES[priority];

  return { label, theme, color };
};

export interface ChangeTicketPriorityIconProps {
  priority: ChangeTicketPriority;
  /** @defaultValue 16 */
  size?: number;
}

/**
 * A priority's chevrons (bold), in its label's color. Decorative: pair it
 * with the label, or give it an accessible name.
 */
export const ChangeTicketPriorityIcon = ({
  priority,
  size = 16
}: ChangeTicketPriorityIconProps) => {
  const { theme, color, icon: Icon } = PRIORITIES[priority];

  return (
    <Text display="flex" theme={theme} color={color} aria-hidden={true}>
      <Icon variant="bold" size={size} color="currentColor" animated={true} />
    </Text>
  );
};

const LINK_KINDS: Record<
  ChangeTicketLinkKind,
  { label: string; icon: typeof Alert }
> = {
  ticket: { label: "Ticket", icon: ClipboardText },
  incident: { label: "Incident", icon: Alert }
};

const formatPoints = (points: number) =>
  `${points} ${points === 1 ? "point" : "points"}`;

/** A time that ticks each minute, so relative times stay current. */
const useNow = () => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);

    return () => clearInterval(id);
  }, []);

  return now;
};

export type ChangeTicketPriorityLabelProps = Omit<BodyTextProps, "children"> & {
  priority: ChangeTicketPriority;
};

/**
 * A priority's icon and label, in red for `urgent` and yellow for `high`.
 */
export const ChangeTicketPriorityLabel = ({
  priority,
  ...props
}: ChangeTicketPriorityLabelProps) => {
  const tone = PRIORITIES[priority];

  return (
    <View flexDirection="row" alignItems="center" gap="xs">
      <ChangeTicketPriorityIcon priority={priority} />
      <BodyText
        render="span"
        theme={tone.theme}
        size="sm"
        color={tone.color}
        fontWeight="semibold"
        {...props}>
        {tone.label}
      </BodyText>
    </View>
  );
};

const Reference = ({
  ticketId,
  status,
  statuses = NONE
}: Pick<ChangeTicketBaseProps, "ticketId" | "status" | "statuses">) => {
  const statusLabel =
    statuses.find(option => option.value === status)?.label ?? status;
  if (!ticketId && !statusLabel) {
    return null;
  }

  return (
    <View
      flexDirection="row"
      flexWrap="wrap"
      justifyContent="space-between"
      alignItems="center"
      gap="2xl">
      {ticketId ? (
        <BodyText
          render="span"
          size="sm"
          color="ink"
          fontFamily="code"
          fontWeight="medium"
          lineHeight={1.25}>
          {ticketId}
        </BodyText>
      ) : null}
      {statusLabel ? (
        <Tag
          size="sm"
          variant="quaternary"
          circular={true}
          aria-label={`Status: ${statusLabel}`}>
          <Tag.Text>{statusLabel}</Tag.Text>
        </Tag>
      ) : null}
    </View>
  );
};

const Section = ({
  title,
  action,
  children
}: {
  /** Text shows as an eyebrow heading; pass an element for another style. */
  title: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}) => (
  <View render="section" gap="xl">
    <View
      flexDirection="row"
      alignItems="center"
      justifyContent="space-between"
      gap="lg"
      // A section with a button lines its title up with one without.
      minHeight={32}>
      {typeof title === "string" ? (
        <EyebrowText render="h3">{title}</EyebrowText>
      ) : (
        title
      )}
      {action}
    </View>
    {children}
  </View>
);

const Placeholder = ({ children }: { children: ReactNode }) => (
  <BodyText size="sm" color="ink" fontWeight="normal">
    {children}
  </BodyText>
);

const Detail = ({
  label,
  children
}: {
  label: string;
  children: ReactNode;
}) => (
  <View
    flexDirection="row"
    alignItems="center"
    justifyContent="space-between"
    gap="2xl"
    paddingVertical="xl"
    borderBottomWidth={1}
    borderColor="hairline">
    <BodyText render="dt" size="sm" color="ink" fontWeight="normal">
      {label}
    </BodyText>
    <View
      render="dd"
      marginLeft={0}
      flexDirection="row"
      alignItems="center"
      gap="md"
      minWidth={0}>
      {children}
    </View>
  </View>
);

const DetailText = ({ children }: { children: ReactNode }) => (
  <BodyText
    render="span"
    size="sm"
    color="emphasis"
    fontWeight="semibold"
    numberOfLines={1}>
    {children}
  </BodyText>
);

const LinkKindIcon = ({ kind }: { kind: ChangeTicketLinkKind }) => {
  const { label, icon: Icon } = LINK_KINDS[kind];

  return (
    <Text display="flex" color="ink" role="img" aria-label={label}>
      <Icon aria-hidden={true} size={16} color="currentColor" animated={true} />
    </Text>
  );
};

const LinkMenu = ({
  options,
  onLink
}: {
  options: ChangeTicketLink[];
  onLink: (link: ChangeTicketLink) => void;
}) => {
  const [open, setOpen] = useState(false);

  return (
    <ContextMenu
      size="sm"
      open={open}
      onOpenChange={setOpen}
      onValueChange={(reference: string) => {
        setOpen(false);
        const link = options.find(option => option.reference === reference);
        if (link) onLink(link);
      }}>
      <ContextMenu.Trigger asChild={true}>
        <Button variant="ghost" size="xs" flexGrow={0}>
          <Button.Icon>
            <LinkIcon />
          </Button.Icon>
          <Button.Text>Link</Button.Text>
        </Button>
      </ContextMenu.Trigger>
      <ContextMenu.Content minWidth={280} maxWidth={400}>
        <ContextMenu.Content.ScrollView>
          {options.map(option => (
            <ContextMenu.Item
              key={option.reference}
              value={option.reference}
              aria-label={`${LINK_KINDS[option.kind].label} ${option.reference}: ${option.title}`}>
              <ContextMenu.Item.Icon>
                <LinkKindIcon kind={option.kind} />
              </ContextMenu.Item.Icon>
              <ContextMenu.Item.Label>
                {`${option.reference} ${option.title}`}
              </ContextMenu.Item.Label>
            </ContextMenu.Item>
          ))}
        </ContextMenu.Content.ScrollView>
      </ContextMenu.Content>
    </ContextMenu>
  );
};

const LinkRow = ({
  link,
  onUnlink
}: {
  link: ChangeTicketLink;
  onUnlink?: (link: ChangeTicketLink) => void;
}) => (
  <View
    role="listitem"
    flexDirection="row"
    alignItems="center"
    gap="lg"
    minWidth={0}>
    <LinkKindIcon kind={link.kind} />

    <View flex={1} minWidth={0}>
      {link.href ? (
        <Link
          href={link.href}
          size="sm"
          numberOfLines={1}
          flexDirection="row"
          alignItems="center">
          {`${link.reference} ${link.title}`}
        </Link>
      ) : (
        <View flexDirection="row" alignItems="center" gap="lg">
          <BodyText render="span" size="sm" color="ink" flexShrink={0}>
            {link.reference}
          </BodyText>
          <BodyText
            size="sm"
            color="emphasis"
            fontWeight="normal"
            numberOfLines={1}>
            {link.title}
          </BodyText>
        </View>
      )}
    </View>
    {onUnlink ? (
      <Button
        aria-label={`Unlink ${link.reference}`}
        tooltip={`Unlink ${link.reference}`}
        variant="ghost"
        size="xs"
        circular={true}
        flexGrow={0}
        onPress={() => onUnlink(link)}>
        <Button.Icon>
          <Close />
        </Button.Icon>
      </Button>
    ) : null}
  </View>
);

export type ChangeTicketAttachmentsSectionProps = Pick<
  ChangeTicketBaseProps,
  "attachments" | "onAttach" | "onRemoveAttachment"
> & {
  /**
   * The heading. Pass an element to replace the eyebrow style.
   *
   * @defaultValue "Attachments"
   */
  title?: ReactNode;
  /**
   * Stacks the attachments, each as wide as the section, for a narrow column.
   *
   * @defaultValue false
   */
  fullWidth?: boolean;
};

/**
 * The attachments of a ticket or an incident, with an Attach button when
 * `onAttach` is set. Shows nothing without attachments or `onAttach`.
 */
export const ChangeTicketAttachmentsSection = ({
  title = "Attachments",
  fullWidth = false,
  attachments = NONE,
  onAttach,
  onRemoveAttachment
}: ChangeTicketAttachmentsSectionProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attach = (files: File[]) => {
    if (files.length > 0) onAttach?.(files);
  };
  if (attachments.length === 0 && !onAttach) {
    return null;
  }

  return (
    <Section
      title={title}
      action={
        onAttach ? (
          <Button
            variant="ghost"
            size="xs"
            flexGrow={0}
            onPress={() => {
              if (isWeb) {
                fileInputRef.current?.click();
              } else {
                // ponytail: a file that can't be read is left out; report
                // it once the ticket has somewhere to show errors.
                void pickNativeFiles().then(attach, () => {});
              }
            }}>
            <Button.Icon>
              <Paperclip />
            </Button.Icon>
            <Button.Text>Attach</Button.Text>
          </Button>
        ) : null
      }>
      {isWeb && onAttach ? (
        <input
          ref={fileInputRef}
          type="file"
          multiple={true}
          // Not `hidden`: global CSS can override that attribute.
          style={{ display: "none" }}
          tabIndex={-1}
          onChange={event => {
            attach(Array.from(event.currentTarget.files ?? []));
            // The same file can be picked again after it is removed.
            event.currentTarget.value = "";
          }}
        />
      ) : null}
      {attachments.length === 0 ? (
        <Placeholder>No attachments.</Placeholder>
      ) : (
        <View role="list" flexDirection="row" flexWrap="wrap" gap="lg">
          {attachments.map(({ id, ...attachment }) => (
            <View
              key={id}
              role="listitem"
              width={fullWidth ? "100%" : undefined}
              maxWidth="100%">
              <Attachment
                {...attachment}
                alignSelf={fullWidth ? "stretch" : "flex-start"}
                controlSize="sm"
                onRemove={
                  onRemoveAttachment
                    ? () => onRemoveAttachment({ id, ...attachment })
                    : undefined
                }
              />
            </View>
          ))}
        </View>
      )}
    </Section>
  );
};

export type ChangeTicketLinksSectionProps = Pick<
  ChangeTicketBaseProps,
  "links" | "linkOptions" | "onLink" | "onUnlink"
> & {
  /** The reference of the ticket or incident itself, left out of the menu. */
  ticketId?: string;
  /**
   * The heading. Pass an element to replace the eyebrow style.
   *
   * @defaultValue "Links"
   */
  title?: ReactNode;
};

/**
 * The tickets and incidents a ticket or an incident is linked to, with a Link
 * menu when `onLink` is set. Shows nothing without links or `onLink`.
 */
export const ChangeTicketLinksSection = ({
  title = "Links",
  ticketId,
  links = NONE,
  linkOptions = NONE,
  onLink,
  onUnlink
}: ChangeTicketLinksSectionProps) => {
  const linkable = linkOptions.filter(
    option =>
      option.reference !== ticketId &&
      !links.some(link => link.reference === option.reference)
  );
  if (links.length === 0 && !onLink) {
    return null;
  }

  return (
    <Section
      title={title}
      action={
        onLink && linkable.length > 0 ? (
          <LinkMenu options={linkable} onLink={onLink} />
        ) : null
      }>
      {links.length === 0 ? (
        <Placeholder>No linked tickets or incidents.</Placeholder>
      ) : (
        <View role="list" gap="md">
          {links.map(link => (
            <LinkRow key={link.reference} link={link} onUnlink={onUnlink} />
          ))}
        </View>
      )}
    </Section>
  );
};

const CommentRow = ({
  comment,
  now
}: {
  comment: ChangeTicketComment;
  now: number;
}) => {
  const date = new Date(comment.date);

  return (
    <View role="listitem" gap="md">
      <View
        flexDirection="row"
        flexWrap="wrap"
        alignItems="center"
        columnGap="lg"
        rowGap="xs">
        <Avatar
          size="xs"
          name={comment.author.name}
          src={comment.author.avatar}
          showName={true}
        />
        <BodyText
          render="time"
          {...({ dateTime: date.toISOString() } as object)}
          size="xs"
          color="ink"
          fontWeight="normal">
          {/* `now` ticks each minute, so a comment just posted can be after it. */}
          {formatRelativeTime(date, Math.max(now, date.getTime()))}
        </BodyText>
      </View>
      <BodyText size="sm" color="ink" fontWeight="normal">
        {comment.message}
      </BodyText>
    </View>
  );
};

/** Everything under the title, shared by `ChangeTicket` and its drawer. */
const Body = ({
  ticketId,
  status,
  statuses = NONE,
  onStatusChange,
  priority,
  reporter,
  assignee,
  estimate,
  createdAt,
  description,
  attachments,
  onAttach,
  onRemoveAttachment,
  links,
  linkOptions,
  onLink,
  onUnlink,
  comments = NONE,
  onComment
}: ChangeTicketBaseProps) => {
  const now = useNow();

  return (
    <View gap="5xl">
      {description ? (
        <BodyText size="sm" color="emphasis" fontWeight="normal">
          {description}
        </BodyText>
      ) : null}

      <View render="dl" marginVertical={0}>
        {createdAt ? (
          <Detail label="Created">
            <DetailText>{formatRelativeTime(createdAt, now)}</DetailText>
          </Detail>
        ) : null}
        {reporter && (
          <Detail label="Reporter">
            <Avatar
              size="2xs"
              name={reporter.name}
              src={reporter.avatar}
              showName={true}
            />
          </Detail>
        )}
        <Detail label="Assignee">
          {assignee ? (
            <Avatar
              size="2xs"
              name={assignee.name}
              src={assignee.avatar}
              showName={true}
            />
          ) : (
            <DetailText>Unassigned</DetailText>
          )}
        </Detail>
        {priority ? (
          <Detail label="Priority">
            <ChangeTicketPriorityLabel priority={priority} />
          </Detail>
        ) : null}
        {estimate === undefined ? null : (
          <Detail label="Estimate">
            <DetailText>{formatPoints(estimate)}</DetailText>
          </Detail>
        )}
      </View>

      {onStatusChange && statuses.length > 1 ? (
        <Section title="Move to">
          <View
            role="group"
            aria-label="Move to"
            flexDirection="row"
            flexWrap="wrap"
            gap="lg">
            {statuses.map(option => {
              const current = option.value === status;

              return (
                <Button
                  key={option.value}
                  aria-pressed={current}
                  variant={current ? "primary" : "tertiary"}
                  size="sm"
                  // Two to a row.
                  flexGrow={1}
                  flexBasis="40%"
                  onPress={() => {
                    if (!current) onStatusChange(option.value);
                  }}>
                  <Button.Text>{option.label}</Button.Text>
                </Button>
              );
            })}
          </View>
        </Section>
      ) : null}

      <ChangeTicketAttachmentsSection
        attachments={attachments}
        onAttach={onAttach}
        onRemoveAttachment={onRemoveAttachment}
      />

      <ChangeTicketLinksSection
        ticketId={ticketId}
        links={links}
        linkOptions={linkOptions}
        onLink={onLink}
        onUnlink={onUnlink}
      />

      <Section title="Activity">
        {comments.length === 0 ? (
          <Placeholder>No comments yet.</Placeholder>
        ) : (
          <View role="list" gap="3xl">
            {comments.map(comment => (
              <CommentRow key={comment.id} comment={comment} now={now} />
            ))}
          </View>
        )}
        {onComment ? (
          <View marginTop="3xl">
            <PromptInput
              onSubmit={async (message: PromptInputMessage) =>
                onComment(message.text)
              }>
              <PromptInput.Textarea
                aria-label="Comment"
                placeholder="Add a comment..."
              />
              <PromptInput.Footer>
                <PromptInput.Tools />
                <PromptInput.Submit
                  tooltip="Post comment"
                  aria-label="Post comment"
                />
              </PromptInput.Footer>
            </PromptInput>
          </View>
        ) : null}
      </Section>
    </View>
  );
};

/**
 * A change ticket on its own card: the reference and status, the title, the
 * assignee, priority and estimate, Move to buttons for the status, the
 * description, attachments, links to other tickets and incidents, and the
 * activity with a box to comment. `ChangeTicketDrawer` shows the same ticket
 * in a drawer.
 */
export const ChangeTicket = ({
  ticketId,
  title,
  status,
  statuses,
  onStatusChange,
  priority,
  reporter,
  assignee,
  estimate,
  description,
  attachments,
  onAttach,
  onRemoveAttachment,
  links,
  linkOptions,
  onLink,
  onUnlink,
  comments,
  onComment,
  ...props
}: ChangeTicketProps) => {
  const titleId = useId();

  return (
    <View
      render="article"
      aria-labelledby={titleId}
      gap="xl"
      paddingHorizontal="5xl"
      paddingVertical="4xl"
      borderRadius="container"
      borderWidth={1}
      borderColor="hairline"
      backgroundColor="elevated"
      {...props}>
      <View render="header" gap="xl">
        <Reference ticketId={ticketId} status={status} statuses={statuses} />
        <Heading3Text id={titleId}>{title}</Heading3Text>
      </View>
      <Body
        ticketId={ticketId}
        title={title}
        status={status}
        statuses={statuses}
        onStatusChange={onStatusChange}
        priority={priority}
        reporter={reporter}
        assignee={assignee}
        estimate={estimate}
        description={description}
        attachments={attachments}
        onAttach={onAttach}
        onRemoveAttachment={onRemoveAttachment}
        links={links}
        linkOptions={linkOptions}
        onLink={onLink}
        onUnlink={onUnlink}
        comments={comments}
        onComment={onComment}
      />
    </View>
  );
};

/**
 * A `ChangeTicket` in a drawer from the right edge, which `KanbanBoard` opens
 * when a card is pressed. The reference, status and title stay pinned above
 * the rest, which scrolls.
 */
export const ChangeTicketDrawer = ({
  open,
  onOpenChange,
  ...ticket
}: ChangeTicketDrawerProps) => {
  // Opened without a trigger, focus would land on the page when it closes.
  const returnFocusRef = useRef<HTMLElement | null>(null);

  return (
    <Drawer size="sm" open={open} onOpenChange={onOpenChange}>
      <Drawer.Overlay />
      <Drawer.Frame
        // Typed off `Drawer.Frame`, but passed on to the dialog content.
        {...{
          onOpenAutoFocus: () => {
            if (typeof document !== "undefined") {
              returnFocusRef.current = document.activeElement as HTMLElement;
            }
          },
          onCloseAutoFocus: (focusEvent: { cancel: () => void }) => {
            const element = returnFocusRef.current;
            // An element rendered again elsewhere since (such as a board card
            // moved to another lane) is found by its id.
            const target = element?.isConnected
              ? element
              : element?.id
                ? document.getElementById(element.id)
                : null;
            if (target) {
              focusEvent.cancel();
              target.focus();
            }
          }
        }}>
        <Drawer.Content>
          <Drawer.Header closable={true}>
            <Reference
              ticketId={ticket.ticketId}
              status={ticket.status}
              statuses={ticket.statuses}
            />
            <Drawer.Title>{ticket.title}</Drawer.Title>
          </Drawer.Header>
          <Body {...ticket} />
        </Drawer.Content>
      </Drawer.Frame>
    </Drawer>
  );
};

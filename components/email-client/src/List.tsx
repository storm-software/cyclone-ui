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

import { Avatar, AvatarGroup } from "@cyclone-ui/avatar";
import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { useNonce } from "@cyclone-ui/helpers/nonce";
import type { IconProps } from "@cyclone-ui/icons";
import {
  Archive,
  ArrowLeft,
  ChatRound,
  Email,
  EmailOpenMultiple,
  Exclamation,
  File,
  Filter,
  FilterRemove,
  Inbox,
  Outbox,
  Paperclip,
  Pencil,
  Pin,
  PinOff,
  Refresh,
  Search,
  Security,
  Send,
  Star,
  Trash
} from "@cyclone-ui/icons";
import { Pagination } from "@cyclone-ui/pagination";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { Skeleton } from "@cyclone-ui/skeleton";
import type { ViewProps } from "@tamagui/core";
import { isWeb, Text, View } from "@tamagui/core";
import type { ComponentType, ReactNode } from "react";
import { use, useState } from "react";
import { FilterRuleDrawer } from "./FilterRule";
import { EmailClientFiltersContext } from "./Filters";
import {
  EmailClientBar,
  EmailClientBarTitle,
  EmailClientConfirm,
  EmailClientEmptyState,
  EmailClientIconButton,
  EmailClientPill,
  getFolderIcon,
  useEmailClientPictures
} from "./parts";
import type {
  EmailClientCreateFolder,
  EmailClientEmail,
  EmailClientFilterRule,
  EmailClientFolder
} from "./types";
import {
  EMAIL_CLIENT_QUARANTINE_FOLDER,
  filterEmails,
  formatListDate,
  formatListDateTime,
  formatParticipants,
  getDisplayName,
  getFolderName,
  getSnippetText,
  hasAttachments,
  hasUnread,
  sortPinnedFirst,
  splitEmailList,
  splitHighlights
} from "./utils";

const EMPTY_STATES: Record<
  string,
  {
    icon: ComponentType<IconProps>;
    title: string;
    description: string;
    compose?: boolean;
  }
> = {
  inbox: {
    icon: Inbox,
    title: "Your inbox is empty",
    description:
      "New emails will appear here when they arrive. Send an email to get the conversation started.",
    compose: true
  },
  sent: {
    icon: Send,
    title: "No sent emails",
    description: "Emails you send will show up here.",
    compose: true
  },
  draft: {
    icon: File,
    title: "No drafts",
    description: "Emails you're still working on will be saved here.",
    compose: true
  },
  outbox: {
    icon: Outbox,
    title: "Outbox is empty",
    description:
      "Emails waiting to be delivered are held here until they are sent."
  },
  archive: {
    icon: Archive,
    title: "Archive is empty",
    description:
      "Move emails here to keep your inbox clean without deleting them."
  },
  trash: {
    icon: Trash,
    title: "Trash is empty",
    description:
      "Deleted emails will appear here. You can restore them or permanently delete them."
  }
};

const Highlighted = ({ text, query }: { text: string; query?: string }) =>
  query
    ? splitHighlights(text, query).map((part, index) =>
        part.match ? (
          <Text
            // eslint-disable-next-line react/no-array-index-key
            key={index}
            render="mark"
            theme="warning"
            backgroundColor="secondary"
            color="inherit"
            borderRadius="xs">
            {part.text}
          </Text>
        ) : (
          part.text
        )
      )
    : text;

// The hover wash stays solid under the action buttons and fades out over this
// distance to their left.
const ACTIONS_FADE_PX = 96;

interface RowProps {
  email: EmailClientEmail;
  selected: boolean;
  /** Highlights a search's terms and shows the email's folder. */
  query?: string;
  onSelect?: (email: EmailClientEmail) => void;
  onToggleStar?: (email: EmailClientEmail) => void;
  onToggleRead?: (email: EmailClientEmail) => void;
  onTogglePin?: (email: EmailClientEmail) => void;
  onCreateFilter?: (email: EmailClientEmail) => void;
  onQuarantine?: (email: EmailClientEmail) => void;
  onDelete?: (email: EmailClientEmail) => void;
}

const Row = ({
  email,
  selected,
  query,
  onSelect,
  onToggleStar,
  onToggleRead,
  onTogglePin,
  onCreateFilter,
  onQuarantine,
  onDelete
}: RowProps) => {
  const nonce = useNonce();
  const unread = hasUnread(email);
  const search = query !== undefined;
  const snippet = getSnippetText(email.snippet, search ? 120 : 100);
  const count = email.threadCount ?? 1;
  const sender = search
    ? getDisplayName(email.sender)
    : formatParticipants(email);
  const attached = hasAttachments(email);
  // One avatar per person in the conversation (the sender when there's no
  // list). Plain avatars: a details card would nest a button in the row's.
  const picture = useEmailClientPictures();
  const participants = search ? [] : splitEmailList(email.participants);
  const people = [
    ...new Map(
      (participants.length > 0 ? participants : [email.sender]).map(
        mailbox => [getDisplayName(mailbox), mailbox] as const
      )
    )
  ];

  return (
    <View
      role="listitem"
      className="cyclone-email-row"
      group="row"
      position="relative"
      flexDirection="row"
      alignItems="center"
      borderBottomWidth={1}
      borderBottomColor="hairline"
      backgroundColor={selected ? "primary/10" : "transparent hover:primary/5"}>
      {isWeb && (
        <style nonce={nonce} href="cyclone-email-row" precedence="cyclone-ui">
          {ROW_STYLES}
        </style>
      )}
      {email.starred || unread ? (
        <View
          aria-hidden={true}
          theme={email.starred ? "warning" : undefined}
          position="absolute"
          top={0}
          bottom={0}
          left={0}
          width={3}
          pointerEvents="none"
          backgroundColor={email.starred ? "primary" : "emphasis"}
        />
      ) : null}
      <View
        render="button"
        role="button"
        flex={1}
        minWidth={0}
        flexDirection="row"
        alignItems="center"
        gap="2xl"
        paddingVertical="3xl"
        paddingLeft="4xl"
        paddingRight="4xl"
        cursor="pointer"
        backgroundColor="transparent"
        borderWidth={0}
        outlineStyle="solid"
        outlineColor="primary"
        outlineOffset={-2}
        outlineWidth="0px focus-visible:2px"
        aria-current={selected || undefined}
        {...({ type: "button" } as object)}
        onPress={() => onSelect?.(email)}>
        {people.length > 1 ? (
          <AvatarGroup size="sm" max={2} aria-hidden={true}>
            {people.map(([name, mailbox]) => (
              <Avatar key={name} src={picture(mailbox)} name={name} />
            ))}
          </AvatarGroup>
        ) : (
          <Avatar
            size="sm"
            src={picture(people[0]![1])}
            name={people[0]![0]}
            aria-hidden={true}
          />
        )}
        <View flex={1} minWidth={0} flexDirection="column" gap="lg">
          <View flexDirection="row" alignItems="center" gap="xl">
            <BodyText
              size="sm"
              numberOfLines={1}
              flexShrink={1}
              color={unread ? "emphasis" : "ink"}
              fontWeight={unread ? "600" : undefined}>
              <Highlighted text={sender} query={query} />
            </BodyText>
            {count > 1 ? (
              <EmailClientPill
                icon={ChatRound}
                iconVariant="filled"
                backgroundColor="secondary"
                borderWidth={1}
                borderColor="hairline"
                aria-label={`${count} messages`}>
                {count}
              </EmailClientPill>
            ) : null}
            {search && email.folder ? (
              <EmailClientPill>{getFolderName(email.folder)}</EmailClientPill>
            ) : null}
            {email.hasDraft ? (
              <BodyText
                theme="warning"
                size="xs"
                color="primary"
                fontWeight="600">
                Draft
              </BodyText>
            ) : email.needsReply ? (
              <Text
                theme="warning"
                display="flex"
                color="primary"
                role="img"
                aria-label="Needs reply">
                <Exclamation
                  aria-hidden={true}
                  size={14}
                  color="data-red-emphasis"
                  variant="filled"
                />
              </Text>
            ) : null}
            {attached ? (
              <Text
                display="flex"
                color="subtle"
                marginLeft="auto"
                role="img"
                aria-label="Has attachments">
                <Paperclip aria-hidden={true} size={14} color="currentColor" />
              </Text>
            ) : null}
            {email.pinned ? (
              <Text
                display="flex"
                color="subtle"
                marginLeft={attached ? undefined : "auto"}
                role="img"
                aria-label="Pinned">
                <Pin
                  aria-hidden={true}
                  size={14}
                  color="currentColor"
                  variant="filled"
                  animated={true}
                />
              </Text>
            ) : null}
            {email.starred ? (
              <Text
                theme="warning"
                display="flex"
                color="primary"
                marginLeft={attached || email.pinned ? undefined : "auto"}
                role="img"
                aria-label="Starred">
                <Star
                  aria-hidden={true}
                  size={14}
                  color="currentColor"
                  variant="filled"
                  animated={true}
                />
              </Text>
            ) : null}
            <BodyText
              size="xs"
              color={unread ? "emphasis" : "subtle"}
              fontWeight={unread ? "600" : undefined}
              flexShrink={0}
              marginLeft={
                attached || email.pinned || email.starred ? undefined : "auto"
              }
              paddingLeft="lg"
              fontVariant={["tabular-nums"]}>
              <Text render="span" className="cyclone-email-date-short">
                {formatListDate(email.date)}
              </Text>
              {isWeb && (
                <Text render="span" className="cyclone-email-date-long">
                  {formatListDateTime(email.date)}
                </Text>
              )}
            </BodyText>
          </View>
          {search ? (
            <>
              <BodyText
                size="sm"
                numberOfLines={1}
                textAlign="left"
                color={unread ? "emphasis" : "ink"}
                fontWeight={unread ? "500" : undefined}>
                <Highlighted text={email.subject} query={query} />
              </BodyText>
              {snippet ? (
                <BodyText
                  size="xs"
                  numberOfLines={1}
                  color="subtle"
                  textAlign="left">
                  <Highlighted text={snippet} query={query} />
                </BodyText>
              ) : null}
            </>
          ) : (
            <BodyText
              size="sm"
              numberOfLines={1}
              color="subtle"
              textAlign="left">
              <BodyText
                render="span"
                size="sm"
                color={unread ? "emphasis" : "ink"}
                fontWeight={unread ? "500" : undefined}>
                {email.subject}
              </BodyText>
              {snippet ? ` — ${snippet}` : null}
            </BodyText>
          )}
        </View>
      </View>
      {onToggleRead ||
      onTogglePin ||
      onToggleStar ||
      onCreateFilter ||
      onQuarantine ||
      onDelete ? (
        <View
          position="absolute"
          right={0}
          top={0}
          bottom={0}
          flexDirection="row"
          alignItems="center"
          gap="lg"
          paddingLeft="2xl"
          paddingRight="2xl"
          pointerEvents="box-none"
          // Touch screens can't hover, and the buttons would cover the row (or
          // take taps unseen): the open email's toolbar has the same actions.
          display="flex touchable:none"
          opacity="0 group-hover/row:1 focus-within:1">
          {/* Solid behind the buttons; fades out toward the left. */}
          <View
            aria-hidden={true}
            position="absolute"
            top={0}
            right={0}
            bottom={0}
            left={-ACTIONS_FADE_PX}
            pointerEvents="none"
            style={{
              maskImage: `linear-gradient(to right, transparent, #000 ${ACTIONS_FADE_PX}px)`
            }}>
            <View position="absolute" inset={0} backgroundColor="canvas" />
            <View
              position="absolute"
              inset={0}
              backgroundColor={selected ? "primary/10" : "primary/5"}
            />
          </View>
          {onToggleRead ? (
            <EmailClientIconButton
              label={email.read ? "Mark unread" : "Mark read"}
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
              onPress={event => {
                // The row moves to (or from) the top; a click shouldn't
                // leave it focused there with its buttons showing. A keyboard
                // press (no pointer, `detail` 0) keeps focus.
                if ((event as unknown as { detail?: number }).detail !== 0) {
                  (
                    event.currentTarget as unknown as { blur?: () => void }
                  ).blur?.();
                }
                onTogglePin(email);
              }}>
              {email.pinned ? (
                <PinOff variant="regular" animated={true} />
              ) : (
                <Pin variant="regular" animated={true} />
              )}
            </EmailClientIconButton>
          ) : null}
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
          {onCreateFilter ? (
            <EmailClientIconButton
              label="Create filter"
              onPress={() => onCreateFilter(email)}>
              <Filter />
            </EmailClientIconButton>
          ) : null}
          {onQuarantine &&
          email.folder !== EMAIL_CLIENT_QUARANTINE_FOLDER.id ? (
            <EmailClientIconButton
              label="Quarantine"
              onPress={() => onQuarantine(email)}>
              <Security />
            </EmailClientIconButton>
          ) : null}
          {onDelete ? (
            <EmailClientIconButton
              label="Delete"
              theme="danger"
              onPress={() => onDelete(email)}>
              <Trash />
            </EmailClientIconButton>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

// The date gains its time (and `Today`) once the row has room: the list
// panel resizes, so this follows the row's width, not the viewport's.
const ROW_STYLES = `
.cyclone-email-row { container-type: inline-size; }
.cyclone-email-date-long { display: none !important; }
@container (min-width: 480px) {
  .cyclone-email-date-short { display: none !important; }
  .cyclone-email-date-long { display: inline !important; }
}
`;

// The arrow turns counter-clockwise, as it points: once per press, and on a
// loop while refreshing. Off for reduced motion.
const REFRESH_STYLES = `
@keyframes cyclone-email-refresh { to { transform: rotate(-360deg); } }
.cyclone-email-refresh-once svg { animation: cyclone-email-refresh 600ms ease-in-out; }
.cyclone-email-refresh-loop svg { animation: cyclone-email-refresh 1s linear infinite; }
@media (prefers-reduced-motion: reduce) {
  .cyclone-email-refresh-once svg, .cyclone-email-refresh-loop svg { animation: none; }
}
`;

const RefreshButton = ({
  refreshing,
  onRefresh
}: {
  refreshing: boolean;
  onRefresh: () => void;
}) => {
  const nonce = useNonce();
  const [spinning, setSpinning] = useState(false);

  return (
    <>
      {isWeb && (
        <style
          nonce={nonce}
          href="cyclone-email-refresh"
          precedence="cyclone-ui">
          {REFRESH_STYLES}
        </style>
      )}
      <EmailClientIconButton
        label={refreshing ? "Refreshing..." : "Refresh"}
        disabled={refreshing}
        // Muted at rest; full color on hover, press, and while it spins or
        // refreshes (over the disabled color).
        color={spinning || refreshing ? "primary" : "emphasis"}
        className={
          refreshing
            ? "cyclone-email-refresh-loop"
            : spinning
              ? "cyclone-email-refresh-once"
              : undefined
        }
        // A loop that starts mid-spin ends it, so it doesn't spin again after.
        {...({
          onAnimationEnd: () => setSpinning(false),
          onAnimationIteration: () => setSpinning(false)
        } as object)}
        onPress={() => {
          setSpinning(true);
          onRefresh();
        }}>
        <Refresh />
      </EmailClientIconButton>
    </>
  );
};

const ListSkeleton = () => (
  <View aria-busy={true} aria-label="Loading emails" paddingVertical="lg">
    {Array.from({ length: 8 }, (_, index) => (
      <View
        key={index}
        flexDirection="row"
        alignItems="center"
        gap="3xl"
        paddingHorizontal="4xl"
        paddingVertical="3xl"
        borderBottomWidth={1}
        borderBottomColor="hairline">
        <View flex={1} gap="xl">
          <View flexDirection="row" gap="xl">
            <Skeleton width={96} height={12} />
            <Skeleton flex={1} height={12} />
            <Skeleton width={48} height={12} />
          </View>
          <Skeleton width="75%" height={10} />
        </View>
      </View>
    ))}
  </View>
);

interface PagedProps {
  /** The number of emails or conversations across every page. */
  totalCount?: number;
  /** The open page, from 0. */
  pageIndex?: number;
  /** @default 25 */
  pageSize?: number;
  /** Shows page buttons when there's more than one page. */
  onPageChange?: (pageIndex: number) => void;
}

const Pager = ({
  totalCount = 0,
  pageIndex = 0,
  pageSize = 25,
  onPageChange
}: PagedProps) =>
  onPageChange && totalCount > pageSize ? (
    <View
      render="nav"
      aria-label="Pages"
      flexDirection="row"
      flexWrap="wrap"
      alignItems="center"
      justifyContent="space-between"
      gap="2xl"
      flexShrink={0}
      paddingHorizontal="4xl"
      paddingVertical="2xl"
      borderTopWidth={1}
      borderTopColor="hairline">
      <BodyText size="sm" color="emphasis" fontVariant={["tabular-nums"]}>
        Showing {pageIndex * pageSize + 1}–
        {Math.min(totalCount, (pageIndex + 1) * pageSize)} of {totalCount}
      </BodyText>
      <Pagination
        hideText={true}
        size="sm"
        buttonWidth="8xl"
        pageCount={Math.ceil(totalCount / pageSize)}
        pageIndex={pageIndex}
        setPageIndex={onPageChange}
      />
    </View>
  ) : null;

interface RowActions {
  /** The open email's id, highlighted in the list. */
  selectedId?: string | null;
  onSelect?: (email: EmailClientEmail) => void;
}

export interface EmailClientListProps
  extends ViewProps, PagedProps, RowActions {
  /** The folder's name, such as `Inbox`. Defaults to the folder's. */
  title?: string;
  /** The folder's id, which picks the empty state. */
  folder?: string;
  emails: EmailClientEmail[];
  /** Shows placeholders while there are no emails yet. */
  loading?: boolean;
  /** Spins the refresh button. */
  refreshing?: boolean;
  /** Shows a refresh button. */
  onRefresh?: () => void;
  /** Shows a star or remove-star button on hover. */
  onToggleStar?: (email: EmailClientEmail) => void;
  /** Shows a mark read or unread button on hover. */
  onToggleRead?: (email: EmailClientEmail) => void;
  /**
   * Shows a pin or unpin button on hover. Pinned emails list first (on a
   * page; a paged consumer should sort them first before paging).
   */
  onTogglePin?: (email: EmailClientEmail) => void;
  /**
   * Shows a Quarantine button on hover (not in the Quarantine folder), to
   * move a suspicious email there by hand.
   */
  onQuarantine?: (email: EmailClientEmail) => void;
  /** Shows a delete button on hover, which asks to confirm. */
  onDelete?: (email: EmailClientEmail) => void;
  /**
   * Shows a Create filter button on hover, which opens a drawer to create a
   * filter rule starting from the email's sender. Return a promise to show
   * "Saving..." until it settles; if it rejects, its message shows.
   * `applyToExisting` is the drawer's "Apply to existing messages" checkbox.
   */
  onCreateFilterRule?: (
    rule: EmailClientFilterRule,
    email: EmailClientEmail,
    applyToExisting: boolean
  ) => void | Promise<void>;
  /** The folders a filter rule can move emails to. */
  folders?: EmailClientFolder[];
  /**
   * Shows a New folder button in the Create filter drawer, under Move to.
   * Return the new folder's id to move the emails to it.
   */
  onCreateFolder?: EmailClientCreateFolder;
  /** Shows a Compose button in the inbox, sent and drafts empty states. */
  onCompose?: () => void;
  /** Replaces the empty state. */
  empty?: ReactNode;
}

/**
 * A folder's emails: a header with the folder's name, conversation count and
 * a refresh button, a row per email or conversation that matches the
 * client's filters (see the `Header`'s `filterable`) (participants,
 * message count, draft, needs-reply, attachment, pin and star markers, date,
 * subject and snippet, with read, pin, star, create filter and delete buttons on hover; pinned emails
 * first), placeholders while it
 * loads, an empty state for each system folder and page buttons.
 */
export const List = ({
  title,
  folder = "inbox",
  emails,
  totalCount,
  loading = false,
  refreshing = false,
  onRefresh,
  selectedId,
  onSelect,
  onToggleStar,
  onToggleRead,
  onTogglePin,
  onDelete,
  onQuarantine,
  onCreateFilterRule,
  folders,
  onCreateFolder,
  onCompose,
  empty,
  pageIndex,
  pageSize,
  onPageChange,
  ...props
}: EmailClientListProps) => {
  const name = title ?? getFolderName(folder);
  const state: (typeof EMPTY_STATES)[string] = EMPTY_STATES[folder] ?? {
    icon: Email,
    title: "No emails",
    description: "This folder is empty."
  };
  const { filters, setFilters } = use(EmailClientFiltersContext);
  const shown = sortPinnedFirst(filterEmails(emails, filters));
  const count = totalCount ?? emails.length;
  // Kept after the dialog closes, so its text doesn't change as it fades.
  const [deleting, setDeleting] = useState<EmailClientEmail | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [filtering, setFiltering] = useState<EmailClientEmail | null>(null);

  return (
    <View flex={1} minHeight={0} flexDirection="column" {...props}>
      <EmailClientBar gap="2xl" justifyContent="space-between">
        <EmailClientBarTitle icon={getFolderIcon(folder)}>
          {name}
        </EmailClientBarTitle>
        <View flexDirection="row" alignItems="center" gap="lg" flexShrink={0}>
          {count > 0 ? (
            <BodyText
              size="sm"
              color="emphasis"
              display="flex max-sm:none"
              fontVariant={["tabular-nums"]}>
              {filters.length > 0 && totalCount === undefined
                ? `${shown.length} of `
                : ""}
              {count} conversation{count === 1 ? "" : "s"}
            </BodyText>
          ) : null}
          {onRefresh ? (
            <RefreshButton refreshing={refreshing} onRefresh={onRefresh} />
          ) : null}
        </View>
      </EmailClientBar>
      <ScrollView size="lg" flex={1} minHeight={0} backgroundColor="canvas">
        {shown.length > 0 ? (
          <View role="list" aria-label={name}>
            {shown.map(email => (
              <Row
                key={email.id}
                email={email}
                selected={email.id === selectedId}
                onSelect={onSelect}
                onToggleStar={onToggleStar}
                onToggleRead={onToggleRead}
                onTogglePin={onTogglePin}
                onCreateFilter={onCreateFilterRule ? setFiltering : undefined}
                onQuarantine={onQuarantine}
                onDelete={
                  onDelete
                    ? item => {
                        setDeleting(item);
                        setConfirming(true);
                      }
                    : undefined
                }
              />
            ))}
          </View>
        ) : loading ? (
          <ListSkeleton />
        ) : filters.length > 0 ? (
          <EmailClientEmptyState
            icon={FilterRemove}
            title="No matching conversations"
            description="Nothing here matches the filters. Change or remove one to see more."
            action={
              <Button size="sm" onPress={() => setFilters(() => [])}>
                <Button.Text>Clear filters</Button.Text>
              </Button>
            }
          />
        ) : (
          (empty ?? (
            <EmailClientEmptyState
              icon={state.icon}
              title={state.title}
              description={state.description}
              action={
                state.compose && onCompose ? (
                  <Button variant="primary" size="sm" onPress={onCompose}>
                    <Button.Icon>
                      <Pencil animated={true} />
                    </Button.Icon>
                    <Button.Text>Compose</Button.Text>
                  </Button>
                ) : null
              }
            />
          ))
        )}
      </ScrollView>
      <Pager
        totalCount={totalCount}
        pageIndex={pageIndex}
        pageSize={pageSize}
        onPageChange={onPageChange}
      />
      {onDelete ? (
        <EmailClientConfirm
          open={confirming}
          onOpenChange={setConfirming}
          title="Delete Email"
          description={`Are you sure you want to delete "${deleting?.subject || "(no subject)"}"?`}
          action="Delete"
          onConfirm={() => {
            if (deleting) {
              onDelete(deleting);
            }
          }}
        />
      ) : null}
      {onCreateFilterRule ? (
        <FilterRuleDrawer
          open={filtering !== null}
          onOpenChange={open => !open && setFiltering(null)}
          email={filtering}
          folders={folders}
          onCreateFolder={onCreateFolder}
          onSave={async (rule, applyToExisting) => {
            if (filtering) {
              await onCreateFilterRule(rule, filtering, applyToExisting);
            }
          }}
        />
      ) : null}
    </View>
  );
};

export interface EmailClientSearchResultsProps
  extends ViewProps, PagedProps, RowActions {
  /** The search, whose free-text words are highlighted in the results. */
  query: string;
  results: EmailClientEmail[];
  /** Shows placeholders instead of the results. */
  loading?: boolean;
  /** Shows a back button, such as to the inbox. */
  onBack?: () => void;
}

/**
 * A search's results: a header with a back button and the result count, a
 * row per email with the matched words highlighted and the email's folder,
 * and an empty state with tips on the search operators.
 */
export const SearchResults = ({
  query,
  results,
  totalCount,
  loading = false,
  onBack,
  selectedId,
  onSelect,
  pageIndex,
  pageSize,
  onPageChange,
  ...props
}: EmailClientSearchResultsProps) => {
  const { filters } = use(EmailClientFiltersContext);
  const shown = filterEmails(results, filters);
  const count =
    totalCount ?? (filters.length > 0 ? shown.length : results.length);

  return (
    <View flex={1} minHeight={0} flexDirection="column" {...props}>
      <EmailClientBar gap="xl">
        {onBack ? (
          <EmailClientIconButton label="Back to inbox" onPress={onBack}>
            <ArrowLeft />
          </EmailClientIconButton>
        ) : null}
        <View flex={1} minWidth={0} gap="xs">
          <EmailClientBarTitle icon={Search}>
            Search Results
          </EmailClientBarTitle>
          {loading ? null : (
            <BodyText size="xs" color="subtle" numberOfLines={1}>
              {count} result{count === 1 ? "" : "s"}
              {query ? ` for "${query}"` : ""}
            </BodyText>
          )}
        </View>
      </EmailClientBar>
      <ScrollView size="lg" flex={1} minHeight={0} backgroundColor="canvas">
        {loading ? (
          <ListSkeleton />
        ) : shown.length > 0 ? (
          <View role="list" aria-label="Search results">
            {shown.map(email => (
              <Row
                key={email.id}
                email={email}
                query={query}
                selected={email.id === selectedId}
                onSelect={onSelect}
              />
            ))}
          </View>
        ) : (
          <EmailClientEmptyState
            icon={Search}
            title="No results found"
            description={
              query
                ? `Nothing matched "${query}". Try different keywords or check your spelling.`
                : "Enter a search term to find emails by subject, sender, or content."
            }>
            {query ? (
              <BodyText
                size="xs"
                color="subtle"
                textAlign="center"
                maxWidth={360}>
                Tip: Use operators like from:name, is:unread, has:attachment,
                before:2025-01-01
              </BodyText>
            ) : null}
          </EmailClientEmptyState>
        )}
      </ScrollView>
      <Pager
        totalCount={totalCount}
        pageIndex={pageIndex}
        pageSize={pageSize}
        onPageChange={onPageChange}
      />
    </View>
  );
};

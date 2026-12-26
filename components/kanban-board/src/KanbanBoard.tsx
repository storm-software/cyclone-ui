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
import type { ChangeTicketBaseProps } from "@cyclone-ui/change-ticket";
import {
  ChangeTicketDrawer,
  ChangeTicketPriorityIcon,
  getChangeTicketPriorityTone
} from "@cyclone-ui/change-ticket";
import { ChatRound, DragVertical } from "@cyclone-ui/icons";
import type { ScrollViewProps } from "@cyclone-ui/scroll-view";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { Tooltip } from "@cyclone-ui/tooltip";
import type { ViewProps } from "@tamagui/core";
import { isWeb, Text, View } from "@tamagui/core";
import { withStaticProperties } from "@tamagui/helpers";
import type { DragEvent, KeyboardEvent, ReactNode } from "react";
import {
  Children,
  createContext,
  isValidElement,
  use,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useState
} from "react";

// A stable empty default, so the props' identity doesn't change each render.
const NONE: never[] = [];

/**
 * The ticket a card shows, and the drawer opens. The board sets its status
 * (from the card's lane) and the drawer's Move to buttons (one per lane).
 */
export type KanbanBoardTicket = Omit<
  ChangeTicketBaseProps,
  "status" | "statuses" | "onStatusChange"
> & {
  /** The ticket's reference, such as "BUG-118"; unique on the board. */
  ticketId: string;
};

/** A card's move, by dragging it or from its drawer's Move to buttons. */
export interface KanbanBoardMove {
  ticketId: string;
  /** The `value` of the lane it left. */
  from: string;
  /** The `value` of the lane it moved to, which can be `from`. */
  to: string;
  /** Its position among the other cards of `to`, from 0. */
  index: number;
}

export interface KanbanBoardProps extends Omit<
  ViewProps,
  "children" | "draggable"
> {
  /** The `KanbanBoard.Lane`s, in order. */
  children?: ReactNode;
  /**
   * Lets cards be dragged to another lane or place (on the web). Set `false`
   * to turn dragging off for every card; `KanbanBoard.Card` turns it off for
   * one. Cards still move from their drawer's Move to buttons.
   *
   * @defaultValue true
   */
  draggable?: boolean;
  /**
   * Called when a card is dropped somewhere new or moved from its drawer.
   * The board doesn't move cards itself: render them in their new lane and
   * order. Without it, cards can't be dragged and the drawer has no Move to
   * buttons.
   */
  onCardMove?: (move: KanbanBoardMove) => void;
}

export interface KanbanBoardLaneProps extends Omit<ViewProps, "children"> {
  /** Identifies the lane in `KanbanBoardMove`, and is the tickets' status. */
  value: string;
  /** The heading, and the label of its Move to button. */
  title: string;
  /** The lane's `KanbanBoard.Card`s, in order. */
  children?: ReactNode;
}

export interface KanbanBoardCardProps extends Omit<
  ViewProps,
  "children" | "draggable"
> {
  ticket: KanbanBoardTicket;
  /**
   * Set `false` to keep this card from being dragged. It still opens, and
   * moves from its drawer's Move to buttons.
   *
   * @defaultValue true
   */
  draggable?: boolean;
}

interface Drag {
  ticketId: string;
  /** The lane it was dragged from. */
  from: string;
  /** Its position in that lane. */
  index: number;
}

interface Drop {
  lane: string;
  index: number;
  /** The card it would land before; `null` at the end of the lane. */
  before: string | null;
}

interface KanbanBoardContextValue {
  /** Prefixes the cards' element ids, which stay the same across lanes. */
  idPrefix: string;
  /** Whether cards can be dragged at all. */
  canDrag: boolean;
  openTicketId?: string;
  openTicket: (ticket: KanbanBoardTicket, lane: string) => void;
  syncTicket: (ticket: KanbanBoardTicket, lane: string) => void;
  drag: Drag | null;
  drop: Drop | null;
  setDrag: (drag: Drag | null) => void;
  setDrop: (drop: Drop | null) => void;
  /** Ends a drag, dropped or not. */
  endDrag: () => void;
  onCardMove?: (move: KanbanBoardMove) => void;
}

const KanbanBoardContext = createContext<KanbanBoardContextValue | null>(null);

const useKanbanBoard = () => {
  const context = use(KanbanBoardContext);
  if (!context) {
    throw new Error("KanbanBoard parts must be rendered in a KanbanBoard.");
  }

  return context;
};

const LaneContext = createContext("");

const CARD_ATTRIBUTE = "data-kanban-card";
const LANE_ATTRIBUTE = "data-kanban-lane";

const LaneScroller = ({ children }: { children: ReactNode }) =>
  isWeb ? (
    children
  ) : (
    <ScrollView size="lg" flexGrow={0} nestedScrollEnabled={true}>
      {children}
    </ScrollView>
  );

/**
 * Where a card dragged over `laneElement` at `clientY` would land: before the
 * first other card whose middle is below the pointer.
 */
const getDrop = (
  laneElement: HTMLElement,
  clientY: number,
  ticketId: string,
  lane: string
): Drop => {
  const cards = Array.from(
    laneElement.querySelectorAll<HTMLElement>(`[${CARD_ATTRIBUTE}]`)
  ).filter(card => card.getAttribute(CARD_ATTRIBUTE) !== ticketId);
  const index = cards.findIndex(card => {
    const { top, height } = card.getBoundingClientRect();

    return clientY < top + height / 2;
  });

  return index === -1
    ? { lane, index: cards.length, before: null }
    : { lane, index, before: cards[index]!.getAttribute(CARD_ATTRIBUTE) };
};

// Half the gap between cards above a card, or below the last one.
const DropLine = ({ top }: { top: string }) => (
  <View
    aria-hidden={true}
    theme="brand"
    position="absolute"
    left={0}
    right={0}
    top={top}
    height={2}
    marginTop={-1}
    borderRadius="full"
    backgroundColor="primary"
    pointerEvents="none"
  />
);

const KanbanBoardLane = ({
  value,
  title,
  children,
  ...props
}: KanbanBoardLaneProps) => {
  const { canDrag, drag, drop, setDrop, endDrag, onCardMove } =
    useKanbanBoard();
  const headingId = useId();
  const count = Children.toArray(children).length;
  const isTarget = drag !== null && drop?.lane === value;

  // The lane takes the drop anywhere over it, header included.
  const dropHandlers = canDrag
    ? {
        onDragOver: (event: DragEvent<HTMLElement>) => {
          // Not a card's drag, such as a file from the desktop.
          if (!drag) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
          setDrop(
            getDrop(event.currentTarget, event.clientY, drag.ticketId, value)
          );
        },
        onDragLeave: (event: DragEvent<HTMLElement>) => {
          if (
            drop?.lane === value &&
            !event.currentTarget.contains(event.relatedTarget as Node | null)
          ) {
            setDrop(null);
          }
        },
        onDrop: (event: DragEvent<HTMLElement>) => {
          if (!drag) return;
          event.preventDefault();
          // From the pointer, not `drop`, which can lag the last `dragover`.
          const { index } = getDrop(
            event.currentTarget,
            event.clientY,
            drag.ticketId,
            value
          );
          endDrag();
          if (value !== drag.from || index !== drag.index) {
            onCardMove?.({
              ticketId: drag.ticketId,
              from: drag.from,
              to: value,
              index
            });
          }
        }
      }
    : undefined;

  return (
    <LaneContext value={value}>
      <View
        role="group"
        aria-labelledby={headingId}
        {...{ [LANE_ATTRIBUTE]: value }}
        flexDirection="column"
        width={280}
        flexShrink={0}
        borderRadius="container"
        borderWidth={1}
        borderColor="hairline"
        backgroundColor="surface"
        {...(dropHandlers as object)}
        {...props}>
        <View
          render="header"
          flexDirection="row"
          alignItems="baseline"
          gap="lg"
          paddingHorizontal="3xl"
          paddingVertical="xl">
          <BodyText
            id={headingId}
            render="h3"
            size="md"
            color="emphasis"
            fontWeight="medium"
            numberOfLines={1}
            flexShrink={1}>
            {title}
          </BodyText>
          <BodyText render="span" size="md" color="ink" fontWeight="normal">
            {count}
          </BodyText>
        </View>
        <View
          flex={1}
          minHeight={120}
          margin="md"
          marginTop={0}
          padding="lg"
          borderRadius="lg"
          borderWidth={1}
          borderColor={isTarget ? "hairline-hovered" : "hairline"}
          backgroundColor="canvas"
          // A native view doesn't scroll its overflow.
          {...(isWeb ? { overflowY: "auto" } : { flexBasis: "auto" })}>
          <LaneScroller>
            <View role="list" aria-labelledby={headingId} gap="lg">
              {children}
            </View>
          </LaneScroller>
          {isTarget && drop?.before === null ? (
            <View position="relative">
              <DropLine
                top={count === 0 ? "0px" : "calc(var(--t-space-lg) / 2)"}
              />
            </View>
          ) : null}
        </View>
      </View>
    </LaneContext>
  );
};

const KanbanBoardCard = ({
  ticket,
  draggable = true,
  ...props
}: KanbanBoardCardProps) => {
  const board = useKanbanBoard();
  const lane = use(LaneContext);
  const {
    ticketId,
    title,
    priority,
    estimate,
    assignee,
    comments = NONE
  } = ticket;
  const tone = priority ? getChangeTicketPriorityTone(priority) : null;
  const isOpen = board.openTicketId === ticketId;
  const canDrag = board.canDrag && draggable;
  const isDragging = board.drag?.ticketId === ticketId;
  const dropBefore =
    board.drag !== null &&
    board.drop?.lane === lane &&
    board.drop.before === ticketId;

  const { syncTicket } = board;
  // Keeps the open drawer on this card's latest details and lane.
  useEffect(() => {
    if (isOpen) syncTicket(ticket, lane);
  }, [isOpen, ticket, lane, syncTicket]);

  const open = () => board.openTicket(ticket, lane);

  const dragHandlers = canDrag
    ? {
        draggable: true,
        onDragStart: (event: DragEvent<HTMLElement>) => {
          event.dataTransfer.effectAllowed = "move";
          // Firefox won't start a drag without data.
          event.dataTransfer.setData("text/plain", ticketId);
          const cards = Array.from(
            event.currentTarget
              .closest(`[${LANE_ATTRIBUTE}]`)
              ?.querySelectorAll(`[${CARD_ATTRIBUTE}]`) ?? []
          );
          const next = {
            ticketId,
            from: lane,
            index: Math.max(cards.indexOf(event.currentTarget), 0)
          };
          // After the browser takes its drag image, which would otherwise
          // show the card faded, and Chrome cancels a drag whose card
          // changes as it starts.
          requestAnimationFrame(() => board.setDrag(next));
        },
        onDragEnd: board.endDrag
      }
    : undefined;

  return (
    <View
      role="listitem"
      position="relative"
      {...{ [CARD_ATTRIBUTE]: ticketId }}
      opacity={isDragging ? 0.5 : 1}
      {...(dragHandlers as object)}
      {...props}>
      {dropBefore ? <DropLine top="calc(var(--t-space-lg) / -2)" /> : null}
      <View
        // The same in any lane, so focus can come back to the card after
        // its drawer moved it.
        id={`${board.idPrefix}${ticketId}`}
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        gap="md"
        padding="xl"
        borderRadius="md"
        borderWidth={1}
        borderColor="hairline hover:hairline-hovered"
        backgroundColor={isOpen ? "floating" : "surface hover:elevated"}
        cursor={canDrag ? "grab" : "pointer"}
        outlineStyle="none"
        boxShadow="none focus-visible:ring-offset"
        transition="200ms"
        onPress={open}
        onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
          if (event.key === "Enter" || event.key === " ") {
            // Space would also scroll the lane.
            event.preventDefault();
            open();
          }
        }}>
        <View flexDirection="row" alignItems="center" gap="lg">
          {priority && tone ? (
            <Tooltip placement="top">
              <Tooltip.Trigger
                asChild={true}
                disablePressTrigger={true}
                aria-expanded={undefined}>
                <View
                  role="img"
                  aria-label={`Priority: ${tone.label}`}>
                  <ChangeTicketPriorityIcon priority={priority} />
                </View>
              </Tooltip.Trigger>
              <Tooltip.Content>
                <BodyText
                  size="xs"
                  theme={tone.theme}
                  color={tone.color}
                  paddingVertical="sm"
                  paddingHorizontal="lg">
                  {tone.label}
                </BodyText>
              </Tooltip.Content>
            </Tooltip>
          ) : null}
          <BodyText
            render="span"
            size="sm"
            color="ink"
            fontFamily="code"
            fontWeight="normal"
            lineHeight={1.6}
            flex={1}
            numberOfLines={1}>
            {ticketId}
          </BodyText>
          {canDrag ? (
            <Text display="flex" color="ink" aria-hidden={true}>
              <DragVertical size={16} color="currentColor" animated={false} />
            </Text>
          ) : null}
        </View>
        <BodyText size="md" color="emphasis" fontWeight="medium">
          {title}
        </BodyText>
        {estimate !== undefined || comments.length > 0 || assignee ? (
          <View flexDirection="row" alignItems="center" gap="lg">
            {estimate === undefined ? null : (
              <View paddingHorizontal="md">
                <BodyText
                  render="span"
                  size="sm"
                  color="ink"
                  fontWeight="normal"
                  aria-label={`${estimate} ${estimate === 1 ? "point" : "points"}`}>
                  {`${estimate} pts`}
                </BodyText>
              </View>
            )}
            {comments.length > 0 ? (
              <View
                flexDirection="row"
                alignItems="center"
                gap="xs"
                aria-label={`${comments.length} ${comments.length === 1 ? "comment" : "comments"}`}>
                <Text display="flex" color="ink" aria-hidden={true}>
                  <ChatRound size={14} color="currentColor" animated={false} />
                </Text>
                <BodyText
                  render="span"
                  size="sm"
                  color="ink"
                  fontWeight="normal"
                  aria-hidden={true}>
                  {comments.length}
                </BodyText>
              </View>
            ) : null}
            {assignee ? (
              <Avatar
                size="xs"
                name={assignee.name}
                src={assignee.avatar}
                marginLeft="auto"
              />
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
};

/**
 * A board of lanes, such as To do, In progress and Done, of small cards for
 * change tickets. Cards can be dragged to another lane or place (on the web),
 * unless the board or the card turns it off. Pressing a card opens its
 * `ChangeTicket` in a drawer, with Move to buttons for the lanes.
 */
const KanbanBoardFrame = ({
  children,
  draggable = true,
  onCardMove,
  ...props
}: KanbanBoardProps) => {
  const boardId = useId();
  const [opened, setOpened] = useState<{
    ticket: KanbanBoardTicket;
    lane: string;
  } | null>(null);
  const [open, setOpen] = useState(false);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [dropState, setDropState] = useState<Drop | null>(null);

  // The drawer's Move to buttons, and where they put a card: at the end.
  const lanes = Children.toArray(children).flatMap(child =>
    isValidElement<KanbanBoardLaneProps>(child) &&
    child.type === KanbanBoardLane
      ? [
          {
            value: child.props.value,
            label: child.props.title,
            count: Children.toArray(child.props.children).length
          }
        ]
      : []
  );

  const openTicket = useCallback((ticket: KanbanBoardTicket, lane: string) => {
    setOpened({ ticket, lane });
    setOpen(true);
  }, []);
  const syncTicket = useCallback(
    (ticket: KanbanBoardTicket, lane: string) =>
      setOpened(current =>
        current?.ticket.ticketId === ticket.ticketId
          ? { ticket, lane }
          : current
      ),
    []
  );
  // `dragover` fires every few milliseconds; only a new spot re-renders.
  const setDrop = useCallback(
    (next: Drop | null) =>
      setDropState(current =>
        current?.lane === next?.lane &&
        current?.index === next?.index &&
        current?.before === next?.before
          ? current
          : next
      ),
    []
  );
  const endDrag = useCallback(() => {
    setDrag(null);
    setDropState(null);
  }, []);

  const openTicketId = open ? opened?.ticket.ticketId : undefined;
  const canDrag = isWeb && draggable && Boolean(onCardMove);
  const context = useMemo(
    () => ({
      idPrefix: boardId,
      canDrag,
      openTicketId,
      openTicket,
      syncTicket,
      drag,
      drop: dropState,
      setDrag,
      setDrop,
      endDrag,
      onCardMove
    }),
    [
      boardId,
      canDrag,
      openTicketId,
      openTicket,
      syncTicket,
      drag,
      dropState,
      setDrop,
      endDrag,
      onCardMove
    ]
  );

  return (
    <KanbanBoardContext value={context}>
      {isWeb ? (
        <View
          flexDirection="row"
          alignItems="stretch"
          gap="2xl"
          overflowX="auto"
          {...props}>
          {children}
        </View>
      ) : (
        <ScrollView
          size="lg"
          horizontal={true}
          {...(props as Partial<ScrollViewProps>)}>
          <View flexDirection="row" alignItems="stretch" gap="2xl">
            {children}
          </View>
        </ScrollView>
      )}
      {opened ? (
        <ChangeTicketDrawer
          {...opened.ticket}
          status={opened.lane}
          statuses={lanes}
          onStatusChange={
            onCardMove
              ? to =>
                  onCardMove({
                    ticketId: opened.ticket.ticketId,
                    from: opened.lane,
                    to,
                    index: lanes.find(lane => lane.value === to)?.count ?? 0
                  })
              : undefined
          }
          open={open}
          onOpenChange={setOpen}
        />
      ) : null}
    </KanbanBoardContext>
  );
};

export const KanbanBoard = withStaticProperties(KanbanBoardFrame, {
  Lane: KanbanBoardLane,
  Card: KanbanBoardCard
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`KanbanBoard.Lane` is undefined on the server).
 */
export { KanbanBoardCard, KanbanBoardLane };

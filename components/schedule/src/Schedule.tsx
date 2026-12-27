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
import type { ButtonProps } from "@cyclone-ui/button";
import { Button } from "@cyclone-ui/button";
import { Calendar, ChevronLeft, ChevronRight, Plus } from "@cyclone-ui/icons";
import { MobilePage, useMobilePage } from "@cyclone-ui/mobile-page";
import { ScrollView } from "@cyclone-ui/scroll-view";
import type { ClientFileResult } from "@cyclone-ui/state";
import { ToggleText } from "@cyclone-ui/toggle";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import type { UserPickerUser } from "@cyclone-ui/user-picker";
import type { ViewProps } from "@tamagui/core";
import { isWeb, useMedia, View, withStaticProperties } from "@tamagui/core";
import { useControllableState } from "@tamagui/use-controllable-state";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { ScheduleEventDrawer } from "./ScheduleEventDrawer";
import { ScheduleEventModal } from "./ScheduleEventModal";
import type {
  ScheduleDateInput,
  ScheduleEventLayout,
  ScheduleView
} from "./utils";
import {
  formatDateRange,
  formatScheduleMonth,
  formatScheduleRange,
  getScheduleDays,
  isSameDay,
  layoutScheduleDay,
  stepScheduleDate
} from "./utils";

export interface ScheduleEvent {
  id: string;
  title: string;
  start: ScheduleDateInput;
  end: ScheduleDateInput;
  /**
   * The theme of the event's block, such as `danger` or `discovery`.
   *
   * @defaultValue "brand"
   */
  theme?: string;
  /** Who is invited: addresses, or `Name <address>`. */
  attendees?: string[];
  /** Where to meet, such as a video call link. */
  link?: string;
  /** What to read before joining. */
  notes?: string;
  /**
   * The agenda or brief. An `unsafe` file shows no thumbnail and asks for
   * confirmation before it's opened or downloaded.
   */
  attachments?: (ClientFileResult & { unsafe?: boolean })[];
}

export interface ScheduleProps extends ViewProps {
  /** The events. Makes the schedule controlled. */
  events?: ScheduleEvent[];
  /** The initial events when uncontrolled. */
  defaultEvents?: ScheduleEvent[];
  /** Called with the new list when an event is added, edited or removed. */
  onEventsChange?: (events: ScheduleEvent[]) => void;
  /** The day shown, or a day in the week shown. Makes the date controlled. */
  date?: ScheduleDateInput;
  /**
   * The initial date when uncontrolled.
   *
   * @defaultValue Today
   */
  defaultDate?: ScheduleDateInput;
  onDateChange?: (date: Date) => void;
  /** Shows one day or its week. Makes the view controlled. */
  view?: ScheduleView;
  /** @defaultValue "week", or "day" on a phone-width screen */
  defaultView?: ScheduleView;
  onViewChange?: (view: ScheduleView) => void;
  /**
   * The first hour on the rail.
   *
   * @defaultValue 0
   */
  startHour?: number;
  /**
   * The hour the day ends, after the last one on the rail.
   *
   * @defaultValue 24
   */
  endHour?: number;
  /**
   * The hour the grid first scrolls to, when the rail is taller than the
   * schedule.
   *
   * @defaultValue 8
   */
  scrollToHour?: number;
  /**
   * Shows Saturday and Sunday.
   *
   * @defaultValue false
   */
  weekends?: boolean;
  /** Called when an event is pressed, as its details drawer opens. */
  onEventPress?: (event: ScheduleEvent) => void;
  /** The locale for dates and times. Defaults to the browser's. */
  locale?: string;
  /**
   * People the appointment form's Attendees field suggests by name or
   * address, with their avatars. The details drawer shows attendees who are
   * one of them by name.
   */
  users?: readonly UserPickerUser[];
  /**
   * The color of the chrome: the header around the grid. A color token or a
   * CSS color.
   *
   * @defaultValue "elevated", or "floating" directly inside a `MobilePage`
   */
  chromeColor?: string;
  /**
   * Drawn behind the chrome, over `chromeColor`, such as a
   * `<TopographicBackground />` or an SVG. It fills the schedule; the grid
   * covers the rest.
   */
  chromeBackground?: ReactNode;
  /**
   * Fills the page edge to edge: drops the outer border and rounded corners,
   * for a full-screen layout.
   *
   * @defaultValue false
   */
  fullScreen?: boolean;
  /**
   * Custom header actions, such as `Schedule.HeaderAction`s, shown before the
   * Day/Week switch.
   */
  children?: ReactNode;
}

const NO_EVENTS: ScheduleEvent[] = [];

const HOUR_HEIGHT = 56;
const RAIL_WIDTH = 56;
// On a phone, the Next week button's column at the end of the weekdays.
const END_WIDTH = 44;
// Room above the first hour for its label.
const GRID_INSET = 12;
// Event blocks shorter than this show the time beside the title.
const TWO_LINE_HEIGHT = 40;
// Event blocks shorter than this can't fit a line of text, so they show none.
const ONE_LINE_HEIGHT = 20;

const VIEWS: { value: ScheduleView; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" }
];

// A native button that keeps the View's own styles.
const pressable = (onPress: () => void, label?: string) => ({
  render: "button" as const,
  role: "button" as const,
  type: "button",
  "aria-label": label,
  cursor: "pointer",
  borderWidth: 0,
  outlineStyle: "solid" as const,
  outlineColor: "primary",
  outlineOffset: -2,
  outlineWidth: "0px focus-visible:2px",
  onPress
});

export interface ScheduleHeaderActionProps extends ButtonProps {
  /** The tooltip and accessible name. */
  label: string;
}

/**
 * A small ghost icon button with a tooltip, for the header: pass it to
 * `Schedule` as a child. Its child is the icon.
 */
export const ScheduleHeaderAction = ({
  label,
  children,
  ...props
}: ScheduleHeaderActionProps) => (
  <Button
    aria-label={label}
    tooltip={label}
    variant="ghost"
    size="sm"
    circular={true}
    flexGrow={0}
    {...props}>
    <Button.Icon>{children}</Button.Icon>
  </Button>
);

const EventBlock = ({
  layout: { event, top, height, lane, lanes },
  hours,
  time,
  onPress
}: {
  layout: ScheduleEventLayout<ScheduleEvent>;
  /** How many hours the rail shows. */
  hours: number;
  time: Intl.DateTimeFormat;
  onPress: (event: ScheduleEvent) => void;
}) => {
  const blockHeight = height * hours * HOUR_HEIGHT;
  const short = blockHeight < TWO_LINE_HEIGHT;
  const textless = blockHeight < ONE_LINE_HEIGHT;
  const label = `${event.title}, ${formatDateRange(time, new Date(event.start), new Date(event.end))}`;

  return (
    <View
      theme={event.theme ?? "base"}
      position="absolute"
      top={top * hours * HOUR_HEIGHT + 1}
      height={blockHeight - 3}
      {...(isWeb
        ? {
            left: `calc(${(lane / lanes) * 100}% + 3px)`,
            width: `calc(${100 / lanes}% - 6px)`
          }
        : // Native has no `calc()`, but insets a box with no width.
          {
            left: `${(lane / lanes) * 100}%`,
            right: `${(1 - (lane + 1) / lanes) * 100}%`,
            marginHorizontal: 3
          })}
      flexDirection={short ? "row" : "column"}
      alignItems={short ? "center" : "flex-start"}
      columnGap="md"
      paddingVertical={short ? 0 : 4}
      paddingHorizontal={8}
      overflow="hidden"
      borderRadius="xs"
      backgroundColor="secondary hover:secondary-hovered"
      // With no text showing, hovering still tells what it is.
      {...(textless && { title: label })}
      {...pressable(() => onPress(event), label)}>
      {textless ? null : (
        <>
          <BodyText
            size="xs"
            color="on-secondary"
            fontWeight="medium"
            numberOfLines={1}
            flexShrink={0}
            textAlign="left">
            {event.title}
          </BodyText>
          <BodyText
            size="xs"
            color="on-secondary"
            opacity={0.7}
            numberOfLines={1}
            flexShrink={0}
            textAlign="left">
            {time.format(new Date(event.start))}
          </BodyText>
        </>
      )}
    </View>
  );
};

const ScheduleRoot = ({
  events: eventsProp,
  defaultEvents = NO_EVENTS,
  onEventsChange,
  date: dateProp,
  defaultDate,
  onDateChange,
  view: viewProp,
  defaultView,
  onViewChange,
  startHour = 0,
  endHour = 24,
  scrollToHour = 8,
  weekends = false,
  onEventPress,
  locale,
  users,
  chromeColor: chromeColorProp,
  chromeBackground,
  fullScreen = false,
  children,
  ...props
}: ScheduleProps) => {
  // Its header is the page's, in the page header's color.
  const page = useMobilePage();
  const chromeColor = chromeColorProp ?? (page ? "floating" : "elevated");
  const phone = useMedia()["max-sm"] ?? false;
  const [events, setEvents] = useControllableState({
    prop: eventsProp,
    defaultProp: defaultEvents,
    onChange: onEventsChange
  });
  const [date, setDate] = useControllableState<Date>({
    prop: dateProp === undefined ? undefined : new Date(dateProp),
    defaultProp: defaultDate === undefined ? undefined! : new Date(defaultDate),
    onChange: onDateChange
  });
  const [chosenView, setView] = useControllableState<ScheduleView>({
    prop: viewProp,
    defaultProp: defaultView!,
    onChange: onViewChange
  });
  // A phone fits one day; until a view is chosen, it follows the width.
  const view = chosenView ?? (phone ? "day" : "week");
  const [details, setDetails] = useState<ScheduleEvent>();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const openDetails = (event: ScheduleEvent) => {
    setDetails(event);
    setDetailsOpen(true);
  };
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);

    return () => clearInterval(timer);
  }, []);

  // Opens on the working day; the rest of the rail is a scroll away.
  const scrollRef = useRef<{
    scrollTo: (options: { y: number; animated: boolean }) => void;
  } | null>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({
      y: Math.max(0, scrollToHour - startHour) * HOUR_HEIGHT,
      animated: false
    });
  }, [scrollToHour, startHour]);

  const shown = date ?? now;
  const days = getScheduleDays(shown, view, weekends);
  // A phone lists the week above the grid in both views: in Day view it
  // picks the day, and the buttons at its ends page it.
  // A Saturday or Sunday shown is among them, even without `weekends`.
  const strip = phone
    ? getScheduleDays(shown, "week", weekends || shown.getDay() % 6 === 0)
    : days;
  const paging = phone ? "week" : view;
  const gutter = phone && view === "week" ? END_WIDTH : 0;
  const hours = Array.from(
    { length: endHour - startHour },
    (_, index) => startHour + index
  );
  const time = new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit"
  });
  const hour = new Intl.DateTimeFormat(locale, { hour: "numeric" });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const fullDate = new Intl.DateTimeFormat(locale, { dateStyle: "full" });
  const step = (direction: 1 | -1) =>
    setDate(stepScheduleDate(shown, paging, direction, weekends));
  const previous = (
    <ScheduleHeaderAction label={`Previous ${paging}`} onPress={() => step(-1)}>
      <ChevronLeft />
    </ScheduleHeaderAction>
  );
  const next = (
    <ScheduleHeaderAction label={`Next ${paging}`} onPress={() => step(1)}>
      <ChevronRight />
    </ScheduleHeaderAction>
  );
  const today = (
    <Button
      variant="outlined"
      size="sm"
      flexGrow={0}
      flexShrink={0}
      marginLeft={phone ? 0 : "md"}
      onPress={() => setDate(new Date())}>
      <Button.Text>Today</Button.Text>
    </Button>
  );
  const other = VIEWS.find(item => item.value !== view)!;
  const nowTop =
    (now.getHours() + now.getMinutes() / 60 - startHour) /
    (endHour - startHour);

  return (
    <View
      position="relative"
      // A stacking context, so the background paints under the content.
      zIndex={0}
      flexDirection="column"
      minHeight={0}
      overflow="hidden"
      borderRadius={fullScreen ? 0 : "container"}
      borderWidth={fullScreen ? 0 : 1}
      borderColor="hairline"
      backgroundColor={chromeColor as never}
      // The full day is taller than this, so the grid scrolls.
      maxHeight={fullScreen ? (isWeb ? "100dvh" : "100%") : 720}
      {...props}>
      {chromeBackground ? (
        <View
          aria-hidden={true}
          position="absolute"
          inset={0}
          zIndex={-1}
          overflow="hidden"
          pointerEvents="none">
          {chromeBackground}
        </View>
      ) : null}
      <View
        render="header"
        flexDirection="row"
        flexWrap={phone ? "nowrap" : "wrap"}
        alignItems="center"
        gap={phone ? "xl" : "3xl"}
        flexShrink={0}
        paddingHorizontal="4xl"
        paddingVertical="3xl"
        borderBottomWidth={1}
        borderBottomColor="hairline">
        <MobilePage.BackButton />
        {page ? (
          <MobilePage.Icon>
            <Calendar />
          </MobilePage.Icon>
        ) : null}
        {phone ? null : (
          <View flexDirection="row" alignItems="center" gap="2xl">
            <View flexDirection="row" alignItems="center" gap="md">
              {previous}
              {next}
            </View>
            {today}
          </View>
        )}
        <BodyText
          render="h2"
          size="md"
          color="emphasis"
          fontWeight="medium"
          flex={1}
          minWidth={phone ? 0 : 160}
          numberOfLines={phone ? 1 : undefined}
          aria-live="polite">
          {phone
            ? formatScheduleMonth(strip, locale)
            : formatScheduleRange(days, locale)}
        </BodyText>
        {children ? (
          <View flexDirection="row" alignItems="center" gap="md">
            {children}
          </View>
        ) : null}
        {phone ? today : null}
        {phone ? (
          // Two views fit one button: it names the view and switches it.
          <Button
            aria-label={`${VIEWS.find(item => item.value === view)!.label} view`}
            tooltip={`Show the ${other.value}`}
            variant="ghost"
            size="sm"
            flexGrow={0}
            flexShrink={0}
            onPress={() => setView(other.value)}>
            <Button.Text>
              {VIEWS.find(item => item.value === view)!.label}
            </Button.Text>
          </Button>
        ) : (
          <ToggleGroup
            aria-label="View"
            size="sm"
            variant="quaternary"
            allowEmpty={false}
            value={view}
            onValueChange={value => setView(value as ScheduleView)}>
            {VIEWS.map(item => (
              <ToggleGroup.Item key={item.value} value={item.value}>
                {(pressed: boolean) => (
                  <ToggleText textSize="sm" active={pressed}>
                    {item.label}
                  </ToggleText>
                )}
              </ToggleGroup.Item>
            ))}
          </ToggleGroup>
        )}
        <ScheduleEventModal
          defaultDate={days.find(day => isSameDay(day, now)) ?? days[0]}
          onSave={event => setEvents([...events, event])}
          users={users}>
          <Button
            variant="primary"
            size="sm"
            flexGrow={0}
            flexShrink={0}
            {...(phone && { "aria-label": "New", circular: true })}>
            <Button.Icon>
              <Plus variant="bold" />
            </Button.Icon>
            {phone ? null : <Button.Text>New</Button.Text>}
          </Button>
        </ScheduleEventModal>
      </View>
      <ScrollView
        ref={scrollRef as never}
        // Native has no `sticky` position; its scroll view pins the weekdays.
        {...(!isWeb && { stickyHeaderIndices: [0] })}
        size="lg"
        flexShrink={1}
        minHeight={0}
        backgroundColor="surface">
        <View
          flexDirection="row"
          position="sticky native:relative"
          top={0}
          zIndex={2}
          paddingLeft={phone ? 0 : RAIL_WIDTH}
          borderBottomWidth={1}
          borderBottomColor="hairline"
          backgroundColor="surface">
          {phone ? (
            <View
              width={RAIL_WIDTH}
              alignItems="center"
              justifyContent="center">
              {previous}
            </View>
          ) : null}
          {strip.map(day => {
            const today = isSameDay(day, now);
            const selected = view === "day" && isSameDay(day, shown);

            return (
              <View
                key={day.toDateString()}
                flex={1}
                minWidth={0}
                flexDirection={phone ? "column" : "row"}
                alignItems="center"
                justifyContent="center"
                gap={phone ? "xs" : "md"}
                paddingVertical="lg"
                backgroundColor="transparent"
                {...((phone || view === "week") &&
                  pressable(() => {
                    setDate(day);
                    setView("day");
                  }, fullDate.format(day)))}
                // The day shown, where the weekdays pick it.
                {...(phone && {
                  "aria-pressed": selected,
                  borderBottomWidth: 2,
                  borderBottomColor: selected ? "primary" : "transparent"
                })}>
                <BodyText size="xs" color="subtle">
                  {weekday.format(day)}
                </BodyText>
                <View
                  minWidth={22}
                  alignItems="center"
                  paddingHorizontal="sm"
                  borderRadius="xs"
                  backgroundColor={today ? "floating" : "transparent"}>
                  <BodyText
                    size="xs"
                    color={today ? "emphasis" : "ink"}
                    fontWeight="medium">
                    {day.getDate()}
                  </BodyText>
                </View>
              </View>
            );
          })}
          {phone ? (
            <View width={END_WIDTH} alignItems="center" justifyContent="center">
              {next}
            </View>
          ) : null}
        </View>
        <View
          flexDirection="row"
          position="relative"
          height={hours.length * HOUR_HEIGHT + GRID_INSET}
          paddingTop={GRID_INSET}
          // Under the Next week button, so days line up with their weekdays.
          paddingRight={gutter}>
          <View width={RAIL_WIDTH} flexShrink={0} position="relative">
            {hours.map((value, index) => (
              <BodyText
                key={value}
                aria-hidden={true}
                position="absolute"
                top={index * HOUR_HEIGHT - 8}
                right={12}
                size="xs"
                color="subtle"
                whiteSpace="nowrap">
                {hour.format(new Date(2000, 0, 1, value))}
              </BodyText>
            ))}
          </View>
          {hours.slice(1).map((value, index) => (
            <View
              key={value}
              position="absolute"
              left={RAIL_WIDTH}
              right={gutter}
              top={GRID_INSET + (index + 1) * HOUR_HEIGHT}
              borderTopWidth={1}
              borderTopColor="hairline"
              pointerEvents="none"
            />
          ))}
          {days.map(day => (
            <View
              key={day.toDateString()}
              role="group"
              aria-label={fullDate.format(day)}
              flex={1}
              minWidth={0}
              position="relative"
              borderLeftWidth={1}
              borderLeftColor="hairline">
              {layoutScheduleDay(events, day, startHour, endHour).map(
                layout => (
                  <EventBlock
                    key={layout.event.id}
                    layout={layout}
                    hours={hours.length}
                    time={time}
                    onPress={event => {
                      onEventPress?.(event);
                      openDetails(event);
                    }}
                  />
                )
              )}
              {isSameDay(day, now) && nowTop >= 0 && nowTop <= 1 ? (
                <View
                  aria-hidden={true}
                  position="absolute"
                  left={0}
                  right={0}
                  top={`${nowTop * 100}%`}
                  height={2}
                  marginTop={-1}
                  zIndex={1}
                  pointerEvents="none"
                  backgroundColor="primary">
                  <View
                    position="absolute"
                    left={-4}
                    top={-3}
                    width={8}
                    height={8}
                    borderRadius="full"
                    backgroundColor="primary"
                  />
                </View>
              ) : null}
            </View>
          ))}
        </View>
      </ScrollView>
      <ScheduleEventDrawer
        event={details}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        users={users}
        onSave={edited => {
          setEvents(
            events.map(item => (item.id === edited.id ? edited : item))
          );
          setDetails(edited);
        }}
        onRemove={removed => {
          setEvents(events.filter(item => item.id !== removed.id));
          setDetailsOpen(false);
        }}
        locale={locale}
      />
    </View>
  );
};

/**
 * A large calendar of a week (or a day) with an hour rail, in the style of a
 * timeline: events are blocks sized to their times, side by side where they
 * overlap, and a line marks the current time. The header pages between weeks
 * or days, switches the view, and opens the New appointment form, which adds
 * an event. On a phone-width screen the header is one row, the view starts
 * on Day, and the week's days above the grid pick the day, with the buttons
 * that page the week at their ends. Directly inside a `MobilePage` the
 * header is the page's, with its Back button first. Pressing an event opens its details in a drawer, which
 * edits or removes it. Children are custom header actions, such as
 * `Schedule.HeaderAction`s (`ScheduleHeaderAction` in React Server
 * Components, where `Schedule.HeaderAction` is undefined).
 */
export const Schedule = withStaticProperties(ScheduleRoot, {
  HeaderAction: ScheduleHeaderAction
});

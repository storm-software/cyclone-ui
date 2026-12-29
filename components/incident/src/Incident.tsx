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
import type {
  ChangeTicketAttachment,
  ChangeTicketLink
} from "@cyclone-ui/change-ticket";
import {
  ChangeTicketAttachmentsSection,
  ChangeTicketLinksSection
} from "@cyclone-ui/change-ticket";
import { ContextMenu } from "@cyclone-ui/context-menu";
import type { IconProps } from "@cyclone-ui/icons";
import {
  AiGenerate2Alt,
  Alert,
  ArrowsVertical,
  Clock,
  Confirm,
  Dot as DotIcon,
  Person,
  Radar,
  Security
} from "@cyclone-ui/icons";
import { Progress } from "@cyclone-ui/progress";
import type { PromptInputMessage } from "@cyclone-ui/prompt-input";
import { PromptInput } from "@cyclone-ui/prompt-input";
import { Timeline } from "@cyclone-ui/timeline";
import type { ColorTokens, ViewProps } from "@tamagui/core";
import { styled, Text, View } from "@tamagui/core";
import type { ComponentType, ReactNode } from "react";
import { useEffect, useState } from "react";
import { formatIncidentDuration, formatIncidentTime } from "./utils";

type DateInput = Date | string | number;

// A stable empty default, so the props' identity doesn't change each render.
const NONE: never[] = [];

/** Where the response stands, from first alert to fixed. */
export type IncidentStatus =
  "investigating" | "identified" | "monitoring" | "resolved";

/** How bad the incident is: `critical`, `major` or `minor`. */
export type IncidentSeverity = "critical" | "major" | "minor";

/** The health of a component the incident touches. */
export type IncidentComponentStatus =
  "operational" | "degraded" | "recovering" | "outage";

export interface IncidentPerson {
  name: string;
  /** An image URL. The initials of `name` show without one. */
  avatar?: string;
  /** Marks an AI agent, with a dot on the avatar and an AI icon. */
  agent?: boolean;
}

export interface IncidentUpdate {
  id: string;
  /** Who posted it: a responder, or an AI agent with `agent` set. */
  author: IncidentPerson;
  /** The incident's status when it was posted. */
  status: IncidentStatus;
  date: DateInput;
  message: ReactNode;
}

export interface IncidentResponder extends IncidentPerson {
  /** Their part in the response, such as "Incident lead". */
  role?: string;
}

export interface IncidentAffectedComponent {
  name: string;
  status: IncidentComponentStatus;
}

/** A file attached to the incident, shown as an `Attachment` chip. */
export type IncidentAttachment = ChangeTicketAttachment;

/** A ticket or another incident this one is linked to. */
export type IncidentLink = ChangeTicketLink;

export interface IncidentProps extends Omit<ViewProps, "children"> {
  /** The incident's reference, such as "INC-2841". */
  incidentId?: string;
  /** The headline, such as "Elevated checkout latency". */
  title: string;
  /** What is happening and who it affects, shown under the title. */
  description?: ReactNode;
  status: IncidentStatus;
  /** Colors the icon beside the title, and shows after the reference. */
  severity?: IncidentSeverity;
  /** The team that owns it, such as "payments team". */
  team?: string;
  /** When it was detected; the duration counts from here. */
  detectedAt: DateInput;
  acknowledgedAt?: DateInput;
  mitigatedAt?: DateInput;
  /** Ends the duration. Without it, the duration keeps counting. */
  resolvedAt?: DateInput;
  /** The updates, newest first. */
  updates?: IncidentUpdate[];
  affectedComponents?: IncidentAffectedComponent[];
  attachments?: IncidentAttachment[];
  /** Adds an Attach button that calls this with the files picked. */
  onAttach?: (files: File[]) => void;
  /** Adds a remove button to each attachment. */
  onRemoveAttachment?: (attachment: IncidentAttachment) => void;
  /** The tickets and other incidents this one is linked to. */
  links?: IncidentLink[];
  /**
   * The tickets and incidents the Link menu offers. Those already linked, and
   * the incident itself, are left out.
   */
  linkOptions?: IncidentLink[];
  /** Adds a Link menu of `linkOptions`, which calls this with the one picked. */
  onLink?: (link: IncidentLink) => void;
  /** Adds an unlink button to each link. */
  onUnlink?: (link: IncidentLink) => void;
  responders?: IncidentResponder[];
  /** The share of the monthly error budget this incident spent, 0 to 100. */
  errorBudget?: number;
  /**
   * Turns the status into a menu and adds a Resolve button, which calls this
   * with `resolved`.
   */
  onStatusChange?: (status: IncidentStatus) => void;
  /**
   * Adds a box under the updates to post one. The box clears once this
   * returns, or once its promise resolves; a rejected promise keeps the text.
   */
  onPostUpdate?: (message: string) => void | Promise<void>;
  /** A note under the box, such as who the update is sent to. */
  postUpdateHint?: ReactNode;
  /**
   * Fills the page edge to edge: drops the outer border and rounded corners,
   * for a full-screen layout.
   *
   * @defaultValue false
   */
  fullScreen?: boolean;
}

interface Tone {
  label: string;
  theme: string;
  color: ColorTokens;
}

const STATUSES: Record<IncidentStatus, Tone> = {
  investigating: { label: "Investigating", theme: "danger", color: "primary" },
  identified: { label: "Identified", theme: "warning", color: "primary" },
  monitoring: { label: "Monitoring", theme: "info", color: "primary" },
  resolved: { label: "Resolved", theme: "success", color: "primary" }
};

const SEVERITIES: Record<IncidentSeverity, Tone> = {
  critical: { label: "Critical", theme: "danger", color: "primary" },
  major: { label: "Major", theme: "warning", color: "primary" },
  minor: { label: "Minor", theme: "base", color: "subtle" }
};

// Matches HeartbeatChart: degraded is yellow, down is red.
const COMPONENT_STATUSES: Record<IncidentComponentStatus, Tone> = {
  operational: { label: "Operational", theme: "success", color: "primary" },
  degraded: { label: "Degraded", theme: "warning", color: "primary" },
  recovering: { label: "Recovering", theme: "info", color: "primary" },
  outage: { label: "Outage", theme: "danger", color: "primary" }
};

const STATUS_ORDER = Object.keys(STATUSES) as IncidentStatus[];

const toDate = (value: DateInput | undefined) =>
  value === undefined ? undefined : new Date(value);

const SIDEBAR_WIDTH = 300;

/** A time that ticks each minute, so ongoing durations stay current. */
const useNow = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);

    return () => clearInterval(id);
  }, []);

  return now;
};

const ToneText = ({ tone }: { tone: Tone }) => (
  <BodyText
    render="span"
    theme={tone.theme}
    size="sm"
    fontWeight="medium"
    color={tone.color}>
    {tone.label}
  </BodyText>
);

const Dot = ({ tone }: { tone: Tone }) => (
  <View
    theme={tone.theme}
    width={8}
    height={8}
    borderRadius="full"
    backgroundColor={tone.color}
  />
);

/** Shows the status and opens the menu to change it; styled like a `Select`. */
const StatusTrigger = styled(View, {
  render: "button",
  // Not typed on a styled View; keeps the trigger from submitting a form.
  ...({ type: "button" } as object),
  transition: "200ms",
  flexDirection: "row",
  alignItems: "center",
  gap: "xl",
  minWidth: 150,
  paddingVertical: "lg",
  paddingHorizontal: "2xl",
  cursor: "pointer",
  backgroundColor: "transparent",
  borderWidth: 1,
  borderColor: "hairline hover:primary-hovered focus-visible:primary-active",
  borderRadius: "control",
  outlineStyle: "none",
  boxShadow: "none focus-visible:ring-offset"
});

const StatusMenu = ({
  status,
  onStatusChange
}: {
  status: IncidentStatus;
  onStatusChange: (status: IncidentStatus) => void;
}) => {
  const [open, setOpen] = useState(false);

  return (
    <ContextMenu
      size="sm"
      open={open}
      onOpenChange={setOpen}
      value={status}
      onValueChange={(value: string) => {
        setOpen(false);
        if (value !== status) onStatusChange(value as IncidentStatus);
      }}>
      <ContextMenu.Trigger asChild={true}>
        <StatusTrigger
          aria-label={`Incident status: ${STATUSES[status].label}`}>
          <Dot tone={STATUSES[status]} />
          <BodyText
            render="span"
            size="sm"
            color="emphasis"
            flex={1}
            textAlign="left">
            {STATUSES[status].label}
          </BodyText>
          <Text display="flex" color="subtle">
            <ArrowsVertical aria-hidden={true} size={16} color="currentColor" />
          </Text>
        </StatusTrigger>
      </ContextMenu.Trigger>
      <ContextMenu.Content minWidth="calc(var(--tamagui-popper-anchor-width) + 8px)">
        {STATUS_ORDER.map(value => (
          <ContextMenu.Item key={value} value={value}>
            <ContextMenu.Item.Label>
              {STATUSES[value].label}
            </ContextMenu.Item.Label>
          </ContextMenu.Item>
        ))}
      </ContextMenu.Content>
    </ContextMenu>
  );
};

const SectionTitle = ({ children }: { children: string }) => (
  <BodyText render="h3" size="sm" color="emphasis" fontWeight="medium">
    {children}
  </BodyText>
);

const Section = ({
  title,
  children,
  ...props
}: ViewProps & { title: string }) => (
  <View render="section" gap="2xl" {...props}>
    <SectionTitle>{title}</SectionTitle>
    {children}
  </View>
);

const Milestone = ({
  icon: Icon,
  label,
  value
}: {
  icon: ComponentType<IconProps>;
  label: string;
  value?: string;
}) => (
  <View flexBasis="25% max-sm:50%" minWidth={0} gap="sm">
    <View render="dt" flexDirection="row" alignItems="center" gap="md">
      <Text display="flex" color="subtle">
        <Icon
          aria-hidden={true}
          size={12}
          color="currentColor"
          animated={false}
        />
      </Text>
      <BodyText render="span" size="xs" color="subtle" fontWeight="medium">
        {label}
      </BodyText>
    </View>
    <BodyText
      render="dd"
      marginLeft={0}
      color="emphasis"
      fontFamily="code"
      fontWeight="medium"
      lineHeight={1.6}>
      {value ?? "—"}
    </BodyText>
  </View>
);

const PersonRow = ({
  person,
  detail
}: {
  person: IncidentPerson;
  detail?: string;
}) => (
  <Avatar
    size="sm"
    name={person.name}
    src={person.avatar}
    agent={person.agent}
    showName={true}
    description={detail || undefined}
  />
);

const AgentIcon = () => (
  <View role="img" aria-label="AI agent" theme="discovery" display="flex">
    <AiGenerate2Alt
      aria-hidden={true}
      size={14}
      color="primary"
      animated={false}
    />
  </View>
);

const UpdateContent = ({
  update,
  now
}: {
  update: IncidentUpdate;
  now: Date;
}) => {
  const date = new Date(update.date);

  return (
    <View gap="xs" alignSelf="stretch">
      <View
        flexDirection="row"
        flexWrap="wrap"
        alignItems="center"
        columnGap="xl"
        rowGap="xs">
        <BodyText
          render="span"
          size="sm"
          color="emphasis"
          fontWeight="semibold">
          {update.author.name}
        </BodyText>
        {update.author.agent ? <AgentIcon /> : null}
        <ToneText tone={STATUSES[update.status]} />
        <BodyText
          render="time"
          {...({ dateTime: date.toISOString() } as object)}
          size="xs"
          color="subtle"
          fontFamily="code"
          fontWeight="normal"
          lineHeight={1.6}>
          {formatIncidentTime(date, now)}
        </BodyText>
      </View>
      <BodyText size="sm" color="ink">
        {update.message}
      </BodyText>
    </View>
  );
};

/**
 * An incident's details and response: the title, reference, severity, team
 * and status (a menu with a Resolve button when it can change), the
 * description, when it was detected, acknowledged and mitigated and how long
 * it has lasted, a timeline of updates from responders and AI agents with a
 * box to post a new one, and a side panel of affected components, file
 * attachments, links to tickets and other incidents, responders and the error
 * budget spent.
 */
export const Incident = ({
  incidentId,
  title,
  description,
  status,
  severity,
  team,
  detectedAt,
  acknowledgedAt,
  mitigatedAt,
  resolvedAt,
  updates = NONE,
  affectedComponents = NONE,
  attachments = NONE,
  onAttach,
  onRemoveAttachment,
  links = NONE,
  linkOptions,
  onLink,
  onUnlink,
  responders = NONE,
  errorBudget,
  onStatusChange,
  onPostUpdate,
  postUpdateHint,
  fullScreen = false,
  ...props
}: IncidentProps) => {
  const now = useNow();
  const detected = new Date(detectedAt);
  const resolved = toDate(resolvedAt);
  const time = (value?: DateInput) => {
    const date = toDate(value);

    return date && formatIncidentTime(date, now);
  };
  const accent = severity ? SEVERITIES[severity] : STATUSES[status];
  const hasSidebar =
    affectedComponents.length > 0 ||
    attachments.length > 0 ||
    onAttach !== undefined ||
    links.length > 0 ||
    onLink !== undefined ||
    responders.length > 0 ||
    errorBudget !== undefined;

  return (
    <View
      flexDirection="column"
      borderRadius={fullScreen ? 0 : "container"}
      borderWidth={fullScreen ? 0 : 1}
      borderColor="hairline"
      backgroundColor="surface"
      overflow="hidden"
      {...props}>
      <View
        render="header"
        flexDirection="row max-sm:column"
        alignItems="flex-start max-sm:stretch"
        justifyContent="space-between"
        gap="3xl"
        paddingHorizontal="5xl"
        paddingTop="4xl"
        paddingBottom="3xl"
        backgroundColor="floating">
        <View flexDirection="row" gap="2xl" flexShrink={1} minWidth={0}>
          <View theme={accent.theme} paddingTop="xs">
            <Alert
              aria-hidden={true}
              size={24}
              color={accent.color}
              animated={false}
              variant="bold"
            />
          </View>
          <View gap="xs" flexShrink={1} minWidth={0}>
            <BodyText
              render="h2"
              size="lg"
              color="emphasis"
              fontWeight="medium">
              {title}
            </BodyText>
            <View
              flexDirection="row"
              flexWrap="wrap"
              alignItems="center"
              columnGap="xl"
              rowGap="xs">
              {incidentId ? (
                <>
                  <BodyText
                    render="span"
                    size="sm"
                    color="subtle"
                    fontFamily="code"
                    fontWeight="medium"
                    lineHeight={1.6}>
                    {incidentId}
                  </BodyText>
                  <DotIcon size={12} variant="filled" color="subtle" />
                </>
              ) : null}
              {severity ? (
                <>
                  <ToneText tone={SEVERITIES[severity]} />
                  <DotIcon size={12} variant="filled" color="subtle" />
                </>
              ) : null}

              <BodyText render="span" size="sm" color="subtle">
                opened at{" "}
                <BodyText
                  render="span"
                  size="sm"
                  color="emphasis"
                  fontWeight="bold">
                  {time(detected)}
                </BodyText>
              </BodyText>
              {team ? (
                <BodyText render="span" size="sm" color="subtle">
                  by{" "}
                  <BodyText
                    render="span"
                    size="sm"
                    color="emphasis"
                    fontWeight="bold">
                    {team}
                  </BodyText>
                </BodyText>
              ) : null}
            </View>
          </View>
        </View>
        {onStatusChange ? (
          <View flexDirection="row" gap="lg" flexShrink={0}>
            <StatusMenu status={status} onStatusChange={onStatusChange} />
            {status === "resolved" ? null : (
              <Button
                theme="success"
                variant="quaternary"
                size="sm"
                flexGrow={0}
                onPress={() => onStatusChange("resolved")}>
                <Button.Icon>
                  <Confirm variant="bold" animated={true} />
                </Button.Icon>
                <Button.Text>Resolve</Button.Text>
              </Button>
            )}
          </View>
        ) : (
          <View
            flexDirection="row"
            alignItems="center"
            gap="lg"
            flexShrink={0}
            paddingTop="sm">
            <Dot tone={STATUSES[status]} />
            <ToneText tone={STATUSES[status]} />
          </View>
        )}
      </View>
      {description ? (
        <View
          paddingHorizontal="5xl"
          paddingBottom="3xl"
          backgroundColor="floating">
          {/* As wide as the updates, so it stops where the side panel starts. */}
          <BodyText
            size="sm"
            color="ink"
            marginRight={
              hasSidebar ? `${SIDEBAR_WIDTH}px max-md:0px` : undefined
            }>
            {description}
          </BodyText>
        </View>
      ) : null}
      <View
        render="dl"
        marginVertical={0}
        flexDirection="row"
        flexWrap="wrap"
        rowGap="3xl"
        paddingHorizontal="5xl"
        paddingBottom="3xl"
        backgroundColor="floating">
        <Milestone icon={Radar} label="Detected" value={time(detected)} />
        <Milestone
          icon={Person}
          label="Acknowledged"
          value={time(acknowledgedAt)}
        />
        <Milestone
          icon={Security}
          label="Mitigated"
          value={time(mitigatedAt)}
        />
        <Milestone
          icon={Clock}
          label="Duration"
          value={formatIncidentDuration(
            (resolved ?? now).getTime() - detected.getTime()
          )}
        />
      </View>
      <View flexDirection="row max-md:column">
        {/* A zero basis beside the side panel; stacked, `auto` keeps its
            height. The top border is here rather than on the header so the side
            panel runs into it. */}
        <View
          flexGrow={1}
          flexShrink={1}
          flexBasis="zero max-md:auto"
          minWidth={0}
          gap="4xl"
          paddingHorizontal="5xl"
          paddingVertical="4xl"
          borderTopWidth={1}
          borderColor="hairline">
          <Section title="Updates">
            {updates.length === 0 ? (
              <BodyText size="sm" color="subtle">
                No updates yet.
              </BodyText>
            ) : (
              <Timeline
                value={updates}
                marker={update => (
                  <Avatar
                    size="sm"
                    name={update.author.name}
                    src={update.author.avatar}
                    agent={update.author.agent}
                  />
                )}
                content={update => <UpdateContent update={update} now={now} />}
              />
            )}
          </Section>
          {onPostUpdate ? (
            <PromptInput
              onSubmit={async (message: PromptInputMessage) =>
                onPostUpdate(message.text)
              }
              marginTop="auto">
              <PromptInput.Textarea
                aria-label="Update"
                placeholder="Post an update..."
              />
              <PromptInput.Footer>
                <PromptInput.Tools paddingLeft="xl">
                  {postUpdateHint ? (
                    <BodyText size="xs" color="subtle">
                      {postUpdateHint}
                    </BodyText>
                  ) : null}
                </PromptInput.Tools>
                <PromptInput.Submit
                  tooltip="Post update"
                  aria-label="Post update"
                />
              </PromptInput.Footer>
            </PromptInput>
          ) : null}
        </View>
        {hasSidebar ? (
          <View
            render="aside"
            width={`${SIDEBAR_WIDTH}px max-md:auto`}
            flexShrink={0}
            gap="5xl"
            paddingHorizontal="5xl"
            paddingVertical="4xl"
            backgroundColor="floating"
            borderColor="hairline"
            borderLeftWidth="1px max-md:0px"
            borderTopWidth="0px max-md:1px">
            {affectedComponents.length > 0 ? (
              <Section title="Affected components">
                <View role="list">
                  {affectedComponents.map((component, index) => (
                    <View
                      key={component.name}
                      role="listitem"
                      flexDirection="row"
                      justifyContent="space-between"
                      gap="2xl"
                      paddingVertical="lg"
                      borderTopWidth={index > 0 ? 1 : 0}
                      borderColor="hairline">
                      <BodyText size="sm" color="ink" flexShrink={1}>
                        {component.name}
                      </BodyText>
                      <ToneText tone={COMPONENT_STATUSES[component.status]} />
                    </View>
                  ))}
                </View>
              </Section>
            ) : null}
            <ChangeTicketAttachmentsSection
              title={<SectionTitle>Attachments</SectionTitle>}
              fullWidth={true}
              attachments={attachments}
              onAttach={onAttach}
              onRemoveAttachment={onRemoveAttachment}
            />
            <ChangeTicketLinksSection
              title={<SectionTitle>Links</SectionTitle>}
              ticketId={incidentId}
              links={links}
              linkOptions={linkOptions}
              onLink={onLink}
              onUnlink={onUnlink}
            />
            {responders.length > 0 ? (
              <Section title="Responders">
                <View role="list" gap="2xl">
                  {responders.map(responder => (
                    <View key={responder.name} role="listitem">
                      <PersonRow person={responder} detail={responder.role} />
                    </View>
                  ))}
                </View>
              </Section>
            ) : null}
            {errorBudget === undefined ? null : (
              <Section title="Error budget">
                <Progress
                  aria-label="Error budget spent"
                  value={Math.min(Math.max(errorBudget, 0), 100)}
                  theme={errorBudget >= 50 ? "danger" : "warning"}
                  size="sm"
                />
                <BodyText size="sm" color="subtle">
                  {Math.round(errorBudget)}% of the monthly error budget spent
                  by this incident.
                </BodyText>
              </Section>
            )}
          </View>
        ) : null}
      </View>
    </View>
  );
};

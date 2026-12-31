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
import { Computer, Lightning, Pencil } from "@cyclone-ui/icons";
import { NavigationSidebar } from "@cyclone-ui/navigation-sidebar";
import { SearchInput } from "@cyclone-ui/search-input";
import { View } from "@tamagui/core";
import { useState } from "react";
import {
  describeDevice,
  DeviceLabel,
  resolveAgent,
  ThemedIcon,
  useAgentThreads
} from "./parts";
import { ThreadMenu } from "./ThreadMenu";
import type { AgentThread } from "./types";
import type { AgentThreadsSectionId } from "./utils";
import {
  formatAge,
  getDevice,
  getWaitingFor,
  groupAgentThreads
} from "./utils";

const SECTION_LABELS: Record<AgentThreadsSectionId, string> = {
  waiting: "Needs you",
  pinned: "Pinned",
  active: "Active",
  working: "Working",
  snoozed: "Snoozed",
  settled: "Settled",
  archived: "Archived"
};

// Out of the way until they are opened, or searched.
const FOLDED = new Set<AgentThreadsSectionId>([
  "snoozed",
  "settled",
  "archived"
]);

const WAITING_LABELS = {
  approval: "Approval",
  question: "Question",
  plan: "Plan ready"
} as const;

/** What a row says at its end: what it waits for, its state, or its age. */
const getStatus = (thread: AgentThread, now: Date) => {
  const waitingFor = getWaitingFor(thread);

  return waitingFor
    ? { label: WAITING_LABELS[waitingFor], theme: "warning" as const }
    : thread.status === "working"
      ? { label: "Working", theme: "info" as const }
      : thread.status === "done"
        ? { label: "Done", theme: "success" as const }
        : thread.status === "failed"
          ? { label: "Failed", theme: "danger" as const }
          : { label: formatAge(thread.updatedAt, now), theme: undefined };
};

const ThreadRow = ({
  thread,
  active
}: {
  thread: AgentThread;
  active: boolean;
}) => {
  const { props, now, open } = useAgentThreads();
  const status = getStatus(thread, now);
  const agent = resolveAgent(props.agents, thread.settings.agent);
  const project = props.projects?.find(item => item.id === thread.projectId);
  const place = [project?.name ?? "No project", thread.git?.branch]
    .filter(Boolean)
    .join(" · ");
  // Goes without saying while there is only one.
  const device =
    (props.devices?.length ?? 0) > 1 ? getDevice(props, thread) : undefined;

  return (
    <View
      flexDirection="row"
      alignItems="center"
      group={"thread" as never}
      position="relative"
      borderRadius="md"
      backgroundColor={
        active ? "floating-active" : "transparent hover:floating-hovered"
      }>
      <View
        render="button"
        {...({ type: "button" } as object)}
        aria-current={active ? "page" : undefined}
        aria-label={`${thread.title}, ${agent.name}, ${place}, ${
          device ? `on ${describeDevice(device)}, ` : ""
        }${status.label}`}
        // A button lays out in a row by default.
        flexDirection="column"
        alignItems="stretch"
        flex={1}
        minWidth={0}
        gap="md"
        // Lines up with the compact sidebar's labels and items.
        paddingVertical={5}
        paddingHorizontal={9}
        borderWidth={0}
        borderRadius="md"
        backgroundColor="transparent"
        cursor="pointer"
        outlineStyle="none"
        boxShadow="none focus-visible:ring-offset"
        onPress={() => open(thread.id)}>
        <BodyText
          render="span"
          size="sm"
          numberOfLines={2}
          wordBreak="break-word"
          textAlign="left"
          color="primary"
          fontWeight={active ? "semibold" : "medium"}>
          {thread.title}
        </BodyText>
        <View flexDirection="row" alignItems="center" gap="lg">
          <ThemedIcon size={18}>{agent.icon}</ThemedIcon>
          <BodyText
            render="span"
            size="xs"
            flex={1}
            minWidth={0}
            numberOfLines={1}
            textAlign="left"
            color="subtle">
            {place}
          </BodyText>
          <BodyText
            render="span"
            size="xs"
            flexShrink={0}
            theme={status.theme}
            color={status.theme ? "primary" : "subtle"}>
            {status.label}
          </BodyText>
        </View>
        {device ? (
          // Under the project, past the agent's icon.
          <View flexDirection="row" alignItems="center" gap="lg">
            <View width={18} flexShrink={0} />
            <DeviceLabel device={device} />
          </View>
        ) : null}
      </View>
      <ThreadMenu
        thread={thread}
        over={active ? "floating-active" : "floating-hovered"}
      />
    </View>
  );
};

/** The threads in their sections, with search, and what else can be opened. */
export const Sidebar = ({
  activeId,
  onOpenAutomations,
  automationsOpen,
  onOpenDevices
}: {
  activeId: string | null;
  onOpenAutomations: () => void;
  automationsOpen: boolean;
  onOpenDevices: () => void;
}) => {
  const { props, now, open, run } = useAgentThreads();
  const {
    threads,
    projects,
    automations,
    devices,
    sidebarButtons,
    onCreateThread
  } = props;
  const [query, setQuery] = useState("");
  const search = query.trim().toLocaleLowerCase();
  const found = search
    ? threads.filter(thread =>
        [
          thread.title,
          thread.git?.branch,
          projects?.find(item => item.id === thread.projectId)?.name,
          getDevice(props, thread)?.name
        ].some(text => text?.toLocaleLowerCase().includes(search))
      )
    : threads;
  const sections = groupAgentThreads(found, now);
  const composing = activeId === null && !automationsOpen;
  const offline = devices?.filter(device => device.status !== "online").length;

  return (
    <NavigationSidebar aria-label="Threads" compact={true}>
      <NavigationSidebar.Header>
        {onCreateThread ? (
          <Button
            variant="primary"
            size="sm"
            width="100%"
            flexGrow={0}
            aria-current={composing ? "page" : undefined}
            onPress={() => open(null)}>
            <Button.Icon>
              <Pencil />
            </Button.Icon>
            <Button.Text>New thread</Button.Text>
          </Button>
        ) : null}
        <SearchInput
          size="sm"
          value={query}
          onChange={(event: CustomEvent<string>) => setQuery(event.detail)}>
          <SearchInput.TextBox
            aria-label="Search threads"
            placeholder="Search threads"
          />
        </SearchInput>
      </NavigationSidebar.Header>
      <NavigationSidebar.Body>
        {sections.map(section => {
          const label = SECTION_LABELS[section.id];
          const rows = section.threads.map(thread => (
            <ThreadRow
              key={thread.id}
              thread={thread}
              active={thread.id === activeId && !automationsOpen}
            />
          ));

          return FOLDED.has(section.id) && !search ? (
            <NavigationSidebar.Folder
              key={section.id}
              label={`${label} (${section.threads.length})`}>
              {rows}
            </NavigationSidebar.Folder>
          ) : (
            <NavigationSidebar.Group key={section.id} label={label}>
              {rows}
            </NavigationSidebar.Group>
          );
        })}
        {sections.length === 0 ? (
          <BodyText size="sm" color="subtle" padding={9} role="status">
            {search ? `No threads match "${query.trim()}".` : "No threads yet."}
          </BodyText>
        ) : null}
      </NavigationSidebar.Body>
      {automations || devices || sidebarButtons?.length ? (
        <NavigationSidebar.Footer>
          {automations ? (
            <NavigationSidebar.Item
              icon={
                <Lightning aria-hidden={true} size={16} color="currentColor" />
              }
              active={automationsOpen}
              onPress={onOpenAutomations}>
              Automations
            </NavigationSidebar.Item>
          ) : null}
          {devices ? (
            <NavigationSidebar.Item
              icon={
                <Computer aria-hidden={true} size={16} color="currentColor" />
              }
              end={
                offline ? (
                  <BodyText render="span" size="xs" color="subtle">
                    {offline} offline
                  </BodyText>
                ) : undefined
              }
              onPress={onOpenDevices}>
              Devices
            </NavigationSidebar.Item>
          ) : null}
          {sidebarButtons?.map(button => (
            <NavigationSidebar.Item
              key={button.id}
              icon={
                button.icon ? (
                  <ThemedIcon color="ink">{button.icon}</ThemedIcon>
                ) : undefined
              }
              onPress={() => void run(button.onPress)}>
              {button.label}
            </NavigationSidebar.Item>
          ))}
        </NavigationSidebar.Footer>
      ) : null}
    </NavigationSidebar>
  );
};

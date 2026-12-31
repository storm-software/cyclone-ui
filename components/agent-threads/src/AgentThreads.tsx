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

import { Alert } from "@cyclone-ui/alert";
import { AlertDialog } from "@cyclone-ui/alert-dialog";
import { BodyText } from "@cyclone-ui/body-text";
import { ActionButtons, Button } from "@cyclone-ui/button";
import { Close, Console, Diff, Menu } from "@cyclone-ui/icons";
import type { PromptInputFile } from "@cyclone-ui/prompt-input";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { isWeb, useMedia, View } from "@tamagui/core";
import { useControllableState } from "@tamagui/use-controllable-state";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { Keyboard } from "react-native";
import { Automations } from "./Automations";
import type { ChangesTarget } from "./Changes";
import { Changes } from "./Changes";
import { ThreadComposer } from "./Composer";
import { DevicesDialog } from "./Devices";
import { NewThread } from "./NewThread";
import type { ConfirmRequest } from "./parts";
import {
  AgentThreadsProvider,
  DeviceLabel,
  IconButton,
  PaneHeader,
  PaneIcon,
  PANEL_SIZES,
  resolveAgent,
  THREAD_MIN_WIDTH,
  THREAD_WIDTH,
  useAgentThreads
} from "./parts";
import { Requests } from "./Requests";
import { Sidebar } from "./Sidebar";
import { Splitter } from "./Splitter";
import { TerminalPanel } from "./TerminalPanel";
import { ThreadMenu } from "./ThreadMenu";
import { Transcript } from "./Transcript";
import type {
  AgentThread,
  AgentThreadSettings,
  AgentThreadsProps
} from "./types";
import {
  getDevice,
  getErrorMessage,
  groupAgentThreads,
  readSaved,
  updateSaved
} from "./utils";

// The new thread page's key in the drafts; threads use their ids.
const NEW_THREAD = "\0new";

/** The time, updated every minute, so ages and snoozes keep up. */
const useNow = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);

    return () => clearInterval(timer);
  }, []);

  return now;
};

/** Asks before something that can't be undone. */
const Confirm = ({
  request,
  onClose
}: {
  request?: ConfirmRequest;
  onClose: () => void;
}) => {
  const { run } = useAgentThreads();

  return (
    <AlertDialog
      theme="danger"
      open={Boolean(request)}
      onOpenChange={(open: boolean) => {
        if (!open) onClose();
      }}>
      <AlertDialog.Container>
        <AlertDialog.Container.Icon />
        <AlertDialog.Container.Content>
          <AlertDialog.Container.Content.Heading>
            {request?.title}
          </AlertDialog.Container.Content.Heading>
          <AlertDialog.Container.Content.Body>
            {request?.description}
          </AlertDialog.Container.Content.Body>
          <ActionButtons gap="xl" marginTop="xl">
            <ActionButtons.Secondary>
              <AlertDialog.Container.Close>
                <AlertDialog.Container.Close.Text>
                  Cancel
                </AlertDialog.Container.Close.Text>
              </AlertDialog.Container.Close>
            </ActionButtons.Secondary>
            <ActionButtons.Primary>
              <AlertDialog.Container.Action
                onPress={() => {
                  onClose();
                  if (request) void run(request.onConfirm);
                }}>
                <AlertDialog.Container.Action.Text>
                  {request?.action}
                </AlertDialog.Container.Action.Text>
              </AlertDialog.Container.Action>
            </ActionButtons.Primary>
          </ActionButtons>
        </AlertDialog.Container.Content>
      </AlertDialog.Container>
    </AlertDialog>
  );
};

/** An icon button in the header that stays lit while it is on. */
const HeaderToggle = ({
  label,
  pressed,
  onPress,
  children
}: {
  label: string;
  pressed?: boolean;
  onPress: () => void;
  children: ReactNode;
}) => (
  <IconButton
    label={label}
    aria-pressed={pressed}
    // Without the hover wash, which would cover the color right after a click.
    {...(pressed
      ? { backgroundColor: "elevated-active", ghostOpacity: 0 }
      : null)}
    onPress={onPress}>
    {children}
  </IconButton>
);

/** The open thread's title, where it works, and its panels' buttons. */
const ThreadHeader = ({
  thread,
  agentTerminal,
  onAgentTerminalChange,
  terminalOpen,
  onToggleTerminal,
  changesOpen,
  onToggleChanges,
  onOpenSidebar
}: {
  thread?: AgentThread;
  /** Whether the agent's own interface shows, for threads that have one. */
  agentTerminal?: boolean;
  onAgentTerminalChange: (open: boolean) => void;
  terminalOpen: boolean;
  onToggleTerminal: () => void;
  changesOpen: boolean;
  onToggleChanges: () => void;
  onOpenSidebar: () => void;
}) => {
  const { props, run } = useAgentThreads();
  const project = props.projects?.find(item => item.id === thread?.projectId);
  const device = thread && getDevice(props, thread);
  const place = thread
    ? [
        resolveAgent(props.agents, thread.settings.agent).name,
        project?.name,
        thread.git?.branch &&
          `${thread.git.branch}${thread.worktree ? " (worktree)" : ""}`
      ]
        .filter(Boolean)
        .join(" · ")
    : undefined;

  return (
    <PaneHeader pageHeader={true}>
      <View display="none max-md:flex">
        <IconButton label="Open threads" onPress={onOpenSidebar}>
          <Menu />
        </IconButton>
      </View>
      <PaneIcon>
        {resolveAgent(props.agents, thread?.settings.agent ?? "").icon}
      </PaneIcon>
      <View flex={1} minWidth={0} gap="xs">
        <BodyText
          render="h1"
          size="md"
          color="primary"
          fontWeight="600"
          numberOfLines={1}>
          {thread?.title ?? "New thread"}
        </BodyText>
        {place ? (
          <View flexDirection="row" alignItems="center" gap="xl">
            {/* First, so a long branch doesn't push it out. */}
            {device ? (
              <DeviceLabel device={device} flexShrink={0} maxWidth="50%" />
            ) : null}
            <BodyText
              size="xs"
              color="subtle"
              numberOfLines={1}
              flexShrink={1}
              minWidth={0}>
              {place}
            </BodyText>
          </View>
        ) : null}
      </View>
      {thread ? (
        <>
          {agentTerminal === undefined ? null : (
            <View role="group" aria-label="View" flexDirection="row" gap="xs">
              {[false, true].map(terminal => (
                <Button
                  key={String(terminal)}
                  size="sm"
                  variant={terminal === agentTerminal ? "secondary" : "ghost"}
                  flexGrow={0}
                  // The panel of commands has a Terminal button, too.
                  aria-label={terminal ? "Agent terminal" : "Chat"}
                  aria-pressed={terminal === agentTerminal}
                  onPress={() => onAgentTerminalChange(terminal)}>
                  <Button.Text>{terminal ? "Terminal" : "Chat"}</Button.Text>
                </Button>
              ))}
            </View>
          )}
          {props.onTerminalInput || thread.terminal ? (
            <HeaderToggle
              label="Terminal"
              pressed={terminalOpen}
              onPress={onToggleTerminal}>
              <Console />
            </HeaderToggle>
          ) : null}
          <HeaderToggle
            label="Changes"
            pressed={changesOpen}
            onPress={onToggleChanges}>
            <Diff />
          </HeaderToggle>
          {props.headerToggles?.(thread).map(toggle => (
            <HeaderToggle
              key={toggle.id}
              label={toggle.label}
              pressed={toggle.pressed}
              onPress={() => void run(toggle.onPress)}>
              {toggle.icon}
            </HeaderToggle>
          ))}
          <ThreadMenu thread={thread} />
        </>
      ) : null}
    </PaneHeader>
  );
};

/**
 * A block for running coding agents side by side. The sidebar lists the
 * threads, those that wait for you first, beside the open one: its turns, what
 * it asks (approvals, questions and plans), and a composer that starts, queues
 * or steers. Its diff, with commit, push and pull request buttons, and its
 * terminal open in panels. It fills its container, which must have a height,
 * and on small screens the sidebar and the diff open over the thread. Drag the
 * edge of the sidebar, the diff or the terminal to resize it.
 */
export const AgentThreads = (props: AgentThreadsProps) => {
  const {
    threads,
    thread: threadProp,
    defaultThread,
    onThreadChange,
    fullScreen = false,
    storageKey,
    // The rest of the callbacks and data are read from the context, and don't
    // belong on the frame.
    agents: _agents,
    projects: _projects,
    onCreateThread: _onCreateThread,
    onAddProject: _onAddProject,
    onListBranches: _onListBranches,
    onComplete: _onComplete,
    onSend: _onSend,
    onStop: _onStop,
    onKeepWarm: _onKeepWarm,
    onCompact: _onCompact,
    onHandoff: _onHandoff,
    onQueuedSteer: _onQueuedSteer,
    onQueuedEdit: _onQueuedEdit,
    onQueuedRemove: _onQueuedRemove,
    onSettingsChange: _onSettingsChange,
    onApprovalDecision: _onApprovalDecision,
    onQuestionAnswer: _onQuestionAnswer,
    onQuestionSkip: _onQuestionSkip,
    onPlanDecision: _onPlanDecision,
    onLoadChanges: _onLoadChanges,
    onCommit: _onCommit,
    onPush: _onPush,
    onCreatePullRequest: _onCreatePullRequest,
    onRewind: _onRewind,
    onFork: _onFork,
    onRetry: _onRetry,
    onEdit: _onEdit,
    onFeedback: _onFeedback,
    onPinnedChange: _onPinnedChange,
    onSettledChange: _onSettledChange,
    onSnooze: _onSnooze,
    onArchivedChange: _onArchivedChange,
    onDelete: _onDelete,
    onTerminalInput: _onTerminalInput,
    renderTerminal,
    headerToggles: _headerToggles,
    menuOptions: _menuOptions,
    sidebarButtons: _sidebarButtons,
    onTranscribe: _onTranscribe,
    automations: _automations,
    automationEvents: _automationEvents,
    automationTemplates: _automationTemplates,
    onAutomationSave: _onAutomationSave,
    onAutomationsReorder: _onAutomationsReorder,
    onAutomationCheck: _onAutomationCheck,
    onAutomationRun: _onAutomationRun,
    onAutomationDelete: _onAutomationDelete,
    devices: _devices,
    onDeviceConnectedChange: _onDeviceConnectedChange,
    onDeviceRename: _onDeviceRename,
    onDeviceRemove: _onDeviceRemove,
    onAddDevice: _onAddDevice,
    onPairDevice: _onPairDevice,
    ...frameProps
  } = props;
  const now = useNow();
  const [threadId, setThreadId] = useControllableState<string | null>({
    prop: threadProp,
    defaultProp:
      defaultThread === undefined
        ? (groupAgentThreads(threads, now)[0]?.threads[0]?.id ?? null)
        : defaultThread,
    onChange: onThreadChange
  });
  // Text that hasn't been sent, by thread id.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  // The same, for callbacks that wait before they add to one.
  const draftsRef = useRef(drafts);
  // Files that came back to a composer, until it attaches them.
  const [restored, setRestored] = useState<Record<string, PromptInputFile[]>>(
    {}
  );
  const [lastSettings, setLastSettings] =
    useState<Partial<AgentThreadSettings>>();
  const [error, setError] = useState<string>();
  const [confirm, setConfirm] = useState<ConfirmRequest>();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [automationsOpen, setAutomationsOpen] = useState(false);
  const [devicesOpen, setDevicesOpen] = useState(false);
  const [terminalOpen, setTerminalOpen] = useState(false);
  // The thread that shows the agent's own interface; opening another shows its chat.
  const [agentTerminalId, setAgentTerminalId] = useState<string>();
  const [changesOpen, setChangesOpen] = useState(false);
  const [changesTurn, setChangesTurn] = useState<string>();
  const [changesTarget, setChangesTarget] = useState<ChangesTarget>();
  // Kept here, so a panel that closes comes back at its size.
  const [sidebarWidth, setSidebarWidth] = useState<number>(
    PANEL_SIZES.sidebar.initial
  );
  const [changesWidth, setChangesWidth] = useState<number>(
    PANEL_SIZES.changes.initial
  );
  const [terminalHeight, setTerminalHeight] = useState<number>(
    PANEL_SIZES.terminal.initial
  );
  const sidebarOverlay = useMedia()["max-md"] ?? false;

  const active = threads.find(item => item.id === threadId);
  const agentTerminal = active && renderTerminal?.(active);
  const agentTerminalOpen =
    Boolean(agentTerminal) && agentTerminalId === active?.id;
  /** Opens the Changes panel at a turn or the branch, and at one of its files. */
  const openChanges = (turn?: string, path?: string) => {
    setChangesTurn(turn);
    setChangesTarget(path === undefined ? undefined : { path });
    setChangesOpen(true);
  };
  const setDraft = (id: string, text: string) => {
    draftsRef.current = { ...draftsRef.current, [id]: text };
    setDrafts(draftsRef.current);
    updateSaved(storageKey, saved => {
      const { [id]: _previous, ...others } = saved.drafts;

      return { ...saved, drafts: text ? { ...others, [id]: text } : others };
    });
  };
  // After the first render, which has to match the server's.
  useEffect(() => {
    if (!storageKey) return;
    const saved = readSaved(storageKey);
    draftsRef.current = saved.drafts;
    // eslint-disable-next-line react-hooks/set-state-in-effect, react/set-state-in-effect -- The saved text is only known in the browser, after hydration.
    setDrafts(saved.drafts);
    setLastSettings(saved.settings);
  }, [storageKey]);

  const context = {
    props,
    now,
    run: async (action: () => unknown) => {
      setError(undefined);
      try {
        await action();

        return true;
      } catch (error_) {
        setError(getErrorMessage(error_));

        return false;
      }
    },
    confirm: setConfirm,
    open: (id: string | null) => {
      setThreadId(id);
      setAgentTerminalId(undefined);
      setAutomationsOpen(false);
      setSidebarOpen(false);
      setChangesTurn(undefined);
      setChangesTarget(undefined);
      setError(undefined);
    },
    addToDraft: (
      id: string,
      { text, files }: { text: string; files?: PromptInputFile[] }
    ) => {
      const current = draftsRef.current[id];
      setDraft(id, current?.trim() ? `${current}\n\n${text}` : text);
      if (files?.length) {
        setRestored(all => ({ ...all, [id]: [...(all[id] ?? []), ...files] }));
      }
    },
    clearDraft: (id: string) => setDraft(id, ""),
    lastSettings,
    setLastSettings: (settings: AgentThreadSettings) => {
      setLastSettings(settings);
      updateSaved(storageKey, saved => ({ ...saved, settings }));
    }
  };

  const alert = error ? (
    <Alert type="danger" role="alert">
      <Alert.Icon />
      <Alert.Content>
        <Alert.Content.Body>{error}</Alert.Content.Body>
      </Alert.Content>
      <IconButton label="Dismiss" onPress={() => setError(undefined)}>
        <Close />
      </IconButton>
    </Alert>
  ) : null;

  return (
    <AgentThreadsProvider value={context}>
      <View
        position="relative"
        flexDirection="row"
        width="100%"
        height="100%"
        minHeight={0}
        overflow="hidden"
        borderColor="hairline"
        backgroundColor="canvas"
        {...(fullScreen === true
          ? { borderRadius: 0, borderWidth: 0 }
          : fullScreen
            ? {
                borderRadius: `container ${fullScreen}:0px`,
                borderWidth: `1px ${fullScreen}:0px`
              }
            : { borderRadius: "container", borderWidth: 1 })}
        {...frameProps}>
        {sidebarOverlay && sidebarOpen ? (
          <View
            position="absolute"
            inset={0}
            zIndex={20}
            backgroundColor="overlay"
            aria-hidden={true}
            onPress={() => setSidebarOpen(false)}
          />
        ) : null}
        <View
          display={sidebarOpen ? "flex" : "flex max-md:none"}
          position="relative max-md:absolute"
          top={0}
          bottom={0}
          left={0}
          zIndex={30}
          width={sidebarWidth}
          minWidth={`${PANEL_SIZES.sidebar.min}px max-md:0px`}
          maxWidth="85%"
          // Gives way to the thread, down to its least width.
          flexShrink={1}
          borderRightWidth={1}
          borderRightColor="hairline"
          backgroundColor="elevated">
          <Sidebar
            activeId={active?.id ?? null}
            automationsOpen={automationsOpen}
            onOpenAutomations={() => {
              setAutomationsOpen(true);
              setSidebarOpen(false);
            }}
            onOpenDevices={() => {
              // The dialog shows its own errors, not an earlier one.
              setError(undefined);
              setDevicesOpen(true);
            }}
          />
          <Splitter
            panel="sidebar"
            label="Resize sidebar"
            size={sidebarWidth}
            onSizeChange={setSidebarWidth}
          />
        </View>
        <View
          flex={1}
          minWidth={`${THREAD_MIN_WIDTH}px max-md:0px`}
          minHeight={0}>
          {automationsOpen ? (
            <>
              <Automations onOpenSidebar={() => setSidebarOpen(true)} />
              {alert}
            </>
          ) : (
            <>
              <ThreadHeader
                thread={active}
                agentTerminal={agentTerminal ? agentTerminalOpen : undefined}
                onAgentTerminalChange={open =>
                  setAgentTerminalId(open ? active?.id : undefined)
                }
                terminalOpen={terminalOpen}
                onToggleTerminal={() => {
                  // The terminal opens where the keyboard is.
                  if (!isWeb) Keyboard.dismiss();
                  setTerminalOpen(!terminalOpen);
                }}
                changesOpen={changesOpen}
                onToggleChanges={() => {
                  setChangesTarget(undefined);
                  setChangesOpen(!changesOpen);
                }}
                onOpenSidebar={() => setSidebarOpen(true)}
              />
              {active ? (
                <>
                  {agentTerminalOpen ? (
                    <View
                      key={`agent-terminal-${active.id}`}
                      role="region"
                      aria-label="Agent terminal"
                      flex={1}
                      minHeight={isWeb ? 120 : 0}>
                      {agentTerminal}
                    </View>
                  ) : (
                    <Transcript
                      key={active.id}
                      thread={active}
                      onOpenChanges={openChanges}
                    />
                  )}
                  <View
                    width="100%"
                    maxWidth={THREAD_WIDTH}
                    alignSelf="center"
                    // Native counts the open keyboard as part of the composer.
                    {...(isWeb
                      ? { maxHeight: "65%", flexShrink: 0 }
                      : { minHeight: 0, flexShrink: 1 })}
                    gap="xl"
                    paddingHorizontal="4xl"
                    paddingBottom="3xl"
                    paddingTop="lg">
                    {alert}
                    {/* Scrolls, so the composer stays in view. */}
                    <ScrollView size="lg" flexShrink={1} minHeight={0}>
                      <Requests key={active.id} thread={active} />
                    </ScrollView>
                    <ThreadComposer
                      thread={active}
                      value={drafts[active.id] ?? ""}
                      onValueChange={text => setDraft(active.id, text)}
                      files={restored[active.id]}
                      onFilesRestored={() =>
                        setRestored(
                          ({ [active.id]: _files, ...others }) => others
                        )
                      }
                      onOpenChanges={openChanges}
                    />
                  </View>
                  {terminalOpen ? (
                    <TerminalPanel
                      key={`terminal-${active.id}`}
                      thread={active}
                      height={terminalHeight}
                      onHeightChange={setTerminalHeight}
                      onClose={() => setTerminalOpen(false)}
                    />
                  ) : null}
                </>
              ) : (
                <>
                  <NewThread
                    value={drafts[NEW_THREAD] ?? ""}
                    onValueChange={text => setDraft(NEW_THREAD, text)}
                  />
                  {alert}
                </>
              )}
            </>
          )}
        </View>
        {active && changesOpen && !automationsOpen ? (
          <View
            role="region"
            aria-label="Changes"
            position="relative max-lg:absolute"
            top={0}
            right={0}
            bottom={0}
            zIndex={15}
            width={changesWidth}
            minWidth={`${PANEL_SIZES.changes.min}px max-lg:0px`}
            // Over the thread, it stops at the sidebar.
            maxWidth={
              isWeb && !sidebarOverlay
                ? `calc(100% - ${sidebarWidth}px)`
                : "100%"
            }
            flexShrink={1}
            borderLeftWidth={1}
            borderLeftColor="hairline"
            backgroundColor="canvas">
            <Splitter
              panel="changes"
              label="Resize changes"
              size={changesWidth}
              onSizeChange={setChangesWidth}
            />
            <Changes
              thread={active}
              turnId={changesTurn}
              target={changesTarget}
              onTurnChange={turn => {
                setChangesTurn(turn);
                setChangesTarget(undefined);
              }}
              onClose={() => setChangesOpen(false)}
            />
          </View>
        ) : null}
        <DevicesDialog
          open={devicesOpen}
          onOpenChange={setDevicesOpen}
          alert={alert}
        />
        <Confirm request={confirm} onClose={() => setConfirm(undefined)} />
      </View>
    </AgentThreadsProvider>
  );
};

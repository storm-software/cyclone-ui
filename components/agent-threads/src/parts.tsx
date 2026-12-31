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
import { BodyText } from "@cyclone-ui/body-text";
import type { ButtonProps } from "@cyclone-ui/button";
import { Button } from "@cyclone-ui/button";
import { ContextMenu } from "@cyclone-ui/context-menu";
import {
  ClaudeCode,
  Computer,
  ComputerOff,
  Console,
  CursorAi,
  MapTrifold,
  OpenAI,
  Opencode,
  Server,
  Shimmer
} from "@cyclone-ui/icons";
import { MobilePage, useMobilePage } from "@cyclone-ui/mobile-page";
import { ModelSelector } from "@cyclone-ui/model-selector";
import type {
  PromptInputFile,
  PromptInputMessage
} from "@cyclone-ui/prompt-input";
import { PromptMessage } from "@cyclone-ui/prompt-message";
import type { ViewProps } from "@tamagui/core";
import { Text, View } from "@tamagui/core";
import { useGetThemedIcon } from "@tamagui/helpers-tamagui";
import type { ReactNode } from "react";
import { createContext, Fragment, use, useState } from "react";
import type {
  AgentThreadsAgent,
  AgentThreadsDevice,
  AgentThreadSettings,
  AgentThreadsPermission,
  AgentThreadsProps
} from "./types";
import { changeModel, getPermissions, PERMISSIONS } from "./utils";

/** A question before something that can't be undone. */
export interface ConfirmRequest {
  title: string;
  description: string;
  /** The confirm button's text, such as "Delete". */
  action: string;
  onConfirm: () => void | Promise<void>;
}

interface AgentThreadsContextValue {
  props: AgentThreadsProps;
  now: Date;
  /**
   * Runs a callback of the props, and shows the message of a rejected promise.
   * Resolves to whether it worked.
   */
  run: (action: () => unknown) => Promise<boolean>;
  confirm: (request: ConfirmRequest) => void;
  /** Opens a thread, or the new thread page with `null`. */
  open: (thread: string | null) => void;
  /**
   * Puts a message back in a thread's composer: its text after what is already
   * in it, and its files.
   */
  addToDraft: (
    thread: string,
    message: Pick<PromptInputMessage, "text"> & Partial<PromptInputMessage>
  ) => void;
  /** Forgets a thread's unsent text. */
  clearDraft: (thread: string) => void;
  /** The settings of the last new thread. */
  lastSettings?: Partial<AgentThreadSettings>;
  setLastSettings: (settings: AgentThreadSettings) => void;
}

const AgentThreadsContext = createContext<AgentThreadsContextValue | null>(
  null
);

export const AgentThreadsProvider = AgentThreadsContext;

export const useAgentThreads = () => {
  const context = use(AgentThreadsContext);
  if (!context) {
    throw new Error("AgentThreads parts must be used inside AgentThreads");
  }

  return context;
};

const KNOWN_AGENTS: Record<
  string,
  { name: string; icon: ReactNode; canSteer: boolean }
> = {
  "claude-code": {
    name: "Claude Code",
    icon: <ClaudeCode brandColor={true} />,
    canSteer: true
  },
  codex: {
    name: "Codex",
    icon: <OpenAI brandColor={true} />,
    canSteer: true
  },
  cursor: {
    name: "Cursor",
    icon: <CursorAi brandColor={true} />,
    canSteer: false
  },
  opencode: {
    name: "OpenCode",
    icon: <Opencode brandColor={true} />,
    canSteer: false
  }
};

/** An agent with the known agents' name, icon and steering filled in. */
export const resolveAgent = (
  agents: readonly AgentThreadsAgent[],
  id: string
) => {
  const known = KNOWN_AGENTS[id];
  const agent = agents.find(item => item.id === id);

  return {
    agent,
    name: agent?.name ?? known?.name ?? id,
    icon: agent?.icon ?? known?.icon ?? <Console />,
    canSteer: agent?.canSteer ?? known?.canSteer ?? false
  };
};

/**
 * An icon at a size, in a color token. A logo with `brandColor` keeps its own
 * color, or its inactive shade while `disabled`.
 */
export const ThemedIcon = ({
  size = 16,
  color = "subtle",
  disabled = false,
  children
}: {
  size?: number;
  color?: string;
  disabled?: boolean;
  children: ReactNode;
}) => {
  const getThemedIcon = useGetThemedIcon({
    size,
    color: "currentColor",
    ...(disabled && { disabled })
  });

  return (
    // A View can't carry `color` in v3, so this Text passes it to the icon's
    // `currentColor`.
    <Text
      display="flex"
      flexShrink={0}
      color={color as never}
      aria-hidden={true}>
      {getThemedIcon(children)}
    </Text>
  );
};

/** A device's icon: remote ones look like servers. */
export const DeviceIcon = ({
  device,
  ...props
}: {
  device: AgentThreadsDevice;
  size?: number;
  color?: string;
}) => (
  <ThemedIcon {...props}>
    {device.status === "offline" ? (
      <ComputerOff />
    ) : device.relay || device.ssh ? (
      <Server />
    ) : (
      <Computer />
    )}
  </ThemedIcon>
);

export const DEVICE_STATUSES = {
  online: { label: "Online", theme: "success" },
  connecting: { label: "Connecting", theme: "warning" },
  offline: { label: "Offline", theme: undefined }
} as const;

/** "Build box, offline": a device, and its status unless it can be used. */
export const describeDevice = ({ name, status }: AgentThreadsDevice) =>
  status === "online" ? name : `${name}, ${status}`;

/** The device something runs on: its icon and name. */
export const DeviceLabel = ({
  device,
  ...props
}: ViewProps & { device: AgentThreadsDevice }) => (
  <View
    flexDirection="row"
    alignItems="center"
    gap="lg"
    minWidth={0}
    role="img"
    aria-label={`On ${describeDevice(device)}`}
    {...props}>
    <DeviceIcon device={device} size={14} color="emphasis" />
    <BodyText render="span" size="xs" color="emphasis" numberOfLines={1}>
      {device.name}
    </BodyText>
  </View>
);

/** Buttons to pick one or several of. */
export const Choices = ({
  label,
  options,
  selected,
  onSelect
}: {
  label: string;
  options: readonly { id: string; name: string }[];
  selected: readonly string[];
  onSelect: (id: string) => void;
}) => (
  <View role="group" aria-label={label} gap="lg">
    <BodyText size="sm" color="primary" fontWeight="600">
      {label}
    </BodyText>
    <View flexDirection="row" flexWrap="wrap" gap="lg">
      {options.map(({ id, name }) => (
        <Button
          key={id}
          variant={selected.includes(id) ? "secondary" : "quaternary"}
          size="sm"
          flexGrow={0}
          aria-pressed={selected.includes(id)}
          onPress={() => onSelect(id)}>
          <Button.Text>{name}</Button.Text>
        </Button>
      ))}
    </View>
  </View>
);

/** A small ghost icon button with a tooltip. Its child is the icon. */
export const IconButton = ({
  label,
  children,
  ...props
}: ButtonProps & { label: string }) => (
  <Button
    variant="ghost"
    ghostOpacity={0.9}
    size="sm"
    circular={true}
    flexGrow={0}
    tooltip={label}
    aria-label={label}
    {...props}>
    <Button.Icon>{children}</Button.Icon>
  </Button>
);

/**
 * A small button that runs a callback of the props, and can't be pressed again
 * until it is done.
 */
export const ActionButton = ({
  onAction,
  icon,
  disabled,
  children,
  ...props
}: Omit<ButtonProps, "onPress" | "children"> & {
  onAction: () => unknown;
  icon?: ReactNode;
  children: string;
}) => {
  const { run } = useAgentThreads();
  const [pending, setPending] = useState(false);

  return (
    <Button
      variant="quaternary"
      size="sm"
      flexGrow={0}
      disabled={disabled || pending}
      {...props}
      onPress={async () => {
        setPending(true);
        await run(onAction);
        setPending(false);
      }}>
      {icon ? <Button.Icon>{icon}</Button.Icon> : null}
      <Button.Text>{children}</Button.Text>
    </Button>
  );
};

export interface PaneHeaderProps extends ViewProps {
  /**
   * Makes the bar the header of the `MobilePage` the block is in: the page's
   * Back button comes first, on the `floating` color.
   */
  pageHeader?: boolean;
}

/** A bar along the top of a pane, over a hairline. */
export const PaneHeader = ({
  pageHeader = false,
  children,
  ...props
}: PaneHeaderProps) => {
  const page = useMobilePage();
  const header = pageHeader && !!page;

  return (
    <View
      flexDirection="row"
      alignItems="center"
      gap="lg"
      flexShrink={0}
      minHeight={56}
      paddingHorizontal="3xl"
      borderBottomWidth={1}
      borderBottomColor="hairline"
      backgroundColor={header ? "floating" : "elevated"}
      {...props}>
      {header ? <MobilePage.BackButton /> : null}
      {children}
    </View>
  );
};

/** A pane's icon before its title, where its header is a `MobilePage`'s. */
export const PaneIcon = ({ children }: { children: ReactNode }) =>
  useMobilePage() ? <MobilePage.Icon>{children}</MobilePage.Icon> : null;

/** A pane's title. */
export const PaneTitle = ({ children }: { children: string }) => (
  <BodyText
    render="h2"
    size="md"
    color="primary"
    fontWeight="600"
    numberOfLines={1}
    flex={1}
    minWidth={0}>
    {children}
  </BodyText>
);

/** "+12 −3", in words for screen readers. */
export const ChangeCount = ({
  additions,
  deletions
}: {
  additions: number;
  deletions: number;
}) => (
  <View
    flexDirection="row"
    gap="md"
    flexShrink={0}
    role="img"
    aria-label={`${additions} added, ${deletions} removed`}>
    <BodyText render="span" size="xs" theme="success" color="primary">
      +{additions}
    </BodyText>
    <BodyText render="span" size="xs" theme="danger" color="primary">
      −{deletions}
    </BodyText>
  </View>
);

/** The person's message: its files, and its text in a bubble, on the right. */
export const Prompt = ({
  text,
  files,
  maxWidth
}: {
  text: string;
  files?: PromptInputFile[];
  /** The bubble's, instead of its default share of the row. */
  maxWidth?: ViewProps["maxWidth"];
}) => (
  <>
    {files?.length ? (
      <View
        flexDirection="row"
        flexWrap="wrap"
        justifyContent="flex-end"
        gap="lg">
        {files.map(file => (
          <Attachment
            key={file.url}
            uri={file.url}
            name={file.filename ?? "Attachment"}
            mimeType={file.mediaType}
            unsafe={file.unsafe}
          />
        ))}
      </View>
    ) : null}
    {text ? (
      <PromptMessage.Content {...(maxWidth !== undefined && { maxWidth })}>
        {text}
      </PromptMessage.Content>
    ) : null}
  </>
);

/**
 * The resizable panels' sizes in pixels: the widths of the sidebar and the
 * changes, and the height of the terminal. With `THREAD_MIN_WIDTH`, the least
 * widths fit side by side at 1024px, the smallest screen that shows them all.
 */
export const PANEL_SIZES = {
  sidebar: { initial: 300, min: 220, max: 480 },
  changes: { initial: 460, min: 320, max: 960 },
  terminal: { initial: 280, min: 160, max: 720 }
} as const;

/** The open thread's least width, beside the sidebar and the changes. */
export const THREAD_MIN_WIDTH = 460;

/** The most a thread's messages and composer widen to. */
export const THREAD_WIDTH = 960;

/** Tighter than a button's own padding, so the composer's footer fits a line. */
export const FOOTER_PADDING = "2xl";

/** The model, effort and permission menus, and the Agent / Plan mode toggle. */
export const SettingsMenus = ({
  settings,
  onChange,
  agents,
  disabled,
  hideAgentIcon = false,
  hideModeText = false,
  combineEffort = false,
  truncate = false
}: {
  settings: AgentThreadSettings;
  /** Without it, the menus are disabled. */
  onChange?: (settings: AgentThreadSettings) => void;
  /** The agents to pick a model of. */
  agents: readonly AgentThreadsAgent[];
  disabled?: boolean;
  /** Leaves out the agent's icon, to save room. */
  hideAgentIcon?: boolean;
  /** Shows the mode toggle as only its icon, to save room. */
  hideModeText?: boolean;
  /** Puts the model and the effort in one menu, to save room. */
  combineEffort?: boolean;
  /**
   * Lets the menus' text be cut short in a row that doesn't wrap: the model and
   * effort first, and then the permissions.
   */
  truncate?: boolean;
}) => {
  const [modelOpen, setModelOpen] = useState(false);
  const { agent, name, icon } = resolveAgent(agents, settings.agent);
  const model = agent?.models.find(item => item.id === settings.model);
  const modelName = model?.name ?? settings.model;
  const effort = agent?.efforts?.find(item => item.id === settings.effort);
  const isDisabled = disabled || !onChange;
  // Agents can offer the same model.
  const models = agents.flatMap(item =>
    item.models.map(option => ({
      key: `${item.id}:${option.id}`,
      agent: item,
      option
    }))
  );

  const modelValue = `${settings.agent}:${settings.model}`;
  const pickModel = (value: string) => {
    const next = models.find(item => item.key === value);
    if (next) onChange?.(changeModel(settings, next.agent, next.option.id));
  };
  const pickEffort = (value: string) =>
    onChange?.({ ...settings, effort: value });
  const effortName = effort?.name ?? "Default";
  const combined = combineEffort && Boolean(agent?.efforts?.length);

  const modelItems = agents.map((item, index) => (
    <Fragment key={item.id}>
      {index > 0 ? <ModelSelector.Separator /> : null}
      <ModelSelector.Group
        heading={resolveAgent(agents, item.id).name}
        icon={resolveAgent(agents, item.id).icon}>
        {item.models.map(option => (
          <ModelSelector.Item
            key={option.id}
            value={`${item.id}:${option.id}`}
            description={option.description}>
            {option.name}
          </ModelSelector.Item>
        ))}
      </ModelSelector.Group>
    </Fragment>
  ));
  const effortItems = (
    // The combined menu's row already names it.
    <ModelSelector.Group
      {...(combined ? { "aria-label": "Effort" } : { heading: "Effort" })}>
      {agent?.efforts?.map(option => (
        <ModelSelector.Item
          key={option.id}
          value={option.id}
          description={option.description}>
          {option.name}
        </ModelSelector.Item>
      ))}
    </ModelSelector.Group>
  );
  // A row of the combined menu, which opens a submenu.
  const renderSubmenu = (
    label: string,
    current: string,
    value: string | undefined,
    onPick: (value: string) => void,
    items: ReactNode
  ) => (
    <ContextMenu.Item
      aria-label={`${label}: ${current}`}
      items={
        // Only for its `value` and `onValueChange`, which differ per submenu:
        // it has no content of its own to open.
        <ModelSelector
          size="sm"
          shouldAdapt={false}
          value={value}
          onValueChange={next => {
            setModelOpen(false);
            onPick(next);
          }}>
          {items}
        </ModelSelector>
      }>
      <ContextMenu.Item.Label>{label}</ContextMenu.Item.Label>
      <ContextMenu.Item.Text color="subtle" paddingLeft="3xl">
        {current}
      </ContextMenu.Item.Text>
    </ContextMenu.Item>
  );

  return (
    <>
      {hideAgentIcon ? null : (
        <ThemedIcon size={22} color="ink" disabled={isDisabled}>
          {icon}
        </ThemedIcon>
      )}
      {/* The same menu, combined or not: the composer switches as it measures
          its room, which mustn't close the menu or drop its button's focus. */}
      <ModelSelector
        size="sm"
        open={modelOpen}
        onOpenChange={setModelOpen}
        value={combined ? undefined : modelValue}
        onValueChange={combined ? undefined : pickModel}>
        <ModelSelector.Trigger
          paddingHorizontal={FOOTER_PADDING}
          // Gives way before the permissions do: so much more that they don't
          // lose a fraction of a pixel, which would already cut them short.
          {...(truncate && { flexShrink: 100_000, minWidth: 88 })}
          disabled={isDisabled}
          aria-label={
            combined
              ? `Model: ${name}, ${modelName}. Effort: ${effortName}`
              : `Model: ${name}, ${modelName}`
          }>
          {combined && effort ? (
            <>
              {modelName} <Text color="subtle">{effort.name}</Text>
            </>
          ) : (
            modelName
          )}
        </ModelSelector.Trigger>
        <ModelSelector.Content>
          {combined ? (
            <>
              {renderSubmenu(
                "Effort",
                effortName,
                settings.effort,
                pickEffort,
                effortItems
              )}
              {renderSubmenu(
                "Model",
                modelName,
                modelValue,
                pickModel,
                modelItems
              )}
            </>
          ) : (
            modelItems
          )}
        </ModelSelector.Content>
      </ModelSelector>
      {agent?.efforts?.length && !combined ? (
        <ModelSelector
          size="sm"
          value={settings.effort}
          onValueChange={pickEffort}>
          <ModelSelector.Trigger
            label="Effort"
            paddingHorizontal={FOOTER_PADDING}
            disabled={isDisabled}>
            {effortName}
          </ModelSelector.Trigger>
          <ModelSelector.Content>{effortItems}</ModelSelector.Content>
        </ModelSelector>
      ) : null}
      <ModelSelector
        size="sm"
        value={settings.permission}
        onValueChange={value =>
          onChange?.({
            ...settings,
            permission: value as AgentThreadsPermission
          })
        }>
        <ModelSelector.Trigger
          paddingHorizontal={FOOTER_PADDING}
          {...(truncate && { flexShrink: 1, minWidth: 0 })}
          disabled={isDisabled}
          aria-label={`Permissions: ${PERMISSIONS[settings.permission].name}`}>
          {PERMISSIONS[settings.permission].name}
        </ModelSelector.Trigger>
        <ModelSelector.Content>
          <ModelSelector.Group heading="Permissions">
            {getPermissions(agent).map(permission => (
              <ModelSelector.Item
                key={permission}
                value={permission}
                description={PERMISSIONS[permission].description}>
                {PERMISSIONS[permission].name}
              </ModelSelector.Item>
            ))}
          </ModelSelector.Group>
        </ModelSelector.Content>
      </ModelSelector>
      <Button
        variant="ghost"
        size="sm"
        paddingHorizontal={FOOTER_PADDING}
        flexGrow={0}
        disabled={isDisabled}
        aria-label={`Mode: ${settings.plan ? "Plan" : "Agent"}`}
        tooltip={
          settings.plan
            ? "Plan: proposes a plan before changing files"
            : "Agent: works right away. Press to plan first"
        }
        onPress={() => onChange?.({ ...settings, plan: !settings.plan })}>
        <Button.Icon>
          {settings.plan ? <MapTrifold /> : <Shimmer />}
        </Button.Icon>
        {hideModeText ? null : (
          <Button.Text>{settings.plan ? "Plan" : "Agent"}</Button.Text>
        )}
      </Button>
    </>
  );
};

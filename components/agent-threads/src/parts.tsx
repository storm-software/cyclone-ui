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
import {
  ClaudeCode,
  Console,
  CursorAi,
  MapTrifold,
  OpenAI,
  Opencode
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

/** The person's message: its files, and its text in a box as wide as the thread. */
export const Prompt = ({
  text,
  files
}: {
  text: string;
  files?: PromptInputFile[];
}) => (
  <>
    {files?.length ? (
      <View flexDirection="row" flexWrap="wrap" gap="lg" alignSelf="flex-start">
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
      <PromptMessage.Content alignSelf="stretch" maxWidth="100%">
        {text}
      </PromptMessage.Content>
    ) : null}
  </>
);

/** The most a thread's messages and composer widen to. */
export const THREAD_WIDTH = 960;

/** Tighter than a button's own padding, so the composer's footer fits a line. */
export const FOOTER_PADDING = "2xl";

/** The model, effort, permission and plan mode menus. */
export const SettingsMenus = ({
  settings,
  onChange,
  agents,
  disabled
}: {
  settings: AgentThreadSettings;
  /** Without it, the menus are disabled. */
  onChange?: (settings: AgentThreadSettings) => void;
  /** The agents to pick a model of. */
  agents: readonly AgentThreadsAgent[];
  disabled?: boolean;
}) => {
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

  return (
    <>
      <ThemedIcon size={22} color="ink" disabled={isDisabled}>
        {icon}
      </ThemedIcon>
      <ModelSelector
        size="sm"
        value={`${settings.agent}:${settings.model}`}
        onValueChange={value => {
          const next = models.find(item => item.key === value);
          if (next)
            onChange?.(changeModel(settings, next.agent, next.option.id));
        }}>
        <ModelSelector.Trigger
          paddingHorizontal={FOOTER_PADDING}
          disabled={isDisabled}
          aria-label={`Model: ${name}, ${modelName}`}>
          {modelName}
        </ModelSelector.Trigger>
        <ModelSelector.Content>
          {agents.map((item, index) => (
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
          ))}
        </ModelSelector.Content>
      </ModelSelector>
      {agent?.efforts?.length ? (
        <ModelSelector
          size="sm"
          value={settings.effort}
          onValueChange={value => onChange?.({ ...settings, effort: value })}>
          <ModelSelector.Trigger
            label="Effort"
            paddingHorizontal={FOOTER_PADDING}
            disabled={isDisabled}>
            {effort?.name ?? "Default"}
          </ModelSelector.Trigger>
          <ModelSelector.Content>
            <ModelSelector.Group heading="Effort">
              {agent.efforts.map(option => (
                <ModelSelector.Item
                  key={option.id}
                  value={option.id}
                  description={option.description}>
                  {option.name}
                </ModelSelector.Item>
              ))}
            </ModelSelector.Group>
          </ModelSelector.Content>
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
        variant={settings.plan ? "tertiary" : "ghost"}
        size="sm"
        paddingHorizontal={FOOTER_PADDING}
        flexGrow={0}
        disabled={isDisabled}
        aria-pressed={settings.plan}
        tooltip="Propose a plan before changing files"
        onPress={() => onChange?.({ ...settings, plan: !settings.plan })}>
        <Button.Icon>
          <MapTrifold />
        </Button.Icon>
        <Button.Text>Plan</Button.Text>
      </Button>
    </>
  );
};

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
import { ModelSelector } from "@cyclone-ui/model-selector";
import { View } from "@tamagui/core";
import { useState } from "react";
import { Composer } from "./Composer";
import { useAgentThreads } from "./parts";
import type { AgentThreadSettings } from "./types";
import { changeModel } from "./utils";

// Not a project's id.
const ADD_PROJECT = "\0add";

/** Starts a thread: where it works, how its agent runs, and what to do. */
export const NewThread = ({
  value,
  onValueChange
}: {
  value: string;
  onValueChange: (value: string) => void;
}) => {
  const { props, run, open } = useAgentThreads();
  const {
    agents,
    projects = [],
    devices,
    onCreateThread,
    onAddProject
  } = props;
  const [projectId, setProjectId] = useState<string>();
  const [worktree, setWorktree] = useState(false);
  const [picked, setPicked] = useState<AgentThreadSettings>();
  const agent = agents[0];
  const settings =
    picked ??
    (agent?.models[0]
      ? changeModel(
          { permission: "supervised", plan: false },
          agent,
          agent.models[0].id
        )
      : undefined);
  const project = projects.find(item => item.id === projectId) ?? projects[0];
  const deviceOf = (id?: string) => devices?.find(item => item.id === id);
  const device = deviceOf(project?.deviceId);
  const unreachable = device !== undefined && device.status !== "online";
  const ownWorktree = Boolean(worktree && project?.git);

  if (!onCreateThread || !settings) {
    return (
      <View flex={1} alignItems="center" justifyContent="center">
        <BodyText color="subtle">
          {onCreateThread ? "No agents are set up." : "Pick a thread to open."}
        </BodyText>
      </View>
    );
  }

  return (
    <View
      flex={1}
      width="100%"
      maxWidth={820}
      alignSelf="center"
      justifyContent="center"
      gap="4xl"
      padding="4xl">
      <BodyText
        render="h2"
        size="xl"
        color="primary"
        fontWeight="600"
        textAlign="center">
        What should the agent work on?
      </BodyText>
      <Composer
        label="New thread"
        placeholder="Describe a task"
        value={value}
        onValueChange={onValueChange}
        settings={settings}
        onSettingsChange={setPicked}
        agents={agents}
        sendLabel="Start thread"
        header={
          <View
            flexDirection="row"
            flexWrap="wrap"
            alignItems="center"
            gap="md"
            paddingHorizontal="xl"
            paddingTop="xl">
            {projects.length > 0 || onAddProject ? (
              <ModelSelector
                size="sm"
                value={project?.id}
                onValueChange={next =>
                  next === ADD_PROJECT ? onAddProject?.() : setProjectId(next)
                }>
                <ModelSelector.Trigger label="Project">
                  {project?.name ?? "None"}
                </ModelSelector.Trigger>
                <ModelSelector.Content>
                  <ModelSelector.Group heading="Projects">
                    {projects.map(item => (
                      <ModelSelector.Item
                        key={item.id}
                        value={item.id}
                        description={[deviceOf(item.deviceId)?.name, item.path]
                          .filter(Boolean)
                          .join(" · ")}>
                        {item.name}
                      </ModelSelector.Item>
                    ))}
                  </ModelSelector.Group>
                  {onAddProject ? (
                    <>
                      <ModelSelector.Separator />
                      <ModelSelector.Item value={ADD_PROJECT}>
                        Add project…
                      </ModelSelector.Item>
                    </>
                  ) : null}
                </ModelSelector.Content>
              </ModelSelector>
            ) : null}
            {project?.git ? (
              <ModelSelector
                size="sm"
                value={ownWorktree ? "worktree" : "folder"}
                onValueChange={next => setWorktree(next === "worktree")}>
                <ModelSelector.Trigger label="Work in">
                  {ownWorktree ? "New worktree" : "Project folder"}
                </ModelSelector.Trigger>
                <ModelSelector.Content>
                  <ModelSelector.Item
                    value="folder"
                    description="Changes the files you have open">
                    Project folder
                  </ModelSelector.Item>
                  <ModelSelector.Item
                    value="worktree"
                    description="Its own copy and branch, to run beside others">
                    New worktree
                  </ModelSelector.Item>
                </ModelSelector.Content>
              </ModelSelector>
            ) : null}
          </View>
        }
        onSend={message =>
          run(async () => {
            if (unreachable) {
              throw new Error(`${device.name} is not connected.`);
            }
            const id = await onCreateThread({
              projectId: project?.id,
              worktree: ownWorktree,
              settings,
              message
            });
            if (id) open(id);
          })
        }
      />
    </View>
  );
};

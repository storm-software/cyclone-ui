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
import { ModelSelector } from "@cyclone-ui/model-selector";
import { useEvent, View } from "@tamagui/core";
import { useEffect, useState } from "react";
import { Composer } from "./Composer";
import {
  describeDevice,
  DEVICE_STATUSES,
  THREAD_WIDTH,
  useAgentThreads
} from "./parts";
import type { AgentThreadSettings } from "./types";
import { getDevice, getDeviceProjects, restoreSettings } from "./utils";

// Not a project's id.
const ADD_PROJECT = "\0add";
// Not a branch's name.
const CURRENT_BRANCH = "\0current";

/** Starts a thread: where it works, how its agent runs, and what to do. */
export const NewThread = ({
  value,
  onValueChange
}: {
  value: string;
  onValueChange: (value: string) => void;
}) => {
  const { props, run, open, lastSettings, setLastSettings } = useAgentThreads();
  const {
    agents,
    projects = [],
    devices = [],
    onCreateThread,
    onAddProject,
    onListBranches
  } = props;
  const [projectId, setProjectId] = useState<string>();
  const [deviceId, setDeviceId] = useState<string>();
  const [worktree, setWorktree] = useState(false);
  const [picked, setPicked] = useState<AgentThreadSettings>();
  // Both belong to a project, so another project starts without them.
  const [branches, setBranches] = useState<{ of: string; names: string[] }>();
  const [picks, setPicks] = useState<{ of: string; branch: string }>();
  const settings = picked ?? restoreSettings(agents, lastSettings);
  // With several devices one is picked first, and then a project on it.
  const several = devices.length > 1;
  const device =
    devices.find(item => item.id === deviceId) ??
    getDevice(props, { projectId: projects[0]?.id }) ??
    (several ? devices[0] : undefined);
  const available = several ? getDeviceProjects(projects, device) : projects;
  const project = available.find(item => item.id === projectId) ?? available[0];
  const unreachable = device !== undefined && device.status !== "online";
  // A project that is a folder of repositories: the thread works in those
  // that stay picked, which is all of them at first.
  const repos = project?.repos ?? [];
  const [skipped, setSkipped] = useState<{ of: string; names: string[] }>();
  const members = repos.filter(
    name => skipped?.of !== project?.id || !skipped?.names.includes(name)
  );
  const ownWorktree = Boolean(worktree && (project?.git || repos.length > 0));
  const names = branches?.of === project?.id ? (branches?.names ?? []) : [];
  const base =
    ownWorktree &&
    picks &&
    picks.of === project?.id &&
    names.includes(picks.branch)
      ? picks.branch
      : undefined;
  // Each repository of several starts from its own current branch.
  const branchesOf =
    ownWorktree && project?.git && !unreachable && onListBranches
      ? project?.id
      : undefined;
  const listBranches = useEvent(async (isCurrent: () => boolean) => {
    if (!project) return;
    await run(async () => {
      const listed = (await onListBranches?.(project)) ?? [];
      if (isCurrent()) setBranches({ of: project.id, names: listed });
    });
  });
  useEffect(() => {
    if (branchesOf === undefined) return undefined;
    let current = true;
    void listBranches(() => current);

    return () => {
      current = false;
    };
  }, [branchesOf, listBranches]);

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
      maxWidth={THREAD_WIDTH}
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
        projectId={project?.id}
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
            {several && device ? (
              <ModelSelector
                size="sm"
                value={device.id}
                onValueChange={setDeviceId}>
                <ModelSelector.Trigger label="Device">
                  {describeDevice(device)}
                </ModelSelector.Trigger>
                <ModelSelector.Content>
                  <ModelSelector.Group heading="Devices">
                    {devices.map(item => (
                      <ModelSelector.Item
                        key={item.id}
                        value={item.id}
                        description={DEVICE_STATUSES[item.status].label}>
                        {item.name}
                      </ModelSelector.Item>
                    ))}
                  </ModelSelector.Group>
                </ModelSelector.Content>
              </ModelSelector>
            ) : null}
            {projects.length > 0 || onAddProject ? (
              <ModelSelector
                size="sm"
                value={project?.id}
                onValueChange={next =>
                  next === ADD_PROJECT
                    ? onAddProject?.(device)
                    : setProjectId(next)
                }>
                <ModelSelector.Trigger label="Project">
                  {project?.name ?? "None"}
                </ModelSelector.Trigger>
                <ModelSelector.Content>
                  <ModelSelector.Group heading="Projects">
                    {available.map(item => (
                      <ModelSelector.Item
                        key={item.id}
                        value={item.id}
                        description={item.path}>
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
            {project && repos.length > 0 ? (
              <View
                role="group"
                aria-label="Repos"
                flexDirection="row"
                flexWrap="wrap"
                alignItems="center"
                gap="xs">
                {repos.map(name => {
                  const picked = members.includes(name);

                  return (
                    <Button
                      key={name}
                      size="sm"
                      variant={picked ? "secondary" : "quaternary"}
                      flexGrow={0}
                      aria-pressed={picked}
                      // The last one stays: a thread works somewhere.
                      disabled={picked && members.length === 1}
                      onPress={() =>
                        setSkipped({
                          of: project.id,
                          names: picked
                            ? repos.filter(
                                other =>
                                  other === name || !members.includes(other)
                              )
                            : repos.filter(
                                other =>
                                  other !== name && !members.includes(other)
                              )
                        })
                      }>
                      <Button.Text>{name}</Button.Text>
                    </Button>
                  );
                })}
              </View>
            ) : null}
            {project?.git || repos.length > 0 ? (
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
            {ownWorktree && project && names.length > 0 ? (
              <ModelSelector
                size="sm"
                value={base ?? CURRENT_BRANCH}
                onValueChange={branch => setPicks({ of: project.id, branch })}>
                <ModelSelector.Trigger label="From">
                  {base ?? "Current branch"}
                </ModelSelector.Trigger>
                <ModelSelector.Content>
                  <ModelSelector.Group heading="Base branch">
                    <ModelSelector.Item value={CURRENT_BRANCH}>
                      Current branch
                    </ModelSelector.Item>
                    {names.map(name => (
                      <ModelSelector.Item key={name} value={name}>
                        {name}
                      </ModelSelector.Item>
                    ))}
                  </ModelSelector.Group>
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
              deviceId: device?.id,
              worktree: ownWorktree,
              base,
              members: repos.length > 0 ? members : undefined,
              settings,
              message
            });
            setLastSettings(settings);
            if (id) open(id);
          })
        }
      />
    </View>
  );
};

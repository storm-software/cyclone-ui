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

import { getMcpClient } from "@razorwind/shell-shock/runtime";
import type { CommandMetadata } from "@shell-shock/core";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { success, writeLine } from "shell-shock:console";
import { COMPONENT_PROTECTION_RULE } from "../../utilities/agent-guidance";
import {
  applyInstallPlan,
  createInstallPlan
} from "../../utilities/components";
import {
  CONFIG_FILE,
  createConfig,
  pathExists,
  resolveInside,
  writeConfig
} from "../../utilities/config";
import { setupMcpClient } from "../../utilities/mcp";
import { registryClient } from "../../utilities/registry";
import { setupTailwind, setupTailwindUtils } from "../../utilities/tailwind";

export const metadata = {
  title: "Initialize",
  description: `Initialize Cyclone UI in a project. ${COMPONENT_PROTECTION_RULE}`,
  alias: "create",
  icon: "🌀"
} satisfies CommandMetadata;

export interface InitOptions {
  /** The working directory. */
  cwd?: string;
  /** Component output path, relative to the working directory. */
  path?: string;
  /** Registry URL. */
  registry?: string;
  /** Enable React Server Component support in components.json. */
  rsc?: boolean;
  /** Component styling: Tamagui style props, or `@tamagui/tailwind` class names where a component provides them. */
  style?: "tamagui" | "tailwind";
  /** The app stylesheet that imports `tailwindcss`, relative to the working directory. With the `tailwind` style, the Cyclone UI Tailwind theme is imported there. Common locations are tried when omitted. */
  css?: string;
  /** Also set up the Cyclone UI MCP server and agent skills for this client: `claude`, `cursor`, `vscode`, `codex`, or `opencode`. Same as running `mcp init --client <client>` and `skills` for the matching agent. */
  client?: "claude" | "cursor" | "vscode" | "codex" | "opencode";
  /** Overwrite an existing Cyclone configuration. */
  force?: boolean;
  /** Mute non-essential output. */
  silent?: boolean;
}

async function handler(
  options: InitOptions,
  /** Components to install after initialization. */
  components: string[] = []
) {
  if (options.client) {
    getMcpClient(options.client); // Reject an unknown client before writing anything.
  }

  const root = resolve(options.cwd ?? process.cwd());
  const configPath = resolve(root, CONFIG_FILE);
  if ((await pathExists(configPath)) && !options.force) {
    throw new Error(
      `${CONFIG_FILE} already exists. Re-run with --force to replace it.`
    );
  }

  const config = createConfig({
    registry: options.registry,
    path: options.path,
    rsc: options.rsc,
    style: options.style
  });
  await mkdir(resolveInside(root, config.path), { recursive: true });

  if (components.length > 0) {
    const plan = await createInstallPlan(
      registryClient(config.registry),
      config,
      components,
      { root, overwrite: options.force }
    );
    await applyInstallPlan(config, plan, { root, overwrite: options.force });
  } else {
    await writeConfig(root, config);
  }

  // Tailwind classes need Tamagui's CSS layered below Tailwind utilities and
  // the Cyclone theme names available to Tailwind.
  const tailwind =
    config.style === "tailwind"
      ? await setupTailwind(root, options.css)
      : undefined;
  // Tailwind projects get the `cn` class-name helper.
  const utils = await setupTailwindUtils(root, config.style);

  if (!options.silent) {
    success(`Initialized Cyclone UI in ${root}.`);
    for (const file of tailwind?.updated ?? []) {
      writeLine(`Set up Tailwind CSS in ${file}.`);
    }
    for (const file of utils) {
      writeLine(`Added the cn class-name helper in ${file}.`);
    }
    for (const step of tailwind?.todo ?? []) {
      writeLine(`To do: ${step}`);
    }
  }

  if (options.client) {
    setupMcpClient(root, options.client);
  }
}

export default handler;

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

import type { CommandMetadata } from "@shell-shock/core";
import { resolve } from "node:path";
import { write, writeLine } from "shell-shock:console";
import { COMPONENT_PROTECTION_RULE } from "../../utilities/agent-guidance";
import {
  applyInstallPlan,
  createInstallPlan,
  formatDiff,
  formatPlan
} from "../../utilities/components";
import { requireConfig } from "../../utilities/config";
import { registryClient } from "../../utilities/registry";
import { setupTailwindUtils } from "../../utilities/tailwind";

export const metadata = {
  title: "Add",
  description: `Adds a new component to the project. ${COMPONENT_PROTECTION_RULE}`,
  icon: "+"
} satisfies CommandMetadata;

export interface AddOptions {
  /** The working directory. */
  cwd?: string;
  /** Overwrite existing files. */
  overwrite?: boolean;
  /** Add every available component. */
  all?: boolean;
  /** Override the configured component output path. */
  path?: string;
  /** Preview changes without writing files. */
  dryRun?: boolean;
  /** Show the changes as a diff without writing files. */
  diff?: boolean;
  /** Show resolved file contents without writing files. */
  view?: boolean;
  /** Mute non-essential output. */
  silent?: boolean;
  /** Override the configured registry URL. */
  registry?: string;
  /** Override React Server Component support for this installation. */
  rsc?: boolean;
}

async function handler(
  options: AddOptions,
  /** Component names to add; `email` adds every React Email component. */
  components: string[] = []
) {
  const root = resolve(options.cwd ?? process.cwd());
  const config = await requireConfig(root);
  const client = registryClient(options.registry ?? config.registry);
  const requested = options.all
    ? (await client.components.list.query()).map(component => component.name)
    : components;

  if (requested.length === 0) {
    throw new Error("Provide at least one component or use --all.");
  }

  const dryRun = (options.dryRun ?? options.diff) ?? options.view;
  const plan = await createInstallPlan(client, config, requested, {
    root,
    path: options.path,
    overwrite: options.overwrite,
    rsc: options.rsc,
    dryRun
  });

  if (options.diff) {
    write(formatDiff(plan, root));
  } else if (options.view) {
    write(
      plan.files.map(file => `// ${file.path}\n${file.content}`).join("\n\n")
    );
  } else if (!options.silent) {
    write(formatPlan(plan, root));
  }

  await applyInstallPlan(config, plan, {
    root,
    path: options.path,
    overwrite: options.overwrite,
    dryRun
  });

  // Tailwind projects get the `cn` class-name helper.
  if (!dryRun) {
    const utils = await setupTailwindUtils(root, config.style);
    if (!options.silent) {
      for (const file of utils) {
        writeLine(`Added the cn class-name helper in ${file}.`);
      }
    }
  }
}

export default handler;

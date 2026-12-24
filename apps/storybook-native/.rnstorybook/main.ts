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

import type { StorybookConfig } from "@storybook/react-native";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const components = join(import.meta.dirname, "../../../components");

const main: StorybookConfig = {
  // The same CSF files the web Storybook (apps/storybook) loads. One entry per
  // component's `src`: Metro lists an entry's files by following symlinks, so
  // starting at `components` walks every `node_modules` link and never ends.
  stories: readdirSync(components)
    .filter(name => existsSync(join(components, name, "src")))
    .map(name => ({
      directory: `../../../components/${name}/src`,
      files: "**/*.stories.tsx"
    })),
  addons: []
};

export default main;

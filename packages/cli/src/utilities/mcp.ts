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
import { spawnSync } from "node:child_process";

/** Run this CLI's `mcp init` (from `@razorwind/shell-shock`) and `skills` commands for `client` in `root`. */
export function setupMcpClient(root: string, client: string) {
  const { agent } = getMcpClient(client);
  for (const args of [["mcp", "init", "--client", client], ["skills", agent]]) {
    const result = spawnSync(process.execPath, [process.argv[1]!, ...args], {
      cwd: root,
      stdio: "inherit"
    });
    if (result.status !== 0) {
      throw new Error(
        `\`cyclone-ui ${args.join(" ")}\` failed (exit code ${result.status}).`
      );
    }
  }
}

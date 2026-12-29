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

import {
  extractSpec,
  loadCodegenDocuments
} from "@razorwind/shell-shock/plugin";
import type { CodegenDocuments } from "@razorwind/shell-shock/runtime";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../..", import.meta.url));
const configFile = fileURLToPath(
  new URL("../razorwind.codegen.ts", import.meta.url)
);

const THEMES = [
  "cyclone-dark",
  "cyclone-dark-dimmed",
  "cyclone-dark-high-contrast",
  "cyclone-light",
  "cyclone-light-dimmed",
  "cyclone-light-high-contrast"
];

describe("codegen documents", () => {
  let documents: Record<string, CodegenDocuments>;

  const read = (plugin: string, path: string) => {
    const content = documents[plugin]?.[`__RAZORWIND_OUTPUT__/${path}`];
    if (content === undefined) {
      throw new Error(`${plugin} did not generate ${path}`);
    }

    return content;
  };

  beforeAll(async () => {
    documents = await loadCodegenDocuments(
      { configFile },
      root,
      await extractSpec(root, configFile)
    );
  }, 60_000);

  it("generates every theme for each plugin", () => {
    expect(Object.keys(documents).sort()).toEqual([
      "chrome",
      "cursor",
      "ghostty",
      "mermaid",
      "notepad-plus-plus",
      "sandpack",
      "scalar",
      "shiki",
      "storybook",
      "thunderbird",
      "vivaldi",
      "vsce",
      "zed",
      "zsh"
    ]);

    for (const [plugin, files] of Object.entries(documents)) {
      if (plugin === "storybook") {
        continue;
      }

      const names = Object.keys(files).flatMap(path => path.split(/[/.]/));
      expect(names, plugin).toEqual(expect.arrayContaining(THEMES));
    }
  });

  it.each(["cursor", "vsce"])(
    "packages the %s themes as one publishable extension",
    plugin => {
      const manifest = JSON.parse(read(plugin, "package.json"));

      expect(manifest.icon).toBeUndefined();
      expect(manifest.contributes.themes).toHaveLength(THEMES.length);
      for (const { path } of manifest.contributes.themes) {
        const theme = JSON.parse(read(plugin, path.replace("./", "")));
        expect(theme.colors["editor.background"]).toMatch(/^#/);
        expect(
          theme.tokenColors.flatMap((rule: { scope: string[] }) => rule.scope)
            .length
        ).toBeGreaterThan(200);
      }
    }
  );

  it("fills the Ghostty palette and Storybook theme record", () => {
    expect(
      read("ghostty", "cyclone-light").match(/^palette = /gm)
    ).toHaveLength(16);
    expect(read("storybook", "theme.ts").match(/create\(\{/g)).toHaveLength(
      THEMES.length
    );
  });
});

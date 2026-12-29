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

import { paletteToTheme, selectThemeTokens } from "@razorwind/shell-shock";
import razorwind from "@razorwind/shell-shock/plugin";
import type { UserConfig } from "@shell-shock/core";
import { defineConfig } from "@shell-shock/core/config";
import preset from "@shell-shock/preset-cli";
import { fileURLToPath } from "node:url";
import { componentProtectionGuideline } from "./src/utilities/agent-guidance";
import { tokenColors } from "./src/utilities/token-colors";

const CYCLONE_TEAL = "#46ecd5";

const config: UserConfig = defineConfig({
  skipCache: true,
  name: "cyclone-ui",
  input: "src/commands",
  output: {
    storage: "fs"
  },
  docs: "https://docs.cyclone-ui.com/reference/cli/{command}",
  plugins: [
    preset({
      // ponytail: preset-cli 0.9.46 ignores `banner.text` (falls back to the app name), so use the string form
      banner: "Cyclone UI",
      skills: {
        path: "skills"
      }
    }),
    razorwind({
      root: "../..",
      // Adds the `codegen` plugins to the root `razorwind.config.ts`. An absolute path, because Razorwind silently falls back to the root config when it can't find a relative one
      configFile: fileURLToPath(
        new URL("razorwind.codegen.ts", import.meta.url)
      ),
      guidelines: [componentProtectionGuideline],
      // The default heuristic picks unrelated tokens (for example, a color token for sub-headings), so map the semantic roles directly
      mapTheme: spec => {
        const color = tokenColors(
          selectThemeTokens(spec.tokens, "dark").tokens
        );

        const theme = paletteToTheme({
          name: "dark",
          primary: CYCLONE_TEAL,
          secondary: color("emphasis"),
          tertiary: color("ink"),
          text: color("ink"),
          muted: color("subtle"),
          link: color("base.link"),
          success: color("success.primary"),
          info: color("info.primary"),
          help: color("discovery.primary"),
          warning: color("warning.primary"),
          danger: color("danger.primary")
        });

        // Palettes only set `$default`, so Shell Shock's built-in tag colors would otherwise leak through
        const { colors } = theme as {
          colors: { text: { banner: object }; border: object };
        };

        return {
          ...theme,
          colors: {
            ...colors,
            border: {
              ...colors.border,
              banner: CYCLONE_TEAL
            },
            text: {
              ...colors.text,
              // Match the banner icon (rendered with the header color), header and footer to the outline
              banner: {
                title: CYCLONE_TEAL,
                command: color("base.primary"),
                description: color("subtle"),
                icon: CYCLONE_TEAL,
                header: CYCLONE_TEAL,
                footer: CYCLONE_TEAL
              },
              tags: {
                $default: color("brand.primary"),
                utility: color("subtle"),
                deprecated: color("danger.primary"),
                experimental: color("discovery.primary"),
                designSystem: CYCLONE_TEAL,
                ai: color("discovery.primary"),
                mcp: color("discovery.primary"),
                tokens: "#FF6693",
                plugins: "#80C93C",
                components: "#5B69FF",
                fonts: "#00CED1",
                icons: "#4682B4"
              }
            }
          }
        };
      },
      theme: {
        icons: {
          banner: "⬤"
        },
        labels: {
          banner: {
            header: "Cyclone CLI",
            footer: "https://cyclone-ui.com"
          }
        },
        spinner: "dotsCircle"
      }
    })
    // ponytail: preset/razorwind Plugin types recurse across two @powerlines/core copies (TS2589). Drop the cast when they resolve to one Plugin.
  ] as UserConfig["plugins"]
});

export default config;

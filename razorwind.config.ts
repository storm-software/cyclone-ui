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

import colorVariants from "@razorwind/color-variants";
import { defineConfig } from "@razorwind/core";
import type { Schema } from "@razorwind/core/schema";
import css from "@razorwind/css/generate";
import designMD from "@razorwind/design-md/generate";
import docgen from "@razorwind/docgen/generate";
import eslint from "@razorwind/eslint";
import llms from "@razorwind/llms/generate";
import maplibre from "@razorwind/maplibre";
import shadcn from "@razorwind/shadcn/generate";
import type { ShikiTheme } from "@razorwind/shiki/generate";
import shiki from "@razorwind/shiki/generate";
import storybook from "@razorwind/storybook/generate";
import styleDictionary from "@razorwind/style-dictionary";
import stylelint from "@razorwind/stylelint";
import tailwindcss from "@razorwind/tailwindcss/generate";
import { tokenColors } from "./maps/styles/src/create-flavor";
import { createStyle } from "./maps/styles/src/create-style";
import { COMPONENT_PROTECTION_INSTRUCTIONS } from "./packages/cli/src/utilities/agent-guidance";
import baseDark from "./packages/shiki/base-theme/dark.json" with { type: "json" };
import baseLight from "./packages/shiki/base-theme/light.json" with { type: "json" };
import generate from "./packages/theme-builder/src/generate";
import preprocessor from "./packages/theme-builder/src/preprocessor";

/** The panel the `Prefer` and `Avoid` examples of `docs/guidelines` are shown in. */
const guidelinePreview = {
  component: "Guideline.Preview",
  import: 'import { Guideline } from "@cyclone-ui/guideline";'
};

export default defineConfig({
  name: "cyclone-ui",
  title: "Cyclone UI",
  description:
    "A modern and minimal style applied to an intuitive, well-structured design system. Cyclone UI was built with a deep focus on color theory, cross-platform design, and user experience.",
  homepage: "https://cyclone-ui.com",
  logo: "https://public.storm-cdn.com/cyclone-ui/assets/dark-logo.svg",
  verbose: true,
  splitThemes: true,
  fontsPath: [
    "fonts/storm-sans/dist/otf",
    "fonts/storm-sans/dist/ttf",
    "fonts/storm-serif/dist/otf",
    "fonts/storm-serif/dist/ttf"
  ],
  fontAssetsUrl: "https://public.storm-cdn.com/fonts",
  tokensPath: "packages/tokens/src/tokens/**/*.json",
  componentsPath: ["components"],
  guidelinesPath: ["docs/guidelines"],
  plugins: [
    preprocessor(),
    colorVariants(),
    shadcn({
      configFile: "registry.json",
      localDependencyScopes: ["@cyclone-ui"]
    }),
    generate({
      importConfig: "./default-config",
      outputPath: "packages/tokens/src/tamagui/config.ts"
    }),
    designMD(),
    eslint({
      eslintPath: "packages/eslint-plugin/src/index.ts",
      prefix: "cyclone-ui",
      cssVarPrefix: "storm",
      tamagui: true,
      runtimeImport: "./runtime"
    }),
    stylelint({
      stylelintPath: "packages/stylelint-plugin/src/index.ts",
      prefix: "cyclone-ui",
      cssVarPrefix: "storm",
      runtimeImport: "./runtime"
    }),
    shiki({
      outputPath: "packages/shiki/src",
      fileName: "theme.json",
      mapTheme: (spec: Schema) => {
        const tokenGroup = (token: unknown): Record<string, unknown> =>
          typeof token === "object" && token !== null
            ? (token as Record<string, unknown>)
            : {};

        const tokenColor = (
          path: string,
          resolvedPaths = new Set<string>()
        ): string => {
          if (resolvedPaths.has(path)) {
            throw new Error(`Circular Shiki color token reference: ${path}`);
          }

          let token: unknown = spec.tokens;
          for (const pathPart of path.split(".")) {
            token = tokenGroup(token)[pathPart];
          }

          const value = tokenGroup(token).$value;
          const reference =
            typeof value === "string"
              ? /^\{([^{}]+)\}$/u.exec(value)?.[1]
              : undefined;
          if (reference) {
            return tokenColor(reference, new Set([...resolvedPaths, path]));
          }

          if (typeof value !== "string" || !/^#[\da-f]{6}/iu.test(value)) {
            throw new Error(
              `Shiki color token "${path}" (${String(spec.theme)}) is not a hex color`
            );
          }

          return value.slice(0, 7);
        };

        const variant = String(spec.theme ?? "dark");
        const words = variant.replace(/([a-z\d])([A-Z])/gu, "$1 $2").split(" ");
        const type = variant.startsWith("light") ? "light" : "dark";

        // Cyclone color token -> the base theme (dark and light) colors it replaces; alpha suffixes are kept
        const palette: Record<string, string[]> = {
          "color.surface": ["#1b1e28", "#f9f9fb"],
          "color.elevated": ["#202430", "#eef0f5"],
          "color.floating": ["#2d2d30", "#e6e8ee"],
          "color.hairline": ["#303340", "#525252", "#d9dbe5", "#b8b8b8"],
          "color.subtle": [
            "#7c7c7c",
            "#a0a0a0",
            "#8193a6",
            "#8a8fa8",
            "#9a9a9a",
            "#8c8c8c"
          ],
          "color.ink": ["#a6accd"],
          "color.emphasis": [
            "#e3e4e2",
            "#e4f0fb",
            "#ffffff",
            "#2b2d34",
            "#1c2033",
            "#0b0c10"
          ],
          [type === "light" ? "#0ea5e9" : "#7dd3fc"]: [
            "#add7ff",
            "#264f78",
            "#717cb4",
            "#2f6fb3",
            "#9cc3ec",
            "#89ddff",
            "#0d8fbf"
          ],
          [type === "light" ? "#5b21b6" : "#a78bfa"]: ["#91b4d5", "#557aa0"],
          "color.brand.primary": [
            "#5fb3a1",
            "#42675a",
            "#2c7f6e",
            "#6b9a89",
            "#5de4c7",
            "#1a9e83",
            "#7abd7a",
            "#3f8f3f"
          ],
          "color.danger.primary": ["#d0679d", "#b8407c"],
          [type === "light" ? "#ec4899" : "#f472b6"]: ["#f087bd", "#c9488d"],
          "color.warning.primary": ["#fffac2", "#ffff00", "#a68a00", "#e0c000"]
        };

        const tokenPaths = Object.fromEntries(
          Object.entries(palette).flatMap(([path, colors]) =>
            colors.map(color => [color, path])
          )
        );

        const theme = JSON.parse(
          JSON.stringify(type === "light" ? baseLight : baseDark).replace(
            /#([\da-f]{6})([\da-f]{2})?\b/giu,
            (match, rgb: string, alpha = "") => {
              const path = tokenPaths[`#${rgb.toLowerCase()}`];
              const color = path?.startsWith("#")
                ? path
                : path && tokenColor(path);

              return color ? `${color}${alpha}` : match;
            }
          )
        ) as Required<Pick<ShikiTheme, "colors">> & ShikiTheme;

        return {
          ...theme,
          name: `cyclone-${words.join("-").toLowerCase()}`,
          displayName: `Cyclone ${words
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ")}`,
          type,
          bg: theme.colors["editor.background"],
          fg: theme.colors["editor.foreground"]
        };
      }
    }),
    docgen({
      outputPath: "docs/themes",
      guidelinePreview,
      cssVarPrefix: "storm"
    }),
    llms({
      outputPath: "docs/llms",
      details: COMPONENT_PROTECTION_INSTRUCTIONS
    }),
    maplibre({
      outputPath: "maps/styles/__generated__",
      mapTheme: (tokens: any) => {
        const style = (
          theme: "dark" | "light",
          color: ReturnType<typeof tokenColors>
        ) => ({
          ...createStyle({
            theme,
            archiveUrl:
              "pmtiles://https://public.storm-cdn.com/basemaps/tiles/data/monaco.pmtiles",
            color
          }),
          name: "Cyclone"
        });

        // Unsplit token sets keep primitives in `base`
        if (tokens.base) {
          return (["light", "dark"] as const).map(theme =>
            style(theme, tokenColors(tokens.base))
          );
        }

        // Split themes each get one token set; a dark canvas picks the dark flavor
        const color = tokenColors(tokens);
        const canvas = color(
          String(tokens.color.canvas.$value)
            .replace(/^\{color\.|\}$/g, "")
            .replaceAll(".", "-")
        );

        return style(
          Number.parseInt(canvas.slice(1, 3), 16) < 128 ? "dark" : "light",
          color
        );
      }
    }),
    css({
      outputPath: "packages/tokens/src/css/tokens.css",
      prefix: "storm"
    }),
    // Theme-only `@theme` blocks, so React Email's `<Tailwind theme>` can load them
    tailwindcss({
      cssPath: "packages/tokens/src/tailwindcss/tokens.css",
      includeImport: false
    }),
    styleDictionary({
      platforms: {
        ts: {
          transformGroup: "js",
          buildPath: "packages/tokens/src/js",
          files: [
            {
              format: "javascript/module",
              destination: "tokens.js"
            },
            {
              format: "typescript/module-declarations",
              destination: "tokens.d.ts"
            }
          ]
        }
      }
    }),
    storybook({
      outputPath: "apps/storybook/src",
      guidelinePreview,
      mapTheme: (tokens: any) => {
        const tokenValue = (token: unknown) => {
          if (
            typeof token === "object" &&
            token !== null &&
            "$value" in token
          ) {
            return token.$value;
          }

          return undefined;
        };

        const mapTheme = (theme: "dark" | "light", brandImage: string) => {
          const color = tokens?.[theme]?.color ?? {};

          return {
            base: theme,
            colorPrimary: tokenValue(color.emphasis),
            colorSecondary: tokenValue(color.subtle),

            textColor: tokenValue(color.emphasis),
            textInverseColor: tokenValue(color.canvas),

            appBg: tokenValue(color.canvas),
            appContentBg: tokenValue(color.canvas),
            appPreviewBg: tokenValue(color.canvas),
            appBorderColor: tokenValue(color.hairline),
            appBorderRadius: tokenValue(tokens?.[theme]?.radius?.md),

            barTextColor: tokenValue(color.ink),
            barSelectedColor: tokenValue(color.emphasis),
            barBg: tokenValue(color.floating),
            barHoverColor: tokenValue(color.subtle),

            buttonBg: tokenValue(color.elevated),
            buttonBorder: tokenValue(color.hairline),

            inputBg: tokenValue(color.elevated),
            inputBorder: tokenValue(color.hairline),
            inputTextColor: tokenValue(color.ink),
            inputBorderRadius: tokenValue(tokens?.[theme]?.radius?.md),

            booleanBg: tokenValue(color.elevated),
            booleanSelectedBg: tokenValue(color.subtle),

            brandImage
          } as Record<string, unknown>;
        };

        return {
          dark: mapTheme(
            "dark",
            "https://public.storm-cdn.com/cyclone-ui/assets/logo-dark.webp"
          ),
          light: mapTheme(
            "light",
            "https://public.storm-cdn.com/cyclone-ui/assets/logo-light.webp"
          )
        };
      }
    })
  ]
});

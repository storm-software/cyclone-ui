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
import shiki from "@razorwind/shiki/generate";
import storybook from "@razorwind/storybook/generate";
import styleDictionary from "@razorwind/style-dictionary";
import stylelint from "@razorwind/stylelint";
import tailwindcss from "@razorwind/tailwindcss/generate";
import { tokenColors } from "./maps/styles/src/create-flavor";
import { createStyle } from "./maps/styles/src/create-style";
import { COMPONENT_PROTECTION_INSTRUCTIONS } from "./packages/cli/src/utilities/agent-guidance";
import { tokenColors as semanticColors } from "./packages/cli/src/utilities/token-colors";
import generate from "./packages/theme-builder/src/generate";
import preprocessor from "./packages/theme-builder/src/preprocessor";
import { createShikiTheme } from "./packages/theme-builder/src/shiki";

/** The panel the `Prefer` and `Avoid` examples of `docs/guidelines` are shown in. */
const guidelinePreview = {
  component: "Guideline.Preview",
  import: 'import { Guideline } from "@cyclone-ui/guideline";'
};

/**
 * Whether to save theme previews and show them in each `INSTALL.md`. CI builds
 * have no browser and don't commit the output. Locally, run
 * `pnpm playwright:install` once.
 */
const screenshots = !process.env.CI;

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
      screenshots,
      mapTheme: (spec: Schema) =>
        createShikiTheme(
          String(spec.theme ?? "dark"),
          semanticColors(spec.tokens as Record<string, any>)
        )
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
      includeImport: false,
      screenshots: screenshots && { color: "brand-primary" }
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
      screenshots,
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

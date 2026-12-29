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

import chrome from "@razorwind/chrome";
import { defineConfig } from "@razorwind/core";
import type { Plugin } from "@razorwind/core/plugin";
import {
  isSharedThemeId,
  resolveTokenSets,
  slugifyThemeName,
  titleCase
} from "@razorwind/core/utils";
import cursor from "@razorwind/cursor";
import type { GhosttyTheme } from "@razorwind/ghostty";
import ghostty from "@razorwind/ghostty";
import mermaid from "@razorwind/mermaid";
import notepadPlusPlus from "@razorwind/notepad-plus-plus";
import type { PresetTheme } from "@razorwind/preset";
import preset, { presetPlugin } from "@razorwind/preset";
import type { SandpackTheme } from "@razorwind/sandpack";
import sandpack from "@razorwind/sandpack";
import scalar from "@razorwind/scalar";
import type { ShikiTheme } from "@razorwind/shiki";
import shiki from "@razorwind/shiki";
import storybook from "@razorwind/storybook";
import thunderbird from "@razorwind/thunderbird";
import vivaldi from "@razorwind/vivaldi";
import vsce from "@razorwind/vsce";
import type { ZedTheme } from "@razorwind/zed";
import zed from "@razorwind/zed";
import zsh from "@razorwind/zsh";
import { readFileSync } from "node:fs";
import { tokenColors } from "./src/utilities/token-colors";

/** Map one Cyclone theme's tokens, keyed by theme id, to the roles every plugin shares. */
function mapTheme(themes: Record<string, any>): PresetTheme {
  const [id, tokens] = Object.entries(themes)[0]!;
  const color = tokenColors(tokens);

  return {
    name: `cyclone-${slugifyThemeName(id)}`,
    displayName: `Cyclone ${titleCase(id)}`,
    appearance: id.startsWith("light") ? "light" : "dark",
    primary: { foreground: color("emphasis"), background: color("canvas") },
    secondary: {
      foreground: color("brand.primary"),
      background: color("elevated")
    },
    success: {
      foreground: color("success.primary"),
      background: color("success.secondary")
    },
    error: {
      foreground: color("danger.primary"),
      background: color("danger.secondary")
    },
    warning: {
      foreground: color("warning.primary"),
      background: color("warning.secondary")
    },
    muted: color("subtle"),
    border: color("hairline"),
    selection: { foreground: color("emphasis"), background: color("floating") },
    cursor: color("brand.primary"),
    fontBase: tokens.typography.body.$value.fontFamily,
    fontCode: tokens.typography.code.$value.fontFamily
  };
}

/** The generated `@cyclone-ui/shiki` theme, which is a complete VS Code theme. */
function shikiTheme(id: string) {
  return JSON.parse(
    readFileSync(
      new URL(
        `../shiki/src/${slugifyThemeName(id)}/theme.json`,
        import.meta.url
      ),
      "utf8"
    )
  ) as Required<ShikiTheme>;
}

/** Look up the color the Cyclone Shiki theme gives a TextMate scope. */
function syntaxColors({ name, settings }: ShikiTheme) {
  return (scope: string): string => {
    const color = settings?.findLast(rule =>
      [rule.scope ?? []]
        .flat()
        .flatMap(scopes => scopes.split(","))
        .some(value => value.trim() === scope)
    )?.settings.foreground;
    if (!color) {
      throw new Error(`Missing "${scope}" color in the ${name} Shiki theme`);
    }

    return color;
  };
}

function mapShiki(theme: ShikiTheme, id: string): ShikiTheme {
  return { ...theme, ...shikiTheme(id) };
}

/** Map a theme for VS Code or Cursor, which read `tokenColors` instead of `settings`. */
function mapEditor<TTheme extends object>(theme: TTheme, id: string): TTheme {
  const { colors, settings: tokenColors } = shikiTheme(id);

  return { ...theme, colors, tokenColors };
}

const ANSI_COLORS = [
  "Black",
  "Red",
  "Green",
  "Yellow",
  "Blue",
  "Magenta",
  "Cyan",
  "White"
];

function mapGhostty(theme: GhosttyTheme, id: string): GhosttyTheme {
  const { bg, fg, colors } = shikiTheme(id);

  return {
    ...theme,
    background: bg,
    foreground: fg,
    cursorText: bg,
    palette: ["ansi", "ansiBright"].flatMap(prefix =>
      ANSI_COLORS.map(name => colors[`terminal.${prefix}${name}`]!)
    )
  };
}

function mapSandpack(theme: SandpackTheme, id: string): SandpackTheme {
  const syntax = syntaxColors(shikiTheme(id));

  return {
    ...theme,
    colors: { ...theme.colors, accent: theme.colors?.hover },
    syntax: {
      plain: syntax("variable.other"),
      comment: { color: syntax("comment"), fontStyle: "italic" },
      keyword: syntax("storage.type"),
      definition: syntax("entity.name.function"),
      punctuation: syntax("punctuation"),
      property: syntax("entity.other.attribute-name"),
      tag: syntax("entity.name.tag"),
      static: syntax("constant.numeric"),
      string: syntax("string.unquoted")
    }
  };
}

function mapZed(theme: ZedTheme, id: string): ZedTheme {
  const shiki = shikiTheme(id);
  const { bg, fg, colors } = shiki;
  const syntax = syntaxColors(shiki);

  return {
    ...theme,
    themes: theme.themes.map(variant => ({
      ...variant,
      style: {
        ...variant.style,
        background: bg,
        "surface.background": bg,
        "elevated_surface.background": colors["editorHoverWidget.background"],
        "title_bar.background": bg,
        "status_bar.background": bg,
        "toolbar.background": bg,
        "tab_bar.background": bg,
        "tab.active_background": colors["tab.activeBackground"],
        "tab.inactive_background": colors["tab.inactiveBackground"],
        "panel.background": bg,
        text: fg,
        "text.muted": colors.descriptionForeground,
        "text.accent": colors["textLink.foreground"],
        icon: colors["icon.foreground"],
        border: colors["panel.border"],
        "element.hover": colors["list.hoverBackground"],
        "element.selected": colors["list.activeSelectionBackground"],
        "ghost_element.hover": colors["list.hoverBackground"],
        "ghost_element.selected": colors["list.activeSelectionBackground"],
        error: colors["editorError.foreground"],
        warning: colors["editorWarning.foreground"],
        info: colors["editorInfo.foreground"],
        created: colors["gitDecoration.addedResourceForeground"],
        modified: colors["gitDecoration.modifiedResourceForeground"],
        deleted: colors["gitDecoration.deletedResourceForeground"],
        "editor.background": bg,
        "editor.foreground": fg,
        "editor.gutter.background": bg,
        "editor.line_number": colors["editorLineNumber.foreground"],
        "editor.active_line_number":
          colors["editorLineNumber.activeForeground"],
        "editor.active_line.background":
          colors["editor.lineHighlightBackground"],
        "terminal.background": bg,
        "terminal.foreground": colors["terminal.foreground"],
        ...Object.fromEntries(
          ANSI_COLORS.flatMap(name => [
            [
              `terminal.ansi.${name.toLowerCase()}`,
              colors[`terminal.ansi${name}`]
            ],
            [
              `terminal.ansi.bright_${name.toLowerCase()}`,
              colors[`terminal.ansiBright${name}`]
            ]
          ])
        ),
        players: [
          {
            cursor: colors["editorCursor.foreground"],
            background: colors["editorCursor.foreground"],
            selection: colors["editor.selectionBackground"]
          }
        ],
        syntax: {
          comment: { color: syntax("comment"), font_style: "italic" },
          ...Object.fromEntries(
            Object.entries({
              attribute: "entity.other.attribute-name",
              constant: "support.constant",
              constructor: "variable.function.constructor",
              function: "entity.name.function",
              keyword: "storage.type",
              number: "constant.numeric",
              operator: "keyword.operator",
              property: "variable.other.property",
              punctuation: "punctuation",
              string: "string.unquoted",
              "string.escape": "constant.character.escape",
              "string.regex": "string.regexp",
              tag: "entity.name.tag",
              title: "markup.heading",
              type: "support.class",
              variable: "variable.other"
            }).map(([name, scope]) => [name, { color: syntax(scope) }])
          )
        }
      }
    }))
  };
}

/**
 * Generate all Cyclone themes in one pass, so extensions list every theme in a
 * single `package.json`. Razorwind's default pass per theme would write a
 * `package-<theme>.json` for each. `refine` adjusts the theme the preset maps
 * for the plugin.
 */
function allThemes<TTheme>(
  factory: (options: any) => Plugin,
  refine: (theme: TTheme, id: string) => TTheme = theme => theme
): (options?: any) => Plugin {
  return ({
    mapTheme: mapPresetTheme,
    ...options
  }: {
    mapTheme: (tokens: Record<string, any>) => TTheme;
  }): Plugin => ({
    ...factory({
      ...options,
      // Some plugins pass the whole spec, the others only its tokens
      mapTheme: (input: any) =>
        Object.fromEntries(
          resolveTokenSets(input.tokens ?? input)
            .filter(({ id }) => !isSharedThemeId(id))
            .map(({ id, tokens }) => [
              id,
              refine(mapPresetTheme({ [id]: tokens }), id)
            ])
        )
    }),
    themeGeneration: "combined"
  });
}

const extension = {
  name: "cyclone-ui-theme",
  displayName: "Cyclone UI",
  publisher: "storm-software",
  // `vsce` rejects remote and SVG icons, so drop the default (the design system's logo URL)
  packageJson: { icon: undefined }
};

/**
 * The plugins behind the CLI's `codegen` sub-commands. Razorwind merges the
 * root `razorwind.config.ts` underneath this file, so the token and component
 * sources come from there.
 *
 * Not named `razorwind.config.ts`, because `@razorwind/nx` would then add a
 * `build-tokens` target to this project.
 */
export default defineConfig({
  plugins: [
    preset({
      mapTheme,
      plugins: [
        allThemes(chrome),
        presetPlugin(allThemes(cursor, mapEditor), extension),
        allThemes(ghostty, mapGhostty),
        allThemes(mermaid),
        allThemes(notepadPlusPlus),
        allThemes(sandpack, mapSandpack),
        allThemes(scalar),
        allThemes(shiki, mapShiki),
        presetPlugin(allThemes(storybook), {
          cssVarPrefix: "storm",
          skipGuidelines: true
        }),
        allThemes(thunderbird),
        allThemes(vivaldi),
        presetPlugin(allThemes(vsce, mapEditor), extension),
        presetPlugin(allThemes(zed, mapZed), {
          id: "cyclone-ui",
          name: "Cyclone UI",
          authors: ["Storm Software <contact@stormsoftware.com>"]
        }),
        allThemes(zsh)
      ]
    })
  ]
});

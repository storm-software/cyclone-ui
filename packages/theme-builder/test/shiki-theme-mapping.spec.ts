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

import { describe, expect, it } from "vitest";
import { createShikiTheme } from "../src/shiki";

/** Stands in for the token lookup, so the theme shows which token each color came from. */
const token = (path: string) => `[${path}]`;

const foreground = (theme: string, scope: string) =>
  createShikiTheme(theme, token).tokenColors.findLast(rule =>
    rule.scope.includes(scope)
  )?.settings.foreground;

describe("createShikiTheme", () => {
  it("names the theme after its id", () => {
    expect(createShikiTheme("darkHighContrast", token)).toMatchObject({
      name: "cyclone-dark-high-contrast",
      displayName: "Cyclone Dark High Contrast",
      type: "dark",
      bg: "[canvas]",
      fg: "[emphasis]",
      semanticHighlighting: true
    });
    expect(createShikiTheme("lightDimmed", token).type).toBe("light");
  });

  it("maps color tokens to syntax and editor colors", () => {
    const { colors, semanticTokenColors } = createShikiTheme("dark", token);

    expect(foreground("dark", "keyword")).toBe("[discovery.primary-hovered]");
    expect(foreground("dark", "entity.name.function")).toBe(
      "[info.primary-hovered]"
    );
    expect(semanticTokenColors.function).toBe("[info.primary-hovered]");
    expect(colors["editor.background"]).toBe("[canvas]");
    // 20% opacity as a hex suffix
    expect(colors["editor.selectionBackground"]).toBe("[brand.primary]33");
  });

  it("uses darker brand and muted text on light canvases", () => {
    expect(foreground("dark", "string")).toBe("[brand.primary]");
    expect(foreground("light", "string")).toBe("[brand.primary-active]");
    expect(foreground("dark", "comment")).toBe("[subtle]");
    expect(foreground("light", "comment")).toBe("[subtle-hovered]");
  });

  it("keeps accents saturated in high contrast", () => {
    expect(foreground("darkHighContrast", "keyword")).toBe(
      "[discovery.primary]"
    );
    expect(foreground("lightHighContrast", "string")).toBe(
      "[brand.primary-hovered]"
    );
  });
});

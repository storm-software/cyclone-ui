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

import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import { parseColor } from "@react-stately/color";
import { TamaguiProvider } from "@tamagui/core";
import type { ReactElement } from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ColorSwatchesProps } from "./ColorSwatches";
import { ColorSwatches, DEFAULT_SWATCH_COLORS } from "./ColorSwatches";
import { formatColor, toColor } from "./utilities";

import { config } from "../../../packages/tokens/src/tamagui/config";

const render = (element: ReactElement) =>
  renderToStaticMarkup(
    createElement(TamaguiProvider, { config, defaultTheme: "light" }, element)
  );

const renderSwatches = (props: ColorSwatchesProps = {}) =>
  render(createElement(ColorSwatches, props));

/** The opening tags of the rendered swatches. */
const getRadios = (html: string) =>
  html.match(/<[^>]*role="radio"[^>]*>/g) ?? [];

describe("toColor", () => {
  it("parses hex with or without the #, and CSS color functions", () => {
    expect(formatColor(toColor("#0485f7"))).toBe("#0485F7");
    expect(formatColor(toColor(" f43 "))).toBe("#FF4433");
    expect(formatColor(toColor("rgb(255, 0, 0)"))).toBe("#FF0000");
  });

  it("returns null for empty or partial values", () => {
    expect(toColor("")).toBeNull();
    expect(toColor(null)).toBeNull();
    expect(toColor("#12")).toBeNull();
    expect(toColor("#12345")).toBeNull();
    expect(toColor("red")).toBeNull();
  });
});

describe("formatColor", () => {
  it("adds the alpha only for translucent colors", () => {
    expect(formatColor(parseColor("hsla(0, 100%, 50%, 1)"))).toBe("#FF0000");
    expect(formatColor(parseColor("hsla(0, 100%, 50%, 0.5)"))).toBe(
      "#FF000080"
    );
    expect(formatColor(null)).toBe("");
  });
});

describe("ColorSwatches", () => {
  it("renders a radio group with one swatch per default color", () => {
    const html = renderSwatches();

    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('aria-label="Swatches"');
    expect(getRadios(html)).toHaveLength(DEFAULT_SWATCH_COLORS.length);
  });

  it("renders any number of colors and skips invalid ones", () => {
    const html = renderSwatches({
      colors: [...DEFAULT_SWATCH_COLORS, "#000000", "hsl(0, 0%, 100%)", "nope"]
    });

    expect(getRadios(html)).toHaveLength(DEFAULT_SWATCH_COLORS.length + 2);
  });

  it("checks the swatch matching the value and puts only it in the tab order", () => {
    // `rgb()` and `#` hex name the same color.
    const radios = getRadios(
      renderSwatches({ value: "rgb(59, 130, 246)", colors: DEFAULT_SWATCH_COLORS })
    );
    const index = DEFAULT_SWATCH_COLORS.indexOf("#3B82F6");

    expect(radios.filter(tag => tag.includes('aria-checked="true"'))).toEqual([
      radios[index]
    ]);
    expect(radios.filter(tag => tag.includes('tabindex="0"'))).toEqual([
      radios[index]
    ]);
  });

  it("puts the first swatch in the tab order without a selection", () => {
    const radios = getRadios(renderSwatches({ defaultValue: "#123456" }));

    expect(radios.some(tag => tag.includes('aria-checked="true"'))).toBe(false);
    expect(radios[0]).toContain('tabindex="0"');
    expect(radios.slice(1).every(tag => tag.includes('tabindex="-1"'))).toBe(
      true
    );
  });

  it("names each swatch by its color", () => {
    const [red] = getRadios(renderSwatches({ colors: ["#FF0000"] }));

    expect(red).toMatch(/aria-label="[^"]*red[^"]*"/);
  });

  it("takes every swatch out of the tab order when disabled", () => {
    const html = renderSwatches({ disabled: true, defaultValue: "#EF4444" });

    expect(html).toContain('aria-disabled="true"');
    expect(
      getRadios(html).every(tag => tag.includes('tabindex="-1"'))
    ).toBe(true);
  });

  it("reads its value from a field and is named by the field label", () => {
    const html = render(
      createElement(
        Form,
        { name: "swatchesForm", initialValues: { color: "#22C55E" } },
        createElement(
          Field,
          { name: "color", required: true },
          createElement(Field.Label, null, "Color"),
          createElement(ColorSwatches)
        )
      )
    );
    const group = html.match(/<[^>]*role="radiogroup"[^>]*>/)?.[0] ?? "";
    const labelledBy = group.match(/aria-labelledby="([^"]+)"/)?.[1];

    expect(labelledBy).toBeTruthy();
    expect(html).toContain(`id="${labelledBy}"`);
    expect(group).toContain('aria-required="true"');
    expect(group).not.toContain("aria-label=");
    expect(
      getRadios(html)[DEFAULT_SWATCH_COLORS.indexOf("#22C55E")]
    ).toContain('aria-checked="true"');
  });
});

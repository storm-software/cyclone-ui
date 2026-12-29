import { TamaguiProvider } from "@tamagui/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ConfettiBurstAnimation } from "./ConfettiBurstAnimation";

import { config } from "../../../packages/tokens/src/tamagui/config";

describe("ConfettiBurstAnimation", () => {
  it("renders an empty, hidden anchor", () => {
    const html = renderToStaticMarkup(
      createElement(
        TamaguiProvider,
        { config, defaultTheme: "light" },
        createElement(ConfettiBurstAnimation)
      )
    );

    // The provider's theme wrappers close after the anchor.
    expect(html).toMatch(/<div aria-hidden="true"[^>]*><\/div>/);
  });
});

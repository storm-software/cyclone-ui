import { describe, expect, it } from "vitest";
import { createStylePalettes } from "../src/get-colors";

describe("createStylePalettes", () => {
  it("reads the theme's oklch() colors", () => {
    const { complementary } = createStylePalettes(
      "oklch(0.59703 0.182815 9.564)"
    );

    expect(complementary).toHaveLength(2);
    expect(complementary.join(" ")).not.toContain("NaN");
  });

  it("reads greys, which have no hue", () => {
    const { surrounding } = createStylePalettes("oklch(1 0 0)");

    expect(surrounding.join(" ")).not.toContain("NaN");
  });
});

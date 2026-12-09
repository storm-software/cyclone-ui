import { describe, expect, it } from "vitest";
import {
  formSizeVariants,
  getFormSizeScale,
  getFormSizeToken
} from "../src/form-size";

describe("form control sizes", () => {
  it("preserves the standard and compact medium control tokens", () => {
    expect(getFormSizeToken()).toBe("10xl");
    expect(getFormSizeToken("md", "compact")).toBe("6xl");
  });

  it("scales every visual metric around the unchanged medium baseline", () => {
    expect(getFormSizeScale("xs")).toBeLessThan(getFormSizeScale("sm"));
    expect(getFormSizeScale("sm")).toBeLessThan(1);
    expect(getFormSizeScale("md")).toBe(1);
    expect(getFormSizeScale("lg")).toBeGreaterThan(1);
    expect(getFormSizeToken("xs")).toBe("6xl");
    expect(getFormSizeToken("xs", "compact")).toBe("2xl");
    expect(getFormSizeToken("sm")).toBe("8xl");
    expect(getFormSizeToken("lg")).toBe("12xl");
  });

  it("dispatches only the four public variants while preserving the dynamic env", () => {
    const variant = formSizeVariants((size, env) => ({
      size,
      fontFamily: env.fontFamily
    }));
    const env = { fontFamily: "body" } as any;
    expect(variant("xs", env)).toEqual({ size: "xs", fontFamily: "body" });
    expect(variant("lg", env)).toEqual({ size: "lg", fontFamily: "body" });
    expect(variant("xl" as any, env)).toBeUndefined();
  });
});

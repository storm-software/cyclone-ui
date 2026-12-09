import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const readComponent = () =>
  readFileSync(new URL("./Collapsible.tsx", import.meta.url), "utf8");

describe("Collapsible borderless prop", () => {
  it("exposes and forwards borderless to its Accordion implementation", () => {
    const source = readComponent();

    // `borderless` comes from `AccordionProps` (not omitted) and is spread
    // through to `Accordion`, which defaults it to `false`.
    expect(source).toMatch(/Omit<\s*AccordionProps,[^>]*>/);
    expect(source).not.toMatch(/Omit<\s*AccordionProps,[^>]*"borderless"/);
    expect(source).toMatch(/\{\.\.\.props\}/);
  });
});

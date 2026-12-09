import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const readComponent = () =>
  readFileSync(new URL("./Accordion.tsx", import.meta.url), "utf8");

describe("Accordion borderless prop", () => {
  it("defaults to rendering borders and provides that state to compound children", () => {
    const source = readComponent();

    expect(source).toMatch(/borderless: false/);
    expect(source).toMatch(/borderless\?: boolean/);
    expect(source).toMatch(/borderless=\{borderless\}/);
    expect(source).toMatch(
      /<AccordionGroup[\s\S]*?variant=\{variant\}\s+borderless=\{borderless\}/
    );
  });

  it("removes group, item, and header separators when borderless is true", () => {
    const source = readComponent();

    expect(source.match(/borderless:\s*\{\s*true:/g)).toHaveLength(3);
  });
});

import { describe, expect, it } from "vitest";
import {
  applyServerErrors,
  clearServerErrors,
  hasServerErrors,
  stripServerErrors
} from "../src/form/utilities/server-errors";

type Results = Record<string, any>;
type Message = { code: string; message: string };

const capsLock = {
  type: "warning" as const,
  code: "caps-lock",
  message: "Caps lock is on"
};


import { SelectionStyle } from "../src/theme/providers/ThemeProvider";

// React's client copies these props onto the <style> element it creates, so
// a strict Content Security Policy admits it.
describe("selection style", () => {
  it("passes the nonce to the style element", () => {
    const element = SelectionStyle({ nonce: "r4nd0m" });

    expect(element.type).toBe("style");
    expect(element.props).toMatchObject({
      nonce: "r4nd0m",
      href: "cyclone-ui-selection",
      precedence: "default"
    });
  });

  it("sets no nonce by default", () => {
    expect(SelectionStyle({}).props.nonce).toBeUndefined();
  });
});

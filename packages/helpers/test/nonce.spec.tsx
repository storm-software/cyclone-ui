import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { NonceProvider, useNonce } from "../src/nonce";

function Probe() {
  return <span>{useNonce() ?? "none"}</span>;
}

describe("nonce", () => {
  it("reaches components below the provider", () => {
    expect(
      renderToString(
        <NonceProvider nonce="r4nd0m">
          <Probe />
        </NonceProvider>
      )
    ).toBe("<span>r4nd0m</span>");
  });

  it("is undefined without a provider", () => {
    expect(renderToString(<Probe />)).toBe("<span>none</span>");
  });
});

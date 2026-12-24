import { afterEach, expect, it, vi } from "vitest";
import { formatRelativeTime } from "./format-relative-time";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("reads the same without Intl.RelativeTimeFormat (Hermes)", () => {
  const now = Date.now();
  const dates = [-3 * 3_600_000, -3_600_000, 5 * 60_000].map(
    offset => new Date(now + offset)
  );
  const expected = dates.map(date => formatRelativeTime(date));

  vi.stubGlobal("Intl", { ...Intl, RelativeTimeFormat: undefined });

  expect(dates.map(date => formatRelativeTime(date))).toEqual(expected);
});

/*
 * src/elements/internal/format.ts – the token counts Context Tray and Context Window write.
 */
import { describe, expect, test } from "vitest";
import { tokenCount, tokenCountPlain } from "../../src/elements/internal/format";

describe("token counts", () => {
  test("one decimal from a thousand, M from just under a million, never negative", () => {
    expect([-5, 0, 940.4, 999, 1000, 18_600, 200_000, 999_949, 999_950, 1_240_000].map(tokenCount)).toEqual([
      "0",
      "0",
      "940",
      "999",
      "1.0K",
      "18.6K",
      "200.0K",
      "999.9K",
      "1.0M",
      "1.2M",
    ]);
  });
  test("plain drops a trailing .0 for numbers that stand still", () => {
    expect([940, 1000, 18_600, 200_000, 2_000_000].map(tokenCountPlain)).toEqual(["940", "1K", "18.6K", "200K", "2M"]);
  });
});

import { describe, expect, it, vi } from "vitest";

vi.mock("next-auth", () => ({ default: () => ({ auth: vi.fn() }) }));

import { config } from "./proxy";

describe("proxy matcher", () => {
  const matcher = new RegExp(`^${config.matcher[0]}$`);

  it("excludes only the documented health endpoint", () => {
    expect(matcher.test("/api/health")).toBe(false);
    expect(matcher.test("/api/healthcheck")).toBe(true);
  });
});

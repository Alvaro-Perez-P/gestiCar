import { describe, expect, it, vi } from "vitest";

const { isDatabaseAvailable } = vi.hoisted(() => ({ isDatabaseAvailable: vi.fn() }));
vi.mock("@/lib/health", () => ({ isDatabaseAvailable }));

import { GET } from "./route";

describe("GET /api/health", () => {
  it("returns a generic healthy response", async () => {
    isDatabaseAvailable.mockResolvedValueOnce(true);

    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: "ok" });
  });

  it("returns a generic unavailable response without failure details", async () => {
    isDatabaseAvailable.mockResolvedValueOnce(false);

    const response = await GET();
    const body = await response.text();

    expect(response.status).toBe(503);
    expect(body).toBe('{"status":"unavailable"}');
    expect(body).not.toContain("DATABASE_URL");
    expect(body).not.toContain("secret");
  });
});

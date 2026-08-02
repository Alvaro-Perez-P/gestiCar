import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { isDatabaseAvailable } from "./health";

describe("database health", () => {
  it("reports available after a bounded connectivity query succeeds", async () => {
    const database = { $queryRaw: vi.fn().mockResolvedValue([{ "?column?": 1 }]) };

    await expect(isDatabaseAvailable(database)).resolves.toBe(true);
    expect(database.$queryRaw).toHaveBeenCalledOnce();
  });

  it("reports unavailable when the connectivity query fails", async () => {
    const database = { $queryRaw: vi.fn().mockRejectedValue(new Error("DATABASE_URL=secret")) };

    await expect(isDatabaseAvailable(database)).resolves.toBe(false);
  });

  it("reports unavailable when the connectivity query exceeds its bound", async () => {
    vi.useFakeTimers();
    const database = { $queryRaw: vi.fn().mockImplementation(() => new Promise(() => undefined)) };
    const health = isDatabaseAvailable(database, 50);

    await vi.advanceTimersByTimeAsync(50);

    await expect(health).resolves.toBe(false);
    vi.useRealTimers();
  });
});

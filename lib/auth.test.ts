import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => vi.fn());
const findUnique = vi.hoisted(() => vi.fn());
const redirect = vi.hoisted(() => vi.fn((path: string) => { throw new Error(`redirect:${path}`); }));

vi.mock("@/auth", () => ({ auth }));
vi.mock("./prisma", () => ({ prisma: { user: { findUnique } } }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("server-only", () => ({}));

import { requireRole, requireUser } from "./auth";

describe("server authorization guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.mockResolvedValue({ user: { email: "alex@example.test" } });
  });

  it("loads current roles for an active authenticated user", async () => {
    findUnique.mockResolvedValue({ id: "user-1", email: "alex@example.test", displayName: "Alex", isActive: true, roles: [{ role: { name: "ADMIN" } }] });

    await expect(requireUser()).resolves.toEqual({ id: "user-1", email: "alex@example.test", displayName: "Alex", roles: ["ADMIN"] });
  });

  it("rejects inactive users even if their JWT remains valid", async () => {
    findUnique.mockResolvedValue({ id: "user-1", email: "alex@example.test", displayName: "Alex", isActive: false, roles: [] });

    await expect(requireUser()).rejects.toThrow("redirect:/login");
  });

  it("rejects users without a required role", async () => {
    findUnique.mockResolvedValue({ id: "user-1", email: "alex@example.test", displayName: "Alex", isActive: true, roles: [{ role: { name: "INSPECTOR" } }] });

    await expect(requireRole("ADMIN", "RENTAL_AGENT")).rejects.toThrow("redirect:/");
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

const compare = vi.hoisted(() => vi.fn());
const findUnique = vi.hoisted(() => vi.fn());

vi.mock("bcryptjs", () => ({ default: { compare } }));
vi.mock("./prisma", () => ({ prisma: { user: { findUnique } } }));
vi.mock("server-only", () => ({}));

import { authorizeCredentials } from "./credentials";

const activeUser = { id: "user-1", email: "alex@example.test", displayName: "Alex", isActive: true, passwordHash: "hash" };

describe("credential authorization", () => {
  beforeEach(() => vi.clearAllMocks());

  it("normalizes the email before looking up a valid user", async () => {
    findUnique.mockResolvedValue(activeUser);
    compare.mockResolvedValue(true);

    await expect(authorizeCredentials({ email: " Alex@Example.Test ", password: "correct" })).resolves.toEqual({ id: "user-1", email: "alex@example.test", name: "Alex" });
    expect(findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { email: "alex@example.test" } }));
  });

  it("rejects inactive users without comparing a password", async () => {
    findUnique.mockResolvedValue({ ...activeUser, isActive: false });

    await expect(authorizeCredentials({ email: activeUser.email, password: "correct" })).resolves.toBeNull();
    expect(compare).not.toHaveBeenCalled();
  });

  it("rejects users without a password hash", async () => {
    findUnique.mockResolvedValue({ ...activeUser, passwordHash: null });

    await expect(authorizeCredentials({ email: activeUser.email, password: "correct" })).resolves.toBeNull();
    expect(compare).not.toHaveBeenCalled();
  });

  it("rejects bad passwords", async () => {
    findUnique.mockResolvedValue(activeUser);
    compare.mockResolvedValue(false);

    await expect(authorizeCredentials({ email: activeUser.email, password: "wrong" })).resolves.toBeNull();
  });

  it("returns the authenticated user for valid credentials", async () => {
    findUnique.mockResolvedValue(activeUser);
    compare.mockResolvedValue(true);

    await expect(authorizeCredentials({ email: activeUser.email, password: "correct" })).resolves.toEqual({ id: "user-1", email: "alex@example.test", name: "Alex" });
    expect(compare).toHaveBeenCalledWith("correct", "hash");
  });
});

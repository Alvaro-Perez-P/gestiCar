import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { findMany, requireUser } = vi.hoisted(() => ({ findMany: vi.fn(), requireUser: vi.fn() }));

vi.mock("@/lib/prisma", () => ({ prisma: { vehicle: { findMany } } }));
vi.mock("@/lib/auth", () => ({ requireUser }));
vi.mock("@/auth", () => ({ signOut: vi.fn() }));
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));

import VehiclesPage from "./page";

describe("VehiclesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireUser.mockResolvedValue({ displayName: "Agent", roles: ["RENTAL_AGENT"] });
  });

  afterEach(cleanup);

  it("shows an authenticated non-admin the empty state without management controls", async () => {
    findMany.mockResolvedValue([]);
    render(await VehiclesPage());

    expect(screen.getByText("No vehicles yet.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Add vehicle" })).not.toBeInTheDocument();
  });

  it("shows admin controls and the persisted UTC next-service date", async () => {
    requireUser.mockResolvedValue({ displayName: "Admin", roles: ["ADMIN"] });
    findMany.mockResolvedValue([{ id: "vehicle-1", make: "Ford", model: "Focus", year: 2028, registration: "ABC123", category: "Compact", odometerKm: 12500, nextServiceAt: new Date("2030-01-10T00:30:00.000Z"), status: "AVAILABLE" }]);
    render(await VehiclesPage());

    expect(screen.getByRole("link", { name: "Add vehicle" })).toHaveAttribute("href", "/vehicles/new");
    expect(screen.getByRole("link", { name: "Edit" })).toHaveAttribute("href", "/vehicles/vehicle-1/edit");
    expect(screen.getByText("10/01/2030")).toBeInTheDocument();
  });
});

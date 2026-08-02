import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { findMany, requireUser } = vi.hoisted(() => ({ findMany: vi.fn(), requireUser: vi.fn() }));

vi.mock("@/lib/prisma", () => ({ prisma: { maintenanceRecord: { findMany } } }));
vi.mock("@/lib/auth", () => ({ requireUser }));
vi.mock("@/auth", () => ({ signOut: vi.fn() }));
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));

import MaintenancePage from "./page";

describe("MaintenancePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireUser.mockResolvedValue({ displayName: "Agent", roles: ["RENTAL_AGENT"] });
  });

  afterEach(cleanup);

  it("shows an authenticated non-admin the empty state without management controls", async () => {
    findMany.mockResolvedValue([]);
    render(await MaintenancePage());

    expect(screen.getByText("No maintenance work orders yet.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "New work order" })).not.toBeInTheDocument();
  });

  it("shows admin controls and persisted UTC dates", async () => {
    requireUser.mockResolvedValue({ displayName: "Admin", roles: ["ADMIN"] });
    findMany.mockResolvedValue([{ id: "record-1", title: "Oil service", vendor: null, type: "PREVENTIVE", dueAt: new Date("2030-01-10T00:30:00.000Z"), completedAt: new Date("2030-01-11T00:30:00.000Z"), status: "SCHEDULED", createdBy: { displayName: "Admin" }, vehicle: { make: "Ford", model: "Focus", registration: "ABC123" } }]);
    render(await MaintenancePage());

    expect(screen.getByRole("link", { name: "New work order" })).toHaveAttribute("href", "/maintenance/new");
    expect(screen.getByRole("link", { name: "Edit" })).toHaveAttribute("href", "/maintenance/record-1/edit");
    expect(screen.getByText("10/01/2030")).toBeInTheDocument();
    expect(screen.getByText("11/01/2030")).toBeInTheDocument();
  });
});

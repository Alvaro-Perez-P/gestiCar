import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { findMany, requireUser } = vi.hoisted(() => ({ findMany: vi.fn(), requireUser: vi.fn() }));

vi.mock("@/lib/prisma", () => ({ prisma: { reservation: { findMany } } }));
vi.mock("@/lib/auth", () => ({ requireUser }));
vi.mock("@/auth", () => ({ signOut: vi.fn() }));
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));

import ReservationsPage from "./page";

describe("ReservationsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findMany.mockResolvedValue([{ id: "reservation-1", reference: "GCR-1", status: "CONFIRMED", pickupAt: new Date("2030-01-01"), returnAt: new Date("2030-01-02"), customer: { firstName: "Marta", lastName: "Ruiz" }, vehicle: { make: "Ford", model: "Focus", registration: "ABC123" }, pricingSnapshot: null }]);
  });

  afterEach(cleanup);

  it("shows checkout only to inspection-authorized roles", async () => {
    requireUser.mockResolvedValue({ displayName: "Inspector", roles: ["INSPECTOR"] });
    render(await ReservationsPage());
    expect(screen.getByRole("link", { name: "Check out" })).toHaveAttribute("href", "/reservations/reservation-1/inspection?type=CHECK_OUT");
    expect(screen.queryByRole("link", { name: "New reservation" })).not.toBeInTheDocument();
  });

  it("hides inspection controls from roles without inspection access", async () => {
    requireUser.mockResolvedValue({ displayName: "Viewer", roles: ["VIEWER"] });
    render(await ReservationsPage());
    expect(screen.queryByRole("link", { name: "Check out" })).not.toBeInTheDocument();
  });
});

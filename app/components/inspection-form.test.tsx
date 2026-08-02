import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { recordInspection } = vi.hoisted(() => ({ recordInspection: vi.fn() }));

vi.mock("@/lib/actions", () => ({ recordInspection }));

import { InspectionForm } from "./inspection-form";

const reservation = {
  id: "reservation-1",
  vehicleId: "vehicle-1",
  reference: "RES-001",
  vehicle: { odometerKm: 1200 },
};

function renderForm() {
  return render(<InspectionForm reservation={reservation} type="CHECK_OUT" />);
}

function completeRequiredFields() {
  fireEvent.change(screen.getByLabelText("Fuel level (%)"), { target: { value: "75" } });
}

describe("InspectionForm", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("submits a valid checkout inspection with its reservation context", async () => {
    recordInspection.mockResolvedValue({});
    renderForm();
    completeRequiredFields();
    fireEvent.click(screen.getByRole("checkbox", { name: "Exterior condition" }));
    fireEvent.click(screen.getByRole("button", { name: "Check out vehicle" }));

    await waitFor(() => expect(recordInspection).toHaveBeenCalledOnce());

    const formData = recordInspection.mock.calls[0][1] as FormData;
    expect(formData).toEqual(expect.any(FormData));
    expect(Object.fromEntries(formData)).toMatchObject({
      reservationId: "reservation-1",
      vehicleId: "vehicle-1",
      type: "CHECK_OUT",
      odometerKm: "1200",
      fuelLevelPct: "75",
      exterior: "on",
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows the server validation error for incomplete damage input", async () => {
    recordInspection.mockResolvedValue({ error: "All damage fields are required when recording damage." });
    renderForm();
    completeRequiredFields();
    fireEvent.change(screen.getByLabelText("Area"), { target: { value: "Driver door" } });
    fireEvent.click(screen.getByRole("button", { name: "Check out vehicle" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("All damage fields are required when recording damage.");
    expect(recordInspection).toHaveBeenCalledOnce();
  });

  it("exposes a persistence failure without client-visible success or mutation", async () => {
    recordInspection.mockResolvedValue({ error: "storage failure" });
    renderForm();
    completeRequiredFields();
    fireEvent.click(screen.getByRole("button", { name: "Check out vehicle" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("storage failure");
    expect(recordInspection).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Check out vehicle" })).toBeEnabled();
    expect(screen.queryByText(/inspection recorded|saved successfully/i)).not.toBeInTheDocument();
  });
});

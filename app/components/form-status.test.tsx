import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FormError } from "./form-status";

describe("FormError", () => {
  it("exposes a save failure to the user and stays absent without one", () => {
    const { rerender } = render(<FormError error="nextServiceAt must be a valid date and time." />);
    expect(screen.getByRole("alert")).toHaveTextContent("nextServiceAt must be a valid date and time.");

    rerender(<FormError />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

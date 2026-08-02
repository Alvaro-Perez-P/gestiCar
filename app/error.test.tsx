import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ErrorPage from "./error";

const { reportError } = vi.hoisted(() => ({ reportError: vi.fn() }));

vi.mock("@/lib/observability", () => ({ reportError }));

describe("ErrorPage", () => {
  afterEach(() => {
    cleanup();
    reportError.mockReset();
  });

  it("reports the route error and lets the user retry", () => {
    const error = Object.assign(new Error("Unable to load dashboard"), { digest: "demo-digest" });
    const reset = vi.fn();

    render(<ErrorPage error={error} reset={reset} />);

    expect(screen.getByRole("heading", { name: "The dashboard could not load" })).toBeInTheDocument();
    expect(reportError).toHaveBeenCalledWith(error, { digest: "demo-digest", source: "app-error-boundary" });

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledOnce();
  });
});

import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { reportUnhandledServerRequestError, sanitizeServerRequestError } from "./server-telemetry";

describe("server telemetry", () => {
  const context = { routePath: "/customers/[id]", routeType: "route" as const, routerKind: "App Router" as const };

  it("emits only stable request classifications", () => {
    expect(sanitizeServerRequestError({ method: "post" }, context)).toEqual({
      category: "unhandled-server-request",
      source: "app-route",
      method: "POST",
      pathClass: "/customers/:param",
    });
  });

  it("does not disclose error or request content", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const error = new Error("password=secret database host=private");
    error.stack = "stack token=secret";

    reportUnhandledServerRequestError(error, { method: "POST" }, { ...context, routePath: "/customers/[id]?email=customer@example.test" });

    const output = String(log.mock.calls[0][0]);
    expect(JSON.parse(output)).toEqual({ category: "unhandled-server-request", source: "app-route", method: "POST", pathClass: "unknown" });
    expect(output).not.toContain("secret");
    expect(output).not.toContain("customer@example.test");
  });
});

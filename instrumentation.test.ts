import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { onRequestError } from "./instrumentation";

describe("onRequestError", () => {
  it("passes supported request and route context to sanitized server telemetry", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const error = new Error("password=secret");
    const request = { headers: { authorization: "Bearer secret" }, method: "patch", path: "/customers/123?email=private@example.test" };
    const context = {
      revalidateReason: undefined,
      routePath: "/customers/[id]",
      routeType: "route" as const,
      routerKind: "App Router" as const,
    };

    onRequestError(error, request, context);

    expect(JSON.parse(String(log.mock.calls[0][0]))).toEqual({
      category: "unhandled-server-request",
      source: "app-route",
      method: "PATCH",
      pathClass: "/customers/:param",
    });
  });
});

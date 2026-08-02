import { afterEach, describe, expect, it, vi } from "vitest";
import { reportError } from "./observability";

const originalEndpoint = process.env.NEXT_PUBLIC_OBSERVABILITY_ENDPOINT;
const originalSendBeacon = Object.getOwnPropertyDescriptor(navigator, "sendBeacon");

function readBlob(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("error", () => reject(reader.error));
    reader.addEventListener("load", () => resolve(String(reader.result)));
    reader.readAsText(blob);
  });
}

describe("observability", () => {
  afterEach(() => {
    if (originalEndpoint === undefined) {
      delete process.env.NEXT_PUBLIC_OBSERVABILITY_ENDPOINT;
    } else {
      process.env.NEXT_PUBLIC_OBSERVABILITY_ENDPOINT = originalEndpoint;
    }
    vi.restoreAllMocks();
    if (originalSendBeacon) {
      Object.defineProperty(navigator, "sendBeacon", originalSendBeacon);
    } else {
      Reflect.deleteProperty(navigator, "sendBeacon");
    }
  });

  it("keeps error reporting local when no endpoint is configured", () => {
    delete process.env.NEXT_PUBLIC_OBSERVABILITY_ENDPOINT;
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const logSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);

    reportError(new Error("Demo failure"), { source: "test" });

    expect(logSpy).toHaveBeenCalledOnce();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sends a safe error event to the configured endpoint with sendBeacon", async () => {
    process.env.NEXT_PUBLIC_OBSERVABILITY_ENDPOINT = "https://observability.invalid/events";
    const sendBeacon = vi.fn().mockReturnValue(true);
    Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: sendBeacon });
    const error = new Error("password=super-secret");
    error.stack = "stack with apiKey=super-secret";

    reportError(error, { source: "test" });

    expect(sendBeacon).toHaveBeenCalledOnce();
    expect(sendBeacon).toHaveBeenCalledWith(
      "https://observability.invalid/events",
      expect.any(Blob),
    );
    const payload = await readBlob(sendBeacon.mock.calls[0][1] as Blob);

    expect(JSON.parse(payload)).toEqual({
      context: { source: "test" },
      message: "An unexpected error occurred",
      name: "Error",
      type: "error",
    });
    expect(payload).not.toContain("super-secret");
  });
});

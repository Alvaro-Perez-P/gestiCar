import { describe, expect, it } from "vitest";
import authConfig from "./auth.config";

const authorized = authConfig.callbacks?.authorized;

describe("route authorization", () => {
  it("allows signed-in users through protected routes", () => {
    expect(authorized?.({ auth: { user: { name: "Alex" }, expires: "" }, request: { nextUrl: new URL("http://localhost/vehicles") } } as never)).toBe(true);
  });

  it("sends unauthenticated protected requests to the sign-in page", () => {
    expect(authorized?.({ auth: null, request: { nextUrl: new URL("http://localhost/customers") } } as never)).toBe(false);
  });

  it("keeps health route lookalikes protected", () => {
    expect(authorized?.({ auth: null, request: { nextUrl: new URL("http://localhost/api/healthcheck") } } as never)).toBe(false);
  });

  it("keeps the login page available only before authentication", () => {
    expect(authorized?.({ auth: null, request: { nextUrl: new URL("http://localhost/login") } } as never)).toBe(true);
    expect(authorized?.({ auth: { user: { name: "Alex" }, expires: "" }, request: { nextUrl: new URL("http://localhost/login") } } as never)).toBe(false);
  });
});

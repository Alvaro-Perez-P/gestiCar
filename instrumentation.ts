import { reportUnhandledServerRequestError } from "@/lib/server-telemetry";

export function onRequestError(
  error: unknown,
  request: Readonly<{ path: string; method: string; headers: NodeJS.Dict<string | string[]> }>,
  context: Readonly<{
    routePath: string;
    routeType: "action" | "proxy" | "render" | "route";
    routerKind: "App Router" | "Pages Router";
    revalidateReason: "on-demand" | "stale" | undefined;
    renderSource?: "react-server-components" | "react-server-components-payload" | "server-rendering";
  }>,
) {
  reportUnhandledServerRequestError(error, request, context);
}

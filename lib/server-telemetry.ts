import "server-only";

type RequestErrorContext = {
  routePath: string;
  routeType: "action" | "proxy" | "render" | "route";
  routerKind: "App Router" | "Pages Router";
};

type RequestMetadata = { method: string };

export type ServerErrorTelemetry = {
  category: "unhandled-server-request";
  method: string;
  pathClass: string;
  source: string;
};

const allowedMethods = new Set(["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]);

function methodClass(method: string) {
  const normalized = method.toUpperCase();
  return allowedMethods.has(normalized) ? normalized : "OTHER";
}

function pathClass(routePath: string) {
  if (!routePath.startsWith("/") || routePath.includes("?") || routePath.includes("#")) return "unknown";
  return routePath.replace(/\[[^\]]+\]/g, ":param");
}

export function sanitizeServerRequestError(request: RequestMetadata, context: RequestErrorContext): ServerErrorTelemetry {
  return {
    category: "unhandled-server-request",
    source: `${context.routerKind === "App Router" ? "app" : "pages"}-${context.routeType}`,
    method: methodClass(request.method),
    pathClass: pathClass(context.routePath),
  };
}

export function reportUnhandledServerRequestError(error: unknown, request: RequestMetadata, context: RequestErrorContext) {
  void error;
  console.error(JSON.stringify(sanitizeServerRequestError(request, context)));
}

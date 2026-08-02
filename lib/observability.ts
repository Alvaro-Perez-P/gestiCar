type ErrorContext = { digest?: string; source: string };
type WebVital = { id: string; name: string; value: number };
type ObservableEvent =
  | { context: ErrorContext; message: string; name: string; type: "error" }
  | { id: string; name: string; type: "web-vital"; value: number };

function publish(event: ObservableEvent) {
  const endpoint = process.env.NEXT_PUBLIC_OBSERVABILITY_ENDPOINT;
  if (typeof window === "undefined" || !endpoint) return;
  const body = JSON.stringify(event);
  if (navigator.sendBeacon) {
    navigator.sendBeacon(endpoint, new Blob([body], { type: "application/json" }));
    return;
  }
  void fetch(endpoint, { body, headers: { "Content-Type": "application/json" }, keepalive: true, method: "POST" });
}

export function reportError(error: unknown, context: ErrorContext) {
  void error;
  const event: ObservableEvent = { context, message: "An unexpected error occurred", name: "Error", type: "error" };
  console.error("gestiCar observable error", event);
  publish(event);
}

export function reportWebVital(metric: WebVital) {
  publish({ id: metric.id, name: metric.name, type: "web-vital", value: metric.value });
}

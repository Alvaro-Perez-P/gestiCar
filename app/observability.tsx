"use client";

import { useEffect } from "react";
import { useReportWebVitals } from "next/web-vitals";
import { reportError, reportWebVital } from "@/lib/observability";

export function Observability() {
  useReportWebVitals(reportWebVital);

  useEffect(() => {
    const onError = (event: ErrorEvent) => reportError(event.error ?? event.message, { source: "window-error" });
    const onRejection = (event: PromiseRejectionEvent) => reportError(event.reason, { source: "unhandled-rejection" });
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return null;
}

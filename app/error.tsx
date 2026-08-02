"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/observability";

export default function ErrorPage({ error, reset }: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  useEffect(() => {
    reportError(error, { source: "app-error-boundary", digest: error.digest });
  }, [error]);

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-6 text-slate-900">
      <section className="max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-semibold text-teal-700">gestiCar demo</p>
        <h1 className="mt-2 text-2xl font-bold">The dashboard could not load</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Try again. If the problem continues, use the deployment rollback procedure in the README.</p>
        <button className="mt-5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800" onClick={reset} type="button">Try again</button>
      </section>
    </main>
  );
}

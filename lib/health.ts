import "server-only";

import { prisma } from "@/lib/prisma";

const HEALTH_CHECK_TIMEOUT_MS = 1_000;

type HealthDatabase = { $queryRaw: (query: TemplateStringsArray) => Promise<unknown> };

export async function isDatabaseAvailable(database: HealthDatabase = prisma, timeoutMs = HEALTH_CHECK_TIMEOUT_MS) {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      database.$queryRaw`SELECT 1`,
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error("health check timed out")), timeoutMs);
      }),
    ]);
    return true;
  } catch {
    return false;
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

import { isDatabaseAvailable } from "@/lib/health";

export const runtime = "nodejs";

export async function GET() {
  if (await isDatabaseAvailable()) return Response.json({ status: "ok" });
  return Response.json({ status: "unavailable" }, { status: 503 });
}

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { checkSupabaseHealth } from "@/lib/supabase-server";

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const health = await checkSupabaseHealth();
  return NextResponse.json(
    {
      status: health.durable ? "ok" : health.mode === "local-dev-fallback" ? "degraded" : "unavailable",
      storageMode: health.mode,
      durable: health.durable,
      configured: health.configured,
    },
    { status: health.mode === "unavailable" ? 503 : 200 },
  );
}

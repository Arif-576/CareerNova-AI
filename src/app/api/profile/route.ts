import { logApiFailure } from "@/lib/server-error";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase-server";
import { recordProductEvent } from "@/lib/product-events";

const optStr = (max: number) =>
  z.preprocess(
    (v) => (v === null || v === undefined ? "" : String(v)),
    z.string().trim().max(max),
  );

const schema = z.object({
  name: z.string().trim().min(1, "Please add your name.").max(100),
  age: z.preprocess(
    (v) => (v === "" || v === undefined || v === null ? null : Number(v)),
    z.number().int().min(13).max(120).nullable(),
  ),
  country: optStr(100),
  education: optStr(120),
  currentRole: optStr(160),
  experience: optStr(80),
  dreamCareer: optStr(200),
  skills: z.preprocess(
    (v) => (Array.isArray(v) ? v : []),
    z.array(z.string().trim().max(80)).max(40),
  ),
  interests: z.preprocess(
    (v) => (Array.isArray(v) ? v : []),
    z.array(z.string().trim().max(120)).max(30),
  ),
  weeklyHours: z.preprocess(
    (v) => (v === "" || v === undefined || v === null ? 5 : Number(v)),
    z.number().int().min(1).max(60),
  ),
});

async function requireUserId(): Promise<{ userId: string } | { response: NextResponse }> {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY) {
    return { response: NextResponse.json({ error: "Authentication is not configured." }, { status: 503 }) };
  }
  const { userId } = await auth();
  if (!userId) {
    return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  return { userId };
}

export async function GET() {
  try {
    const authResult = await requireUserId();
    if ("response" in authResult) return authResult.response;
    const { userId } = authResult;

    const { data, error } = await supabaseAdmin()
      .from("profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw error;

    return NextResponse.json({ profile: data });
  } catch (error) {
    const requestId = logApiFailure("/api/profile", error);
    return NextResponse.json(
      { error: "Profile could not be loaded. Please try again.", requestId },
      { status: 500 },
    );
  }
}

export async function PUT(req: Request) {
  let failingStatement = "Clerk authentication / request parsing";

  try {
    const authResult = await requireUserId();
    if ("response" in authResult) return authResult.response;
    const { userId } = authResult;

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid profile payload." }, { status: 400 });
    }

    const body = schema.parse(rawBody);
    failingStatement = "Initialize Supabase admin client";
    const db = supabaseAdmin();

    failingStatement = "SELECT profiles.user_id WHERE user_id = Clerk user ID";
    const { data: existing, error: existingError } = await db
      .from("profiles")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();
    if (existingError) throw existingError;

    failingStatement = "UPSERT profiles ON CONFLICT (user_id), RETURNING *";
    const { data, error } = await db
      .from("profiles")
      .upsert(
        {
          user_id: userId,
          display_name: body.name,
          age: body.age,
          country: body.country,
          education: body.education,
          current_role: body.currentRole,
          experience: body.experience,
          dream_career: body.dreamCareer,
          skills: body.skills,
          interests: body.interests,
          weekly_hours: body.weeklyHours,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      )
      .select()
      .single();
    if (error) throw error;

    if (!existing) {
      await recordProductEvent(db, userId, "onboarding_completed", "/onboarding", "onboarding");
    }

    return NextResponse.json({ profile: data });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message || "Check the profile fields and try again." },
        { status: 400 },
      );
    }

    const requestId = logApiFailure("/api/profile", error);
    console.error(`[api/profile][${requestId}] PUT failed at: ${failingStatement}`);
    console.error(`[api/profile][${requestId}] Complete error object:`, error);

    return NextResponse.json(
      {
        error: `We could not save your profile. Please try again. Reference: ${requestId}`,
        requestId,
      },
      { status: 500 },
    );
  }
}

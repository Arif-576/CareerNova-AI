import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase-server";

export function isClerkConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() &&
      process.env.CLERK_SECRET_KEY?.trim(),
  );
}

export async function resolveSignedInDestination(referralCode?: string): Promise<string | null> {
  if (!isClerkConfigured()) return null;
  try {
    const { userId } = await auth();
    if (!userId) return null;

    const { data } = await supabaseAdmin()
      .from("profiles")
      .select("display_name, dream_career")
      .eq("user_id", userId)
      .maybeSingle();

    if (data?.display_name && data?.dream_career) {
      return "/dashboard";
    }

    const safeRef = referralCode && /^[a-f0-9]{20}$/i.test(referralCode) ? `?ref=${referralCode}` : "";
    return `/onboarding${safeRef}`;
  } catch {
    return null;
  }
}

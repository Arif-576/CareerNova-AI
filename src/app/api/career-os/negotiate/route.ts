import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { careerSystem, generateCareerJson } from "@/lib/ai";
import { logApiFailure } from "@/lib/server-error";
import { recordProductEvent } from "@/lib/product-events";
import { supabaseAdmin } from "@/lib/supabase-server";

const bodySchema = z.object({
  offerId: z.string().uuid(),
  priority: z.enum(["base", "equity", "signing", "scope"]).default("base"),
  competingContext: z.string().max(500).optional(),
});

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { offerId, priority, competingContext } = bodySchema.parse(await req.json());
    const db = supabaseAdmin();

    const [offerRes, profileRes, memoriesRes] = await Promise.all([
      db.from("offers").select("*").eq("id", offerId).eq("user_id", userId).maybeSingle(),
      db.from("profiles").select("display_name,current_role,experience,dream_career").eq("user_id", userId).maybeSingle(),
      db.from("career_memories").select("title,detail,evidence").eq("user_id", userId).order("updated_at", { ascending: false }).limit(8),
    ]);

    if (offerRes.error) throw offerRes.error;
    if (!offerRes.data) return NextResponse.json({ error: "Offer not found" }, { status: 404 });

    const offer = offerRes.data;
    const base = Number(offer.base_salary || 0);
    const bonus = Number(offer.bonus || 0);
    const currency = offer.currency || "USD";
    const fmt = (n: number) =>
      new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 0 }).format(n);

    const suggestedBase = base > 0 ? Math.round(base * 1.1) : 0;
    const memories = memoriesRes.data || [];
    const topProof = memories[0]?.title || "relevant track record and execution";

    let playbook = {
      strategySummary: `Anchor calmly on total value and market scope for ${offer.role_title} at ${offer.company}, prioritizing ${priority}.`,
      recommendedAsk: base > 0 ? `Explore ${fmt(suggestedBase)} base (${Math.round(((suggestedBase - base) / base) * 100)}% lift) or a signing bridge if base bands are capped.` : "Clarify target total compensation band, bonus structure, and equity refresh schedule before countering.",
      leveragePoints: [
        memories[0] ? `Proven outcome: ${memories[0].title}${memories[0].evidence ? ` (${memories[0].evidence})` : ""}` : "Scope alignment with the team's immediate roadmap priorities",
        offer.deadline ? `Decision timeline (${offer.deadline}) creates a constructive window to align terms` : "Long-term commitment and readiness to ramp quickly",
      ],
      emailDraft: `Hi [Recruiter/Hiring Manager Name],\n\nThank you again for extending the offer for the ${offer.role_title} role at ${offer.company}. I’m genuinely excited about the team and the impact we can make together.\n\nAs I review the package${base > 0 ? ` (${fmt(base)} base)` : ""}, I’d love to discuss whether there is room to adjust ${priority === "base" && suggestedBase > 0 ? `base compensation closer to ${fmt(suggestedBase)}` : `the ${priority} component`} given my experience with ${topProof}${competingContext ? ` and other active conversations` : ""}.\n\nWould you have 10 minutes to talk through what flexibility exists so I can sign confidently?\n\nBest,\n${profileRes.data?.display_name || ""}`.trim(),
      objectionResponses: [
        {
          objection: "We are at the top of the salary band for this level.",
          reply: "I appreciate the transparency on the base band. If base is fixed, could we bridge the gap with a sign-on bonus or an accelerated 6-month compensation review?",
        },
        {
          objection: "We need a decision quickly.",
          reply: "I’m very excited to move forward—aligning on this detail is the last piece I need to accept immediately once confirmed.",
        },
      ],
    };

    const parsed = await generateCareerJson<Record<string, any>>({
      systemPrompt:
        careerSystem +
        " Act as an executive compensation coach. Be collaborative, calm, and never fabricate market bands. Use only the user's real Career Memory proof.",
      userPrompt: `Offer: ${JSON.stringify(offer)}\nProfile: ${JSON.stringify(profileRes.data || {})}\nProof: ${JSON.stringify(memories)}\nPriority: ${priority}\nCompeting context: ${competingContext || "None"}\nReturn JSON {strategySummary:string, recommendedAsk:string, leveragePoints:string[], emailDraft:string, objectionResponses:[{objection:string, reply:string}]}.`,
      temperature: 0.35,
      thinkingLevel: "medium",
    });
    if (parsed?.emailDraft && parsed?.strategySummary) {
      playbook = {
        strategySummary: String(parsed.strategySummary),
        recommendedAsk: String(parsed.recommendedAsk || playbook.recommendedAsk),
        leveragePoints: Array.isArray(parsed.leveragePoints) ? parsed.leveragePoints.map(String).slice(0, 4) : playbook.leveragePoints,
        emailDraft: String(parsed.emailDraft),
        objectionResponses: Array.isArray(parsed.objectionResponses)
          ? parsed.objectionResponses.slice(0, 3).map((o: any) => ({
              objection: String(o.objection || ""),
              reply: String(o.reply || ""),
            }))
          : playbook.objectionResponses,
      };
    }

    await recordProductEvent(db, userId, "feature_used", "/outcomes", "offer_negotiation_copilot");
    return NextResponse.json({
      playbook,
      summary: {
        annualCash: base + bonus,
        currency,
      },
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.issues[0]?.message || "Invalid negotiation request." }, { status: 400 });
    }
    const requestId = logApiFailure("/api/career-os/negotiate", e);
    return NextResponse.json({ error: "Could not build negotiation script right now.", requestId }, { status: 500 });
  }
}

import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { buildMentorSynthesis, fetchFullCareerContext } from "@/lib/mentor-context";
import { logApiFailure } from "@/lib/server-error";
import { supabaseAdmin } from "@/lib/supabase-server";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const db = supabaseAdmin();
    const today = new Date().toISOString().slice(0, 10);

    const [ctx, contactsRes] = await Promise.all([
      fetchFullCareerContext(db, userId),
      db
        .from("career_contacts")
        .select("id,full_name,company,next_follow_up,referral_status")
        .eq("user_id", userId),
    ]);

    const synthesis = buildMentorSynthesis(ctx);
    const apps = ctx.savedJobs;
    const contacts = contactsRes.data || [];
    const memoriesCount = ctx.memories.length;

    const dueApp = apps.find((a) => a.follow_up_date && a.follow_up_date <= today);
    const unscoredApp = apps.find((a) => !a.fit_report);
    const dueContact = contacts.find((c: any) => c.next_follow_up && c.next_follow_up <= today);
    const activeOffer = ctx.activeOffer;

    const primaryRec = synthesis.recommendations[0];
    let priority = {
      label: "TODAY’S 10-MINUTE LEVERAGE MOVE",
      headline: `${synthesis.topRoadmapStep.title} — close ${synthesis.topSkill} for ${synthesis.topJob.title}.`,
      reason: `Why selected: ${primaryRec?.why || ""} Expected hiring impact: ${primaryRec?.hiringImpact || ""}`.trim(),
      expectedHiringImpact: primaryRec?.hiringImpact || `Lifts match score toward 85%+ across ${synthesis.position.targetRole} openings.`,
      timeRequired: primaryRec?.timeRequired || synthesis.timeRequired,
      nextAction: primaryRec?.nextAction || `Start "${synthesis.topCourse.title}" and build "${synthesis.topProject.title}" during Week 1.`,
      confidenceLevel: primaryRec?.confidenceLevel || synthesis.confidenceLevel,
      ctaLabel: primaryRec?.ctaLabel || "Open Learning Hub",
      href: primaryRec?.href || "/learning",
    };

    if (activeOffer) {
      priority = {
        label: "OFFER DEADLINE PRIORITY",
        headline: `Build your negotiation script for ${activeOffer.role_title} at ${activeOffer.company}.`,
        reason: activeOffer.deadline
          ? `Decision deadline is ${activeOffer.deadline}. Calibrate your counter-offer using your ${memoriesCount} Career Memory proof points.`
          : "Review total cash, equity, and pushback responses before signing.",
        expectedHiringImpact: "Protects total cash, equity, and scope seniority before final acceptance.",
        timeRequired: "25 minutes today",
        nextAction: `Open Negotiation Copilot and log your target band for ${activeOffer.company}.`,
        confidenceLevel: synthesis.confidenceLevel,
        ctaLabel: "Open Negotiation Copilot",
        href: "/outcomes",
      };
    } else if (dueApp) {
      priority = {
        label: "FOLLOW-UP DUE TODAY",
        headline: `Follow up on ${dueApp.role_title} at ${dueApp.company}.`,
        reason: `Your scheduled follow-up (${dueApp.follow_up_date}) is due. A concise 3-sentence check-in citing ${synthesis.topSkill} keeps momentum warm.`,
        expectedHiringImpact: "Re-engages recruiter attention on a warm saved opportunity before the hiring slate closes.",
        timeRequired: "10 minutes today",
        nextAction: `Send a 3-sentence update on ${dueApp.role_title} referencing your ${synthesis.topSkill} proof.`,
        confidenceLevel: "High (90%)",
        ctaLabel: "Open role details",
        href: `/applications?focus=${dueApp.id}`,
      };
    } else if (dueContact) {
      priority = {
        label: "RELATIONSHIP PRIORITY",
        headline: `Check in with ${dueContact.full_name}${dueContact.company ? ` (${dueContact.company})` : ""}.`,
        reason: `Follow-up due ${dueContact.next_follow_up}. Warm referrals yield 2–3x higher interview conversion than cold applications.`,
        expectedHiringImpact: "Moves warm referral outreach forward across your target companies.",
        timeRequired: "10 minutes today",
        nextAction: `Send a brief check-in to ${dueContact.full_name} sharing one concrete update.`,
        confidenceLevel: "High (88%)",
        ctaLabel: "Draft outreach",
        href: "/network",
      };
    } else if (unscoredApp) {
      priority = {
        label: "EVIDENCE CHECK",
        headline: `Score your fit for ${unscoredApp.role_title} at ${unscoredApp.company}.`,
        reason: "Maps must-have requirements against your profile and Career Memory so you tailor the right proof before applying.",
        expectedHiringImpact: "Reveals exact ATS keyword and skill gaps before you submit or interview.",
        timeRequired: "5 minutes today",
        nextAction: `Run 1-click fit scoring on ${unscoredApp.role_title} at ${unscoredApp.company}.`,
        confidenceLevel: synthesis.confidenceLevel,
        ctaLabel: "Run role fit check",
        href: `/applications?focus=${unscoredApp.id}`,
      };
    } else if (memoriesCount < 2) {
      priority = {
        label: "COMPOUND YOUR PROOF",
        headline: `Save 1 quantified outcome demonstrating ${synthesis.topSkill} to Career Memory.`,
        reason: `Anchored proof raises your Career Score (${synthesis.position.careerScore}/100) and fuels tailored resumes and STAR interview rounds.`,
        expectedHiringImpact: "Converts unverified skills into concrete recruiter-ready STAR evidence.",
        timeRequired: "15 minutes today",
        nextAction: `Log 1 outcome for ${synthesis.topProject.title} in Career Memory.`,
        confidenceLevel: synthesis.confidenceLevel,
        ctaLabel: "Capture a win",
        href: "/career-os",
      };
    }

    return NextResponse.json({
      brief: {
        ...priority,
        stats: {
          activeRoles: apps.length,
          dueFollowUps:
            apps.filter((a) => a.follow_up_date && a.follow_up_date <= today).length +
            contacts.filter((c: any) => c.next_follow_up && c.next_follow_up <= today).length,
          memoriesCount,
        },
        position: synthesis.position,
        analysisSteps: synthesis.analysisSteps,
        topSkill: synthesis.topSkill,
        topCourse: synthesis.topCourse,
        topProject: synthesis.topProject,
        topRoadmapStep: synthesis.topRoadmapStep,
        topJob: synthesis.topJob,
        skillGaps: synthesis.skillGaps,
        confidenceLevel: synthesis.confidenceLevel,
        timeRequired: synthesis.timeRequired,
        signalsReviewed: synthesis.signalsReviewed,
        recommendations: synthesis.recommendations,
        gamification: synthesis.gamification,
        skillTree: synthesis.skillTree,
      },
    });
  } catch (e) {
    const requestId = logApiFailure("/api/mentor-brief", e);
    return NextResponse.json({ error: "Could not load mentor brief.", requestId }, { status: 500 });
  }
}

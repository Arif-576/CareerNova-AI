import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { logApiFailure } from "@/lib/server-error";

export type WorkspaceNotification = {
  id: string;
  title: string;
  body: string;
  href: string;
  severity: "urgent" | "warn" | "info";
  category: string;
  dateLabel: string;
};

export async function GET() {
  try {
    if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY) {
      return NextResponse.json({ error: "Authentication is not configured." }, { status: 503 });
    }
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const db = supabaseAdmin();
    const today = new Date().toISOString().slice(0, 10);
    const inSevenDays = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);

    const [profileRes, appsRes, contactsRes, missionsRes, offersRes] = await Promise.all([
      db.from("profiles").select("display_name,dream_career").eq("user_id", userId).maybeSingle(),
      db
        .from("job_applications")
        .select("id,company,role_title,status,follow_up_date,fit_report,job_description")
        .eq("user_id", userId)
        .not("status", "in", "(rejected,withdrawn)"),
      db
        .from("career_contacts")
        .select("id,full_name,company,next_follow_up")
        .eq("user_id", userId),
      db
        .from("daily_missions")
        .select("id,title,status,action_href")
        .eq("user_id", userId)
        .eq("mission_date", today)
        .eq("status", "pending"),
      db
        .from("offers")
        .select("id,company,role_title,deadline,status")
        .eq("user_id", userId),
    ]);

    for (const r of [profileRes, appsRes, contactsRes, missionsRes, offersRes]) {
      if (r.error) throw r.error;
    }

    const notifications: WorkspaceNotification[] = [];

    for (const offer of offersRes.data || []) {
      if (
        offer.deadline &&
        offer.deadline <= inSevenDays &&
        (offer.status === "considering" || offer.status === "negotiating")
      ) {
        notifications.push({
          id: `offer:${offer.id}:${offer.deadline}`,
          title: `Offer deadline approaching: ${offer.company}`,
          body: `${offer.role_title} decision is due by ${offer.deadline}.`,
          href: "/outcomes",
          severity: offer.deadline <= today ? "urgent" : "warn",
          category: "Offer",
          dateLabel: offer.deadline <= today ? "Due today" : `By ${offer.deadline}`,
        });
      }
    }

    for (const app of appsRes.data || []) {
      if (app.follow_up_date && app.follow_up_date <= today) {
        notifications.push({
          id: `app-followup:${app.id}:${app.follow_up_date}`,
          title: `Follow up with ${app.company}`,
          body: `${app.role_title} follow-up was scheduled for ${app.follow_up_date}.`,
          href: `/applications?focus=${app.id}`,
          severity: app.follow_up_date < today ? "urgent" : "warn",
          category: "Application",
          dateLabel: app.follow_up_date < today ? "Overdue" : "Due today",
        });
      } else if (app.job_description?.trim() && !app.fit_report) {
        notifications.push({
          id: `app-fit:${app.id}`,
          title: `Run fit check: ${app.role_title}`,
          body: `${app.company} has a saved job description ready for evidence review.`,
          href: `/applications?focus=${app.id}`,
          severity: "info",
          category: "Role fit",
          dateLabel: "Ready",
        });
      }
    }

    for (const contact of contactsRes.data || []) {
      if (contact.next_follow_up && contact.next_follow_up <= today) {
        notifications.push({
          id: `contact:${contact.id}:${contact.next_follow_up}`,
          title: `Reconnect with ${contact.full_name}`,
          body: contact.company
            ? `Scheduled follow-up at ${contact.company} (${contact.next_follow_up}).`
            : `Scheduled follow-up (${contact.next_follow_up}).`,
          href: "/network",
          severity: contact.next_follow_up < today ? "urgent" : "warn",
          category: "Network CRM",
          dateLabel: contact.next_follow_up < today ? "Overdue" : "Due today",
        });
      }
    }

    const pendingMissions = missionsRes.data || [];
    if (pendingMissions.length > 0) {
      notifications.push({
        id: `missions:${today}:${pendingMissions.length}`,
        title: `${pendingMissions.length} daily mission${pendingMissions.length === 1 ? "" : "s"} remaining`,
        body: pendingMissions[0]?.title || "Check today’s plan on your dashboard.",
        href: "/dashboard",
        severity: "info",
        category: "Daily loop",
        dateLabel: "Today",
      });
    }

    if (!profileRes.data?.dream_career) {
      notifications.push({
        id: "profile:dream_career",
        title: "Add your target career direction",
        body: "Set your dream career and skills so Nova tailors role fit and simulator feedback.",
        href: "/profile",
        severity: "info",
        category: "Profile",
        dateLabel: "Setup",
      });
    }

    return NextResponse.json({ notifications: notifications.slice(0, 15) });
  } catch (e) {
    const requestId = logApiFailure("/api/notifications", e);
    return NextResponse.json(
      { error: "Could not load notifications.", requestId },
      { status: 500 },
    );
  }
}

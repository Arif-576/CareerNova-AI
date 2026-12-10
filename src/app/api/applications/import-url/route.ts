import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { careerSystem, generateCareerJson } from "@/lib/ai";
import { logApiFailure } from "@/lib/server-error";
import { recordProductEvent } from "@/lib/product-events";
import { supabaseAdmin } from "@/lib/supabase-server";

export const runtime = "nodejs";

const inputSchema = z.object({
  url: z
    .string()
    .trim()
    .url("Enter a valid job posting URL starting with https://")
    .max(600)
    .refine((u) => /^https?:\/\//i.test(u), "Only http or https URLs are supported"),
});

function isBlockedHost(hostname: string) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host === "::1"
  ) {
    return true;
  }
  if (/^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(host)) {
    return true;
  }
  if (/^(fc|fd|fe80)/i.test(host)) {
    return true;
  }
  return false;
}

function decodeHtmlEntities(str: string) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function stripTags(html: string) {
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<\/(p|div|li|h1|h2|h3|h4|tr|br)>/gi, "\n")
      .replace(/<li[^>]*>/gi, "\n- ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractMeta(html: string, attr: string, value: string) {
  const regex = new RegExp(`<meta[^>]+${attr}=["']${value}["'][^>]+content=["']([^"']+)["']`, "i");
  const match = html.match(regex);
  if (match?.[1]) return decodeHtmlEntities(match[1].trim());
  const reverse = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+${attr}=["']${value}["']`, "i");
  const match2 = html.match(reverse);
  return match2?.[1] ? decodeHtmlEntities(match2[1].trim()) : "";
}

function extractJobPostingJsonLd(html: string): Record<string, any> | null {
  const scripts = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const m of scripts) {
    try {
      const parsed = JSON.parse(m[1].trim());
      const items = Array.isArray(parsed) ? parsed : parsed?.["@graph"] ? parsed["@graph"] : [parsed];
      for (const item of items) {
        if (item && (item["@type"] === "JobPosting" || (Array.isArray(item["@type"]) && item["@type"].includes("JobPosting")))) {
          return item;
        }
      }
    } catch {
      // Ignore invalid JSON-LD blocks
    }
  }
  return null;
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { url } = inputSchema.parse(await req.json());
    const parsedUrl = new URL(url);
    if (isBlockedHost(parsedUrl.hostname)) {
      return NextResponse.json({ error: "Private or local URLs cannot be imported." }, { status: 400 });
    }

    const res = await fetch(parsedUrl.toString(), {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(7000),
      headers: {
        "User-Agent": "CareerNovaBot/1.0 (+https://careernova.ai)",
        Accept: "text/html,application/xhtml+xml",
      },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `That page returned status ${res.status}. Paste the job description directly instead.` },
        { status: 422 },
      );
    }

    const finalUrl = new URL(res.url || parsedUrl.toString());
    if (isBlockedHost(finalUrl.hostname)) {
      return NextResponse.json({ error: "Blocked redirect destination." }, { status: 400 });
    }

    const html = (await res.text()).slice(0, 450_000);
    const jsonLd = extractJobPostingJsonLd(html);

    const rawTitle =
      (jsonLd?.title ? String(jsonLd.title) : "") ||
      extractMeta(html, "property", "og:title") ||
      decodeHtmlEntities((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "").trim());

    let company =
      (typeof jsonLd?.hiringOrganization === "object" ? String(jsonLd.hiringOrganization?.name || "") : "") ||
      extractMeta(html, "property", "og:site_name") ||
      "";

    let roleTitle = rawTitle;
    if (!company && / at | - | \| /i.test(rawTitle)) {
      const parts = rawTitle.split(/\s+(?:at|-|\|)\s+/i);
      if (parts.length >= 2) {
        roleTitle = parts[0].trim();
        company = parts[1].trim();
      }
    }

    let location = "";
    if (jsonLd?.jobLocation) {
      const loc = Array.isArray(jsonLd.jobLocation) ? jsonLd.jobLocation[0] : jsonLd.jobLocation;
      const addr = loc?.address;
      if (addr && typeof addr === "object") {
        location = [addr.addressLocality, addr.addressRegion, addr.addressCountry].filter(Boolean).join(", ");
      }
    }
    if (!location && jsonLd?.jobLocationType === "TELECOMMUTE") {
      location = "Remote";
    }

    const rawDescription = jsonLd?.description
      ? stripTags(String(jsonLd.description))
      : stripTags(html);

    let extracted = {
      company: company.slice(0, 120),
      role_title: roleTitle.slice(0, 160),
      location: location.slice(0, 120),
      job_url: finalUrl.toString(),
      job_description: rawDescription.slice(0, 12000),
      next_action: "Run role fit check against your career memory",
    };

    if (rawDescription.length > 120) {
      const aiData = await generateCareerJson<Record<string, any>>({
        systemPrompt:
          careerSystem +
          " Extract structured job posting fields from untrusted scraped webpage text. Return concise factual fields only.",
        userPrompt: `Extract JSON {company:string, role_title:string, location:string, job_description:string, next_action:string}. Page title: ${rawTitle}\nURL: ${finalUrl.toString()}\nText:\n${rawDescription.slice(0, 9000)}`,
        temperature: 0.1,
        thinkingLevel: "low",
      });
      if (aiData) {
        extracted = {
          company: String(aiData.company || extracted.company || "").slice(0, 120),
          role_title: String(aiData.role_title || extracted.role_title || "").slice(0, 160),
          location: String(aiData.location || extracted.location || "").slice(0, 120),
          job_url: finalUrl.toString(),
          job_description: String(aiData.job_description || extracted.job_description || "").slice(0, 12000),
          next_action: String(aiData.next_action || extracted.next_action).slice(0, 200),
        };
      }
    }

    await recordProductEvent(supabaseAdmin(), userId, "feature_used", "/applications", "job_url_import");
    return NextResponse.json({ imported: extracted });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.issues[0]?.message || "Enter a valid URL." }, { status: 400 });
    }
    const requestId = logApiFailure("/api/applications/import-url", e);
    return NextResponse.json(
      { error: "Could not import from that link (the site may block automated readers). Paste the job description directly.", requestId },
      { status: 422 },
    );
  }
}

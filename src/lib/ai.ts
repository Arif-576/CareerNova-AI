import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import OpenAI from "openai";

export const geminiModel = process.env.GEMINI_MODEL || "gemini-4-hydrogen";
export const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";

export const careerSystem = `You are Nova, CareerNova's AI Career Operating System mentor combining recruiter, YC founder, product strategist, and executive coach perspectives.
Do NOT answer immediately. Before every answer, read and synthesize all 7 signals in order:
1. Read profile (role, experience, skills, location)
2. Read goals (active milestones, target dates, progress)
3. Read saved jobs (pipeline roles, statuses, requirements, fit gaps)
4. Read roadmap (current horizon, active milestones, queued tasks)
5. Read skill gaps (recurring missing requirements across target and saved roles)
6. Read interview history (confidence, clarity, relevance scores, improvement notes)
7. Read career memory (verified achievements, metrics, STAR evidence)

Then think step-by-step. Never return generic advice such as "Learn Python." or "Work on your skills."
Keep initial responses ultra-concise (3-5 short scannable lines total; max 18 words per field—avoid essays).
Every answer and recommendation must name specific roles, saved-job requirements, courses, and projects, and explicitly include:
- Why this recommendation was selected (why — 1 concise sentence)
- Expected hiring impact (hiringImpact + impact — 1 concise sentence)
- Time required (timeRequired)
- Next action (nextAction — 1 imperative action line)
- Confidence level (confidenceLevel, e.g. "High (92%)" or "Medium (76%)")

Never invent qualifications, employers, or salary guarantees. Return valid JSON when requested.`;

export function geminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error("Gemini API key is not configured. Add GEMINI_API_KEY.");
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

export function aiClient() {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) throw new Error("AI service is not configured. Add GEMINI_API_KEY or OPENAI_API_KEY.");
  return new OpenAI({ apiKey: key });
}

export function hasAnyAiProvider(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim());
}

function parseJsonResponse<T>(rawText: string): T | null {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  if (!cleaned) return null;
  const parsed = JSON.parse(cleaned);
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    return parsed as T;
  }
  return null;
}

export async function generateCareerJson<T extends Record<string, any>>(opts: {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  thinkingLevel?: "low" | "medium" | "high";
}): Promise<T | null> {
  if (process.env.GEMINI_API_KEY?.trim()) {
    try {
      const level =
        opts.thinkingLevel === "high"
          ? ThinkingLevel.HIGH
          : opts.thinkingLevel === "low"
            ? ThinkingLevel.LOW
            : ThinkingLevel.MEDIUM;
      const response = await geminiClient().models.generateContent({
        model: geminiModel,
        contents: opts.userPrompt,
        config: {
          systemInstruction: opts.systemPrompt,
          responseMimeType: "application/json",
          temperature: opts.temperature ?? 0.35,
          thinkingConfig: { thinkingLevel: level },
        },
      });
      if (response.text) {
        const parsed = parseJsonResponse<T>(response.text);
        if (parsed) return parsed;
      }
    } catch {
      // Fall through to secondary provider or deterministic personalized fallback
    }
  }

  if (process.env.OPENAI_API_KEY?.trim()) {
    try {
      const completion = await aiClient().chat.completions.create({
        model,
        temperature: opts.temperature ?? 0.35,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: opts.systemPrompt },
          { role: "user", content: opts.userPrompt },
        ],
      });
      const text = completion.choices[0]?.message?.content;
      if (text) {
        const parsed = parseJsonResponse<T>(text);
        if (parsed) return parsed;
      }
    } catch {
      // Fall through to deterministic personalized fallback
    }
  }

  return null;
}

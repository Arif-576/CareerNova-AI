import { logApiFailure } from "@/lib/server-error";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { aiClient, careerSystem, model } from "@/lib/ai";
import { supabaseAdmin } from "@/lib/supabase-server";
import { recordProductEvent } from "@/lib/product-events";

const schema = z.object({
  mode: z.enum(["analysis", "matches", "roadmap", "interview", "coach"]),
  profile: z.record(z.string(), z.unknown()).optional(),
  goal: z.string().max(1000).optional(),
  input: z.string().min(1).max(12000),
  horizon: z.enum(["30 days", "90 days", "6 months", "1 year"]).optional(),
  tone: z.enum(["coach", "recruiter", "founder", "friend"]).optional(),
  questionType: z.enum(["behavioral", "hr", "technical", "mock"]).optional(),
});
const instructions: Record<string, string> = {
  analysis: "Analyze strengths, gaps, opportunities and risks. Return JSON with summary, careerReadiness (0-100), skillsScore (0-100), strengths[], gaps[], opportunities[], risks[], actions[{title,reason,priority}].",
  matches: "Suggest 10 plausible roles from user's context. Return JSON matches[{title,score (0-100),salary (include geography caveat),difficulty (Foundational|Intermediate|Advanced),skills[],description}]. Treat salary as rough research leads, never guarantees.",
  roadmap: "Create a practical sequenced plan for the requested horizon. Return JSON with goal, horizon, milestones[{title,period,why,tasks[{title,description,minutes,deliverable}]}], firstStep.",
  interview: "Act as a thoughtful interviewer. Evaluate the answer to the specified question and offer one follow-up. Treat the text before ANSWER as the selected question. Return JSON with confidence, clarity, relevance (all 0-100), feedback, whatWorked[], improve[], strongerExample, followUp.",
  coach: "Respond in the requested tone. Be personal, kind and candid, with at most three next steps. Return JSON with response, nextSteps[], oneQuestion.",
};
export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = schema.parse(await req.json());
    const db=supabaseAdmin();
    const { data: profile } = await db.from("profiles").select("*").eq("user_id", userId).maybeSingle();
    let careerMemory:unknown[]=[];
    if(body.mode==="interview"){
      const memoriesResult=await db.from("career_memories").select("category,title,detail,evidence").eq("user_id",userId).order("updated_at",{ascending:false}).limit(30);
      if(memoriesResult.error&&memoriesResult.error.code!=="42P01")throw memoriesResult.error;
      careerMemory=memoriesResult.data||[];
    }
    const prompt = [`MODE: ${body.mode}`, `TONE: ${body.tone || "coach"}`, `USER PROFILE: ${JSON.stringify(body.profile || profile || {})}`, ...(body.mode==="interview"?[`CAREER MEMORY EVIDENCE: ${JSON.stringify(careerMemory)}`]:[]), `GOAL: ${body.goal || body.horizon || "Not specified"}`, `USER INPUT: ${body.input}`, instructions[body.mode]].join("\n\n");
    const result = await aiClient().chat.completions.create({ model, temperature: 0.5, response_format: { type: "json_object" }, messages: [{ role: "system", content: careerSystem }, { role: "user", content: prompt }] });
    const text = result.choices[0]?.message?.content;
    if (!text) throw new Error("The AI response was empty");
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid AI response");
    if (body.mode === "analysis" || body.mode === "matches") { const { error } = await supabaseAdmin().from("career_assessments").insert({ user_id: userId, kind: body.mode, result: parsed }); if (error) throw error; }
    if (body.mode === "roadmap") { const { error } = await supabaseAdmin().from("roadmaps").insert({ user_id: userId, goal: body.input, horizon: body.horizon || "90 days", roadmap: parsed }); if (error) throw error; }
    if (body.mode === "interview") { const { error } = await db.from("interview_sessions").insert({ user_id: userId, role: "Interview practice", question: body.input.split(" ANSWER: ")[0].replace("QUESTION: ", ""), answer: body.input.split(" ANSWER: ")[1] || body.input, evaluation: parsed }); if (error) throw error; }
    if(body.mode==="interview")await recordProductEvent(db,userId,"feature_used","/interview","interview_practice");
    if(body.mode==="analysis"||body.mode==="matches")await recordProductEvent(db,userId,"feature_used","/career",body.mode);
    return NextResponse.json({ result: parsed });
  } catch (e) {
    if(e instanceof z.ZodError)return NextResponse.json({error:e.issues[0]?.message||"Check your request and try again."},{status:400});
    const requestId=logApiFailure("/api/coach",e);return NextResponse.json({error:"Nova could not complete that request right now. Please try again.",requestId},{status:502});
  }
}

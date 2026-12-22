import { normalizeCourseCompletionTitle } from "@/lib/data-safety";
import { apiDatabaseErrorResponse } from "@/lib/server-error";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getStorageStatus, supabaseAdmin } from "@/lib/supabase-server";
import { recordProductEvent } from "@/lib/product-events";

const memorySchema = z.object({ action:z.literal("memory.create"), category:z.enum(["achievement","strength","preference","story","constraint","feedback"]), title:z.string().trim().min(2).max(160), detail:z.string().trim().min(2).max(4000), evidence:z.string().max(2000).optional(), tags:z.array(z.string().max(40)).max(12).optional() });
const memoryPinSchema = z.object({ action:z.literal("memory.pin"), id:z.string().uuid(), pinned:z.boolean() });
const memoryDeleteSchema = z.object({ action:z.literal("memory.delete"), id:z.string().uuid() });
const safeLinkedInUrl=z.string().trim().url().max(500).refine(value=>/^https?:\/\//i.test(value),"Use an http or https LinkedIn URL");
const contactSchema = z.object({ action:z.literal("contact.create"), full_name:z.string().trim().min(1).max(160), company:z.string().trim().max(160).optional(), role_title:z.string().trim().max(160).optional(), email:z.string().email().max(254).or(z.literal("")).optional(), linkedin_url:safeLinkedInUrl.or(z.literal("")).optional(), relationship:z.enum(["Recruiter","Hiring manager","Peer","Mentor","Alumni","Other"]).optional(), notes:z.string().max(2000).optional(), next_follow_up:z.string().date().optional() });
const interactionSchema = z.object({ action:z.literal("interaction.create"), contact_id:z.string().uuid(), interaction_type:z.enum(["message","meeting","referral","thank_you","follow_up","note"]), summary:z.string().trim().min(2).max(2000) });
const contactUpdateSchema = z.object({ action:z.literal("contact.update"),id:z.string().uuid(),referral_status:z.enum(["none","requested","offered","submitted","declined"]).optional(),next_follow_up:z.string().date().nullable().optional() });
const offerSchema = z.object({ action:z.literal("offer.create"), application_id:z.string().uuid().nullable().optional(), company:z.string().trim().min(1).max(120), role_title:z.string().trim().min(1).max(160), status:z.enum(["considering","negotiating","accepted","declined","expired"]).optional(), base_salary:z.number().min(0).max(100000000).nullable().optional(), bonus:z.number().min(0).max(100000000).nullable().optional(), currency:z.string().regex(/^[A-Z]{3}$/).optional(), equity:z.string().max(300).optional(), location:z.string().max(160).optional(), deadline:z.string().date().nullable().optional(), notes:z.string().max(4000).optional() });
const offerUpdateSchema = z.object({ action:z.literal("offer.update"),id:z.string().uuid(),status:z.enum(["considering","negotiating","accepted","declined","expired"]).optional(),notes:z.string().max(4000).optional() });
const outcomeSchema = z.object({ action:z.literal("interview.outcome"), id:z.string().uuid(), outcome:z.enum(["unreported","advanced","rejected","offer","withdrew"]), interview_stage:z.enum(["practice","screen","technical","onsite","final"]).optional(), application_id:z.string().uuid().nullable().optional(), outcome_notes:z.string().max(2000).optional(), feedback_used:z.boolean().optional() });
const schema=z.discriminatedUnion("action",[memorySchema,memoryPinSchema,memoryDeleteSchema,contactSchema,interactionSchema,contactUpdateSchema,offerSchema,offerUpdateSchema,outcomeSchema]);

export async function GET(req:Request){
  try{
    const {userId}=await auth(); if(!userId)return NextResponse.json({error:"Unauthorized"},{status:401});
    const db=supabaseAdmin(),since=new Date(Date.now()-30*86_400_000).toISOString();
    const query=new URL(req.url).searchParams.get("q")?.trim().toLowerCase()||"";
    const [memories,contacts,interactions,offers,interviews,applications,events]=await Promise.all([
      db.from("career_memories").select("*").eq("user_id",userId).order("updated_at",{ascending:false}),
      db.from("career_contacts").select("*").eq("user_id",userId).order("next_follow_up",{ascending:true,nullsFirst:false}),
      db.from("contact_interactions").select("*").eq("user_id",userId).order("occurred_at",{ascending:false}),
      db.from("offers").select("*").eq("user_id",userId).order("updated_at",{ascending:false}),
      db.from("interview_sessions").select("id,role,question,evaluation,created_at,application_id,interview_stage,outcome,outcome_notes,feedback_used").eq("user_id",userId).order("created_at",{ascending:false}),
      db.from("job_applications").select("id,status,company,role_title").eq("user_id",userId),
      db.from("job_application_events").select("event_type,created_at").eq("user_id",userId).gte("created_at",since),
    ]);
    for(const r of [memories,contacts,interactions,offers,interviews,applications,events])if(r.error)throw r.error;
    const ms=memories.data||[],cs=contacts.data||[],is=interactions.data||[],os=offers.data||[],ivs=interviews.data||[],aps=applications.data||[],es=events.data||[];
    const sortedMemories=[...ms].sort((a:any,b:any)=>Number(Boolean(b.pinned))-Number(Boolean(a.pinned)));
    const visibleMemories=query?sortedMemories.filter((m:any)=>`${m.title||""} ${m.detail||""} ${m.evidence||""} ${m.category||""} ${Array.isArray(m.tags)?m.tags.join(" "):""}`.toLowerCase().includes(query)):sortedMemories;
    const active=aps.filter(a=>!["rejected","withdrawn"].includes(a.status));
    const feedback=ivs.filter(i=>i.feedback_used).length;
    const healthParts={
      consistency:Math.min(100,es.length*7), pipeline:aps.length?Math.round(active.length/aps.length*100):0,
      interviewPractice:Math.min(100,ivs.filter(i=>i.interview_stage==="practice").length*15), relationships:Math.min(100,cs.length*10+is.length*4), careerMemory:Math.min(100,ms.length*12),
    };
    const healthScore=Math.round(healthParts.consistency*.30+healthParts.pipeline*.25+healthParts.interviewPractice*.20+healthParts.relationships*.15+healthParts.careerMemory*.10);
    const realInterviews=ivs.filter(i=>i.interview_stage!=="practice"&&i.application_id);
    const reported=realInterviews.filter(i=>i.outcome!=="unreported").length;
    const byOutcome={advanced:realInterviews.filter(i=>i.outcome==="advanced").length,rejected:realInterviews.filter(i=>i.outcome==="rejected").length,offers:realInterviews.filter(i=>i.outcome==="offer").length,unreported:realInterviews.filter(i=>i.outcome==="unreported").length};
    const weekly=new Map<string,{week:string;sessions:number;advanced:number;offers:number;avgScore:number;scoreCount:number}>();
    for(const i of ivs){const date=new Date(i.created_at),monday=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate()-((date.getUTCDay()+6)%7))),week=monday.toISOString().slice(0,10),row=weekly.get(week)||{week,sessions:0,advanced:0,offers:0,avgScore:0,scoreCount:0};if(i.interview_stage==="practice")row.sessions++;if(i.outcome==="advanced")row.advanced++;if(i.outcome==="offer")row.offers++;const score=Number(i.evaluation?.confidence);if(Number.isFinite(score)){row.avgScore+=score;row.scoreCount++}weekly.set(week,row)}
    const interviewTrend=[...weekly.values()].sort((a,b)=>a.week.localeCompare(b.week)).slice(-12).map(w=>({...w,avgScore:w.scoreCount?Math.round(w.avgScore/w.scoreCount):null}));
    const followUps=cs.filter(c=>c.next_follow_up&&c.next_follow_up<=new Date().toISOString().slice(0,10)).length;
    const status = getStorageStatus();
    return NextResponse.json({storageMode:status.mode,durable:status.durable,memories:visibleMemories,contacts:cs,interactions:is,offers:os,interviews:ivs,applications:aps,health:{score:healthScore,parts:healthParts,actions30d:es.length,openRoles:active.length,networkFollowUps:followUps},interviewSummary:{total:ivs.length,feedbackUsed:feedback,reportedOutcomes:reported,byOutcome,trend:interviewTrend},outcomes:{applications:aps.length,interviews:realInterviews.length,offers:os.length,accepted:os.filter(o=>o.status==="accepted").length,conversion:aps.length?Math.round(realInterviews.length/aps.length*100):0}});
  }catch(e){return apiDatabaseErrorResponse("/api/career-os GET",e,"Could not load your career records. Please try again.")}
}

export async function POST(req:Request){
  try{
    const {userId}=await auth();if(!userId)return NextResponse.json({error:"Unauthorized"},{status:401});
    const body=schema.parse(await req.json()),db=supabaseAdmin(); let result:any;
    if(body.action==="memory.create"){
      if(body.category==="achievement"&&body.title.startsWith("Completed ")){
        const {data:existingMemories,error:dupErr}=await db.from("career_memories").select("id,title,detail,evidence,category,created_at").eq("user_id",userId).eq("category","achievement");
        if(dupErr)throw dupErr;
        const targetKey=normalizeCourseCompletionTitle(body.title);
        const dup=(existingMemories||[]).find((m:any)=>normalizeCourseCompletionTitle(String(m.title||""))===targetKey);
        if(dup){
          const status=getStorageStatus();
          return NextResponse.json({result:dup,alreadyCompleted:true,xpAwarded:0,storageMode:status.mode,durable:status.durable},{status:200});
        }
      }
      const {data,error}=await db.from("career_memories").insert({user_id:userId,category:body.category,title:body.title,detail:body.detail,evidence:body.evidence||"",tags:body.tags||[],pinned:false}).select().single();if(error)throw error;result=data
    }
    else if(body.action==="memory.pin"){const {data,error}=await db.from("career_memories").update({pinned:body.pinned,updated_at:new Date().toISOString()}).eq("id",body.id).eq("user_id",userId).select().maybeSingle();if(error)throw error;if(!data)return NextResponse.json({error:"Memory not found"},{status:404});result=data}
    else if(body.action==="memory.delete"){const {error}=await db.from("career_memories").delete().eq("id",body.id).eq("user_id",userId);if(error)throw error;result={deleted:body.id}}
    else if(body.action==="contact.create"){const {action,...values}=body;const {data,error}=await db.from("career_contacts").insert({user_id:userId,...values}).select().single();if(error)throw error;result=data}
    else if(body.action==="interaction.create"){const {data:contact,error:contactError}=await db.from("career_contacts").select("id").eq("id",body.contact_id).eq("user_id",userId).maybeSingle();if(contactError)throw contactError;if(!contact)return NextResponse.json({error:"Contact not found"},{status:404});const {action,...values}=body;const {data,error}=await db.from("contact_interactions").insert({user_id:userId,...values}).select().single();if(error)throw error;await db.from("career_contacts").update({last_contacted_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",body.contact_id).eq("user_id",userId);result=data}
    else if(body.action==="contact.update"){const {id,action,...values}=body;const {data,error}=await db.from("career_contacts").update({...values,updated_at:new Date().toISOString()}).eq("id",id).eq("user_id",userId).select().maybeSingle();if(error)throw error;if(!data)return NextResponse.json({error:"Contact not found"},{status:404});result=data}
    else if(body.action==="offer.create"){if(body.application_id){const {data:app,error:appError}=await db.from("job_applications").select("id").eq("id",body.application_id).eq("user_id",userId).maybeSingle();if(appError)throw appError;if(!app)return NextResponse.json({error:"Application not found"},{status:404})}const {action,...values}=body;const {data,error}=await db.from("offers").insert({user_id:userId,...values}).select().single();if(error)throw error;if(body.application_id)await db.from("job_applications").update({status:"offer",updated_at:new Date().toISOString()}).eq("id",body.application_id).eq("user_id",userId);result=data}
    else if(body.action==="offer.update"){const {id,action,...values}=body;const {data,error}=await db.from("offers").update({...values,updated_at:new Date().toISOString()}).eq("id",id).eq("user_id",userId).select().maybeSingle();if(error)throw error;if(!data)return NextResponse.json({error:"Offer not found"},{status:404});if(data.application_id&&values.status){const nextStatus=values.status==="accepted"||values.status==="declined"||values.status==="expired"?"offer":"offer";await db.from("job_applications").update({status:nextStatus,updated_at:new Date().toISOString()}).eq("id",data.application_id).eq("user_id",userId)}result=data}
    else if(body.action==="interview.outcome"){const {id,action:_,application_id,...values}=body;if(application_id){const {data:app,error:appError}=await db.from("job_applications").select("id").eq("id",application_id).eq("user_id",userId).maybeSingle();if(appError)throw appError;if(!app)return NextResponse.json({error:"Application not found"},{status:404})}const {data,error}=await db.from("interview_sessions").update({...values,...(application_id!==undefined?{application_id}:{})}).eq("id",id).eq("user_id",userId).select().maybeSingle();if(error)throw error;if(!data)return NextResponse.json({error:"Interview session not found"},{status:404});if(application_id&&values.interview_stage&&values.interview_stage!=="practice"){const nextStatus=values.outcome==="offer"?"offer":values.outcome==="rejected"?"rejected":values.outcome==="withdrew"?"withdrawn":"interview";await db.from("job_applications").update({status:nextStatus,updated_at:new Date().toISOString()}).eq("id",application_id).eq("user_id",userId)}result=data}
    const feature=body.action.startsWith("memory")?"career_memory":body.action.startsWith("contact")||body.action.startsWith("interaction")?"network_crm":body.action.startsWith("offer")?"offer_tracker":"interview_intelligence";
    await recordProductEvent(db,userId,"feature_used",feature==="network_crm"?"/network":feature==="offer_tracker"?"/outcomes":feature==="interview_intelligence"?"/interview-intelligence":"/career-os",feature);
    const status = getStorageStatus();
    return NextResponse.json({result,alreadyCompleted:false,storageMode:status.mode,durable:status.durable},{status:201});
  }catch(e){if(e instanceof z.ZodError)return NextResponse.json({error:e.issues[0]?.message||"Check the record and try again."},{status:400});return apiDatabaseErrorResponse("/api/career-os POST",e,"Could not save this career record. Please try again.")}
}

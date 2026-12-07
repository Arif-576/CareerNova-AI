import { logApiFailure } from "@/lib/server-error";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase-server";
import { recordJobEvent } from "@/lib/job-events";
import { scoreOpportunity } from "@/lib/opportunity-score";
import { recordProductEvent } from "@/lib/product-events";

const statuses = ["researching", "ready", "applied", "interview", "offer", "rejected", "withdrawn"] as const;
const safeJobUrl = z.string().trim().url().refine((value) => /^https?:\/\//i.test(value), "Job URLs must use http or https");
const createSchema = z.object({
  company: z.string().trim().min(1).max(120),
  role_title: z.string().trim().min(1).max(160),
  job_url: safeJobUrl.or(z.literal("")).default(""),
  location: z.string().max(120).default(""),
  status: z.enum(statuses).default("researching"),
  job_description: z.string().max(20000).default(""),
  notes: z.string().max(5000).default(""),
  next_action: z.string().max(300).default(""),
  follow_up_date: z.string().date().nullable().default(null),
});
async function currentUser(){return (await auth()).userId;}

export async function GET(){
  try {
    const userId=await currentUser();
    if(!userId)return NextResponse.json({error:"Unauthorized"},{status:401});
    const {data,error}=await supabaseAdmin().from("job_applications").select("*").eq("user_id",userId).order("updated_at",{ascending:false});
    if(error)throw error;
    return NextResponse.json({applications:(data||[]).map((application)=>({...application,...scoreOpportunity(application)}))});
  } catch{return NextResponse.json({error:"We could not load your saved roles. Please try again."},{status:500});}
}

export async function POST(req:Request){
  try {
    const userId=await currentUser();
    if(!userId)return NextResponse.json({error:"Unauthorized"},{status:401});
    const input=createSchema.parse(await req.json());
    const db=supabaseAdmin();
    const {data,error}=await db.from("job_applications").insert({user_id:userId,...input,applied_at:input.status==="applied"?new Date().toISOString():null}).select().single();
    if(error)throw error;
    await recordJobEvent(db,userId,"role_added",data.id,{status:data.status});
    await recordProductEvent(db,userId,"application_created","/applications","job_search");
    await recordProductEvent(db,userId,"feature_used","/applications","job_search");
    return NextResponse.json({application:{...data,...scoreOpportunity(data)}},{status:201});
  } catch(e){if(e instanceof z.ZodError)return NextResponse.json({error:e.issues[0]?.message||"Check the role details and try again."},{status:400});return NextResponse.json({error:"We could not save this role. Please try again."},{status:500});}
}

export async function PATCH(req:Request){
  try {
    const userId=await currentUser();
    if(!userId)return NextResponse.json({error:"Unauthorized"},{status:401});
    const patchSchema=z.object({id:z.string().uuid(),company:z.string().trim().min(1).max(120).optional(),role_title:z.string().trim().min(1).max(160).optional(),job_url:safeJobUrl.or(z.literal("")).optional(),location:z.string().max(120).optional(),status:z.enum(statuses).optional(),job_description:z.string().max(20000).optional(),notes:z.string().max(5000).optional(),next_action:z.string().max(300).optional(),follow_up_date:z.string().date().nullable().optional()});
    const {id,...changes}=patchSchema.parse(await req.json());
    const update={...changes,updated_at:new Date().toISOString(),...(changes.status==="applied"?{applied_at:new Date().toISOString()}:{})};
    const db=supabaseAdmin();
    const {data,error}=await db.from("job_applications").update(update).eq("id",id).eq("user_id",userId).select().single();
    if(error?.code==="PGRST116")return NextResponse.json({error:"That saved role could not be found."},{status:404});
    if(error)throw error;
    if(changes.status)await recordJobEvent(db,userId,"stage_changed",id,{to:changes.status});
    if(changes.next_action)await recordJobEvent(db,userId,"next_action_changed",id,{});
    if(changes.status||changes.next_action)await recordProductEvent(db,userId,"feature_used","/applications","job_search");
    return NextResponse.json({application:{...data,...scoreOpportunity(data)}});
  } catch(e){if(e instanceof z.ZodError)return NextResponse.json({error:e.issues[0]?.message||"Check the role details and try again."},{status:400});return NextResponse.json({error:"We could not update this role. Please try again."},{status:500});}
}

export async function DELETE(req:Request){
  try {
    const userId=await currentUser();
    if(!userId)return NextResponse.json({error:"Unauthorized"},{status:401});
    const {id}=z.object({id:z.string().uuid()}).parse(await req.json());
    const {error}=await supabaseAdmin().from("job_applications").delete().eq("id",id).eq("user_id",userId);
    if(error)throw error;
    return NextResponse.json({ok:true});
  } catch(e){if(e instanceof z.ZodError)return NextResponse.json({error:e.issues[0]?.message||"Check the role details and try again."},{status:400});const requestId=logApiFailure("/api/applications DELETE",e);return NextResponse.json({error:"We could not delete this role. Please try again.",requestId},{status:500});}
}

import { logApiFailure } from "@/lib/server-error";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { recordJobEvent } from "@/lib/job-events";
import { recordProductEvent } from "@/lib/product-events";
import { scoreOpportunity } from "@/lib/opportunity-score";
import { supabaseAdmin } from "@/lib/supabase-server";

function today(){return new Date().toISOString().slice(0,10)}
export async function GET(){
  try{
    const {userId}=await auth();if(!userId)return NextResponse.json({error:"Unauthorized"},{status:401});
    const db=supabaseAdmin(),date=today();
    const {data:existing,error:existingError}=await db.from("daily_missions").select("*").eq("user_id",userId).eq("mission_date",date).order("created_at");
    if(existingError)throw existingError;
    if(existing?.length)return NextResponse.json({missions:existing,date});
    const {data:jobs,error:jobsError}=await db.from("job_applications").select("*").eq("user_id",userId).not("status","in","(rejected,withdrawn)").order("updated_at",{ascending:false});
    if(jobsError)throw jobsError;
    const roles=[...(jobs||[])].sort((a,b)=>(scoreOpportunity(b).score??-1)-(scoreOpportunity(a).score??-1));
    const picked=new Set<string>();
    const missions:Array<Record<string,unknown>>=[];
    const add=(key:string,title:string,rationale:string,actionType:string,href:string,minutes:number,appId:string|null=null)=>{if(missions.length<3&&!picked.has(key)){picked.add(key);missions.push({user_id:userId,mission_date:date,mission_key:key,application_id:appId,title,rationale,action_type:actionType,action_href:href,estimated_minutes:minutes})}};
    const due=roles.find(j=>j.follow_up_date&&j.follow_up_date<=date);
    const unscored=roles.find(j=>j.job_description?.trim()&&!j.fit_report);
    const noNext=roles.find(j=>!j.next_action?.trim());
    const interview=roles.find(j=>j.status==="interview");
    if(due)add(`followup_${due.id}`,`Follow up with ${due.company}`,`A follow-up is due for ${due.role_title}. Keep the conversation moving.`,"followup",`/applications?focus=${due.id}`,10,due.id);
    if(unscored)add(`fit_${unscored.id}`,`Check your evidence for ${unscored.role_title}`,"Compare the saved requirements with experience you have actually shared.","fit",`/applications?focus=${unscored.id}`,8,unscored.id);
    if(interview)add(`interview_${interview.id}`,`Practice for ${interview.company}`,"Turn one role-specific interview theme into a clear story.","interview","/interview",12,interview.id);
    if(noNext)add(`next_${noNext.id}`,`Choose the next move for ${noNext.company}`,"A clear next action makes this opportunity easier to advance.","next_action",`/applications?focus=${noNext.id}`,5,noNext.id);
    if(!roles.length)add("first_role","Save one role worth pursuing","Start with a real job post so the plan is anchored to a live opportunity.","add_role","/applications",10);
    if(missions.length<3&&roles.length){const top=roles[0];add(`review_${top.id}`,`Review your ${top.company} application`,`Check whether the stage and follow-up plan still match what happened.`,"review",`/applications?focus=${top.id}`,5,top.id)}
    if(missions.length<3)add("gap_practice","Strengthen one role-relevant skill","Use the gaps across saved roles to pick a small practice task.","skills","/insights",15);
    const {error:insertError}=await db.from("daily_missions").upsert(missions,{onConflict:"user_id,mission_date,mission_key",ignoreDuplicates:true});
    if(insertError)throw insertError;
    const {data,error}=await db.from("daily_missions").select("*").eq("user_id",userId).eq("mission_date",date).order("created_at");
    if(error)throw error;
    return NextResponse.json({missions:data||[],date});
  }catch(e){const requestId=logApiFailure("/api/missions",e);return NextResponse.json({error:"Could not load daily missions. Please try again.",requestId},{status:500})}
}
export async function PATCH(req:Request){
  try{
    const {userId}=await auth();if(!userId)return NextResponse.json({error:"Unauthorized"},{status:401});
    const {id,status}=z.object({id:z.string().uuid(),status:z.enum(["completed","skipped"])}).parse(await req.json());
    const db=supabaseAdmin();
    const {data:before,error:lookupError}=await db.from("daily_missions").select("*").eq("id",id).eq("user_id",userId).maybeSingle();
    if(lookupError)throw lookupError;
    if(!before)return NextResponse.json({error:"Mission not found"},{status:404});
    const {data,error}=await db.from("daily_missions").update({status,completed_at:status==="completed"?new Date().toISOString():null}).eq("id",id).eq("user_id",userId).select().single();
    if(error)throw error;
    if(status==="completed"&&before.status!=="completed"){await recordJobEvent(db,userId,"mission_completed",before.application_id,{action_type:before.action_type});await recordProductEvent(db,userId,"feature_used","/dashboard","daily_missions")}
    return NextResponse.json({mission:data});
  }catch(e){if(e instanceof z.ZodError)return NextResponse.json({error:e.issues[0]?.message||"Check the mission update and try again."},{status:400});const requestId=logApiFailure("/api/missions PATCH",e);return NextResponse.json({error:"Could not update this mission. Please try again.",requestId},{status:500})}
}

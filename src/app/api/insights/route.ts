import { logApiFailure } from "@/lib/server-error";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { scoreOpportunity } from "@/lib/opportunity-score";
import { supabaseAdmin } from "@/lib/supabase-server";

export async function GET(){
  try{
    const {userId}=await auth();if(!userId)return NextResponse.json({error:"Unauthorized"},{status:401});
    const db=supabaseAdmin(),since=new Date(Date.now()-30*86_400_000).toISOString();
    const [appsResult,eventsResult]=await Promise.all([
      db.from("job_applications").select("id,company,role_title,status,job_description,next_action,updated_at,fit_report").eq("user_id",userId).order("updated_at",{ascending:false}),
      db.from("job_application_events").select("event_type,created_at").eq("user_id",userId).gte("created_at",since).order("created_at"),
    ]);
    if(appsResult.error)throw appsResult.error;if(eventsResult.error)throw eventsResult.error;
    const apps=appsResult.data||[],events=eventsResult.data||[];
    const stages:Record<string,number>={researching:0,ready:0,applied:0,interview:0,offer:0,rejected:0,withdrawn:0};
    const gaps=new Map<string,{requirement:string;count:number;roles:string[]}>();
    for(const app of apps){stages[app.status]=(stages[app.status]||0)+1;for(const req of app.fit_report?.requirements||[]){const gap=req.gap||(!req.evidence?"Evidence not yet shared":"");if(!gap)continue;const key=String(req.requirement||gap).trim().toLowerCase();const old=gaps.get(key)||{requirement:String(req.requirement||gap),count:0,roles:[]};old.count++;if(!old.roles.includes(app.role_title))old.roles.push(app.role_title);gaps.set(key,old)}}
    const opportunities=apps.map(app=>({...app,...scoreOpportunity(app)})).sort((a,b)=>(b.score??-1)-(a.score??-1));
    const activity=Array.from({length:30},(_,i)=>{const date=new Date(Date.now()-(29-i)*86_400_000).toISOString().slice(0,10);return {date,count:events.filter(e=>e.created_at.slice(0,10)===date).length}});
    const skillGaps=[...gaps.values()].sort((a,b)=>b.count-a.count).slice(0,8);
    return NextResponse.json({stages,opportunities,skillGaps,activity,totals:{roles:apps.length,scored:apps.filter(a=>a.fit_report).length,interviews:stages.interview,offers:stages.offer,actions30d:events.length}});
  }catch(e){const requestId=logApiFailure("/api/insights",e);return NextResponse.json({error:"Could not load your job search analytics. Please try again.",requestId},{status:500})}
}

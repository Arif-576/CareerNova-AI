import { logApiFailure } from "@/lib/server-error";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";

const dayMs=86_400_000;
function mondayStart(date:Date){const day=(date.getUTCDay()+6)%7;const monday=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate()-day));return monday}
export async function GET(){
  try{
    const {userId}=await auth();if(!userId)return NextResponse.json({error:"Unauthorized"},{status:401});
    const now=new Date(),start=mondayStart(now),end=new Date(start.getTime()+7*dayMs),previousStart=new Date(start.getTime()-7*dayMs);
    const startDate=start.toISOString().slice(0,10),endDate=end.toISOString().slice(0,10);
    const db=supabaseAdmin();
    const [eventsResult,previousResult,appsResult,missionsResult]=await Promise.all([
      db.from("job_application_events").select("event_type,details,created_at").eq("user_id",userId).gte("created_at",start.toISOString()).lt("created_at",end.toISOString()),
      db.from("job_application_events").select("id",{count:"exact",head:true}).eq("user_id",userId).gte("created_at",previousStart.toISOString()).lt("created_at",start.toISOString()),
      db.from("job_applications").select("id,status,fit_report,company,role_title").eq("user_id",userId),
      db.from("daily_missions").select("id,status").eq("user_id",userId).eq("status","completed").gte("mission_date",startDate).lt("mission_date",endDate),
    ]);
    for(const result of [eventsResult,previousResult,appsResult,missionsResult])if(result.error)throw result.error;
    const events=eventsResult.data||[],apps=appsResult.data||[],missions=missionsResult.data||[];
    const tally=(type:string)=>events.filter(e=>e.event_type===type).length;
    const pipeline={researching:0,ready:0,applied:0,interview:0,offer:0,closed:0};
    for(const app of apps){if(app.status in pipeline && app.status!=="rejected"&&app.status!=="withdrawn")pipeline[app.status as keyof typeof pipeline]++;else if(app.status==="rejected"||app.status==="withdrawn")pipeline.closed++}
    const missionCount=missionsResult.data?.length||0;
    const report:Record<string,any>={weekStart:startDate,weekEnd:new Date(end.getTime()-dayMs).toISOString().slice(0,10),generatedAt:now.toISOString(),rolesAdded:tally("role_added"),stageChanges:tally("stage_changed"),fitReviews:tally("fit_reviewed"),copilotDrafts:tally("copilot_generated"),missionsCompleted:missionCount,actionsLogged:events.length,previousWeekActions:previousResult.count||0,activeRoles:apps.filter(a=>!["rejected","withdrawn"].includes(a.status)).length,interviews:pipeline.interview,offers:pipeline.offer,pipeline};
    report.summary=report.actionsLogged===0?"No job-search actions are saved for this week yet. Pick one mission to get moving.":`This week you logged ${report.actionsLogged} job-search actions, added ${report.rolesAdded} roles, and completed ${report.missionsCompleted} daily missions.`;
    const {error:saveError}=await db.from("weekly_reports").upsert({user_id:userId,week_start:startDate,report,updated_at:now.toISOString()},{onConflict:"user_id,week_start"});
    if(saveError)throw saveError;
    return NextResponse.json({report});
  }catch(e){const requestId=logApiFailure("/api/weekly-report",e);return NextResponse.json({error:"Could not load your weekly progress report. Please try again.",requestId},{status:500})}
}

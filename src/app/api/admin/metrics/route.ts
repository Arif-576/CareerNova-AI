import { logApiFailure } from "@/lib/server-error";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { isCareerNovaAdmin } from "@/lib/admin-access";
import { supabaseAdmin } from "@/lib/supabase-server";

const DAY=86_400_000;
const dateKey=(date:Date)=>date.toISOString().slice(0,10);
const mondayKey=(date:Date)=>dateKey(new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate()-((date.getUTCDay()+6)%7))));
export async function GET(){
  try{
    const {userId}=await auth();if(!userId)return NextResponse.json({error:"Unauthorized"},{status:401});if(!isCareerNovaAdmin(userId))return NextResponse.json({error:"Forbidden"},{status:403});
    const db=supabaseAdmin(),now=new Date(),since=new Date(now.getTime()-90*DAY).toISOString(),today=dateKey(now),sevenDays=new Date(now.getTime()-7*DAY).toISOString();
    const [eventsResult,appResult,interviewResult,goalResult,feedbackResult]=await Promise.all([
      db.from("product_events").select("user_id,event_name,route,feature,step,created_at").gte("created_at",since).order("created_at"),
      db.from("job_applications").select("id",{count:"exact",head:true}),
      db.from("interview_sessions").select("id",{count:"exact",head:true}).neq("interview_stage","practice"),
      db.from("goals").select("id",{count:"exact",head:true}).eq("progress",100),
      db.from("product_feedback").select("rating,category,message,route,created_at",{count:"exact"}).order("created_at",{ascending:false}).limit(20),
    ]);
    for(const r of [eventsResult,appResult,interviewResult,goalResult,feedbackResult])if(r.error)throw r.error;
    const events=eventsResult.data||[],people=new Map<string,{first:string;last:string;days:Set<string>;pageDays:Set<string>}>();
    for(const e of events){const day=e.created_at.slice(0,10),p=people.get(e.user_id)||{first:e.created_at,last:e.created_at,days:new Set<string>(),pageDays:new Set<string>()};if(e.created_at<p.first)p.first=e.created_at;if(e.created_at>p.last)p.last=e.created_at;p.days.add(day);if(e.event_name==="page_view")p.pageDays.add(day);people.set(e.user_id,p)}
    const activeOn=(day:string)=>new Set(events.filter(e=>e.event_name==="page_view"&&e.created_at.slice(0,10)===day).map(e=>e.user_id));
    const dau=activeOn(today).size,wau=new Set(events.filter(e=>e.event_name==="page_view"&&e.created_at>=sevenDays).map(e=>e.user_id)).size;
    const daily=Array.from({length:30},(_,i)=>{const day=dateKey(new Date(now.getTime()-(29-i)*DAY));return{date:day,users:activeOn(day).size}});
    const weekly=Array.from({length:12},(_,i)=>{const week=mondayKey(new Date(now.getTime()-(11-i)*7*DAY)),start=new Date(`${week}T00:00:00.000Z`),end=new Date(start.getTime()+7*DAY);return{week,users:new Set(events.filter(e=>e.event_name==="page_view"&&e.created_at>=start.toISOString()&&e.created_at<end.toISOString()).map(e=>e.user_id)).size}});
    const matured=[1,7,30].map(days=>{const cohort=[...people.entries()].filter(([,p])=>now.getTime()-new Date(p.first).getTime()>=days*DAY),retained=cohort.filter(([,p])=>p.pageDays.has(dateKey(new Date(new Date(p.first).getTime()+days*DAY)))).length;return{days,users:cohort.length,retained,rate:cohort.length?Math.round(retained/cohort.length*100):null}});
    const cohortMap=new Map<string,{week:string;users:Set<string>;returned:Set<string>}>();for(const[id,p]of people){const cohortWeek=mondayKey(new Date(p.first)),cohort=cohortMap.get(cohortWeek)||{week:cohortWeek,users:new Set<string>(),returned:new Set<string>()};cohort.users.add(id);const start=new Date(`${cohortWeek}T00:00:00.000Z`),returnStart=dateKey(new Date(start.getTime()+7*DAY)),returnEnd=dateKey(new Date(start.getTime()+14*DAY));if(Date.now()>=new Date(`${returnEnd}T00:00:00.000Z`).getTime()&&[...p.pageDays].some(day=>day>=returnStart&&day<returnEnd))cohort.returned.add(id);cohortMap.set(cohortWeek,cohort)}
    const retentionCohorts=[...cohortMap.values()].sort((a,b)=>a.week.localeCompare(b.week)).filter(c=>new Date(`${c.week}T00:00:00.000Z`).getTime()+14*DAY<=now.getTime()).slice(-10).map(c=>({week:c.week,users:c.users.size,week1Retained:c.returned.size,week1Rate:c.users.size?Math.round(c.returned.size/c.users.size*100):0}));
    const lastSeen=[...people.values()].map(p=>Math.max(0,Math.floor((now.getTime()-new Date(p.last).getTime())/DAY)));
    const featureMap=new Map<string,{actions:number;users:Set<string>}>();for(const e of events.filter(e=>e.event_name==="feature_used")){const key=e.feature||e.route,entry=featureMap.get(key)||{actions:0,users:new Set<string>()};entry.actions++;entry.users.add(e.user_id);featureMap.set(key,entry)}
    const onboardUsers=new Map<string,{completedAt:string;firstRole:string|null;steps:Set<number>}>();for(const e of events){if(e.event_name==="onboarding_step_completed"&&e.step){const entry=onboardUsers.get(e.user_id)||{completedAt:"",firstRole:null,steps:new Set<number>()};entry.steps.add(e.step);onboardUsers.set(e.user_id,entry)}if(e.event_name==="onboarding_completed"){const entry=onboardUsers.get(e.user_id)||{completedAt:"",firstRole:null,steps:new Set<number>()};if(!entry.completedAt||e.created_at<entry.completedAt)entry.completedAt=e.created_at;onboardUsers.set(e.user_id,entry)}}
    for(const e of events.filter(e=>e.event_name==="application_created")){const entry=onboardUsers.get(e.user_id);if(entry?.completedAt&&e.created_at>=entry.completedAt&&new Date(e.created_at).getTime()-new Date(entry.completedAt).getTime()<=7*DAY&&(!entry.firstRole||e.created_at<entry.firstRole))entry.firstRole=e.created_at}
    const completedOnboard=[...onboardUsers.values()].filter(u=>u.completedAt).length,activated=[...onboardUsers.values()].filter(u=>u.completedAt&&u.firstRole).length;
    const feedback=feedbackResult.data||[],feedbackAverage=feedback.length?Math.round(feedback.reduce((n,f)=>n+f.rating,0)/feedback.length*10)/10:null;
    return NextResponse.json({asOf:now.toISOString(),definitions:{dau:"Distinct users with a page view today (UTC).",wau:"Distinct users with a page view in the trailing 7 days.",retention:"Exact day 1, 7, and 30 return among users first seen by product analytics; instrumentation began at launch.",activation:"First saved application within 7 days after first onboarding completion.",churn:"Among users seen by analytics in the last 90 days: last event 8+ days ago; dormant is 15+ days. This is a signal, not a prediction."},active:{dau,wau,daily,weekly},retention:{matured,cohorts:retentionCohorts},success:{applicationsTracked:appResult.count||0,interviewsTracked:interviewResult.count||0,goalsCompleted:goalResult.count||0,onboardingCompleted:completedOnboard,activated,activationRate:completedOnboard?Math.round(activated/completedOnboard*100):null},onboarding:{started:new Set(events.filter(e=>e.event_name==="page_view"&&e.route==="/onboarding").map(e=>e.user_id)).size,step1:new Set(events.filter(e=>e.event_name==="onboarding_step_completed"&&e.step===1).map(e=>e.user_id)).size,step2:new Set(events.filter(e=>e.event_name==="onboarding_step_completed"&&e.step===2).map(e=>e.user_id)).size,completed:completedOnboard},features:[...featureMap.entries()].map(([feature,v])=>({feature,actions:v.actions,users:v.users.size})).sort((a,b)=>b.users-a.users),churnRisk:{cooling:lastSeen.filter(d=>d>=4&&d<=7).length,atRisk:lastSeen.filter(d=>d>=8&&d<=14).length,dormant:lastSeen.filter(d=>d>=15).length,activeLast30:lastSeen.filter(d=>d<30).length},feedback:{count:feedbackResult.count||0,averageRating:feedbackAverage,recent:feedback.map(({rating,category,message,route,created_at})=>({rating,category,message,route,created_at}))}});
  }catch(e){const requestId=logApiFailure("/api/admin/metrics",e);return NextResponse.json({error:"Could not load metrics. Please try again.",requestId},{status:500})}
}

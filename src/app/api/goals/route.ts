import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiDatabaseErrorResponse } from "@/lib/server-error";
import { getStorageStatus, supabaseAdmin } from "@/lib/supabase-server";
import { recordProductEvent } from "@/lib/product-events";

const createSchema=z.object({title:z.string().trim().min(2).max(200),category:z.enum(["Get a job","Career switch","Promotion","Start a company","Other"]).default("Other"),target_date:z.string().date().nullable().optional(),description:z.string().trim().max(2000).default("")});
async function owner(){return (await auth()).userId}

export async function GET(){
  try{const uid=await owner();if(!uid)return NextResponse.json({error:"Unauthorized"},{status:401});const{data,error}=await supabaseAdmin().from("goals").select("*").eq("user_id",uid).order("created_at",{ascending:false});if(error)throw error;return NextResponse.json({goals:data||[]})}
  catch(e){return apiDatabaseErrorResponse("/api/goals GET",e,"We could not load your goals. Please try again.")}
}
export async function POST(req:Request){
  try{const uid=await owner();if(!uid)return NextResponse.json({error:"Unauthorized"},{status:401});const body=createSchema.parse(await req.json()),db=supabaseAdmin(),{data,error}=await db.from("goals").insert({user_id:uid,...body,progress:0}).select().single();if(error)throw error;await recordProductEvent(db,uid,"feature_used","/goals","goals");const status=getStorageStatus();return NextResponse.json({goal:data,storageMode:status.mode,durable:status.durable},{status:201})}
  catch(e){if(e instanceof z.ZodError)return NextResponse.json({error:e.issues[0]?.message||"Check the goal details."},{status:400});return apiDatabaseErrorResponse("/api/goals POST",e,"We could not save this goal. Please try again.")}
}
export async function PATCH(req:Request){
  try{const uid=await owner();if(!uid)return NextResponse.json({error:"Unauthorized"},{status:401});const body=z.object({id:z.string().uuid(),progress:z.number().int().min(0).max(100)}).parse(await req.json()),db=supabaseAdmin(),{data:prior,error:priorError}=await db.from("goals").select("progress").eq("id",body.id).eq("user_id",uid).maybeSingle();if(priorError)throw priorError;if(!prior)return NextResponse.json({error:"Goal not found."},{status:404});const{data,error}=await db.from("goals").update({progress:body.progress,updated_at:new Date().toISOString()}).eq("id",body.id).eq("user_id",uid).select().single();if(error)throw error;await recordProductEvent(db,uid,"feature_used","/goals","goals");if(prior.progress<100&&body.progress===100)await recordProductEvent(db,uid,"goal_completed","/goals","goals");return NextResponse.json({goal:data})}
  catch(e){if(e instanceof z.ZodError)return NextResponse.json({error:e.issues[0]?.message||"Check the goal progress."},{status:400});return apiDatabaseErrorResponse("/api/goals PATCH",e,"We could not update this goal. Please try again.")}
}

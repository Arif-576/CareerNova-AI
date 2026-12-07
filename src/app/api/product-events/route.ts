import { logApiFailure } from "@/lib/server-error";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase-server";

const schema=z.discriminatedUnion("kind",[
  z.object({kind:z.literal("event"),event_name:z.enum(["page_view","feature_used","onboarding_step_completed"]),route:z.string().regex(/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/).max(120),feature:z.string().max(40).default(""),step:z.number().int().min(1).max(3).optional()}),
  z.object({kind:z.literal("feedback"),rating:z.number().int().min(1).max(5),category:z.enum(["onboarding","job_search","interview","networking","other"]),message:z.string().max(2000).default(""),route:z.string().regex(/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/).max(120)}),
]);

export async function POST(req:Request){
  try{
    const {userId}=await auth();if(!userId)return NextResponse.json({error:"Unauthorized"},{status:401});
    const body=schema.parse(await req.json()),db=supabaseAdmin();
    if(body.kind==="event"){
      const {error}=await db.from("product_events").insert({user_id:userId,event_name:body.event_name,route:body.route,feature:body.feature,step:body.step??null});
      if(error)throw error;
      return NextResponse.json({ok:true});
    }
    const [{error:feedbackError},{error:eventError}]=await Promise.all([
      db.from("product_feedback").insert({user_id:userId,rating:body.rating,category:body.category,message:body.message,route:body.route}),
      db.from("product_events").insert({user_id:userId,event_name:"feedback_submitted",route:body.route,feature:body.category}),
    ]);
    if(feedbackError)throw feedbackError;if(eventError)throw eventError;
    return NextResponse.json({ok:true},{status:201});
  }catch(e){if(e instanceof z.ZodError)return NextResponse.json({error:e.issues[0]?.message||"Check your feedback and try again."},{status:400});const requestId=logApiFailure("/api/product-events",e);return NextResponse.json({error:"Could not save this update. Please try again.",requestId},{status:500})}
}

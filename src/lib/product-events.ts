import type { SupabaseClient } from "@supabase/supabase-js";

export type ProductEventName="page_view"|"feature_used"|"onboarding_step_completed"|"onboarding_completed"|"application_created"|"goal_completed"|"feedback_submitted";

export async function recordProductEvent(db:SupabaseClient,userId:string,event_name:ProductEventName,route="",feature="",step?:number){
  const {error}=await db.from("product_events").insert({user_id:userId,event_name,route,feature,step:step??null});
  if(error)console.error("Product event recording failed",{event_name,code:error.code});
}

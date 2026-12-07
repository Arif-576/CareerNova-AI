import type { SupabaseClient } from "@supabase/supabase-js";

export async function recordJobEvent(
  db: SupabaseClient,
  userId: string,
  eventType: "role_added"|"stage_changed"|"fit_reviewed"|"copilot_generated"|"mission_completed"|"next_action_changed",
  applicationId: string|null,
  details: Record<string, unknown> = {},
) {
  const {error}=await db.from("job_application_events").insert({user_id:userId,application_id:applicationId,event_type:eventType,details});
  if(error) console.error("Could not record job-search event",error.message);
}

import { logApiFailure } from "@/lib/server-error";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase-server";

export async function POST(req:Request){
  try{
    const {userId}=await auth();if(!userId)return NextResponse.json({error:"Unauthorized"},{status:401});
    const {code}=z.object({code:z.string().regex(/^[a-f0-9]{20}$/i)}).parse(await req.json());
    const db=supabaseAdmin();
    const {data:owner,error:lookupError}=await db.from("referral_codes").select("user_id").eq("code",code).maybeSingle();
    if(lookupError)throw lookupError;
    if(!owner||owner.user_id===userId)return NextResponse.json({accepted:false});
    const {error}=await db.from("referrals").upsert({inviter_user_id:owner.user_id,invitee_user_id:userId,code,status:"joined"},{onConflict:"invitee_user_id",ignoreDuplicates:true});
    if(error)throw error;
    return NextResponse.json({accepted:true});
  }catch(e){if(e instanceof z.ZodError)return NextResponse.json({error:e.issues[0]?.message||"Check the invite code and try again."},{status:400});const requestId=logApiFailure("/api/referrals/accept",e);return NextResponse.json({error:"Could not apply this invite. Please try again.",requestId},{status:500})}
}

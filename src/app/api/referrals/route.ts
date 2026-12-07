import { logApiFailure } from "@/lib/server-error";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";

export async function GET(){
  try{
    const {userId}=await auth();if(!userId)return NextResponse.json({error:"Unauthorized"},{status:401});
    const db=supabaseAdmin();
    let {data:record,error}=await db.from("referral_codes").select("code").eq("user_id",userId).maybeSingle();
    if(error)throw error;
    if(!record){
      const code=crypto.randomUUID().replaceAll("-","").slice(0,20);
      const inserted=await db.from("referral_codes").upsert({user_id:userId,code},{onConflict:"user_id",ignoreDuplicates:true});
      if(inserted.error)throw inserted.error;
      const reread=await db.from("referral_codes").select("code").eq("user_id",userId).single();
      if(reread.error)throw reread.error;
      record=reread.data;
    }
    const {count,error:countError}=await db.from("referrals").select("id",{count:"exact",head:true}).eq("inviter_user_id",userId);
    if(countError)throw countError;
    return NextResponse.json({code:record.code,joined:count||0});
  }catch(e){const requestId=logApiFailure("/api/referrals",e);return NextResponse.json({error:"Could not load your invite link. Please try again.",requestId},{status:500})}
}

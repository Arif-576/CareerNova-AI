export function isCareerNovaAdmin(userId:string|null|undefined){
  if(!userId)return false;
  const allowlist=(process.env.CAREERNOVA_ADMIN_USER_IDS||"").split(",").map(id=>id.trim()).filter(Boolean);
  return allowlist.includes(userId);
}

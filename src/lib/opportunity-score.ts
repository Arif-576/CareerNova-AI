type Opportunity={fit_report?:{overallFit?:number}|null;job_description?:string;next_action?:string;updated_at?:string;status?:string};
export function scoreOpportunity(job:Opportunity,now=Date.now()){
  const fit=typeof job.fit_report?.overallFit==="number"?Math.max(0,Math.min(100,job.fit_report.overallFit)):null;
  const readiness=job.fit_report?100:job.job_description?.trim()?55:0;
  const ageDays=job.updated_at?Math.max(0,(now-new Date(job.updated_at).getTime())/86_400_000):30;
  const momentum=ageDays<=2?100:ageDays<=7?80:ageDays<=14?55:ageDays<=30?25:10;
  const nextAction=job.next_action?.trim()?100:0;
  if(fit===null||["rejected","withdrawn"].includes(job.status||""))return {score:null,components:{fit,readiness,momentum,nextAction}};
  const score=Math.round(fit*.6+readiness*.2+momentum*.1+nextAction*.1);
  return {score,components:{fit,readiness,momentum,nextAction}};
}

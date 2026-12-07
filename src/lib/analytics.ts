export function trackProductEvent(event_name:"feature_used"|"onboarding_step_completed",route:string,feature:string,step?:number){
  const cleanRoute=route.split("?")[0];
  void fetch("/api/product-events",{method:"POST",headers:{"Content-Type":"application/json"},keepalive:true,body:JSON.stringify({kind:"event",event_name,route:cleanRoute,feature,step})}).catch(()=>{});
}

"use client";
import {useEffect,useRef} from "react";
import {usePathname} from "next/navigation";

const featureFor=(pathname:string)=>{
  const root=pathname.split("/").filter(Boolean)[0]||"home";
  const known=new Set(["dashboard","applications","insights","career-os","network","interview-intelligence","outcomes","career","roadmap","resume","interview","goals","learning","profile","onboarding"]);
  return known.has(root)?root:"other";
};
export function ProductAnalytics(){const pathname=usePathname(),last=useRef("");useEffect(()=>{if(!pathname||last.current===pathname)return;last.current=pathname;const feature=featureFor(pathname);void fetch("/api/product-events",{method:"POST",headers:{"Content-Type":"application/json"},keepalive:true,body:JSON.stringify({kind:"event",event_name:"page_view",route:pathname,feature})}).catch(()=>{});},[pathname]);return null}

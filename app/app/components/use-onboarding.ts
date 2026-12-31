"use client";

import {useEffect,useState,useCallback} from "react";
import {onboarding} from "../../lib/stellar/onboarding";

export function useOnboarding(id:string,group?:string,attendee?:string){
  const [data,setData]=useState<Awaited<ReturnType<typeof onboarding>>>();
  const [error,setError]=useState("");
  const [attempt,setAttempt]=useState(0);
  const refresh=useCallback(()=>setAttempt(n=>n+1),[]);
  useEffect(()=>{
    let active=true;
    let timer:number|undefined;
    async function load(){
      try{
        const next=await onboarding(id,group,attendee);
        if(!active)return;
        setData(next);setError("");
        const waiting=next.community?.approved===false || (next.member && !next.member.approved);
        if(!next.closed)timer=window.setTimeout(load,Math.min(waiting?15000:1800000,next.remaining*1000+1000));
      }catch(e){
        if(active){setData(undefined);setError(e instanceof Error && /^(Invalid invitation|Event not found|Archived record)/.test(e.message)?e.message:"Unable to verify Testnet. Check your connection and retry.");}
      }
    }
    void load();
    window.addEventListener("online",refresh);
    return ()=>{active=false;clearTimeout(timer);window.removeEventListener("online",refresh);};
  },[id,group,attendee,attempt,refresh]);
  return {data,error,refresh};
}

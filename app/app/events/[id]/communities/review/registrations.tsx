"use client";

import { useCallback, useEffect, useState } from "react";
import {onboarding} from "../../../../../lib/stellar/onboarding";
import type { Community, Event } from "../../../../../lib/stellar/v2/types";
import { client, eventId } from "../../../../../lib/stellar/v2-client";
import {useWallet} from "../../../../components/wallet-badge";
import {Action} from "../../../../components/screen";
import TransactionAction from "../../../../components/transaction-action";

export default function Registrations({id}:{id:string}){
  const {address,network,open}=useWallet();
  const [event,setEvent]=useState<Event>();
  const [closed,setClosed]=useState(true);
  const [communityId,setCommunityId]=useState("");
  const [entry,setEntry]=useState<{key:string;record:Community}>();
  const selected=communityId.trim().toLowerCase();
  const community=entry?.key===selected?entry.record:undefined;
  const [error,setError]=useState("");
  const [recent,setRecent]=useState<{id:string;name:string;description:string;approved:boolean}[]>([]);
  useEffect(()=>{
    void fetch("/api/events/"+id+"/communities",{cache:"no-store"}).then(r=>{if(!r.ok) throw new Error(); return r.json();}).then(data=>setRecent(data.communities || [])).catch(()=>setError("Recent communities are unavailable. Use a community ID."));
  },[id]);
  useEffect(()=>{void onboarding(id).then(data=>{setEvent(data.event);setClosed(data.closed);}).catch(()=>setError("Could not load event."));},[id]);
  const lookup=useCallback(async(code:string)=>{
    const record=(await client().read_community({event_id:eventId(id),id:eventId(code)})).result.unwrap();
    setEntry({key:code,record});
    setError("");
    setRecent(rows=>rows.map(row=>row.id===code?{...row,approved:record.approved}:row));
  },[id]);
  useEffect(()=>{
    const code=new URLSearchParams(location.search).get("community");
    if(code && /^[a-f0-9]{64}$/.test(code)){
      setCommunityId(code);
      void lookup(code).catch(()=>setError("Could not verify registration."));
    }
  },[lookup]);
  const refresh=useCallback(()=>lookup(selected),[lookup,selected]);
  const prepare=useCallback(async(account:string)=>{
    if(account!==event?.organizer)throw new Error("Connect the organizer wallet.");
    return client(account).approve_community({event_id:eventId(id),community_id:eventId(selected)},{timeoutInSeconds:600});
  },[id,event,selected]);
  const base="/events/"+id;
  return (
    <div className="split" id="registrations">
    <section className="panel stack">
      <h2>Recent registrations</h2><p>Confirm the admin with the group before approving.</p>
      {recent.length>0?<ul className="list">{recent.map(item=><li key={item.id}>
        <div className="row"><h3>{item.name}</h3><span className="tag">{item.approved?"Approved":"Pending"}</span></div>
        {item.description && <p>{item.description}</p>}
        <button className="quiet" onClick={()=>{setCommunityId(item.id);setEntry(undefined);void lookup(item.id).catch(()=>setError("Could not verify registration."));document.getElementById("community-id")?.focus();}}>Inspect registration</button>
      </li>)}</ul>:<p>Use the ID shared by the community admin if their group isn’t listed.</p>}
      <Action quiet href={base}>View event</Action>
    </section>
    <section className="panel fields">
      <h2>Check registration</h2>
      <label htmlFor="community-id">Community ID</label><input id="community-id" value={communityId} onChange={e=>{setCommunityId(e.target.value);setEntry(undefined);}}/>
      <button onClick={()=>void refresh().catch(()=>setError("Community could not be found."))}>Look up community</button>
      {community && event && <><p className="address">Admin · {community.admin}</p><p className="tag">{community.approved?"Approved":"Awaiting approval"}</p>
      {!community.approved && !closed && (address!==event.organizer || network!=="Testnet"?<button onClick={open}>Connect organizer wallet</button>:<TransactionAction key={selected} label="Approve community" previewFor={event.organizer} storageKey={"community-approval:"+id+":"+selected}
        summary={"Approve community " + communityId + " managed by " + community.admin + "."} onConfirmed={refresh}
        prepare={prepare}/>)}
    </>}
    {error && <p role="alert">{error}</p>}
    </section></div>
  );
}

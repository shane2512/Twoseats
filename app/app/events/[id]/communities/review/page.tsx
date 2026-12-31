"use client";

import { use, useCallback, useEffect, useState } from "react";
import type { Community, Event } from "../../../../../lib/stellar/v2/types";
import { client, eventId } from "../../../../../lib/stellar/v2-client";
import {Screen,Action} from "../../../../components/screen";
import TransactionAction from "../../../../components/transaction-action";

export default function ReviewCommunity({params}: {params:Promise<{id:string}>}) {
  const {id}=use(params);
  const [event,setEvent]=useState<Event>();
  const [communityId,setCommunityId]=useState("");
  const [entry,setEntry]=useState<{key:string;record:Community}>();
  const selected=communityId.trim().toLowerCase();
  const community=entry?.key===selected?entry.record:undefined;
  useEffect(()=>{
    const code=new URLSearchParams(location.search).get("community");
    if(code && /^[a-f0-9]{64}$/.test(code))setCommunityId(code);
  },[]);
  const [error,setError]=useState("");
  const [recent,setRecent]=useState<{id:string;name:string;description:string;approved:boolean}[]>([]);
  useEffect(()=>{
    void fetch("/api/events/"+id+"/communities",{cache:"no-store"}).then(r=>{if(!r.ok) throw new Error(); return r.json();}).then(data=>setRecent(data.communities || [])).catch(()=>setError("Recent communities are unavailable. Use a community ID."));
  },[id]);
  useEffect(()=>{void client().read_event({event_id:eventId(id)}).then(tx=>setEvent(tx.result.unwrap())).catch(()=>setError("Could not load event."));},[id]);
  const refresh=useCallback(async()=>{
    const record=(await client().read_community({event_id:eventId(id),id:eventId(communityId.trim().toLowerCase())})).result.unwrap();
    setEntry({key:communityId.trim().toLowerCase(),record});
    setError("");
    setRecent(rows=>rows.map(row=>row.id===communityId.trim().toLowerCase()?{...row,approved:record.approved}:row));
  },[id,communityId]);
  const base="/events/"+id;
  return <Screen title="Review communities" label="Organizer · 03 / 03" back={[base+"/manage","Dashboard"]} lead="Check the admin wallet with the group before approving. A wallet alone cannot verify identity." art={3}>
    <div className="split">
    <section className="panel stack">
      <h2>Recent registrations</h2>
      {recent.length>0?<ul className="list">{recent.map(item=><li key={item.id}>
        <div className="row"><h3>{item.name}</h3><span className="tag">{item.approved?"Approved":"Pending"}</span></div>
        {item.description && <p>{item.description}</p>}
        <button className="quiet" onClick={()=>{setCommunityId(item.id);setEntry(undefined);document.getElementById("community-id")?.focus();}}>Select community</button>
      </li>)}</ul>:<p>Use the ID shared by the community admin if their group isn’t listed.</p>}
      <Action quiet href={base}>View event</Action>
    </section>
    <section className="panel fields">
      <h2>Check registration</h2>
      <label htmlFor="community-id">Community ID</label><input id="community-id" value={communityId} onChange={e=>{setCommunityId(e.target.value);setEntry(undefined);}}/>
      <button onClick={()=>void refresh().catch(()=>setError("Community could not be found."))}>Look up community</button>
      {community && event && <><p className="address">Admin · {community.admin}</p><p className="tag">{community.approved?"Approved":"Awaiting approval"}</p>
      {!community.approved && <TransactionAction key={selected} label="Review approval" storageKey={"community-approval:"+id+":"+selected}
        summary={"Approve community " + communityId + " managed by " + community.admin + "."} onConfirmed={refresh}
        prepare={async account=>{
          if(account!==event.organizer) throw new Error("Connect the organizer wallet.");
          return client(account).approve_community({event_id:eventId(id),community_id:eventId(communityId.trim().toLowerCase())},{timeoutInSeconds:600});
        }}/>}
    </>}
    {error && <p role="alert">{error}</p>}
    </section></div>
  </Screen>;
}

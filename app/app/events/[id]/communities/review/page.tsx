"use client";

import { use, useCallback, useEffect, useState } from "react";
import type { Community, Event } from "../../../../../lib/stellar/v2/types";
import { client, eventId } from "../../../../../lib/stellar/v2-client";
import TransactionAction from "../../../../components/transaction-action";

export default function ReviewCommunity({params}: {params:Promise<{id:string}>}) {
  const {id}=use(params);
  const [event,setEvent]=useState<Event>();
  const [communityId,setCommunityId]=useState("");
  const [community,setCommunity]=useState<Community>();
  const [error,setError]=useState("");
  const [recent,setRecent]=useState<{id:string;name:string;description:string;approved:boolean}[]>([]);
  useEffect(()=>{
    void fetch("/api/events/"+id+"/communities",{cache:"no-store"}).then(r=>{if(!r.ok) throw new Error(); return r.json();}).then(data=>setRecent(data.communities || [])).catch(()=>setError("Recent communities are unavailable. Use a community ID."));
  },[id]);
  useEffect(()=>{void client().read_event({event_id:eventId(id)}).then(tx=>setEvent(tx.result.unwrap())).catch(()=>setError("Could not load event."));},[id]);
  const refresh=useCallback(async()=>{
    const record=(await client().read_community({event_id:eventId(id),id:eventId(communityId.trim().toLowerCase())})).result.unwrap();
    setCommunity(record);
  },[id,communityId]);
  return <main><h1>Review a community</h1><p>Enter the community ID shared by its admin. A wallet approval does not verify identity.</p>
    {recent.length>0 && <section><h2>Recent registrations</h2><ul>{recent.map(item=><li key={item.id}><button onClick={()=>{setCommunityId(item.id);setCommunity(undefined);}}>{item.name} - {item.approved?"Approved":"Pending"}</button>{item.description && <p>{item.description}</p>}</li>)}</ul><p>Older registrations can be opened by ID.</p></section>}
    <label htmlFor="community-id">Community ID</label><input id="community-id" value={communityId} onChange={e=>{setCommunityId(e.target.value);setCommunity(undefined);}} />
    <button onClick={()=>void refresh().catch(()=>setError("Community could not be found."))}>Look up community</button>
    {community && event && <><p>Admin: {community.admin}</p><p>Status: {community.approved?"Approved":"Awaiting approval"}</p>
      {!community.approved && <TransactionAction label="Connect organizer wallet and review" storageKey={"community-approval:"+id+":"+communityId}
        summary={"Approve community " + communityId + " managed by " + community.admin + "."} onConfirmed={refresh}
        prepare={async account=>{
          if(account!==event.organizer) throw new Error("Connect the organizer wallet.");
          return client(account).approve_community({event_id:eventId(id),community_id:eventId(communityId.trim().toLowerCase())},{timeoutInSeconds:600});
        }}/>}
    </>}
    {error && <p role="alert">{error}</p>}
  </main>;
}

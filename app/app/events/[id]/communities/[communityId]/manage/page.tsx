"use client";

import { use, useCallback, useEffect, useState } from "react";
import { Api } from "@stellar/stellar-sdk/rpc";
import type { Community, Member } from "../../../../../../lib/stellar/v2/types";
import { client, eventId } from "../../../../../../lib/stellar/v2-client";
import { json, signIn } from "../../../../../../lib/stellar/session";
import {Screen,Action} from "../../../../../components/screen";
import {useWallet} from "../../../../../components/wallet-badge";
import TransactionAction from "../../../../../components/transaction-action";

export default function Members({params}: {params:Promise<{id:string;communityId:string}>}) {
  const {id,communityId}=use(params);
  const {address,network}=useWallet();
  return <Requests key={id+communityId+address+network} id={id} communityId={communityId}/>;
}

function Requests({id,communityId}:{id:string;communityId:string}){
  const [community,setCommunity]=useState<Community>();
  const [attendee,setAttendee]=useState("");
  const [found,setFound]=useState<{account:string;record:Member}>();
  const member=found?.account===attendee?found.record:undefined;
  const [loaded,setLoaded]=useState(false);
  const [error,setError]=useState("");
  const [recent,setRecent]=useState<{address:string;approved:boolean}[]>([]);
  useEffect(()=>{void (async()=>client().read_community({event_id:eventId(id),id:eventId(communityId)}))().then(tx=>setCommunity(tx.result.unwrap())).catch(()=>setError("Could not load community."));},[id,communityId]);
  const rejected=useCallback(async()=>{
    const tx=await client().read_member({event_id:eventId(id),attendee:attendee.trim()});
    if(!tx.simulation || !Api.isSimulationError(tx.simulation) || !tx.simulation.error.includes("Error(Contract, #3)")) {
      throw new Error("Could not verify the rejected membership state.");
    }
    setFound(undefined);
    setRecent(items=>items.filter(item=>item.address!==attendee));
  },[id,attendee]);
  const refresh=useCallback(async()=>{
    const value=(await client().read_member({event_id:eventId(id),attendee:attendee.trim()})).result.unwrap();
    if (Array.from(value.community, byte=>byte.toString(16).padStart(2,"0")).join("") !== communityId) throw new Error("This member requested another community.");
    setFound({account:attendee,record:value});
    setError("");
    setRecent(items=>items.map(item=>item.address===attendee?{...item,approved:value.approved}:item));
  },[id,attendee,communityId]);
  const base="/events/"+id;
  return <Screen title="Manage members" label="Community admin · 02 / 02" back={[base,"Event"]} lead="Sign in to see your group’s requests, or look up an attendee by wallet address." art={3}>
    <div className="split">
    <section className="panel stack">
    <h2>Member requests</h2>
    {community && <><span className="tag">{community.approved?"Approved community":"Awaiting organizer approval"}</span>
      <p className="address">Admin · {community.admin}</p></>}
    <button onClick={()=>void (async()=>{
      try {
        const account=await signIn();
        if(account!==community?.admin)throw new Error("Use this community’s admin wallet.");
        const data=await json(await fetch("/api/events/"+id+"/communities/"+communityId+"/members",{cache:"no-store"}));
        setRecent(data.members); setLoaded(true); setError("");
      } catch(error) {setError(error instanceof Error?error.message:"Could not load requests.");}
    })()}>{loaded?"Refresh requests":"Sign in to load requests"}</button>
    {loaded && !recent.length && <p>No recent requests found.</p>}
    {recent.length>0 && <ul className="list">{recent.map(item=><li key={item.address}>
      <p className="address">{item.address}</p>
      <button className="quiet" onClick={()=>{setAttendee(item.address);setFound(undefined);document.getElementById("attendee")?.focus();}}>{item.approved?"Approved":"Pending"} · Select wallet</button>
    </li>)}</ul>}
    <Action quiet href={base}>View event</Action></section>
    <section className="panel fields"><h2>Check a request</h2>
    <label htmlFor="attendee">Attendee wallet</label><input id="attendee" value={attendee} onChange={e=>{setAttendee(e.target.value.trim());setFound(undefined);}}/>
    <button onClick={()=>void refresh().catch(()=>setError("Membership request could not be found for this group."))}>Find request</button>
    {community && member && <><p>Membership status: {member.approved?"Approved":"Pending"}.</p>
      {!member.approved && <TransactionAction key={"approve"+attendee} label="Review approval" storageKey={"approve-member:"+id+":"+attendee}
        summary={"Approve " + attendee + " for community " + communityId + "."} onConfirmed={refresh}
        prepare={async account=>{
          if(account!==community.admin) throw new Error("Connect the community admin wallet.");
          return client(account).approve_member({event_id:eventId(id),community_id:eventId(communityId),attendee:attendee.trim()},{timeoutInSeconds:600});
        }}/>}
      {!member.approved && <TransactionAction key={"reject"+attendee} label="Review rejection" storageKey={"reject-member:"+id+":"+attendee}
        summary={"Reject the pending request from " + attendee + "."} onConfirmed={rejected}
        prepare={async account=>{
          if(account!==community.admin) throw new Error("Connect the community admin wallet.");
          return client(account).reject_member({event_id:eventId(id),community_id:eventId(communityId),attendee:attendee.trim()},{timeoutInSeconds:600});
        }}/>}
    </>}
    {error && <p role="alert">{error}</p>}
    </section></div>
  </Screen>;
}

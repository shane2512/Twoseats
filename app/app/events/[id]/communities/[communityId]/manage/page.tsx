"use client";

import { use, useCallback, useEffect, useState } from "react";
import { Api } from "@stellar/stellar-sdk/rpc";
import type { Community, Member } from "../../../../../../lib/stellar/v2/types";
import { client, eventId } from "../../../../../../lib/stellar/v2-client";
import { json, signIn } from "../../../../../../lib/stellar/session";
import TransactionAction from "../../../../../components/transaction-action";

export default function Members({params}: {params:Promise<{id:string;communityId:string}>}) {
  const {id,communityId}=use(params);
  const [community,setCommunity]=useState<Community>();
  const [attendee,setAttendee]=useState("");
  const [member,setMember]=useState<Member>();
  const [error,setError]=useState("");
  const [recent,setRecent]=useState<{address:string;approved:boolean}[]>([]);
  useEffect(()=>{void client().read_community({event_id:eventId(id),id:eventId(communityId)}).then(tx=>setCommunity(tx.result.unwrap())).catch(()=>setError("Could not load community."));},[id,communityId]);
  const rejected=useCallback(async()=>{
    const tx=await client().read_member({event_id:eventId(id),attendee:attendee.trim()});
    if(!tx.simulation || !Api.isSimulationError(tx.simulation) || !tx.simulation.error.includes("Error(Contract, #3)")) {
      throw new Error("Could not verify the rejected membership state.");
    }
    setMember(undefined);
  },[id,attendee]);
  const refresh=useCallback(async()=>{
    const value=(await client().read_member({event_id:eventId(id),attendee:attendee.trim()})).result.unwrap();
    if (Array.from(value.community, byte=>byte.toString(16).padStart(2,"0")).join("") !== communityId) throw new Error("This member requested another community.");
    setMember(value);
  },[id,attendee]);
  return <main><h1>Manage community members</h1><p>Enter the requesting wallet shared by the attendee.</p>
    {community && <p>Community admin: {community.admin}. Status: {community.approved?"Approved":"Awaiting organizer approval"}.</p>}
    <button onClick={()=>void (async()=>{
      try {
        await signIn();
        const data=await json(await fetch("/api/events/"+id+"/communities/"+communityId+"/members",{cache:"no-store"}));
        setRecent(data.members);
      } catch(error) {setError(error instanceof Error?error.message:"Could not load requests.");}
    })()}>Connect admin wallet and load recent requests</button>
    {recent.length>0 && <section><h2>Recent requests</h2><ul>{recent.map(item=><li key={item.address}><button onClick={()=>{setAttendee(item.address);setMember(undefined);}}>{item.address} - {item.approved?"Approved":"Pending"}</button></li>)}</ul><p>Older requests can be opened by wallet address.</p></section>}
    <label htmlFor="attendee">Attendee wallet</label><input id="attendee" value={attendee} onChange={e=>{setAttendee(e.target.value);setMember(undefined);}}/>
    <button onClick={()=>void refresh().catch(()=>setError("Membership request could not be found."))}>Find request</button>
    {community && member && <><p>Membership status: {member.approved?"Approved":"Pending"}.</p>
      {!member.approved && <TransactionAction label="Connect admin wallet and review" storageKey={"approve-member:"+id+":"+attendee}
        summary={"Approve " + attendee + " for community " + communityId + "."} onConfirmed={refresh}
        prepare={async account=>{
          if(account!==community.admin) throw new Error("Connect the community admin wallet.");
          return client(account).approve_member({event_id:eventId(id),community_id:eventId(communityId),attendee:attendee.trim()},{timeoutInSeconds:600});
        }}/>}
      {!member.approved && <TransactionAction label="Connect admin wallet and reject" storageKey={"reject-member:"+id+":"+attendee}
        summary={"Reject the pending request from " + attendee + "."} onConfirmed={rejected}
        prepare={async account=>{
          if(account!==community.admin) throw new Error("Connect the community admin wallet.");
          return client(account).reject_member({event_id:eventId(id),community_id:eventId(communityId),attendee:attendee.trim()},{timeoutInSeconds:600});
        }}/>}
    </>}
    {error && <p role="alert">{error}</p>}
  </main>;
}

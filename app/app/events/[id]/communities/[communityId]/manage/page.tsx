"use client";

import { use, useCallback, useEffect, useState } from "react";
import type { Community, Member } from "../../../../../../lib/stellar/v2/types";
import { client, eventId } from "../../../../../../lib/stellar/v2-client";
import TransactionAction from "../../../../../components/transaction-action";

export default function Members({params}: {params:Promise<{id:string;communityId:string}>}) {
  const {id,communityId}=use(params);
  const [community,setCommunity]=useState<Community>();
  const [attendee,setAttendee]=useState("");
  const [member,setMember]=useState<Member>();
  const [error,setError]=useState("");
  useEffect(()=>{void client().read_community({event_id:eventId(id),id:eventId(communityId)}).then(tx=>setCommunity(tx.result.unwrap())).catch(()=>setError("Could not load community."));},[id,communityId]);
  const rejected=useCallback(async()=>setMember(undefined),[]);
  const refresh=useCallback(async()=>{
    const value=(await client().read_member({event_id:eventId(id),attendee:attendee.trim()})).result.unwrap();
    if (Array.from(value.community, byte=>byte.toString(16).padStart(2,"0")).join("") !== communityId) throw new Error("This member requested another community.");
    setMember(value);
  },[id,attendee]);
  return <main><h1>Manage community members</h1><p>Enter the requesting wallet shared by the attendee.</p>
    {community && <p>Community admin: {community.admin}. Status: {community.approved?"Approved":"Awaiting organizer approval"}.</p>}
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

"use client";

import { use, useCallback, useEffect, useState } from "react";
import { Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
import { Api, Server } from "@stellar/stellar-sdk/rpc";
import { TESTNET_PASSPHRASE, TESTNET_RPC } from "../../../../lib/stellar/client";
import type { Community, Member } from "../../../../lib/stellar/v2/types";
import { client, eventId } from "../../../../lib/stellar/v2-client";
import { json, signIn } from "../../../../lib/stellar/session";
import TransactionAction from "../../../components/transaction-action";

export default function Join({params}: {params:Promise<{id:string}>}) {
  const {id}=use(params);
  const [communityId,setCommunityId]=useState("");
  const [community,setCommunity]=useState<Community>();
  const [member,setMember]=useState<Member>();
  const [address,setAddress]=useState("");
  const [alias,setAlias]=useState("");
  const [interests,setInterests]=useState("");
  const [availability,setAvailability]=useState("");
  const [optedIn,setOptedIn]=useState(false);
  const [status,setStatus]=useState("");
  const [recent,setRecent]=useState<{id:string;name:string;approved:boolean}[]>([]);
  useEffect(()=>{void fetch("/api/events/"+id+"/communities",{cache:"no-store"}).then(r=>{if(!r.ok) throw new Error(); return r.json();}).then(data=>setRecent(data.communities || [])).catch(()=>setStatus("Recent communities are unavailable. Use a community ID."));},[id]);
  const refresh=useCallback(async(hash:string)=>{
    const result=await new Server(TESTNET_RPC,{timeout:10000}).getTransaction(hash);
    if(result.status!==Api.GetTransactionStatus.SUCCESS) throw new Error("Could not verify membership transaction.");
    const envelope=TransactionBuilder.fromXdr(result.envelopeXdr.toXdr("base64"),TESTNET_PASSPHRASE);
    if (!(envelope instanceof Transaction)) throw new Error("Unexpected transaction.");
    const saved=(await client().read_member({event_id:eventId(id),attendee:envelope.source})).result.unwrap();
    setAddress(envelope.source);
    setMember(saved);
  },[id]);  async function connect() {
    try {
      const account=await signIn();
      setAddress(account);
      setMember(undefined);
      setAlias("");
      setInterests("");
      setAvailability("");
      setOptedIn(false);
      const saved=await json(await fetch("/api/events/"+id+"/profile",{cache:"no-store"}));
      if (saved.profile) {
        setAlias(saved.profile.alias);
        setInterests(saved.profile.interests.join(", "));
        setAvailability(saved.profile.availability);
        setOptedIn(saved.profile.optedIn);
      }
      const tx=await client().read_member({event_id:eventId(id),attendee:account});
      setMember(tx.result.unwrap());
      setStatus("Membership loaded.");
    } catch { setStatus("Connect your wallet or request membership using your community ID."); }
  }
  async function profile(remove=false) {
    try {
      const account=await signIn();
      if (address && account!==address) throw new Error("Wallet account changed. Reconnect.");
      setAddress(account);
      const response=await fetch("/api/events/"+id+"/profile",{
        method:remove?"DELETE":"PUT",
        headers:remove?{}:{"Content-Type":"application/json"},
        body:remove?undefined:JSON.stringify({alias,interests:interests.split(",").map(s=>s.trim()).filter(Boolean),availability,optedIn})
      });
      await json(response);
      setStatus(remove?"Profile deleted. On-chain membership remains.":"Profile saved.");
    } catch(error) {setStatus(error instanceof Error ? error.message:"Could not save the profile.");}
  }

  return <main><h1>Join and create your profile</h1>
    <p>Your community approves your request. Your profile is visible only to eligible members who opt in.</p>
    {recent.some(item=>item.approved) && <section><h2>Approved communities</h2><ul>{recent.filter(item=>item.approved).map(item=><li key={item.id}><button onClick={()=>{setCommunityId(item.id);setCommunity(undefined);}}>{item.name}</button></li>)}</ul><p>Older communities can be opened by ID.</p></section>}
    <label htmlFor="community-id">Approved community ID</label><input id="community-id" value={communityId} onChange={e=>{setCommunityId(e.target.value);setCommunity(undefined);}}/>
    <button onClick={()=>void client().read_community({event_id:eventId(id),id:eventId(communityId.trim().toLowerCase())}).then(tx=>setCommunity(tx.result.unwrap())).catch(()=>setStatus("Community could not be found."))}>Find community</button>
    {community && <><p>Admin: {community.admin}. Status: {community.approved?"Approved":"Awaiting approval"}.</p>
      {community.approved && <TransactionAction label="Connect wallet and request membership" storageKey={"join:"+id+":"+communityId}
        summary={"Request membership in community " + communityId + "."} onConfirmed={refresh}
        prepare={async account=>{
          setAddress(account);
          return client(account).request_join({event_id:eventId(id),community_id:eventId(communityId.trim().toLowerCase()),attendee:account},{timeoutInSeconds:600});
        }}/>}
    </>}
    <p><button onClick={()=>void connect()}>Connect and check my membership</button></p>
    {address && <p>Wallet: {address}. {member ? (member.approved?"Approved":"Awaiting community approval") : "Check membership after the request confirms."}</p>}
    <section><h2>Profile and networking</h2>
      <label htmlFor="alias">Display name</label><input id="alias" value={alias} onChange={e=>setAlias(e.target.value)} maxLength={50}/>
      <label htmlFor="interests">Interests, separated by commas</label><input id="interests" value={interests} onChange={e=>setInterests(e.target.value)}/>
      <label htmlFor="availability">Availability, optional</label><input id="availability" value={availability} onChange={e=>setAvailability(e.target.value)} maxLength={120}/>
      <label><input type="checkbox" checked={optedIn} onChange={e=>setOptedIn(e.target.checked)}/> I want to discover other attendees and be discoverable.</label>
      <p><button onClick={()=>void profile()}>Save profile</button> <button onClick={()=>void profile(true)}>Delete profile</button></p>
    </section>
    <p role="status">{status}</p>
    <p><a href={"/events/"+id+"/matches"}>Find a seat</a></p>
  </main>;
}

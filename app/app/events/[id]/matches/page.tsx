"use client";

import { use, useCallback, useState } from "react";
import { scValToNative, xdr } from "@stellar/stellar-sdk";
import { client, eventId } from "../../../../lib/stellar/v2-client";
import { json, signIn } from "../../../../lib/stellar/session";
import TransactionAction from "../../../components/transaction-action";

type Match = {address:string; alias:string; interests:string[]; availability:string};
function Candidate({match,id}: {match:Match;id:string}) {
  const [pair,setPair]=useState("");
  const [expiry,setExpiry]=useState<bigint>();
  const confirmed=useCallback(async(_hash:string,value?:xdr.ScVal)=>{
    if (!value) throw new Error("The confirmed proposal did not return an ID.");
    const bytes=scValToNative(value) as Uint8Array;
    const record=(await client().read_pair({event_id:eventId(id),id:bytes})).result.unwrap();
    if (record.b!==match.address) throw new Error("The confirmed proposal has a different recipient.");
    setPair(Array.from(bytes,byte=>byte.toString(16).padStart(2,"0")).join(""));
  },[id,match.address]);
  return <li><h2>{match.alias}</h2>
    {match.interests.length>0 && <p>Shared interests: {match.interests.join(", ")}</p>}
    {match.availability && <p>Availability: {match.availability}</p>}
    <p>Conversation starter: What are you building today?</p>
    <TransactionAction label="Connect wallet and propose" storageKey={"proposal:"+id+":"+match.address}
      summary={"Propose an introduction to " + match.alias + " (" + match.address + "). No funds are reserved until they accept."} onConfirmed={confirmed}
      prepare={async account=>{
        const signedIn=await signIn();
        if (signedIn!==account) throw new Error("Wallet account changed. Try again.");
        const latest=await json(await fetch("/api/events/"+id+"/matches",{cache:"no-store"}));
        if (!latest.matches.some((candidate:Match)=>candidate.address===match.address)) throw new Error("This person is no longer available.");
        const event=(await client().read_event({event_id:eventId(id)})).result.unwrap();
        setExpiry(event.expires_at);
        const nonce=crypto.getRandomValues(new BigUint64Array(1))[0]||1n;
        return client(account).propose_pair({event_id:eventId(id),a:account,b:match.address,nonce,expiry:event.expires_at},{timeoutInSeconds:600});
      }}/>
    {expiry && <p>Invitation cutoff: {new Date(Number(expiry)*1000).toUTCString()}</p>}
    {pair && <p><a href={"/events/"+id+"/pairs/"+pair}>Open invitation</a></p>}
  </li>;
}
export default function Matches({params}: {params:Promise<{id:string}>}) {
  const {id}=use(params);
  const [matches,setMatches]=useState<Match[]>();
  const [status,setStatus]=useState("");
  async function load() {
    try {
      await signIn();
      const result=await json(await fetch("/api/events/"+id+"/matches",{cache:"no-store"}));
      setMatches(result.matches);
      setStatus(result.matches.length?"":"No eligible attendees are available right now.");
    } catch(error) {setStatus(error instanceof Error ? error.message:"Could not load matches.");}
  }
  return <main><h1>Find a seat</h1><p>Meeting is voluntary. You choose whether to send or accept an invitation.</p>
    <button onClick={()=>void load()}>Connect wallet and find people</button>
    <p role="status">{status}</p>
    {matches && <ul>{matches.map(match=><Candidate key={match.address} match={match} id={id}/>)}</ul>}
    <p><a href={"/events/"+id+"/join"}>Change your profile or opt out</a></p>
  </main>;
}

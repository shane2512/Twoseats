"use client";

import { use, useCallback, useState } from "react";
import { scValToNative, xdr } from "@stellar/stellar-sdk";
import { client, eventId } from "../../../../lib/stellar/v2-client";
import { json, signIn } from "../../../../lib/stellar/session";
import {Screen,Action} from "../../../components/screen";
import ShareEvent from "../../../components/share-event";
import {useWallet} from "../../../components/wallet-badge";
import TransactionAction from "../../../components/transaction-action";

type Match = {address:string; alias:string; interests:string[]; availability:string};
function Candidate({match,id}: {match:Match;id:string}) {
  const [skipped,setSkipped]=useState(false);
  const [pair,setPair]=useState("");
  const [expiry,setExpiry]=useState<bigint>();
  const confirmed=useCallback(async(_hash:string,value?:xdr.ScVal)=>{
    if (!value) throw new Error("The confirmed proposal did not return an ID.");
    const bytes=scValToNative(value) as Uint8Array;
    const record=(await client().read_pair({event_id:eventId(id),id:bytes})).result.unwrap();
    if (record.b!==match.address) throw new Error("The confirmed proposal has a different recipient.");
    setPair(Array.from(bytes,byte=>byte.toString(16).padStart(2,"0")).join(""));
  },[id,match.address]);
  if(skipped)return <li className="panel stack"><p>Suggestion skipped.</p><button className="quiet" onClick={()=>setSkipped(false)}>Undo skip</button></li>;
  return <li className="panel stack"><span className="tag">Another community</span><h2>{match.alias}</h2>
    {match.interests.length>0 && <div className="chips" aria-label="Shared interests">{match.interests.map(i=><span key={i}>{i}</span>)}</div>}
    {match.availability && <p>Availability: {match.availability}</p>}
    <p>“What brought you to this event?”</p>
    <TransactionAction label="Review invitation" storageKey={"proposal:"+id+":"+match.address}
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
    {pair ? <><Action href={"/events/"+id+"/pairs/"+pair}>Open invitation</Action>
      <ShareEvent path={"/events/"+id+"/pairs/"+pair} label="Copy invitation link"/></>:
      <button className="quiet" onClick={()=>setSkipped(true)}>Skip for now</button>}
  </li>;
}
export default function Matches({params}: {params:Promise<{id:string}>}) {
  const {id}=use(params);
  const wallet=useWallet();
  return <Suggestions id={id} key={id+wallet.address+wallet.network}/>;
}
function Suggestions({id}:{id:string}){
  const [busy,setBusy]=useState(false);
  const [matches,setMatches]=useState<Match[]>();
  const [status,setStatus]=useState("");
  async function load() {
    setBusy(true);setStatus("Check the sign-in message in your wallet.");setMatches(undefined);
    try {
      await signIn();
      const result=await json(await fetch("/api/events/"+id+"/matches",{cache:"no-store"}));
      setMatches(result.matches);
      setStatus(result.matches.length?"":"No eligible attendees are available right now.");
    } catch(error) {setStatus(error instanceof Error ? error.message:"Could not load matches.");}
    finally{setBusy(false);}
  }
  const base="/events/"+id;
  return <Screen title="Find a seat" label="Attendee · 02 / 03" back={[base,"Event"]} lead="Meet someone from another community. You can pass on any suggestion, and nothing is reserved until you both agree." art={4}>
    <div className="stack">
      <div className="split">
        <section className="panel stack">
          <span className="tag">Private suggestions</span>
          <h2>Who shares your interests?</h2>
          <p>Sign in to check your membership and see who else has opted in. You can change your mind at any time before accepting.</p>
          <button disabled={busy} onClick={()=>void load()}>{busy?"Checking…":matches?"Refresh suggestions":"Sign in to find people"}</button>
          <p role="status">{status}</p>
          {matches?.length===0 && <ShareEvent path={base}/>}
        </section>
        <aside className="panel stack"><h2>Your profile</h2><p>Choose what to share and when you’re available.</p>
          <Action quiet href={base+"/join"}>Edit profile or opt out</Action>
          <a href={base}>Back to the event</a>
        </aside>
      </div>
      {matches && <ul className="tiles">{matches.map(match=><Candidate key={match.address} match={match} id={id}/>)}</ul>}
    </div>
  </Screen>;
}

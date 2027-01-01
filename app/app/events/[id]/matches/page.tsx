"use client";

import { use, useCallback, useEffect, useState } from "react";
import { scValToNative, xdr } from "@stellar/stellar-sdk";
import { client, eventId } from "../../../../lib/stellar/v2-client";
import {authenticated,hasSession,json,sessionJson} from "../../../../lib/stellar/session";
import {Screen,Action} from "../../../components/screen";
import ShareEvent from "../../../components/share-event";
import {useWallet} from "../../../components/wallet-badge";
import TransactionAction from "../../../components/transaction-action";

type Match = {address:string; alias:string; interests:string[]; availability:string};
function Candidate({match,id}: {match:Match;id:string}) {
  const {address}=useWallet();
  const [skipped,setSkipped]=useState(false);
  const [pair,setPair]=useState("");
  const [expiry,setExpiry]=useState<bigint>();
  const confirmed=useCallback(async(_hash:string,value?:xdr.ScVal)=>{
    if (!value) throw new Error("The confirmed proposal did not return an ID.");
    const bytes=scValToNative(value) as Uint8Array;
    const record=(await client().read_pair({event_id:eventId(id),id:bytes})).result.unwrap();
    if (!address || record.a!==address || record.b!==match.address) throw new Error("The confirmed proposal has a different recipient.");
    setPair(Array.from(bytes,byte=>byte.toString(16).padStart(2,"0")).join(""));
  },[id,address,match.address]);
  async function validate(account:string){
    if(address!==account)throw new Error("Wallet changed. Review again.");
    const latest=await sessionJson("/api/events/"+id+"/matches",{cache:"no-store",headers:{...await authenticated(account),"X-Candidate":match.address}});
    if(latest.partial || !latest.matches.some((candidate:Match)=>candidate.address===match.address && candidate.alias===match.alias))
      throw new Error("Cannot verify this person is available. Refresh suggestions.");
  }
  if(skipped)return <li className="panel stack"><p>Suggestion skipped.</p><button className="quiet" onClick={()=>setSkipped(false)}>Undo skip</button></li>;
  return <li className="panel stack"><span className="tag">Another community</span><h2>{match.alias}</h2>
    {match.interests.length>0 && <div className="chips" aria-label="Shared interests">{match.interests.map(i=><span key={i}>{i}</span>)}</div>}
    {match.availability && <p>Availability: {match.availability}</p>}
    <p>“What brought you to this event?”</p>
    <TransactionAction beforeSign={validate} label="Review invitation" storageKey={"proposal:"+id+":"+match.address}
      summary={"Propose an introduction to " + match.alias + " (" + match.address + "). No funds are reserved until they accept."} onConfirmed={confirmed}
      prepare={async account=>{
        if (address!==account) throw new Error("Wallet account changed. Try again.");
        await validate(account);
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
  const {address,network,open}=useWallet();
  const [busy,setBusy]=useState(false);
  const [matches,setMatches]=useState<Match[]>();
  const [status,setStatus]=useState("");
  const [loaded,setLoaded]=useState(false);
  const [alias,setAlias]=useState("");
  const [interests,setInterests]=useState("");
  const [availability,setAvailability]=useState("");
  const [optedIn,setOptedIn]=useState(false);
  const [saved,setSaved]=useState(false);
  const base="/events/"+id;
  const api="/api"+base;
  const [next,setNext]=useState<string|null>(null);
  const [partial,setPartial]=useState(false);
  async function suggestions(cursor=""){
    setMatches(undefined);setNext(null);setPartial(false);
    setStatus("Checking eligible attendees…");
    const result=await sessionJson(api+"/matches?cursor="+encodeURIComponent(cursor),{cache:"no-store",headers:{"X-Wallet":address}});
    setMatches(result.matches);setNext(result.next);setPartial(result.partial);
    setStatus(result.partial?"Some eligibility checks failed. Retry this page.":result.matches.length?"":
      result.next?"No eligible attendees on this page.":"No further eligible attendees.");
  }
  async function advance(){
    if(next===null)return;
    setBusy(true);
    try{await suggestions(next);}
    catch(e){setStatus(e instanceof Error?e.message:"Refresh suggestions.");}
    finally{setBusy(false);}
  }
  async function load(prompt:boolean){
    if(!address){open();return;}
    setBusy(true);setStatus("Checking your wallet session…");
    try{
      if(!prompt && !await hasSession(address)){setStatus("");return;}
      const headers=prompt?await authenticated(address,setStatus):{"X-Wallet":address};
      setStatus("Opening your profile…");
      const {profile}=await sessionJson(api+"/profile",{cache:"no-store",headers});
      setAlias(profile?.alias||"");setInterests(profile?.interests.join(", ")||"");setAvailability(profile?.availability||"");
      setOptedIn(!!profile?.optedIn);setSaved(!!profile?.optedIn);setLoaded(true);setStatus("");
      if(profile?.optedIn)await suggestions();
    }catch(e){setStatus(e instanceof Error?e.message:"Could not load your profile.");}
    finally{setBusy(false);}
  }
  useEffect(()=>{if(address && network==="Testnet")void load(false);},[address,network,id]);
  async function save(action:"save"|"leave"|"delete"="save"){
    const remove=action==="delete";
    const discoverable=action==="save" && optedIn;
    if(remove && !window.confirm("Delete your private profile? Your public membership will remain."))return;
    setBusy(true);setStatus("Checking your wallet and saving your choice…");
    try{
      const headers=await authenticated(address);
      await json(await fetch(api+"/profile",{method:remove?"DELETE":"PUT",headers:{...headers,"Content-Type":"application/json"},
        body:remove?undefined:JSON.stringify({alias,interests:interests.split(",").map(x=>x.trim()).filter(Boolean),availability,optedIn:discoverable})}));
      setMatches(undefined);setSaved(discoverable);setOptedIn(discoverable);
      if(remove){setAlias("");setInterests("");setAvailability("");setOptedIn(false);setStatus("Profile deleted. On-chain membership remains.");}
      else if(discoverable)await suggestions();
      else setStatus("Profile saved. Matching is off. Your event membership remains.");
    }catch(e){setStatus(e instanceof Error?e.message:"Could not update your profile.");}
    finally{setBusy(false);}
  }
  return <Screen title="Find a seat" label="Attendee · 02 / 03" back={[base,"Event"]} lead="Choose whether to meet someone from another community. You can skip any suggestion." art={4}>
    <div className="stack">
      <section className="panel stack">
        <h2>Profile & networking</h2>
        <p>Only opted-in, eligible members see suggestions. Choose shared interests to help find a conversation starter. Keep contact details private.</p>
        {network==="Wrong network"?<p role="alert">Select Stellar Testnet in your wallet.</p>:!loaded?<><p>Sign a free message to open your private profile. Signing in does not opt you in.</p>
          <button disabled={busy} onClick={()=>void load(true)}>{busy?"Please wait…":"Sign in to find people"}</button>
          <p role="status">{status}</p>
          <a href={base+"/join"}>Check membership</a></>:<>
          <label>Display name<input required value={alias} disabled={busy} onChange={e=>setAlias(e.target.value)} maxLength={50}/></label>
          <label>Interests · Separate with commas<input value={interests} disabled={busy} onChange={e=>setInterests(e.target.value)}/></label>
          {interests.trim() && <div className="chips">{interests.split(",").map(t=>t.trim()).filter(Boolean).map((item,i)=><span key={i}>{item}</span>)}</div>}
          <label>Availability, optional<input value={availability} disabled={busy} onChange={e=>setAvailability(e.target.value)} maxLength={120}/></label>
          <label><input type="checkbox" checked={optedIn} disabled={busy} onChange={e=>setOptedIn(e.target.checked)}/> I want to see suggestions and be discoverable.</label>
          <div className="actions"><button disabled={busy || !alias.trim()} onClick={()=>void save()}>{optedIn?"Save & find people":saved?"Save & leave matching":"Save profile"}</button>
            {saved && optedIn && <button className="quiet" disabled={busy || !alias.trim()} onClick={()=>void save("leave")}>Save & leave matching</button>}
            <button className="quiet" disabled={busy} onClick={()=>void save("delete")}>Delete profile</button>
            {saved && optedIn && <button className="quiet" disabled={busy} onClick={()=>void load(true)}>Refresh suggestions</button>}</div>
          <p>Leaving matching removes you from suggestions. Your public membership, invitations and vouchers stay on Testnet. You can join a different community at another event.</p>
        </>}
        {loaded && <p role="status">{status}</p>}
        <a href={base}>{saved?"Back to the event":"Skip networking"}</a>
        {matches?.length===0 && next===null && <ShareEvent path={base}/>}
      </section>
      {matches && optedIn && saved && <ul className="tiles">{matches.map(match=><Candidate key={match.address} match={match} id={id}/>)}</ul>}
    {matches && saved && optedIn && next!==null && <button disabled={busy} onClick={()=>void advance()}>{partial?"Retry this page":"Next suggestions"}</button>}
    </div>
  </Screen>;
}

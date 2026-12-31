"use client";

import { use, useCallback, useEffect, useState } from "react";
import { Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
import { Api, Server } from "@stellar/stellar-sdk/rpc";
import { TESTNET_PASSPHRASE, TESTNET_RPC } from "../../../../lib/stellar/client";
import type { Community, Member } from "../../../../lib/stellar/v2/types";
import { client, eventId } from "../../../../lib/stellar/v2-client";
import { json, signIn } from "../../../../lib/stellar/session";
import {Screen,Action} from "../../../components/screen";
import {useWallet} from "../../../components/wallet-badge";
import TransactionAction from "../../../components/transaction-action";

export default function Join({params}: {params:Promise<{id:string}>}) {
  const {id}=use(params);
  const wallet=useWallet();
  return <Profile key={id+wallet.address+wallet.network} id={id}/>;
}
function Profile({id}:{id:string}){
  const [communityId,setCommunityId]=useState("");
  const [found,setFound]=useState<{key:string;value:Community}>();
  const community=found?.key===communityId?found.value:undefined;
  const [busy,setBusy]=useState(false);
  const [savedOptIn,setSavedOptIn]=useState(false);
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
    setStatus("Request confirmed. Check back after the community admin approves.");
  },[id]);
  async function connect() {
    setBusy(true);setStatus("Review the sign-in message in your wallet.");
    try {
      const account=await signIn();
      setAddress(account);
      setMember(undefined);
      setAlias("");
      setInterests("");
      setAvailability("");
      setOptedIn(false); setSavedOptIn(false);
      const saved=await json(await fetch("/api/events/"+id+"/profile",{cache:"no-store"}));
      if (saved.profile) {
        setAlias(saved.profile.alias);
        setInterests(saved.profile.interests.join(", "));
        setAvailability(saved.profile.availability);
        setOptedIn(saved.profile.optedIn);setSavedOptIn(saved.profile.optedIn);
      }
      const tx=await client().read_member({event_id:eventId(id),attendee:account});
      setMember(tx.result.unwrap());
      setStatus("Membership loaded.");
    } catch(error) { setStatus(error instanceof Error && error.message.includes("Connect a wallet")?error.message:"Membership could not be verified. Check your wallet or request to join below."); }
    finally{setBusy(false);}
  }
  async function profile(remove=false) {
    if(remove && !window.confirm("Delete your private profile? Your public membership will remain."))return;
    setBusy(true);setStatus("Review the sign-in message in your wallet.");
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
      setSavedOptIn(!remove && optedIn);
      if(remove){setAlias("");setInterests("");setAvailability("");setOptedIn(false);}
      setStatus(remove?"Profile deleted. On-chain membership remains.":"Profile saved.");
    } catch(error) {setStatus(error instanceof Error ? error.message:"Could not save the profile.");}
    finally{setBusy(false);}
  }

  const base="/events/"+id;
  const eligible=member?.approved && !member.used;
  async function lookup(code:string){
    setFound(undefined);
    setCommunityId(code);
    setStatus("Checking community…");
    try{
      const tx=await client().read_community({event_id:eventId(id),id:eventId(code)});
      setFound({key:code,value:tx.result.unwrap()});setStatus("");
    }catch{setStatus("Community could not be found. Check the ID and retry.");}
  }
  return <Screen title="Join your community" label="Attendee · 01 / 03" back={[base,"Event"]} lead="Choose your group. Once the admin approves you, decide whether you’d like to meet someone." art={3}>
    <div className="split">
    <section className="panel stack">
      <h2>Your membership</h2>
      <p>Already requested a place? Sign in to check approval and restore your saved profile.</p>
      <button className="quiet" disabled={busy} onClick={()=>void connect()}>Check my membership</button>
      {address && <p className="address">{address}</p>}
      {member?<span className="tag">{member.used?"Voucher already issued":member.approved?"Approved":"Awaiting community approval"}</span>:<>
      {recent.some(item=>item.approved) && <div className="stack ruled"><h3>Approved communities</h3>
        <div className="tabs">{recent.filter(item=>item.approved).map(item=><button aria-pressed={communityId===item.id} key={item.id} onClick={()=>void lookup(item.id)}>{item.name}</button>)}</div>
      </div>}
      <label>Community ID<input id="community-id" placeholder="Enter the ID from your admin" value={communityId} onChange={e=>{setCommunityId(e.target.value.trim().toLowerCase());setFound(undefined);}}/></label>
      <button className="quiet" onClick={()=>void lookup(communityId)}>Find community</button>
    {community && <><p>Admin: {community.admin}. Status: {community.approved?"Approved":"Awaiting approval"}.</p>
      {community.approved && <TransactionAction key={communityId} label="Review membership request" storageKey={"join:"+id+":"+communityId}
        summary={"Request membership in community " + communityId + "."} onConfirmed={refresh}
        prepare={async account=>{
          setAddress(account);
          return client(account).request_join({event_id:eventId(id),community_id:eventId(communityId.trim().toLowerCase()),attendee:account},{timeoutInSeconds:600});
        }}/>}
    </>}
    </>}
    <p role="status">{status}</p>
    {member && <a href="#alias">Go to profile</a>}
    </section>
    <section className="panel fields"><h2>Profile & networking</h2>
      <p>Only eligible, opted-in attendees can see your profile in suggestions. Keep contact details private.</p>
      <label htmlFor="alias">Display name</label><input id="alias" value={alias} onChange={e=>setAlias(e.target.value)} maxLength={50}/>
      <label htmlFor="interests">Interests · Separate with commas</label><input id="interests" value={interests} onChange={e=>setInterests(e.target.value)}/>
      {interests.trim() && <div className="chips">{interests.split(",").map(t=>t.trim()).filter(Boolean).map((interest,i)=><span key={i}>{interest}</span>)}</div>}
      <label htmlFor="availability">Availability, optional</label><input id="availability" value={availability} onChange={e=>setAvailability(e.target.value)} maxLength={120}/>
      <label><input type="checkbox" checked={optedIn} onChange={e=>setOptedIn(e.target.checked)}/> I want to discover other attendees and be discoverable.</label>
      <p>Sign in to save changes. Clear the checkbox and save to opt out. Deleting your profile leaves public chain records in place.</p>
      <div className="actions"><button disabled={busy} onClick={()=>void profile()}>Save profile</button>
        <button className="quiet" disabled={busy} onClick={()=>void profile(true)}>Delete profile</button></div>
      {savedOptIn && eligible && optedIn && <Action href={base+"/matches"}>Find a seat</Action>}
      {!savedOptIn && <a href={base}>Skip networking</a>}
    </section>
    </div>
  </Screen>;
}

"use client";

import {CoverageNote} from "../components/coverage";
import {Suspense,useEffect,useState} from "react";
import {useSearchParams} from "next/navigation";
import type {Activity,walletActivity} from "../../lib/server/activity";
import {json,signIn} from "../../lib/stellar/session";
import {ProfileLinks,sections} from "../components/profile-menu";
import {Screen,Action} from "../components/screen";
import {useWallet} from "../components/wallet-badge";

const descriptions={
  events:"Events you host, help run or attend, including pending membership requests.",
  incoming:"See who invited you. Open an invitation to accept or decline.",
  sent:"Check for replies or cancel a pending invitation.",
  vouchers:"Shared experiences for two, including redeemed and expired vouchers.",
  communities:"Communities you joined or manage. Open one to revisit your event profile or manage members.",
  joined:"Your approved memberships across current and past events."
};

export default function Profile(){
  return <Suspense fallback={<main className="screen"><p role="status">Opening profile…</p></main>}><ActivityPage/></Suspense>;
}

function ActivityPage(){
  const {address,network,open}=useWallet();
  const value=useSearchParams().get("tab");
  const tab=value && Object.hasOwn(sections,value)?value as keyof Activity:"events";
  return <Screen title={sections[tab]} label="Your profile" lead={descriptions[tab]} art={2}>
    <div className="stack">
      <nav className="profile-tabs" aria-label="Profile sections"><ProfileLinks selected={tab}/></nav>
      {tab==="communities" && <div className="actions"><Action href="/events#communities">Create community</Action><p>Choose an event first. Each community needs its own admin wallet.</p></div>}
      {!address || network!=="Testnet"?<section className="panel stack">
        <h2>{address?"Switch to Testnet":"Connect to see your activity"}</h2>
        <p>{address?"Select Stellar Testnet in your wallet, then return here.":"Choose the wallet you used at the event. You’ll sign a free message to verify it."}</p>
        <div className="actions"><button onClick={open} aria-haspopup="dialog">{address?"Wallet options":"Choose wallet"}</button>
          <Action quiet href="/events">Find an event</Action></div>
      </section>:<Records key={address} address={address} tab={tab}/>}
    </div>
  </Screen>;
}

function Records({address,tab}:{address:string;tab:keyof Activity}){
  const [data,setData]=useState<Awaited<ReturnType<typeof walletActivity>>>();
  const [sign,setSign]=useState(false);
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState("");
  const [reload,setReload]=useState(0);
  const [history,setHistory]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    async function read(){
      setBusy(true);setError("");setData(undefined);
      const response=await fetch("/api/activity",{headers:{"X-Wallet":address},cache:"no-store",signal:controller.signal});
      if(response.status===401){setSign(true);return;}
      const result=await json(response);
      if(result.address!==address)throw new Error("Wallet changed. Refresh to try again.");
      if(!controller.signal.aborted){setSign(false);setData(result);}
    }
    void read().catch(e=>{if(!controller.signal.aborted)setError(e.message);})
      .finally(()=>{if(!controller.signal.aborted)setBusy(false);});
    return ()=>controller.abort();
  },[address,reload]);
  async function authenticate(){
    setBusy(true);setError("");
    try{
      if(await signIn()!==address)throw new Error("Wallet changed. Reopen your profile.");
      setSign(false);setReload(n=>n+1);
    }catch(e){setBusy(false);setError(e instanceof Error?e.message:"Sign-in failed. Please retry.");}
  }
  const items=tab==="communities" ? data?.lists.communities.filter(item=>!!item.closed===history) : data?.lists[tab];
  return <section className="panel stack">
    <div className="row">
      <span className="tag">Testnet · {address.slice(0,7)}…{address.slice(-5)}</span>
      {!sign && <button className="quiet" disabled={busy} onClick={()=>setReload(n=>n+1)}>Refresh</button>}
    </div>
    {busy && <p role="status">{sign?"Review the sign-in message in your wallet…":"Checking Testnet activity…"}</p>}
    {error && <p role="alert">{error}</p>}
    {sign && <>
      <h2>Verify your wallet</h2>
      <p>Sign a message to view your activity. This costs no fee and moves no funds.</p>
      <button disabled={busy} onClick={authenticate}>Sign in to view activity</button>
    </>}
    {data?.coverage && <CoverageNote coverage={data.coverage}/>}
    {data?.partial && <p role="alert">Some Testnet records couldn’t be checked. Refresh to try again.</p>}
    {data && tab==="communities" && <div className="tabs" role="group" aria-label="Community history">
      <button aria-pressed={!history} onClick={()=>setHistory(false)}>Active events</button>
      <button aria-pressed={history} onClick={()=>setHistory(true)}>Past events</button>
    </div>}
    {items && items.length>0 && <ul className="list">{items.map(item=>
      <li className="row" key={item.href}>
        <div><span className="tag">{item.status}</span><h3>{item.title}</h3><p>{item.detail}</p></div>
        <Action href={item.href}>{tab==="vouchers"?"View voucher":tab==="incoming"||tab==="sent"?"View invitation":tab==="communities"?"Open community":"View event"}</Action>
        {tab==="communities" && item.status==="Member" && <a href={item.href.replace(/\/join$/,"/matches")}>Networking settings</a>}
      </li>)}</ul>}
    {items?.length===0 && !data?.partial && <h2>{tab==="communities"?(history?"No past communities":"No communities at active events"):"No records here yet"}</h2>}
    <p>{data && "Checked at ledger "+data.ledger+". "}Older records can be missing if Testnet history expired before discovery. <a href="/events#event-id">Open an event by ID</a></p>
  </section>;
}

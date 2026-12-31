"use client";

import { use, useCallback, useEffect, useState } from "react";
import { Server } from "@stellar/stellar-sdk/rpc";
import { TESTNET_RPC } from "../../../../../lib/stellar/client";
import type { Event, Pair } from "../../../../../lib/stellar/v2/types";
import { client, displayXlm, eventId } from "../../../../../lib/stellar/v2-client";
import {Screen,Action} from "../../../../components/screen";
import {useWallet} from "../../../../components/wallet-badge";
import ShareEvent from "../../../../components/share-event";
import TransactionAction from "../../../../components/transaction-action";

export default function PairPage({params}: {params:Promise<{id:string;pairId:string}>}) {
  const {id,pairId}=use(params);
  const {address}=useWallet();
  const [pair,setPair]=useState<Pair>();
  const [event,setEvent]=useState<Event>();
  const [ledgerTime,setLedgerTime]=useState<bigint>();
  const [error,setError]=useState("");
  const refresh=useCallback(async()=>{
    const [p,e,latest]=await Promise.all([
      client().read_pair({event_id:eventId(id),id:eventId(pairId)}),
      client().read_event({event_id:eventId(id)}),
      new Server(TESTNET_RPC,{timeout:10000}).getLatestLedger()
    ]);
    setError(""); setPair(p.result.unwrap()); setEvent(e.result.unwrap()); setLedgerTime(BigInt(latest.closeTime));
  },[id,pairId]);
  useEffect(()=>{void refresh().catch(()=>setError("Invitation could not be loaded."));},[refresh]);
  const base="/events/"+id;
  const pending=pair?.status.tag==="Pending";
  const expired=pair && ledgerTime!==undefined && ledgerTime>=pair.expiry;
  const accepted=pair?.status.tag==="Accepted";
  return <Screen title="Your invitation" label="Attendee · 03 / 03" back={[base,"Event"]} lead="Both people choose. You’re free to decline, and there’s no need to exchange contact details." art={4}>
    <div className="split">
    <section className="panel stack">
      <div className="row"><h2>Two seats</h2><button className="quiet" onClick={()=>void refresh().catch(()=>setError("Could not refresh from Testnet."))}>Refresh status</button></div>
      {error && <p role="alert">{error}</p>}
      {!error && !pair && <p role="status">Checking invitation…</p>}
      {pair && event && <>
        <span className="tag">{pending && expired?"Expired":pair.status.tag}</span>
        <dl><dt>Invited by</dt><dd className="address">{pair.a}</dd>
          <dt>Invited wallet</dt><dd className="address">{pair.b}</dd>
          <dt>Second consent</dt><dd>{accepted?"Accepted":pending && !expired?"Awaiting reply":"Not granted"}</dd>
          <dt>Reply by</dt><dd>{new Date(Number(pair.expiry)*1000).toUTCString()}</dd></dl>
        <details><summary>Community IDs</summary>
          {[pair.community_a,pair.community_b].map((bytes,i)=><p className="address" key={i}>{i+1} · {Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("")}</p>)}
        </details>
        {accepted && <Action href={base+"/vouchers/"+pairId}>Open shared voucher</Action>}
        {pending && !expired && !error && <>
          <p>No funds are reserved until acceptance is confirmed. The transaction and wallet addresses are public.</p>
          <ShareEvent label="Copy invitation link"/>
          {address && address!==pair.a && address!==pair.b && <p role="alert">Switch to a wallet on this invitation.</p>}
          {(!address || address===pair.b) && <>
        <TransactionAction label="Review acceptance" storageKey={"accept:"+id+":"+pairId}
          summary={"Accept this introduction with " + pair.a + ". The organizer reserves " + displayXlm(event.price) + " for the vendor."} onConfirmed={refresh}
          prepare={async account=>{
            if(account!==pair.b) throw new Error("Connect the invited attendee wallet.");
            return client(account).accept_pair({event_id:eventId(id),pair_id:eventId(pairId)},{timeoutInSeconds:600});
          }}/>
        <TransactionAction label="Review decline" storageKey={"decline:"+id+":"+pairId}
          summary={"Decline the introduction from " + pair.a + "."} onConfirmed={refresh}
          prepare={async account=>{
            if(account!==pair.b) throw new Error("Connect the invited attendee wallet.");
            return client(account).decline_pair({event_id:eventId(id),pair_id:eventId(pairId)},{timeoutInSeconds:600});
          }}/>
        </>}
        {(!address || address===pair.a) && <TransactionAction label="Review cancellation" storageKey={"cancel:"+id+":"+pairId}
          summary={"Cancel your pending introduction to " + pair.b + "."} onConfirmed={refresh}
          prepare={async account=>{
            if(account!==pair.a) throw new Error("Connect the proposer wallet.");
            return client(account).cancel_pair({event_id:eventId(id),pair_id:eventId(pairId)},{timeoutInSeconds:600});
          }}/>}
        </>}
      </>}
    </section>
    <aside className="panel stack">
      <h2>Shared experience</h2>
      {event && <><p>{displayXlm(event.price)} sponsored for two.</p><p className="address">Vendor · {event.vendor}</p></>}
      <p>Need an opener? Try “What’s been your favorite part of the event?”</p>
      <Action quiet href={base+"/matches"}>Find a seat</Action>
    </aside>
    </div>
  </Screen>;
}

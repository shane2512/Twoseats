"use client";

import { use, useCallback, useEffect, useState } from "react";
import { Server } from "@stellar/stellar-sdk/rpc";
import { TESTNET_RPC } from "../../../../../lib/stellar/client";
import type { Event, Pair } from "../../../../../lib/stellar/v2/types";
import { client, displayXlm, eventId } from "../../../../../lib/stellar/v2-client";
import TransactionAction from "../../../../components/transaction-action";

export default function PairPage({params}: {params:Promise<{id:string;pairId:string}>}) {
  const {id,pairId}=use(params);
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
    setPair(p.result.unwrap()); setEvent(e.result.unwrap()); setLedgerTime(BigInt(latest.closeTime));
  },[id,pairId]);
  useEffect(()=>{void refresh().catch(()=>setError("Invitation could not be loaded."));},[refresh]);
  return <main><h1>Introduction invitation</h1>
    {pair && event && <><p>From: {pair.a}</p><p>To: {pair.b}</p>
      <p>Community A: {Array.from(pair.community_a,b=>b.toString(16).padStart(2,"0")).join("")}</p>
      <p>Community B: {Array.from(pair.community_b,b=>b.toString(16).padStart(2,"0")).join("")}</p>
      <p>Invitation status: {pair.status.tag==="Pending" && ledgerTime!==undefined && ledgerTime>=pair.expiry?"Expired":pair.status.tag}. First attendee proposed this introduction.</p>
      <p>Vendor: {event.vendor}. Sponsored voucher: {displayXlm(event.price)}.</p>
      <p>Invitation deadline: {new Date(Number(pair.expiry)*1000).toUTCString()}.</p>
      <p>Conversation starter: What are you building today?</p>
      {pair.status.tag==="Pending" && ledgerTime!==undefined && ledgerTime<pair.expiry && <>
        <TransactionAction label="Connect recipient wallet and accept" storageKey={"accept:"+id+":"+pairId}
          summary={"Accept this introduction with " + pair.a + ". The organizer reserves " + displayXlm(event.price) + " for the vendor."} onConfirmed={refresh}
          prepare={async account=>{
            if(account!==pair.b) throw new Error("Connect the invited attendee wallet.");
            return client(account).accept_pair({event_id:eventId(id),pair_id:eventId(pairId)},{timeoutInSeconds:600});
          }}/>
        <TransactionAction label="Connect recipient wallet and decline" storageKey={"decline:"+id+":"+pairId}
          summary={"Decline the introduction from " + pair.a + "."} onConfirmed={refresh}
          prepare={async account=>{
            if(account!==pair.b) throw new Error("Connect the invited attendee wallet.");
            return client(account).decline_pair({event_id:eventId(id),pair_id:eventId(pairId)},{timeoutInSeconds:600});
          }}/>
        <TransactionAction label="Connect proposer wallet and cancel" storageKey={"cancel:"+id+":"+pairId}
          summary={"Cancel your pending introduction to " + pair.b + "."} onConfirmed={refresh}
          prepare={async account=>{
            if(account!==pair.a) throw new Error("Connect the proposer wallet.");
            return client(account).cancel_pair({event_id:eventId(id),pair_id:eventId(pairId)},{timeoutInSeconds:600});
          }}/>
      </>}
      {pair.status.tag==="Accepted" && <p><a href={"/events/"+id+"/vouchers/"+pairId}>Open shared voucher</a></p>}
    </>}
    <p><button onClick={()=>void refresh().catch(()=>setError("Could not refresh from Testnet."))}>Refresh status</button></p>
    {error && <p role="alert">{error}</p>}
  </main>;
}

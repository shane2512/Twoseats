"use client";

import { use, useCallback, useEffect, useState } from "react";
import { Server } from "@stellar/stellar-sdk/rpc";
import { TESTNET_RPC } from "../../../../lib/stellar/client";
import type { Event } from "../../../../lib/stellar/v2/types";
import { client, displayXlm, eventId } from "../../../../lib/stellar/v2-client";
import TransactionAction from "../../../components/transaction-action";

export default function Reclaim({params}: {params:Promise<{id:string}>}) {
  const {id}=use(params);
  const [event,setEvent]=useState<Event>();
  const [ledgerTime,setLedgerTime]=useState<bigint>();
  const [error,setError]=useState("");
  const refresh=useCallback(async()=>{
    const [tx,latest]=await Promise.all([client().read_event({event_id:eventId(id)}),new Server(TESTNET_RPC,{timeout:10000}).getLatestLedger()]);
    setEvent(tx.result.unwrap()); setLedgerTime(BigInt(latest.closeTime));
  },[id]);
  useEffect(()=>{void refresh().catch(()=>setError("Could not load this event."));},[refresh]);
  return <main><h1>Reclaim unused sponsorship</h1>
    {event && <><p>Organizer and refund recipient: {event.organizer}</p>
      <p>Available: {displayXlm(event.available)}. Reserved: {displayXlm(event.reserved)}.</p>
      <p>After {new Date(Number(event.expires_at)*1000).toUTCString()}, all unredeemed vouchers expire and the organizer can reclaim both amounts.</p>
      {event.closed ? <p>This event is closed. Refunded: {displayXlm(event.refunded)}.</p> : ledgerTime === undefined || ledgerTime < event.expires_at ? <p>Reclaim becomes available at the event cutoff.</p> :
      <TransactionAction label="Connect wallet and review" storageKey={"reclaim:"+id}
        summary={"Return " + displayXlm(event.available + event.reserved) + " to " + event.organizer + "."} onConfirmed={refresh}
        prepare={async account=>{
          if(account!==event.organizer) throw new Error("Connect the organizer wallet.");
          return client(account).reclaim({event_id:eventId(id)},{timeoutInSeconds:600});
        }}/>}
    </>}
    <p><button onClick={()=>void refresh().catch(()=>setError("Could not refresh from Testnet."))}>Refresh status</button></p>
    {error && <p role="alert">{error}</p>}
  </main>;
}

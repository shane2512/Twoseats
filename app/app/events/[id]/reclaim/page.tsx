"use client";

import {Screen,Action} from "../../../components/screen";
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
    setEvent(tx.result.unwrap()); setError(""); setLedgerTime(BigInt(latest.closeTime));
  },[id]);
  useEffect(()=>{void refresh().catch(()=>setError("Could not load this event."));},[refresh]);
  const base="/events/"+id;
  
  return <Screen title="Reclaim sponsorship" label="Organizer" back={[base+"/manage","Dashboard"]} art={2}
    lead="Once the event ends, unused and reserved funds can return only to the organizer.">
    <div className="split">
      <section className="panel stack">
        {!event && !error && <p role="status">Reading Stellar Testnet…</p>}
        {event && <>
        <h2>Unused funds</h2>
        <div className="figure">{displayXlm(event.available+event.reserved)}</div>
        <p>All unredeemed vouchers expire at {new Date(Number(event.expires_at)*1000).toUTCString()}.</p>
      {event.closed ? <p>This event is closed. Refunded: {displayXlm(event.refunded)}.</p> : ledgerTime === undefined || ledgerTime < event.expires_at ? <p>Reclaim becomes available at the event cutoff.</p> :
      <TransactionAction label={event.available+event.reserved>0n?"Review refund":"Review event closure"} storageKey={"reclaim:"+id}
        summary={"Return " + displayXlm(event.available + event.reserved) + " to " + event.organizer + "."} onConfirmed={refresh}
        prepare={async account=>{
          if(account!==event.organizer) throw new Error("Connect the organizer wallet.");
          return client(account).reclaim({event_id:eventId(id)},{timeoutInSeconds:600});
        }}/>}

        </>}
        {error && <p role="alert">{error}</p>}
        <button className="quiet" onClick={()=>void refresh().catch(()=>setError("Could not refresh from Testnet."))}>Refresh status</button>
      </section>
      <aside className="panel stack"><h2>Event escrow</h2>
        {event && <dl><dt>Recipient</dt><dd className="address">{event.organizer}</dd>
          <dt>Vendor</dt><dd className="address">{event.vendor}</dd>
          <dt>Available</dt><dd>{displayXlm(event.available)}</dd><dt>Reserved</dt><dd>{displayXlm(event.reserved)}</dd></dl>}
        <Action quiet href={base}>View event</Action>
        
      </aside>
    </div>
  </Screen>;
}

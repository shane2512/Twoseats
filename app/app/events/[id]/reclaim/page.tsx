"use client";

import { use, useCallback, useEffect, useState } from "react";
import type { Event } from "../../../../lib/stellar/v2/types";
import { client, displayXlm, eventId } from "../../../../lib/stellar/v2-client";
import TransactionAction from "../../../components/transaction-action";

export default function Reclaim({params}: {params:Promise<{id:string}>}) {
  const {id}=use(params);
  const [event,setEvent]=useState<Event>();
  const [error,setError]=useState("");
  const refresh=useCallback(async()=>setEvent((await client().read_event({event_id:eventId(id)})).result.unwrap()),[id]);
  useEffect(()=>{void refresh().catch(()=>setError("Could not load this event."));},[refresh]);
  return <main><h1>Reclaim unused sponsorship</h1>
    {event && <><p>Organizer and refund recipient: {event.organizer}</p>
      <p>Available: {displayXlm(event.available)}. Reserved: {displayXlm(event.reserved)}.</p>
      <p>After {new Date(Number(event.expires_at)*1000).toUTCString()}, all unredeemed vouchers expire and the organizer can reclaim both amounts.</p>
      {event.closed ? <p>This event is closed. Refunded: {displayXlm(event.refunded)}.</p> :
      <TransactionAction label="Connect wallet and review" storageKey={"reclaim:"+id}
        summary={"Return " + displayXlm(event.available + event.reserved) + " to " + event.organizer + "."} onConfirmed={refresh}
        prepare={async account=>{
          if(account!==event.organizer) throw new Error("Connect the organizer wallet.");
          return client(account).reclaim({event_id:eventId(id)},{timeoutInSeconds:600});
        }}/>}
    </>}
    {error && <p role="alert">{error}</p>}
  </main>;
}

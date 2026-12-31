"use client";

import {Screen,Action} from "../../../components/screen";
import { use, useCallback, useEffect, useState } from "react";
import { Address, Contract, TransactionBuilder, scValToNative } from "@stellar/stellar-sdk";
import { Api, Server } from "@stellar/stellar-sdk/rpc";
import { TESTNET_PASSPHRASE, TESTNET_RPC, TESTNET_XLM } from "../../../../lib/stellar/client";
import type { Event } from "../../../../lib/stellar/v2/types";
import { client, displayXlm, eventId, stroops } from "../../../../lib/stellar/v2-client";
import TransactionAction from "../../../components/transaction-action";

export default function Fund({params}: {params:Promise<{id:string}>}) {
  const {id} = use(params);
  const [event,setEvent] = useState<Event>();
  const [ledgerTime,setLedgerTime] = useState<bigint>();
  const [value,setValue] = useState("");
  const [error,setError] = useState("");
  const [balance,setBalance] = useState<bigint>();
  const refresh = useCallback(async () => {
    const [tx, latest] = await Promise.all([client().read_event({event_id:eventId(id)}),new Server(TESTNET_RPC,{timeout:10000}).getLatestLedger()]);
    setEvent(tx.result.unwrap()); setError("");
    setLedgerTime(BigInt(latest.closeTime));
  },[id]);
  useEffect(() => {void refresh().catch(()=>setError("Could not load this event."));},[refresh]);
  const base="/events/"+id;
  let count:bigint|undefined;
  if(event && value){
    try {count=(event.available+stroops(value))/event.price;} catch { /* Show validation when reviewing. */ }
  }
  return <Screen title="Fund the event" label="Organizer · 02 / 03" back={[base+"/manage","Dashboard"]} art={2}
    lead="Deposit test XLM into escrow. Only a confirmed vendor redemption pays out.">
    <div className="split">
      <section className="panel stack">
        {!event && !error && <p role="status">Reading Stellar Testnet…</p>}
        {event && <>
        <h2>Sponsor vouchers</h2>
        <p>Each shared voucher costs {displayXlm(event.price)}.</p>
        {!event.closed && ledgerTime!==undefined && ledgerTime<event.expires_at && <label>Amount in test XLM<input id="amount" inputMode="decimal" value={value} onChange={e=>setValue(e.target.value)}/></label>}
        {count!==undefined && <p>Available after deposit, based on current funds — {count.toString()} vouchers.</p>}
        {balance !== undefined && <p>Organizer balance at review — {displayXlm(balance)}.</p>}
      {ledgerTime !== undefined && !event.closed && ledgerTime < event.expires_at ? <TransactionAction summary={"Deposit " + value + " test XLM into event " + id + " on contract " + process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID + ". Vendor: " + event.vendor + "."} label="Review deposit" storageKey={"fund:"+id} onConfirmed={refresh}
        prepare={async account => {
          if (account !== event.organizer) throw new Error("Connect the organizer wallet.");
          const amount = stroops(value);
          const rpc = new Server(TESTNET_RPC, {timeout:10000});
          const source = await rpc.getAccount(account);
          const balanceTx = new TransactionBuilder(source,{fee:"100",networkPassphrase:TESTNET_PASSPHRASE})
            .addOperation(new Contract(TESTNET_XLM).call("balance",Address.fromString(account).toScVal()))
            .setTimeout(30).build();
          const result = await rpc.simulateTransaction(balanceTx);
          if (!Api.isSimulationSuccess(result) || !result.result) throw new Error("Could not read the organizer wallet balance.");
          setBalance(scValToNative(result.result.retval) as bigint);
          return client(account).fund_event({event_id:eventId(id),amount}, {timeoutInSeconds:600});
        }}/> : <p>This event is closed to new funding.</p>}

        </>}
        {error && <p role="alert">{error}</p>}
        <button className="quiet" onClick={()=>void refresh().catch(()=>setError("Could not refresh from Testnet."))}>Refresh status</button>
      </section>
      <aside className="panel stack"><h2>Event escrow</h2>
        {event && <dl><dt>Organizer</dt><dd className="address">{event.organizer}</dd>
          <dt>Vendor</dt><dd className="address">{event.vendor}</dd>
          <dt>Available</dt><dd>{displayXlm(event.available)}</dd><dt>Reserved</dt><dd>{displayXlm(event.reserved)}</dd></dl>}
        <Action quiet href={base}>View event</Action>
        <a href={base+"/communities/review"}>Review communities</a>
      </aside>
    </div>
  </Screen>;
}

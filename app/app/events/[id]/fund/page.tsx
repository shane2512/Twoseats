"use client";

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
    setEvent(tx.result.unwrap());
    setLedgerTime(BigInt(latest.closeTime));
  },[id]);
  useEffect(() => {void refresh().catch(()=>setError("Could not load this event."));},[refresh]);
  return <main><h1>Fund the event</h1>
    {event && <><p>Organizer: {event.organizer}</p><p>Vendor: {event.vendor}</p>
      <p>Available sponsorship: {displayXlm(event.available)}. Voucher price: {displayXlm(event.price)}.</p>
      {balance !== undefined && <p>Organizer wallet balance: {displayXlm(balance)}.</p>}
      <p>Funds remain in Testnet escrow until vendor redemption or the organizer reclaims the remainder after the event closes.</p>
      <label htmlFor="amount">Amount in test XLM</label><input id="amount" inputMode="decimal" value={value} onChange={e=>setValue(e.target.value)} />
      {ledgerTime !== undefined && !event.closed && ledgerTime < event.expires_at ? <TransactionAction summary={"Deposit " + value + " test XLM into this event escrow."} label="Connect wallet and review" storageKey={"fund:"+id} onConfirmed={refresh}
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
    <p><button onClick={()=>void refresh().catch(()=>setError("Could not refresh from Testnet."))}>Refresh status</button></p>
    {error && <p role="alert">{error}</p>}
  </main>;
}

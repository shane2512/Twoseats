"use client";

import {Screen,Action} from "../../components/screen";
import { useEffect, useState } from "react";
import { StrKey, Transaction, TransactionBuilder, scValToNative } from "@stellar/stellar-sdk";
import { Api, Server } from "@stellar/stellar-sdk/rpc";
import { signIn, json } from "../../../lib/stellar/session";
import { Client } from "../../../lib/stellar/v2/client";
import {createKey} from "../../../lib/stellar/recovery";
import {recover,send,exists} from "../../../lib/stellar/tracked";
import {useWallet} from "../../components/wallet-badge";
import { verifyV2Deployment } from "../../../lib/stellar/v2-client";
import { eventMetadata, metadataHash } from "../../../lib/metadata";
import { TESTNET_PASSPHRASE, TESTNET_RPC } from "../../../lib/stellar/client";


const contractId = process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID || "";
const maxStroops = 9_223_372_036_854_775_807n;

function amount(value: string) {
  if (!/^(0|[1-9]\d*)(\.\d{1,7})?$/.test(value)) throw new Error("Enter a positive XLM amount with at most seven decimal places.");
  const [whole, fractional = ""] = value.split(".");
  const stroops = BigInt(whole) * 10_000_000n + BigInt(fractional.padEnd(7, "0"));
  if (stroops <= 0n || stroops > maxStroops) throw new Error("Enter a valid positive voucher price.");
  return stroops;
}

type Review = {
  tx: Awaited<ReturnType<Client["create_event"]>>;
  organizer: string; vendor: string; fee: string; price: string; title:string; description:string; start:string; expiry: string;
};

export default function NewEvent() {
  const [title,setTitle] = useState("");
  const [description,setDescription] = useState("");
  const [start,setStart] = useState("");
  const [end,setEnd] = useState("");
  const [vendor,setVendor] = useState("");
  const [price,setPrice] = useState("");
  const [review,setReview] = useState<Review>();
  const [status,setStatus] = useState("");
  const [hash,setHash] = useState("");
  const [link,setLink] = useState("");
  const [busy,setBusy] = useState(false);

  const {address,network}=useWallet();
  const [blocked,setBlocked]=useState(false);
  useEffect(()=>{
    if(!address || network!=="Testnet")return;
    let live=true;
    void recover(address,createKey,async (_,value)=>{
      if(!value)throw Error("Missing event ID.");
      const id=scValToNative(value) as Uint8Array;
      const chain=new Client({contractId,networkPassphrase:TESTNET_PASSPHRASE,rpcUrl:TESTNET_RPC});
      const event=(await chain.read_event({event_id:id})).result.unwrap();
      if(!live || event.organizer!==address)throw Error("Check organizer.");
      setLink("/events/"+Array.from(id,b=>b.toString(16).padStart(2,"0")).join(""));
    }).then(result=>{
      if(!live || !result)return;
      setStatus(result.message);setBlocked(!!result.pending);
      if(result.done || result.pending)setHash(result.hash||"");
      if(result.link)setLink(result.link);
    }).catch(()=>{if(live){setBlocked(true);setStatus("Keep the saved event record and check the original hash before continuing.");}});
    return ()=>{live=false;};
  },[address,network]);
  async function prepare() {
    setBusy(true);
    setStatus("Checking details. Review the wallet sign-in message to save public information.");
    setReview(undefined);
    try {
      if (!StrKey.isValidContract(contractId)) throw new Error("The Testnet contract is not configured.");
      if (!StrKey.isValidEd25519PublicKey(vendor.trim())) throw new Error("Enter the vendor's Stellar wallet address.");
      const startMs = new Date(start).getTime(), endMs = new Date(end).getTime();
      if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) throw new Error("Enter the event start and end.");
      const terms = eventMetadata({title,description,opensAt:String(Math.floor(startMs/1000)),expiresAt:String(Math.floor(endMs/1000))});
      const priceStroops = amount(price);
      const organizer = await signIn();
      if(exists(organizer,createKey))throw Error("Check the previous event first.");
      if (organizer === vendor.trim()) throw new Error("Organizer and vendor wallets must differ.");
      const latest = await new Server(TESTNET_RPC, {timeout:10000}).getLatestLedger();
      if (BigInt(terms.expiresAt) <= BigInt(latest.closeTime)) throw new Error("The event must end in the future.");
      const saved = await json(await fetch("/api/metadata", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(terms)}));
      const hashBytes = await metadataHash(terms);
      const hashHex = Array.from(hashBytes, byte => byte.toString(16).padStart(2,"0")).join("");
      if (saved.hash !== hashHex) throw new Error("The saved event details failed verification.");
      await verifyV2Deployment();
      const client = new Client({contractId,publicKey:organizer,networkPassphrase:TESTNET_PASSPHRASE,rpcUrl:TESTNET_RPC});
      const nonce = crypto.getRandomValues(new BigUint64Array(1))[0] || 1n;
      const tx = await client.create_event({organizer,vendor:vendor.trim(),price:priceStroops,opens_at:BigInt(terms.opensAt),expires_at:BigInt(terms.expiresAt),terms:hashBytes,nonce}, {timeoutInSeconds:600});
      if (tx.simulation && Api.isSimulationError(tx.simulation)) throw new Error(tx.simulation.error);
      tx.result.unwrap();
      const envelope = TransactionBuilder.fromXdr(tx.toXdr(), TESTNET_PASSPHRASE);
      if (!(envelope instanceof Transaction)) throw new Error("Unexpected transaction.");
      setReview({tx,organizer,vendor:vendor.trim(),fee:envelope.fee,price,title:terms.title,description:terms.description,start:terms.opensAt,expiry:terms.expiresAt});
      setStatus("Review the event before signing.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message || "Could not prepare the event." : "Could not prepare the event.");
    } finally { setBusy(false); }
  }

  async function submit() {
    if (!review) return;
    setBusy(true);
    try {
      setStatus("Review the transaction in your wallet.");
      await verifyV2Deployment();
      const result=await send(review.tx,review.organizer,createKey,setHash,async (_,value)=>{
        if(!value)throw Error("Missing event ID.");
        const id=scValToNative(value) as Uint8Array;
        const chain=new Client({contractId,networkPassphrase:TESTNET_PASSPHRASE,rpcUrl:TESTNET_RPC});
        const event=(await chain.read_event({event_id:id})).result.unwrap();
        if(event.organizer!==review.organizer || event.vendor!==review.vendor)throw Error("Check event.");
        setLink("/events/"+Array.from(id,b=>b.toString(16).padStart(2,"0")).join(""));
      });
      setStatus(result.message);setBlocked(!!result.pending);
      if(!result.pending && !result.done){setReview(undefined);setHash("");}
    } catch (error) {
      setStatus(error instanceof Error ? error.message || "Could not submit the event." : "Could not submit the event.");
    } finally { setBusy(false); }
  }

  return <Screen title="Create an event" label="Organizer · 01 / 03" back={["/events","Events"]} art={1}
    lead="Choose what two attendees can share. You’ll fund the event separately.">
    <div className="split">
    <section className="panel stack">
    <h2>Event details</h2>
    <p>These details will be public. Leave out private contact information.</p>
    <form className="fields" onSubmit={event => {event.preventDefault(); void prepare();}}>
      <label htmlFor="title">Event name</label><input id="title" placeholder="Event name" value={title} onChange={e=>setTitle(e.target.value)} maxLength={100} required disabled={busy || !!hash || !!review} />
      <label htmlFor="description">Description</label><textarea id="description" placeholder="What will people share at the event?" value={description} onChange={e=>setDescription(e.target.value)} maxLength={500} required disabled={busy || !!hash || !!review} />
      <div className="dates"><label htmlFor="start">Starts in your local time<input id="start" type="datetime-local" value={start} onChange={e=>setStart(e.target.value)} required disabled={busy || !!hash || !!review} /></label>
      <label htmlFor="end">Ends in your local time<input id="end" type="datetime-local" value={end} onChange={e=>setEnd(e.target.value)} required disabled={busy || !!hash || !!review} /></label></div>
      <label htmlFor="vendor">Vendor Stellar wallet</label><input id="vendor" placeholder="Public address (G…)" value={vendor} onChange={e=>setVendor(e.target.value)} required disabled={busy || !!hash || !!review} />
      <label htmlFor="price">Price per voucher in test XLM</label><input id="price" placeholder="Amount for both attendees" inputMode="decimal" value={price} onChange={e=>setPrice(e.target.value)} required disabled={busy || !!hash || !!review} />
      <p>Sign in to save the details, then review the network fee before creating the event.</p>
      {!blocked && !review && !hash && <button disabled={busy} type="submit">{busy?"Checking…":"Review event"}</button>}
    </form></section>
    <aside className="panel stack" aria-live="polite">
    {!blocked && !review && !hash && <><span className="tag">Before you sign</span><h2>One voucher for two</h2>
      <p>Set the combined price in test XLM. The vendor and price are fixed once you create the event.</p>
      <dl><dt>Network</dt><dd>Stellar Testnet</dd><dt>Funding now</dt><dd>0 test XLM</dd><dt>Next step</dt><dd>Fund the event</dd></dl>
      <a href="/help#organizer">Organizer guide</a></>}
    {review && !hash && <section tabIndex={-1} ref={el=>{if(el && !busy && document.activeElement===document.body) el.focus();}} className="stack" aria-label="Review event"><h2>Review before signing</h2>
      <p>Event: {review.title}</p><p>Description: {review.description}</p>
      <p>Network: Stellar Testnet. Organizer: {review.organizer}</p><p>Vendor: {review.vendor}</p>
      <p>Voucher price: {review.price} test XLM. Funding now: 0 XLM.</p><p>Maximum fee: {review.fee} stroops.</p>
      <p>Starts: {new Date(Number(review.start)*1000).toUTCString()}</p>
      <p>Cutoff: {new Date(Number(review.expiry)*1000).toUTCString()}</p>
      <button disabled={busy} onClick={()=>void submit()}>Sign and create event</button>{" "}<button disabled={busy} onClick={()=>{setReview(undefined);setStatus("Review cancelled. No event was submitted.");}}>Cancel review</button>
    </section>}
    <p role="status">{status}</p>
    {hash && <p><a href={"https://stellar.expert/explorer/testnet/tx/"+hash}>View transaction</a></p>}
    {link && <div className="actions"><Action href={link+"/fund"}>Fund your event</Action><Action quiet href={link}>Open your event</Action></div>}
    {hash && !link && !busy && <button className="quiet" onClick={()=>location.reload()}>Recheck status</button>}
    </aside></div>
  </Screen>;
}

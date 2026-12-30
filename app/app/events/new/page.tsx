"use client";

import { useEffect, useState } from "react";
import { StrKey, Transaction, TransactionBuilder, scValToNative } from "@stellar/stellar-sdk";
import { Api, Server } from "@stellar/stellar-sdk/rpc";
import { getAddress, getNetworkDetails, requestAccess, signMessage } from "@stellar/varial-sdk";
import { Client } from "../../../lib/stellar/v2/client";
import { eventMetadata, metadataHash } from "../../../lib/metadata";
import { TESTNET_PASSPHRASE, TESTNET_RPC, submitPrepared } from "../../../lib/stellar/client";
import { signWithVarial } from "../../../lib/stellar/varial";

const contractId = process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID || "";
const maxStroops = 9_223_372_036_854_775_807n;

function amount(value: string) {
  if (!/^(0|[1-9]\d*)(\.\d{1,7})?$/.test(value)) throw new Error("Enter a positive XLM amount with at most seven decimal places.");
  const [whole, fractional = ""] = value.split(".");
  const stroops = BigInt(whole) * 10_000_000n + BigInt(fractional.padEnd(7, "0"));
  if (stroops <= 0n || stroops > maxStroops) throw new Error("Enter a valid positive voucher price.");
  return stroops;
}

async function json(response: Response) {
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "The request failed.");
  return body;
}

async function signIn() {
  const network = await getNetworkDetails();
  if (network.error || network.networkPassphrase !== TESTNET_PASSPHRASE) throw new Error("Select Stellar Testnet in Varial.");
  const access = await requestAccess();
  if (access.error || !StrKey.isValidEd25519PublicKey(access.address)) throw new Error(access.error?.message || "Connect a Stellar account.");
  const challenge = await json(await fetch("/api/session/challenge", {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({address:access.address})
  }));
  const signed = await signMessage(challenge.message, {address:access.address, networkPassphrase:TESTNET_PASSPHRASE});
  if (signed.error || !signed.signedMessage || signed.signerAddress !== access.address) throw new Error(signed.error?.message || "Wallet sign-in was not approved.");
  const signature = typeof signed.signedMessage === "string" ? signed.signedMessage : btoa(Array.from(signed.signedMessage, byte => String.fromCharCode(byte)).join(""));
  const selected = await getAddress();
  const currentNetwork = await getNetworkDetails();
  if (selected.error || selected.address !== access.address || currentNetwork.error || currentNetwork.networkPassphrase !== TESTNET_PASSPHRASE) throw new Error("The wallet account or network changed. Try again.");
  await json(await fetch("/api/session/verify", {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({address:access.address, nonce:challenge.nonce, signature})
  }));
  return access.address;
}

type Review = {
  tx: Awaited<ReturnType<Client["create_event"]>>;
  organizer: string; vendor: string; fee: string; price: string; expiry: string;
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

  useEffect(() => {
    const pending = localStorage.getItem("twoseats-pending-event");
    if (!pending || !/^[a-f0-9]{64}$/.test(pending)) return;
    setHash(pending);
    setStatus("Checking the previous transaction before another attempt.");
    void (async () => {
      try {
        const result = await new Server(TESTNET_RPC, {timeout:10000}).getTransaction(pending);
        if (result.status === Api.GetTransactionStatus.SUCCESS && result.returnValue) {
          const id = scValToNative(result.returnValue) as Uint8Array;
          const client = new Client({contractId, networkPassphrase:TESTNET_PASSPHRASE, rpcUrl:TESTNET_RPC});
          (await client.read_event({event_id:id})).result.unwrap();
          setLink("/events/" + Array.from(id, byte => byte.toString(16).padStart(2,"0")).join(""));
          localStorage.removeItem("twoseats-pending-event");
          setStatus("Previous event confirmed on ledger " + result.ledger + ".");
        } else if (result.status === Api.GetTransactionStatus.FAILED) {
          localStorage.removeItem("twoseats-pending-event");
          setHash("");
          setStatus("The previous transaction failed. You can prepare a new one.");
        } else {
          setStatus("The previous transaction is not yet confirmed. Check the explorer before retrying.");
        }
      } catch {
        setStatus("Unable to check the previous transaction. Try again after reconnecting.");
      }
    })();
  }, []);
  async function prepare() {
    setBusy(true);
    setStatus("");
    setReview(undefined);
    try {
      if (!StrKey.isValidContract(contractId)) throw new Error("The Testnet contract is not configured.");
      if (!StrKey.isValidEd25519PublicKey(vendor.trim())) throw new Error("Enter the vendor's Stellar wallet address.");
      const startMs = new Date(start).getTime(), endMs = new Date(end).getTime();
      if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) throw new Error("Enter the event start and end.");
      const terms = eventMetadata({title,description,opensAt:String(Math.floor(startMs/1000)),expiresAt:String(Math.floor(endMs/1000))});
      const priceStroops = amount(price);
      const organizer = await signIn();
      if (organizer === vendor.trim()) throw new Error("Organizer and vendor wallets must differ.");
      const latest = await new Server(TESTNET_RPC, {timeout:10000}).getLatestLedger();
      if (BigInt(terms.expiresAt) <= BigInt(latest.closeTime)) throw new Error("The event must end in the future.");
      const saved = await json(await fetch("/api/metadata", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(terms)}));
      const hashBytes = await metadataHash(terms);
      const hashHex = Array.from(hashBytes, byte => byte.toString(16).padStart(2,"0")).join("");
      if (saved.hash !== hashHex) throw new Error("The saved event details failed verification.");
      const client = new Client({contractId,publicKey:organizer,networkPassphrase:TESTNET_PASSPHRASE,rpcUrl:TESTNET_RPC});
      const nonce = crypto.getRandomValues(new BigUint64Array(1))[0] || 1n;
      const tx = await client.create_event({organizer,vendor:vendor.trim(),price:priceStroops,opens_at:BigInt(terms.opensAt),expires_at:BigInt(terms.expiresAt),terms:hashBytes,nonce}, {timeoutInSeconds:600});
      if (tx.simulation && Api.isSimulationError(tx.simulation)) throw new Error(tx.simulation.error);
      tx.result.unwrap();
      const envelope = TransactionBuilder.fromXdr(tx.toXdr(), TESTNET_PASSPHRASE);
      if (!(envelope instanceof Transaction)) throw new Error("Unexpected transaction.");
      setReview({tx,organizer,vendor:vendor.trim(),fee:envelope.fee,price,expiry:terms.expiresAt});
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
      const result = await submitPrepared(review.tx, review.organizer, signWithVarial, txHash => {
        setHash(txHash);
        localStorage.setItem("twoseats-pending-event", txHash);
        setStatus("Transaction submitted. Waiting for ledger confirmation.");
      });
      if (result.status !== "CONFIRMED" || !result.returnValue) {
        setStatus("Transaction status: " + result.status + ". Check its ledger status before retrying.");
        return;
      }
      const id = scValToNative(result.returnValue) as Uint8Array;
      const client = new Client({contractId,networkPassphrase:TESTNET_PASSPHRASE,rpcUrl:TESTNET_RPC});
      const event = (await client.read_event({event_id:id})).result.unwrap();
      if (event.organizer !== review.organizer || event.vendor !== review.vendor) throw new Error("Confirmed event does not match your review.");
      const eventId = Array.from(id, byte => byte.toString(16).padStart(2,"0")).join("");
      localStorage.removeItem("twoseats-pending-event");
      setLink("/events/" + eventId);
      setStatus("Event confirmed on ledger " + result.ledger + ". Fund it before people accept introductions.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message || "Could not submit the event." : "Could not submit the event.");
    } finally { setBusy(false); }
  }

  return <main><h1>Create an event</h1><p>These details are public. Keep contact and meeting information private.</p>
    <form onSubmit={event => {event.preventDefault(); void prepare();}}>
      <label htmlFor="title">Event name</label><input id="title" value={title} onChange={e=>setTitle(e.target.value)} maxLength={100} required disabled={busy || !!hash} />
      <label htmlFor="description">Description</label><textarea id="description" value={description} onChange={e=>setDescription(e.target.value)} maxLength={500} required disabled={busy || !!hash} />
      <label htmlFor="start">Starts in your local time</label><input id="start" type="datetime-local" value={start} onChange={e=>setStart(e.target.value)} required disabled={busy || !!hash} />
      <label htmlFor="end">Ends in your local time</label><input id="end" type="datetime-local" value={end} onChange={e=>setEnd(e.target.value)} required disabled={busy || !!hash} />
      <label htmlFor="vendor">Vendor Stellar wallet</label><input id="vendor" value={vendor} onChange={e=>setVendor(e.target.value)} required disabled={busy || !!hash} />
      <label htmlFor="price">Price per voucher in test XLM</label><input id="price" inputMode="decimal" value={price} onChange={e=>setPrice(e.target.value)} required disabled={busy || !!hash} />
      <button disabled={busy || !!hash} type="submit">Connect wallet and review</button>
    </form>
    {review && !hash && <section aria-label="Review event"><h2>Review before signing</h2>
      <p>Network: Stellar Testnet. Organizer: {review.organizer}</p><p>Vendor: {review.vendor}</p>
      <p>Voucher price: {review.price} test XLM. Funding now: 0 XLM.</p><p>Maximum fee: {review.fee} stroops.</p>
      <p>Cutoff: {new Date(Number(review.expiry)*1000).toUTCString()}</p>
      <button disabled={busy} onClick={()=>void submit()}>Sign and create event</button>
    </section>}
    <p role="status">{status}</p>
    {hash && <p><a href={"https://stellar.expert/explorer/testnet/tx/"+hash}>View transaction</a></p>}
    {link && <p><a href={link}>Open your event</a></p>}
  </main>;
}

"use client";

import { useState } from "react";
import { StrKey, Transaction, TransactionBuilder, scValToNative } from "@stellar/stellar-sdk";
import { Server } from "@stellar/stellar-sdk/rpc";
import { getNetworkDetails, requestAccess } from "@stellar/varial-sdk";
import { Client } from "../../../.proof-build/v2/client.js";
import { submitPrepared, TESTNET_PASSPHRASE, TESTNET_RPC } from "../../../.proof-build/client.js";
import { signWithVarial } from "../../../.proof-build/varial.js";

const contract = "CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV";
const vendor = "GDQT7ZBUNTQ7HJH5BLTCJI7VXSNW5KQRCMQ7EJIVAW2GXPIQEE3W2SCU";

async function prepare() {
  const network = await getNetworkDetails();
  if (network.error || network.networkPassphrase !== TESTNET_PASSPHRASE) throw new Error("Select Stellar Testnet in Varial.");
  const access = await requestAccess();
  if (access.error || !StrKey.isValidEd25519PublicKey(access.address)) throw new Error(access.error?.message || "Connect a Stellar wallet.");
  if (access.address === vendor) throw new Error("Select an account other than the vendor.");
  const client = new Client({ contractId: contract, publicKey: access.address, networkPassphrase: TESTNET_PASSPHRASE, rpcUrl: TESTNET_RPC });
  const now = BigInt((await new Server(TESTNET_RPC).getLatestLedger()).closeTime);
  const expiry = now + 3600n;
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("TwoSeats v2 Testnet wallet verification")));
  const nonce = crypto.getRandomValues(new BigUint64Array(1))[0] || 1n;
  const tx = await client.create_event({ organizer: access.address, vendor, price: 10_000_000n, opens_at: now, expires_at: expiry, terms: digest, nonce });
  tx.result.unwrap();
  const envelope = TransactionBuilder.fromXdr(tx.toXdr(), TESTNET_PASSPHRASE);
  if (!(envelope instanceof Transaction)) throw new Error("Unexpected transaction envelope.");
  return { tx, organizer: access.address, fee: envelope.fee, expiry };
}

export default function WalletProof() {
  const [review, setReview] = useState<Awaited<ReturnType<typeof prepare>>>();
  const [status, setStatus] = useState("");
  const [hash, setHash] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(action: () => Promise<void>) {
    setBusy(true);
    try { await action(); } catch (error) { setStatus(error instanceof Error ? error.message : String(error)); }
    finally { setBusy(false); }
  }
  return <main>
    <h1>TwoSeats v2 Testnet wallet check</h1>
    <p>Creating an unfunded test event charges a Testnet network fee. It transfers no XLM.</p>
    <p>Contract {contract}</p>
    <button disabled={busy || !!hash} onClick={() => void run(async () => {
      setStatus("Preparing a Testnet transaction.");
      setReview(await prepare());
      setStatus("Review the transaction details before signing.");
    })}>Connect Varial and prepare</button>
    {review && <section aria-label="Transaction review">
      <p>Network {TESTNET_PASSPHRASE}</p>
      <p>Organizer and fee payer {review.organizer}</p>
      <p>Vendor {vendor}</p>
      <p>Voucher price 1 test XLM. Event funding 0 XLM.</p>
      <p>Maximum transaction fee {review.fee} stroops.</p>
      <p>Event cutoff {new Date(Number(review.expiry) * 1000).toISOString()}</p>
      <button disabled={busy || !!hash} onClick={() => void run(async () => {
        setStatus("Review the transaction in Varial.");
        const result = await submitPrepared(review.tx, review.organizer, signWithVarial, submitted => {
          setHash(submitted);
          localStorage.setItem("twoseats-v2-wallet-proof", submitted);
          setStatus("Checking ledger finality.");
        });
        if (result.status !== "CONFIRMED" || !result.returnValue) {
          setStatus("Transaction " + result.status + ". Check its ledger state before retrying.");
          return;
        }
        const id = scValToNative(result.returnValue) as Uint8Array;
        const client = new Client({contractId:contract, networkPassphrase:TESTNET_PASSPHRASE, rpcUrl:TESTNET_RPC});
        const event = (await client.read_event({event_id:id})).result.unwrap();
        if (event.organizer !== review.organizer) throw new Error("Confirmed event has a different organizer.");
        setStatus("Confirmed on ledger " + result.ledger + ". Event " + Array.from(id, byte => byte.toString(16).padStart(2,"0")).join(""));
      })}>Sign and submit</button>
    </section>}
    <p role="status">{status}</p>
    {hash && <a href={"https://stellar.expert/explorer/testnet/tx/" + hash}>Inspect transaction {hash}</a>}
  </main>;
}

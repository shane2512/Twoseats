"use client";

import { useEffect, useState } from "react";
import { Transaction, TransactionBuilder, xdr } from "@stellar/stellar-sdk";
import type { AssembledTransaction, Result } from "@stellar/stellar-sdk/contract";
import { Api, Server } from "@stellar/stellar-sdk/rpc";
import { walletAccess, walletSignTransaction } from "../../lib/stellar/wallet";
import { TESTNET_PASSPHRASE, TESTNET_RPC, submitPrepared } from "../../lib/stellar/client";
import { parsePending, safelyExpired } from "../../lib/stellar/pending";
import { verifyV2Deployment } from "../../lib/stellar/v2-client";


type Review = { account:string; tx:AssembledTransaction<Result<unknown>>; fee:string; summary:string };
export default function TransactionAction({label, storageKey, summary, prepare, onConfirmed}: {
  label:string;
  storageKey:string;
  summary:string;
  prepare:(account:string)=>Promise<AssembledTransaction<Result<unknown>>>;
  onConfirmed:(hash:string, value?:xdr.ScVal)=>Promise<void>;
}) {
  const [review,setReview] = useState<Review>();
  const [message,setMessage] = useState("");
  const [hash,setHash] = useState("");
  const [busy,setBusy] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return;
    const record = parsePending(saved);
    const pending = record?.hash || (/^[a-f0-9]{64}$/.test(saved) ? saved : "");
    if (!pending) return;
    setHash(pending);
    setMessage("Checking the previous transaction.");
    void (async () => {
      try {
        const result = await new Server(TESTNET_RPC, {timeout:10000}).getTransaction(pending);
        if (result.status === Api.GetTransactionStatus.SUCCESS) {
          await onConfirmed(pending, result.returnValue);
          localStorage.removeItem(storageKey);
          setMessage("Confirmed on ledger " + result.ledger + ".");
        } else if (result.status === Api.GetTransactionStatus.FAILED) {
          localStorage.removeItem(storageKey);
          setHash("");
          setMessage("The previous transaction failed. You can try again.");
        } else if (record && safelyExpired(record,result)) {
          localStorage.removeItem(storageKey);
          setHash("");
          setMessage("The previous transaction expired without being recorded. You can prepare a new one.");
        } else setMessage("The previous transaction is not yet confirmed. Check its status before retrying.");
      } catch { setMessage("Could not check the previous transaction. Reconnect and refresh."); }
    })();
  }, [storageKey, onConfirmed]);

  async function reviewTransaction() {
    if(localStorage.getItem(storageKey)){setMessage("A transaction is pending. Refresh to check status.");return;}
    setBusy(true);
    setMessage("Checking the wallet and simulating on Stellar Testnet…");
    try {
      const account = await walletAccess();
      await verifyV2Deployment();
      const tx = await prepare(account);
      if (tx.simulation && Api.isSimulationError(tx.simulation)) throw new Error(tx.simulation.error);
      tx.result.unwrap();
      const envelope = TransactionBuilder.fromXdr(tx.toXdr(), TESTNET_PASSPHRASE);
      if (!(envelope instanceof Transaction)) throw new Error("Unexpected transaction.");
      setReview({account, tx, fee:envelope.fee, summary});
      setMessage("Review the details and fee before signing.");
    } catch (error) { setMessage(error instanceof Error ? error.message || "Could not prepare the transaction." : "Could not prepare the transaction."); }
    finally { setBusy(false); }
  }

  async function submit() {
    if (!review || review.summary!==summary) return;
    if (localStorage.getItem(storageKey)){
      setMessage("A transaction is pending. Refresh to check its status before signing.");
      return;
    }
    setBusy(true);
    try {
      setMessage("Review the transaction in your wallet.");
      await verifyV2Deployment();
      const result = await submitPrepared(review.tx, review.account, walletSignTransaction, (hash, pending) => {
        localStorage.setItem(storageKey,pending ? JSON.stringify(pending) : hash);
        setHash(hash);
        setMessage("Waiting for ledger confirmation.");
      });
      if (result.status === "CONFIRMED") {
        await onConfirmed(result.hash, result.returnValue);
        localStorage.removeItem(storageKey);
        setMessage("Confirmed on ledger " + result.ledger + ".");
      } else setMessage("Transaction status: " + result.status + ". Check ledger status before retrying.");
    } catch (error) { setMessage(error instanceof Error ? error.message || "Transaction failed." : "Transaction failed."); }
    finally { setBusy(false); }
  }

  const changed=review && review.summary!==summary;
  return <section className="transaction">
    {!review && !hash && <button disabled={busy} onClick={()=>void reviewTransaction()}>{busy?"Preparing…":label}</button>}
    {review && !hash && <div className="review stack">
      <h3>Review before signing</h3><p>{review.summary}</p>
      <dl><dt>Account</dt><dd className="address">{review.account}</dd><dt>Network</dt><dd>Stellar Testnet</dd>
        <dt>Maximum fee</dt><dd>{review.fee} stroops</dd></dl>
      {changed && <p role="alert">Details changed. Cancel this review and prepare a new one.</p>}
      <div className="actions"><button disabled={busy || !!changed} onClick={()=>void submit()}>Sign and submit</button>
      <button className="quiet" disabled={busy} onClick={()=>{setReview(undefined);setMessage("Review cancelled. Nothing was submitted.");}}>Cancel review</button></div>
    </div>}
    <p role="status">{message}</p>
    {hash && <div className="actions"><a href={"https://stellar.expert/explorer/testnet/tx/" + hash}>View transaction</a>
      {!busy && <button className="quiet" onClick={()=>location.reload()}>Recheck status</button>}</div>}
  </section>;
}

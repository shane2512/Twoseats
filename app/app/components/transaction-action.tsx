"use client";

import { useEffect, useState } from "react";
import { Transaction, TransactionBuilder, xdr } from "@stellar/stellar-sdk";
import type { AssembledTransaction, Result } from "@stellar/stellar-sdk/contract";
import { Api } from "@stellar/stellar-sdk/rpc";
import { walletAccess } from "../../lib/stellar/wallet";
import { TESTNET_PASSPHRASE } from "../../lib/stellar/client";
import {exists,recover,send} from "../../lib/stellar/tracked";
import {useWallet} from "./wallet-badge";
import { verifyV2Deployment } from "../../lib/stellar/v2-client";


type Review = { account:string; tx:AssembledTransaction<Result<unknown>>; fee:string; summary:string };
export default function TransactionAction({label, storageKey, summary, prepare, onConfirmed, previewFor, beforeSign}: {
  label:string;
  previewFor?:string;
  beforeSign?:(account:string)=>Promise<void>;
  storageKey:string;
  summary:string;
  prepare:(account:string)=>Promise<AssembledTransaction<Result<unknown>>>;
  onConfirmed:(hash:string, value?:xdr.ScVal)=>Promise<void>;
}) {
  const [review,setReview] = useState<Review>();
  const [message,setMessage] = useState("");
  const [hash,setHash] = useState("");
  const [busy,setBusy] = useState(false);

  const {address,network}=useWallet();
  const [stateLink,setStateLink]=useState("");
  const [blocked,setBlocked]=useState(false);
  useEffect(()=>{
    if(!address || network!=="Testnet")return;
    let live=true;
    void recover(address,storageKey,async (hash,value)=>{
      if(!live)throw Error("Review after reconnecting.");
      await onConfirmed(hash,value);
    }).then(result=>{
      if(!live || !result)return;
      setMessage(result.message);setStateLink(result.link||"");setBlocked(!!result.pending);
      if(result.done || result.pending)setHash(result.hash||"");
    }).catch(()=>{if(live){setBlocked(true);setMessage("Cannot verify saved operation. Keep the record and check the original transaction.");}});
    return ()=>{live=false;};
  },[address,network,storageKey,onConfirmed]);

  // Passive previews only invoke read-only simulation. Wallet prompts require a click.
  useEffect(()=>{
    if(!previewFor || exists(address,storageKey))return;
    let active=true;
    const timer=setTimeout(()=>{
      setBusy(true);setMessage("Checking eligibility and the Testnet fee…");
      void verifyV2Deployment().then(()=>prepare(previewFor)).then(tx=>{
        if(!active)return;
        setReview(checkReview(tx,previewFor,summary));setMessage("");
      }).catch(e=>{if(active)setMessage(e instanceof Error?e.message:"Could not check the fee. Retry.");})
        .finally(()=>{if(active)setBusy(false);});
    },350);
    return ()=>{active=false;clearTimeout(timer);};
  },[previewFor,prepare,storageKey,summary,address]);

  function checkReview(tx:Review["tx"],account:string,summary:string){
    if(tx.simulation && Api.isSimulationError(tx.simulation))throw new Error(tx.simulation.error);
    tx.result.unwrap();
    const envelope=TransactionBuilder.fromXdr(tx.toXdr(),TESTNET_PASSPHRASE);
    if(!(envelope instanceof Transaction) || envelope.source!==account)throw new Error("Unexpected transaction source.");
    return {account,tx,fee:envelope.fee,summary};
  }

  async function reviewTransaction() {
    if(exists(address,storageKey)){setMessage("A transaction is pending. Refresh to check status.");return;}
    setBusy(true);
    setMessage("Checking the wallet and simulating on Stellar Testnet…");
    try {
      const account = await walletAccess();
      await verifyV2Deployment();
      const tx = await prepare(account);
      setReview(checkReview(tx,account,summary));
      setMessage("Review the details and fee before signing.");
    } catch (error) { setMessage(error instanceof Error ? error.message || "Could not prepare the transaction." : "Could not prepare the transaction."); }
    finally { setBusy(false); }
  }

  async function submit() {
    if (!review || review.summary!==summary) return;
    if (exists(address,storageKey)){
      setMessage("A transaction is pending. Refresh to check its status before signing.");
      return;
    }
    setBusy(true);
    try {
      setMessage("Review the transaction in your wallet.");
      await verifyV2Deployment();
      if(await walletAccess()!==review.account)throw new Error("Wallet changed. Review again.");
      if(beforeSign)await beforeSign(review.account);
      const result=await send(review.tx,review.account,storageKey,h=>{
        setHash(h);setMessage("Waiting for ledger confirmation.");
      },onConfirmed);
      setMessage(result.message);setBlocked(!!result.pending);
      if(!result.done && !result.pending){setHash("");setReview(undefined);}
    } catch (error) { setMessage(error instanceof Error ? error.message || "Transaction failed." : "Transaction failed."); }
    finally { setBusy(false); }
  }

  const changed=review && review.summary!==summary;
  return <section className="transaction">
    {!blocked && !review && !hash && <button disabled={busy || !!(previewFor && !message)} onClick={()=>void reviewTransaction()}>{busy || (previewFor && !message)?"Preparing…":previewFor?"Recheck eligibility and fee":label}</button>}
    {!blocked && review && !hash && <div className="review stack">
      <h3>Review before signing</h3><p>{review.summary}</p>
      <dl><dt>Account</dt><dd className="address">{review.account}</dd><dt>Network</dt><dd>Stellar Testnet</dd>
        <dt>Maximum fee</dt><dd>{review.fee} stroops</dd></dl>
      {changed && <p role="alert">Details changed. Cancel this review and prepare a new one.</p>}
      <div className="actions"><button disabled={busy || !!changed} onClick={()=>void submit()}>{previewFor?label:"Sign and submit"}</button>
      <button className="quiet" disabled={busy} onClick={()=>{setReview(undefined);setMessage("Review cancelled. Nothing was submitted.");}}>Cancel review</button></div>
    </div>}
    <p role="status">{message}</p>
    {stateLink && <a href={stateLink}>View current contract state</a>}
    {hash && <div className="actions"><a href={"https://stellar.expert/explorer/testnet/tx/" + hash}>View transaction</a>
      {!busy && <button className="quiet" onClick={()=>location.reload()}>Recheck status</button>}</div>}
  </section>;
}

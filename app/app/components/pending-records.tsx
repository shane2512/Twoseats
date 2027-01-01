"use client";
import {useState} from "react";
import {decode,manual,reconcile} from "../../lib/stellar/recovery";
import {prefix} from "../../lib/stellar/tracked";

// Some actions disappear from their original screen once the ledger changes.
export function PendingRecords({account}:{account:string}){
  const [keys,setKeys]=useState<string[]>();
  const [message,setMessage]=useState("");
  const [hash,setHash]=useState("");
  const [link,setLink]=useState("");
  const [busy,setBusy]=useState(false);
  function list(){
    const scope=prefix(account);
    setKeys(Object.keys(localStorage).filter(k=>k.startsWith(scope)).map(k=>k.slice(scope.length)));
    setMessage("");setHash("");setLink("");
  }
  async function check(key:string){
    setBusy(true);setHash("");setLink("");setMessage("Checking Testnet…");
    try{
      const raw=localStorage.getItem(prefix(account)+key);
      if(!raw){list();return;}
      const {op}=decode(raw,account,key);
      setHash(op.hash);
      const result=await reconcile(raw,account,key);
      setMessage(result.message);
      if(result.kind==="observed")setLink(result.link);
      if(result.kind==="confirmed"){
        const base="/events/"+op.event;
        setLink(op.method==="propose_pair"?base+"/pairs/"+op.pair:op.method==="redeem"?base+"/receipts/"+op.pair:base);
      }
    }catch{setMessage(manual);}
    finally{setBusy(false);}
  }
  return <section className="stack">
    <button className="quiet" disabled={busy} onClick={list}>Check saved transactions</button>
    {keys?.length===0 && <p>No pending records for this account on this browser.</p>}
    {keys?.map(key=><button key={key} disabled={busy} className="quiet address" onClick={()=>void check(key)}>{key.split(":")[0]} · {key.split(":")[1]?.slice(0,10)}</button>)}
    <p role="status">{message}</p>
    {hash && <a href={"https://stellar.expert/explorer/testnet/tx/"+hash}>Inspect original hash</a>}
    {link && <a href={link}>View current record</a>}
  </section>;
}

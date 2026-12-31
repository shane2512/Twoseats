"use client";

import {useCallback,useEffect,useState} from "react";
import QRCode from "qrcode";
import type {Voucher} from "../../../../../lib/stellar/v2/types";
import {client,displayXlm,eventId} from "../../../../../lib/stellar/v2-client";
import {Screen,Action} from "../../../../components/screen";
import TransactionAction from "../../../../components/transaction-action";
import ShareEvent from "../../../../components/share-event";
import {useWallet} from "../../../../components/wallet-badge";

export default function VoucherScreen({id,voucherId,redeem}:{id:string;voucherId:string;redeem:boolean}){
  const base="/events/"+id;
  const path=base+"/vouchers/"+voucherId;
  const {address}=useWallet();
  const [voucher,setVoucher]=useState<Voucher>();
  const [error,setError]=useState("");
  const [qr,setQr]=useState("");
  const refresh=useCallback(async()=>{
    const result=await client().read_voucher({event_id:eventId(id),voucher_id:eventId(voucherId)});
    setVoucher(result.result.unwrap());
    setError("");
  },[id,voucherId]);
  const check=useCallback(()=>void refresh().catch(()=>{
    setVoucher(undefined);
    setError("This voucher could not be verified. Check the ID and whether both attendees accepted.");
  }),[refresh]);
  useEffect(()=>{check();},[check]);
  const unlocked=voucher?.status.tag==="Unlocked";
  useEffect(()=>{
    if(!unlocked)return;
    const timer=setInterval(check,30000);
    window.addEventListener("focus",check);
    return ()=>{clearInterval(timer);window.removeEventListener("focus",check);};
  },[unlocked,check]);
  useEffect(()=>{
    if(redeem || !unlocked)return;
    let active=true;
    void QRCode.toDataURL(location.origin+path+"/redeem",{width:240,margin:4})
      .then(code=>{if(active)setQr(code);}).catch(()=>{if(active)setQr("");});
    return ()=>{active=false;};
  },[path,redeem,unlocked]);

  return <Screen title={redeem?"Redeem voucher":"Shared voucher"} label={redeem?"Vendor":"Attendees"} back={[base,"Event"]} art={5}
    lead={redeem?"Check the payment details. Only the designated vendor can redeem this voucher.":"Meet at the event when you’re both comfortable. No contact exchange required."}>
    <div className="split">
      <section className="ticket stack">
        <div className="row"><span className="tag">Stellar Testnet</span><button className="quiet" onClick={check}>Refresh status</button></div>
        {error && <p role="alert">{error}</p>}
        {!error && !voucher && <p role="status">Checking voucher…</p>}
        {voucher && <>
          <h2>{voucher.status.tag}</h2>
          <div className="figure">{displayXlm(voucher.amount)}</div>
          <p>Both attendees accepted. The event covers the price.</p>
          <dl><dt>Vendor</dt><dd className="address">{voucher.vendor}</dd>
          <dt>Expires</dt><dd>{new Date(Number(voucher.expiry)*1000).toUTCString()}</dd>
          <dt>Voucher ID</dt><dd className="address">{voucherId}</dd></dl>
          <details><summary>Both attendee wallets</summary><p className="address">{voucher.pair.a}</p><p className="address">{voucher.pair.b}</p></details>
        </>}
      </section>
      <aside className="panel stack">
        {!voucher?<Action quiet href={base+"/pairs/"+voucherId}>Check invitation</Action>:<>
          {unlocked && !redeem && <>
            <h2>Show the vendor</h2>
            <p>The code opens this voucher. Only the vendor’s signature can trigger payment.</p>
            {qr && <img src={qr} width="240" height="240" alt="QR code opening this voucher for the vendor"/>}
            <ShareEvent path={path+"/redeem"} label="Copy vendor link"/>
            <Action href={path+"/redeem"}>Open vendor redemption</Action>
          </>}
          {unlocked && redeem && <>
            <h2>One-time payment</h2>
            <p>Confirm the experience with both attendees before signing. You’ll pay a Testnet network fee.</p>
            {address && address!==voucher.vendor?<p role="alert">Switch to the designated vendor wallet to redeem.</p>:
            <TransactionAction label="Review redemption" storageKey={"redeem:"+id+":"+voucherId}
              summary={"Pay "+displayXlm(voucher.amount)+" from event escrow to "+voucher.vendor+" for voucher "+voucherId+"."} onConfirmed={refresh}
              prepare={async account=>{
                if(account!==voucher.vendor)throw new Error("Connect the designated vendor wallet.");
                return client(account).redeem({event_id:eventId(id),voucher_id:eventId(voucherId)},{timeoutInSeconds:600});
              }}/>}
          </>}
          {!unlocked && <><h2>{voucher.status.tag==="Redeemed"?"Payment complete":"Redemption ended"}</h2>
            <p>{voucher.status.tag==="Redeemed"?"The vendor has been paid. This voucher cannot be used again.":"The event has ended. The organizer can reclaim unused funds."}</p></>}
          <Action quiet={unlocked} href={base+"/receipts/"+voucherId}>View receipt</Action>
          {redeem && <a href={path}>Back to voucher</a>}
        </>}
      </aside>
    </div>
  </Screen>;
}

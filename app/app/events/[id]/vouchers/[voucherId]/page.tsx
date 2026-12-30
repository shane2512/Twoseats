"use client";

import { use, useEffect, useState } from "react";
import QRCode from "qrcode";
import type { Voucher } from "../../../../../lib/stellar/v2/types";
import { client, displayXlm, eventId } from "../../../../../lib/stellar/v2-client";

export default function VoucherPage({params}: {params:Promise<{id:string;voucherId:string}>}) {
  const {id,voucherId}=use(params);
  const [voucher,setVoucher]=useState<Voucher>();
  const [qr,setQr]=useState("");
  const [url,setUrl]=useState("");
  const [message,setMessage]=useState("");
  useEffect(()=>{
    const link=window.location.origin+"/events/"+id+"/vouchers/"+voucherId+"/redeem";
    setUrl(link);
    void QRCode.toDataURL(link,{width:240,margin:2}).then(setQr).catch(()=>setMessage("QR unavailable. Use the link instead."));
    void client().read_voucher({event_id:eventId(id),voucher_id:eventId(voucherId)})
      .then(tx=>setVoucher(tx.result.unwrap())).catch(()=>setMessage("Voucher could not be loaded."));
  },[id,voucherId]);
  return <main><h1>Shared voucher</h1>
    {voucher && <><p>Status: {voucher.status.tag}</p><p>Sponsored amount: {displayXlm(voucher.amount)}</p>
      <p>Vendor: {voucher.vendor}</p><p>Attendees: {voucher.pair.a} and {voucher.pair.b}</p>
      <p>Expires: {new Date(Number(voucher.expiry)*1000).toUTCString()}</p>
      <p>Meet at the event when you both feel comfortable. The vendor must approve redemption.</p>
      {qr && <img src={qr} width="240" height="240" alt="QR code opening this voucher for the vendor" />}
      {url && <p><a href={url}>Open vendor redemption</a> <button onClick={()=>void navigator.clipboard.writeText(url).then(()=>setMessage("Link copied.")).catch(()=>setMessage("Could not copy. Use the link."))}>Copy link</button></p>}
      <p><a href={"/events/"+id+"/receipts/"+voucherId}>View receipt</a></p>
    </>}
    <p role="status">{message}</p>
  </main>;
}

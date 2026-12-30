"use client";

import { use, useCallback, useEffect, useState } from "react";
import type { Voucher } from "../../../../../../lib/stellar/v2/types";
import { client, displayXlm, eventId } from "../../../../../../lib/stellar/v2-client";
import TransactionAction from "../../../../../components/transaction-action";

export default function Redeem({params}: {params:Promise<{id:string;voucherId:string}>}) {
  const {id,voucherId}=use(params);
  const [voucher,setVoucher]=useState<Voucher>();
  const [error,setError]=useState("");
  const refresh=useCallback(async()=>setVoucher((await client().read_voucher({event_id:eventId(id),voucher_id:eventId(voucherId)})).result.unwrap()),[id,voucherId]);
  useEffect(()=>{void refresh().catch(()=>setError("Voucher could not be loaded."));},[refresh]);
  return <main><h1>Redeem voucher</h1>
    {voucher && <><p>Status: {voucher.status.tag}</p><p>Attendees: {voucher.pair.a} and {voucher.pair.b}</p>
      <p>Vendor and payment recipient: {voucher.vendor}</p><p>Payment: {displayXlm(voucher.amount)}.</p>
      <p>Expires: {new Date(Number(voucher.expiry)*1000).toUTCString()}.</p>
      {voucher.status.tag==="Unlocked" && <TransactionAction label="Connect vendor wallet and review" storageKey={"redeem:"+id+":"+voucherId}
        summary={"Pay " + displayXlm(voucher.amount) + " from event escrow to " + voucher.vendor + "."} onConfirmed={refresh}
        prepare={async account=>{
          if(account!==voucher.vendor) throw new Error("Connect the designated vendor wallet.");
          return client(account).redeem({event_id:eventId(id),voucher_id:eventId(voucherId)},{timeoutInSeconds:600});
        }}/>}
      <p><a href={"/events/"+id+"/receipts/"+voucherId}>View receipt</a></p>
    </>}
    {error && <p role="alert">{error}</p>}
  </main>;
}

import { nativeToScVal, scValToNative } from "@stellar/stellar-sdk";
import { Server } from "@stellar/stellar-sdk/rpc";
import { Client } from "../../../../../lib/stellar/v2/client";
import { TESTNET_PASSPHRASE, TESTNET_RPC } from "../../../../../lib/stellar/client";
import { displayXlm } from "../../../../../lib/stellar/v2-client";

export default async function Receipt({params}: {params:Promise<{id:string;voucherId:string}>}) {
  const {id,voucherId}=await params;
  const contractId=process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID;
  if(!contractId || !/^[a-f0-9]{64}$/.test(id) || !/^[a-f0-9]{64}$/.test(voucherId)) return <main><h1>Invalid receipt</h1></main>;
  try {
    const client=new Client({contractId,networkPassphrase:TESTNET_PASSPHRASE,rpcUrl:TESTNET_RPC});
    const voucher=(await client.read_voucher({event_id:Buffer.from(id,"hex"),voucher_id:Buffer.from(voucherId,"hex")})).result.unwrap();
    let redemptionHash:string|undefined;
    if (voucher.status.tag === "Redeemed") {
      try {
        const server = new Server(TESTNET_RPC, {timeout:10000});
        const health = await server.getHealth();
        const topics = [nativeToScVal("redeem",{type:"symbol"}).toXdr("base64"),nativeToScVal(Buffer.from(id,"hex"),{type:"bytes"}).toXdr("base64")];
        const events = await server.getEvents({startLedger:Math.max(health.oldestLedger,health.latestLedger-10000),filters:[{type:"contract",contractIds:[contractId],topics:[topics]}],limit:100});
        for (const event of events.events) {
          const data = scValToNative(event.value) as [Uint8Array,string,bigint];
          if (Array.isArray(data) && Buffer.from(data[0]).toString("hex") === voucherId && data[1] === voucher.vendor && data[2] === voucher.amount) redemptionHash = event.txHash;
        }
      } catch { /* Chain state remains available if recent event history is unavailable. */ }
    }
    return <main><h1>Voucher receipt</h1><p>Status: {voucher.status.tag}</p>
      <dl><dt>Event</dt><dd className="address">{id}</dd><dt>Voucher</dt><dd className="address">{voucherId}</dd>
      <dt>Amount</dt><dd>{displayXlm(voucher.amount)}</dd><dt>Vendor</dt><dd className="address">{voucher.vendor}</dd>
      <dt>Attendees</dt><dd className="address">{voucher.pair.a}<br/>{voucher.pair.b}</dd></dl>
      {redemptionHash ? <p><a href={"https://stellar.expert/explorer/testnet/tx/"+redemptionHash}>View redemption transaction</a></p> : <p>Redemption transaction link unavailable from recent chain history.</p>}
      <p>This record shows authorization and payment state. It does not prove attendance or delivery.</p>
    </main>;
  } catch {return <main><h1>Receipt unavailable</h1><p>Check the link and try again.</p></main>;}
}

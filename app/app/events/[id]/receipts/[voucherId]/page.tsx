import {Screen,Action,Unavailable} from "../../../../components/screen";
import ShareEvent from "../../../../components/share-event";
import {recentEventRecords} from "../../../../../lib/server/recent-events";
import { Client } from "../../../../../lib/stellar/v2/client";
import { TESTNET_PASSPHRASE, TESTNET_RPC } from "../../../../../lib/stellar/client";
import { displayXlm } from "../../../../../lib/stellar/v2-client";

export default async function Receipt({params}: {params:Promise<{id:string;voucherId:string}>}) {
  const {id,voucherId}=await params;
  const contractId=process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID;
  if(!contractId || !/^[a-f0-9]{64}$/.test(id) || !/^[a-f0-9]{64}$/.test(voucherId)) return <Unavailable title="Invalid receipt"/>;
  try {
    const client=new Client({contractId,networkPassphrase:TESTNET_PASSPHRASE,rpcUrl:TESTNET_RPC});
    const voucher=(await client.read_voucher({event_id:Buffer.from(id,"hex"),voucher_id:Buffer.from(voucherId,"hex")})).result.unwrap();
    const recent=async(name:string)=>recentEventRecords(contractId,id,name).catch(()=>[]);
    const [consents,payments]=await Promise.all([recent("voucher"),voucher.status.tag==="Redeemed"?recent("redeem"):[]]);
    const matches=(value:unknown)=>value instanceof Uint8Array && Buffer.from(value).toString("hex")===voucherId;
    const acceptance=consents.find(e=>matches(e.value))?.hash;
    const redemption=payments.find(e=>Array.isArray(e.value) && matches(e.value[0]) && e.value[1]===voucher.vendor && e.value[2]===voucher.amount)?.hash;
    const base="/events/"+id;
    const explorer="https://stellar.expert/explorer/testnet/tx/";
    return <Screen title="Voucher receipt" label="Public record" back={[base,"Event"]} lead="This receipt records consent and payment status. It cannot verify attendance or delivery." art={5}>
      <div className="split">
        <section className="ticket stack"><span className="tag">{voucher.status.tag}</span>
          <h2>{voucher.status.tag==="Redeemed"?"Vendor paid":"Voucher value"}</h2>
          <div className="figure">{displayXlm(voucher.amount)}</div>
          <dl><dt>Event ID</dt><dd className="address">{id}</dd><dt>Voucher ID</dt><dd className="address">{voucherId}</dd>
            <dt>Vendor</dt><dd className="address">{voucher.vendor}</dd>
            <dt>Attendees</dt><dd className="address">{voucher.pair.a}<br/>{voucher.pair.b}</dd>
          </dl>
        </section>
        <aside className="panel stack"><h2>Stellar Testnet</h2>
          <p>Both attendees accepted by {new Date(Number(voucher.pair.accepted_at)*1000).toUTCString()}.</p>
          {acceptance && <a href={explorer+acceptance}>View acceptance transaction</a>}
          {redemption ? <a href={explorer+redemption}>View redemption transaction</a>:voucher.status.tag==="Redeemed" && <p>Redemption link unavailable from recent chain history.</p>}
          <ShareEvent label="Copy receipt link"/>
          <Action quiet href={base+"/vouchers/"+voucherId}>Open voucher</Action>
          <a href={base}>View event</a>
        </aside>
      </div>
    </Screen>;
  } catch {return <Unavailable title="Receipt unavailable"/>;}
}

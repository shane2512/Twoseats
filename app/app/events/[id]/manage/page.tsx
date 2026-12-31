import Registrations from "../communities/review/registrations";
import {Screen,Action,Unavailable} from "../../../components/screen";
import ShareEvent from "../../../components/share-event";
import {Server} from "@stellar/stellar-sdk/rpc";
import { Client } from "../../../../lib/stellar/v2/client";
import { TESTNET_PASSPHRASE, TESTNET_RPC } from "../../../../lib/stellar/client";
import { displayXlm } from "../../../../lib/stellar/v2-client";

export default async function Manage({params}: {params:Promise<{id:string}>}) {
  const {id} = await params;
  const contractId = process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID;
  if (!contractId || !/^[a-f0-9]{64}$/.test(id)) return <Unavailable/>;
  try {
    const client = new Client({contractId,networkPassphrase:TESTNET_PASSPHRASE,rpcUrl:TESTNET_RPC});
    const event = (await client.read_event({event_id:Buffer.from(id,"hex")})).result.unwrap();
    const now=BigInt((await new Server(TESTNET_RPC,{timeout:10000}).getLatestLedger()).closeTime);
    const closed=event.closed || now>=event.expires_at;
    const base="/events/"+id;
    return <Screen title="Manage event" label="Organizer" back={[base,"Event"]} lead="Track the sponsor budget and approve the communities taking part." art={2}>
      <div className="split">
        <section className="panel stack"><span className="tag">{closed?"Closed":"Sponsorship"}</span>
          <div className="figure">{(event.available/event.price).toString()} <small>{closed?"unused vouchers":"vouchers available"}</small></div>
          <dl>{Object.entries({Funded:event.funded,Available:event.available,Reserved:event.reserved,"Paid to vendor":event.paid,Refunded:event.refunded,"Unused funds":event.available+event.reserved}).map(([name,amount])=>
            <div style={{display:"contents"}} key={name}><dt>{name}</dt><dd>{displayXlm(amount)}</dd></div>)}</dl>
          <a href={base+"/manage"}>Refresh balances</a>
        </section>
        <aside className="panel stack"><h2>Organizer actions</h2>
          <p>Only this account can sign changes.</p><p className="address">{event.organizer}</p>
          {!closed && <><Action href={base+"/fund"}>Fund event</Action><Action quiet href="#registrations">Review communities</Action></>}
          <Action quiet href={base+"/reclaim"}>{closed?"Check refund":"Reclaim after expiry"}</Action>
          <ShareEvent path={base}/>
        </aside>
      </div>
      <Registrations id={id}/>
    </Screen>;
  } catch {return <Unavailable/>;}
}

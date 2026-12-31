import {Screen,Action} from "../components/screen";
import Directory, {type Listing} from "./directory";
import { nativeToScVal, scValToNative } from "@stellar/stellar-sdk";
import { Server } from "@stellar/stellar-sdk/rpc";
import { Client } from "../../lib/stellar/v2/client";
import { TESTNET_PASSPHRASE, TESTNET_RPC } from "../../lib/stellar/client";
import { displayXlm } from "../../lib/stellar/v2-client";
import { services } from "../../lib/server/services";
import EventLookup from "./event-lookup";

export const dynamic="force-dynamic";

export default async function Events() {
  const contractId=process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID;
  let cards:Listing[]=[];
  let unavailable=false;
  try {
    if(!contractId) throw new Error("Contract not configured");
    const server=new Server(TESTNET_RPC,{timeout:10000});
    const [health,latest]=await Promise.all([server.getHealth(),server.getLatestLedger()]);
    const topic=nativeToScVal("event",{type:"symbol"}).toXdr("base64");
    const events=await server.getEvents({startLedger:Math.max(health.oldestLedger,health.latestLedger-10000),
      filters:[{type:"contract",contractIds:[contractId],topics:[[topic,"*"]]}],limit:100});
    const client=new Client({contractId,networkPassphrase:TESTNET_PASSPHRASE,rpcUrl:TESTNET_RPC});
    const unique=[...new Set(events.events.map(event=>Buffer.from(scValToNative(event.topic[1]) as Uint8Array).toString("hex")))].slice(-20).reverse();
    cards=await Promise.all(unique.map(async id=>{
      const event=(await client.read_event({event_id:Buffer.from(id,"hex")})).result.unwrap();
      let title="Event "+id.slice(0,8)+"…";
      try {
        const metadata=await services().metadata.get(Buffer.from(event.terms).toString("hex"));
        if(metadata?.kind==="event" && metadata.opensAt===event.opens_at.toString() && metadata.expiresAt===event.expires_at.toString()) title=metadata.title;
      } catch { /* On-chain discovery remains available when metadata storage is offline. */ }
      const now=BigInt(latest.closeTime);
      return {id,title,start:new Date(Number(event.opens_at)*1000).toUTCString(),price:displayXlm(event.price),seats:(event.available/event.price).toString(),status:event.closed || now>=event.expires_at?"Closed":now<event.opens_at?"Upcoming":"Open",close:new Date(Number(event.expires_at)*1000).toUTCString()};
    }));
  } catch {unavailable=true;}
  return <Screen title="Find your event" label="Event directory" lead="Choose an event or use the ID your organizer shared. You can look around without connecting a wallet.">
    <div className="split">
      <Directory listings={cards} unavailable={unavailable}/>
      <aside className="stack">
        <EventLookup/>
        <section className="panel stack">
          <h2>Hosting an event?</h2><p>Bring two communities together with a sponsored experience.</p>
          <Action quiet href="/events/new">Create event</Action>
        </section>
      </aside>
    </div>
  </Screen>;
}

import EventActions from "./event-actions";
import { redirect } from "next/navigation";
import Communities from "../../components/communities";
import {Screen,Unavailable} from "../../components/screen";
import { Server } from "@stellar/stellar-sdk/rpc";
import { Client } from "../../../lib/stellar/v2/client";
import { TESTNET_PASSPHRASE, TESTNET_RPC } from "../../../lib/stellar/client";
import { services } from "../../../lib/server/services";

function xlm(stroops: bigint) {
  return (stroops / 10_000_000n).toString() + "." + (stroops % 10_000_000n).toString().padStart(7, "0") + " test XLM";
}

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{64}$/i.test(id)) return <Unavailable title="Invalid event ID"/>;
  if (id !== id.toLowerCase()) redirect("/events/" + id.toLowerCase());
  const contractId = process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID;
  if (!contractId) return <Unavailable/>;
  try {
    const client = new Client({contractId, networkPassphrase: TESTNET_PASSPHRASE, rpcUrl: TESTNET_RPC});
    const tx = await client.read_event({event_id: Buffer.from(id, "hex")});
    const event = tx.result.unwrap();
    const ledger = await new Server(TESTNET_RPC,{timeout:10000}).getLatestLedger();
    const now = BigInt(ledger.closeTime);
    const status = event.closed || now >= event.expires_at ? "Closed" : now < event.opens_at ? "Upcoming" : "Open";
    let details;
    try {
      const value = await (await services()).metadata.get(Buffer.from(event.terms).toString("hex"));
      if (value?.kind === "event" && value.opensAt === event.opens_at.toString() && value.expiresAt === event.expires_at.toString()) details = value;
    } catch { /* Event data remains available when metadata storage is offline. */ }
    return <Screen title={details?.title || "Event details"} back={["/events","Events"]} label={status} art={1}
      lead={details?.description || "Public details unavailable. Check the event ID and terms with your organizer."}>
      <div className="split">
      <div className="stack">
      <section className="panel stack">
      <span className="tag">{status==="Closed"?"Final budget":"Available sponsorship"}</span>
      <div className="figure">{status==="Closed"?"Closed":(event.available/event.price).toString()} {status!=="Closed" && <small>vouchers available</small>}</div>
      <p>Attendees pay no service price. Testnet network fees may apply.</p>
      <dl><dt>Event ID</dt><dd className="address">{id}</dd>
        <dt>Organizer</dt><dd className="address">{event.organizer}</dd>
        <dt>Vendor</dt><dd className="address">{event.vendor}</dd>
        <dt>Voucher price</dt><dd>{xlm(event.price)}</dd>
        <dt>Available sponsorship</dt><dd>{xlm(event.available)}</dd>
        <dt>Reserved</dt><dd>{xlm(event.reserved)}</dd>
        <dt>Event opens</dt><dd>{new Date(Number(event.opens_at) * 1000).toUTCString()}</dd>
        <dt>Event closes</dt><dd>{new Date(Number(event.expires_at) * 1000).toUTCString()}</dd>
      </dl></section>
      <Communities eventId={id} closed={status==="Closed"}/>
      </div>
      <EventActions base={"/events/"+id} organizer={event.organizer} vendor={event.vendor} closed={status==="Closed"}/>
      </div>
    </Screen>;
  } catch {
    return <Unavailable/>;
  }
}

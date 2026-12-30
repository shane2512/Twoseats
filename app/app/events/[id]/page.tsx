import Link from "next/link";
import { redirect } from "next/navigation";
import Communities from "../../components/communities";
import ShareEvent from "../../components/share-event";
import { Server } from "@stellar/stellar-sdk/rpc";
import { Client } from "../../../lib/stellar/v2/client";
import { TESTNET_PASSPHRASE, TESTNET_RPC } from "../../../lib/stellar/client";
import { services } from "../../../lib/server/services";

function xlm(stroops: bigint) {
  return (stroops / 10_000_000n).toString() + "." + (stroops % 10_000_000n).toString().padStart(7, "0") + " test XLM";
}

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{64}$/i.test(id)) return <main><h1>Invalid event ID</h1><p>Check the link with your organizer.</p></main>;
  if (id !== id.toLowerCase()) redirect("/events/" + id.toLowerCase());
  const contractId = process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID;
  if (!contractId) return <main><h1>Event unavailable</h1><p>The Testnet contract is not configured.</p></main>;
  try {
    const client = new Client({contractId, networkPassphrase: TESTNET_PASSPHRASE, rpcUrl: TESTNET_RPC});
    const tx = await client.read_event({event_id: Buffer.from(id, "hex")});
    const event = tx.result.unwrap();
    const ledger = await new Server(TESTNET_RPC,{timeout:10000}).getLatestLedger();
    const now = BigInt(ledger.closeTime);
    const status = event.closed || now >= event.expires_at ? "Closed" : now < event.opens_at ? "Upcoming" : "Open";
    let details;
    try {
      const value = await services().metadata.get(Buffer.from(event.terms).toString("hex"));
      if (value?.kind === "event" && value.opensAt === event.opens_at.toString() && value.expiresAt === event.expires_at.toString()) details = value;
    } catch { /* Event data remains available when metadata storage is offline. */ }
    return <main><h1>{details?.title || "Event details"}</h1>
      <p>{details?.description || "Public event description is unavailable until its metadata can be verified."}</p>
      <p>Status: {status}. Available vouchers: {(event.available/event.price).toString()}.</p><ShareEvent />
      <dl><dt>Event ID</dt><dd className="address">{id}</dd>
        <dt>Organizer</dt><dd className="address">{event.organizer}</dd>
        <dt>Vendor</dt><dd className="address">{event.vendor}</dd>
        <dt>Voucher price</dt><dd>{xlm(event.price)}</dd>
        <dt>Available sponsorship</dt><dd>{xlm(event.available)}</dd>
        <dt>Reserved</dt><dd>{xlm(event.reserved)}</dd>
        <dt>Event opens</dt><dd>{new Date(Number(event.opens_at) * 1000).toUTCString()}</dd>
        <dt>Event closes</dt><dd>{new Date(Number(event.expires_at) * 1000).toUTCString()}</dd>
      </dl><p>Attendees pay no service price. Wallet network fees may apply.</p><div className="actions">
        <Link className="button" href={"/events/" + id + "/join"}>Join this event</Link>
        {status !== "Closed" && <Link className="button" href={"/events/" + id + "/fund"}>Fund event (organizer)</Link>}
        <Link href={"/events/" + id + "/communities/new"}>Register a community</Link>
        <Link href={"/events/" + id + "/manage"}>Manage event</Link>
      </div>
      <Communities eventId={id.toLowerCase()} />
    </main>;
  } catch {
    return <main><h1>Event unavailable</h1><p>We could not read this event from Testnet. Check the ID and try again.</p></main>;
  }
}

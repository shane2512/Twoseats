import Link from "next/link";
import { Client } from "../../../../lib/stellar/v2/client";
import { TESTNET_PASSPHRASE, TESTNET_RPC } from "../../../../lib/stellar/client";
import { displayXlm } from "../../../../lib/stellar/v2-client";

export default async function Manage({params}: {params:Promise<{id:string}>}) {
  const {id} = await params;
  const contractId = process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID;
  if (!contractId || !/^[a-f0-9]{64}$/.test(id)) return <main><h1>Event unavailable</h1></main>;
  try {
    const client = new Client({contractId,networkPassphrase:TESTNET_PASSPHRASE,rpcUrl:TESTNET_RPC});
    const event = (await client.read_event({event_id:Buffer.from(id,"hex")})).result.unwrap();
    return <main><h1>Manage event</h1><p>Organizer: {event.organizer}</p>
      <dl><dt>Funded</dt><dd>{displayXlm(event.funded)}</dd><dt>Available</dt><dd>{displayXlm(event.available)}</dd>
      <dt>Reserved</dt><dd>{displayXlm(event.reserved)}</dd><dt>Paid to vendor</dt><dd>{displayXlm(event.paid)}</dd><dt>Refunded</dt><dd>{displayXlm(event.refunded)}</dd></dl>
      <p><Link href={"/events/"+id+"/fund"}>Fund event</Link></p>
      <p><Link href={"/events/"+id+"/communities/review"}>Review a community</Link></p>
      <p><Link href={"/events/"+id+"/reclaim"}>Reclaim after expiry</Link></p>
    </main>;
  } catch { return <main><h1>Event unavailable</h1><p>Check the event ID and try again.</p></main>; }
}

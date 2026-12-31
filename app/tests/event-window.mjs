import { Server } from "@stellar/stellar-sdk/rpc";
import { TESTNET_RPC } from "../.test-build/stellar/client.js";
import { client, eventId } from "../.test-build/stellar/v2-client.js";

// Use the ledger independently of the UI to decide which controls must be present.
export async function eventClosed(id) {
  process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID ??= "CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV";
  const event = (await client().read_event({event_id:eventId(id)})).result.unwrap();
  const ledger = await new Server(TESTNET_RPC,{timeout:10000}).getLatestLedger();
  return event.closed || BigInt(ledger.closeTime) >= event.expires_at;
}

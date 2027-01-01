// Read-only Testnet reconciliation. Discovery covers only the RPC history window.
import assert from "node:assert/strict";
import {Address, Contract, TransactionBuilder, scValToNative} from "@stellar/stellar-sdk";
import {Api, Server} from "@stellar/stellar-sdk/rpc";
import {openDatabase} from "../.test-build/server/database.js";
import {syncActivity,activityScope} from "../.test-build/server/activity-index.js";
import {client, eventId, verifyV2Deployment} from "../.test-build/stellar/v2-client.js";
import {TESTNET_PASSPHRASE, TESTNET_RPC, TESTNET_XLM} from "../.test-build/stellar/client.js";

await verifyV2Deployment();
const contract = process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID;
const rpc = new Server(TESTNET_RPC, {timeout:15000});
const db = await openDatabase({path:":memory:"});
assert.ok((await syncActivity(db)).complete,"Incomplete escrow discovery");
const events = await db.all("SELECT event, account FROM activity_keys WHERE scope=? AND kind='host' ORDER BY ledger",activityScope());
assert.ok(events.length, "No events in RPC history");
const chain = client();
const start = await rpc.getLatestLedger();
let outstanding = 0n;
for (const {event, account} of events) {
  const event_id = eventId(event);
  const e = (await chain.read_event({event_id})).result.unwrap();
  assert.equal(e.organizer, account);
  assert.equal(e.funded, e.available + e.reserved + e.refunded + e.paid, event);
  assert.ok([e.available,e.reserved,e.refunded,e.paid].every(n=>n>=0n));
  if (e.closed) assert.equal(e.available + e.reserved, 0n);
  const vouchers = await db.all("SELECT item FROM activity_keys WHERE scope=? AND event=? AND kind='voucher'",activityScope(),event);
  let reserved = 0n, paid = 0n;
  for (const {item} of vouchers) {
    const v = (await chain.read_voucher({event_id,voucher_id:eventId(item)})).result.unwrap();
    assert.equal(v.amount,e.price);
    assert.equal(v.vendor,e.vendor);
    assert.equal(v.expiry,e.expires_at);
    if(v.status.tag==="Redeemed") paid+=v.amount;
    else if(!e.closed) reserved+=v.amount;
  }
  assert.equal(e.reserved,reserved,event);
  assert.equal(e.paid,paid,event);
  outstanding += e.available + e.reserved;
  if (e.available + e.reserved > 0n) {
    console.log(event, "available", e.available, "reserved", e.reserved,
      BigInt(start.closeTime)>=e.expires_at ? "cutoff reached" : "before cutoff");
  }
}
// A funded source is required for simulation. No signature, broadcast or fund movement.
const source = await rpc.getAccount(events[0].account);
const tx = new TransactionBuilder(source,{fee:"100",networkPassphrase:TESTNET_PASSPHRASE})
  .addOperation(new Contract(TESTNET_XLM).call("balance",Address.fromString(contract).toScVal()))
  .setTimeout(30).build();
const result = await rpc.simulateTransaction(tx);
assert.ok(Api.isSimulationSuccess(result));
const held = scValToNative(result.result.retval);
console.log({events:events.length,firstLedger:start.sequence,lastLedger:result.latestLedger,outstanding,held});
assert.ok(held>=outstanding,"Check for intervening transactions and reconcile again");
await db.close();

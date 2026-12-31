import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {Server} from "@stellar/stellar-sdk/rpc";
import {client,eventId,verifyV2Deployment} from "../.test-build/stellar/v2-client.js";
import {TESTNET_RPC} from "../.test-build/stellar/client.js";

const entries=readFileSync(new URL("../../evidence/phase5-onboarding.jsonl",import.meta.url),"utf8").trim().split("\n").map(line=>JSON.parse(line));
const chain=client();
const rpc=new Server(TESTNET_RPC,{timeout:15000});
await verifyV2Deployment();
assert.equal(entries[0].contractId,process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID);
assert.equal(new Set(Object.values(entries[0].keys)).size,6);
const receipts=entries.filter(entry=>entry.hash);
for(const entry of receipts){
  const tx=await rpc.getTransaction(entry.hash);
  assert.equal(tx.status,entry.label==="wrong admin"?"FAILED":"SUCCESS",entry.label);
  if(entry.ledger){
    assert.equal(tx.ledger,entry.ledger);
    assert.equal(String(tx.resultXdr.feeCharged),entry.fee);
  }
}
console.log("Verified",receipts.length,"transaction outcomes on Testnet");
const cases=entries.filter(e=>e.event);
const vouchers=entries.filter(e=>e.voucher);
for(const [i,record] of cases.entries()){
  const event_id=eventId(record.id);
  const event=(await chain.read_event({event_id})).result.unwrap();
  const voucher=(await chain.read_voucher({event_id,voucher_id:eventId(vouchers[i].voucher)})).result.unwrap();
  assert.equal(voucher.status.tag,i===0?"Redeemed":"Expired");
  assert.equal(event.paid,i===0?10000000n:0n);
  assert.equal(event.refunded,i===0?0n:30000000n);
  assert.equal(event.available+event.reserved,0n);
  assert.equal(event.funded,event.refunded+event.paid);
  console.log(record.id,voucher.status.tag,"paid",event.paid,"refunded",event.refunded);
}
const payout=entries.find(e=>e.payout);
const refund=entries.find(e=>e.refund);
assert.equal(BigInt(payout.vendorAfter)-BigInt(payout.vendorBefore)+BigInt(payout.fee),10000000n);
assert.equal(BigInt(refund.sponsorAfter)-BigInt(refund.sponsorBefore)+BigInt(refund.fee),30000000n);
const recovery=readFileSync(new URL("../../evidence/phase5-queue-recovery.jsonl",import.meta.url),"utf8").trim().split("\n").map(line=>JSON.parse(line));
for(const row of recovery){
  if(row.hash)assert.equal((await rpc.getTransaction(row.hash)).status,"SUCCESS");
  if(row.result?.hash)assert.equal((await rpc.getTransaction(row.result.hash)).status,"FAILED");
}
assert.equal(recovery.at(-1).partialQueue,"PASS");
console.log("Partial approval and retry transactions verified.");

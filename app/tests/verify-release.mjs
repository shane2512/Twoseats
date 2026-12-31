// Read-only checks against confirmed Testnet records. No CLI identities required.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Address,Keypair,TransactionBuilder} from "@stellar/stellar-sdk";
import {Server} from "@stellar/stellar-sdk/rpc";
import {TESTNET_PASSPHRASE,TESTNET_RPC} from "../.test-build/stellar/client.js";
import {client,eventId,verifyV2Deployment} from "../.test-build/stellar/v2-client.js";
import {metadataHash} from "../.test-build/metadata.js";

function records(name){
  return readFileSync(new URL("../../evidence/phase7-"+name+".jsonl",import.meta.url),"utf8")
    .trim().split("\n").map(line=>JSON.parse(line));
}
const log=records("members");
const cleanup=records("reclaim");
const {keys,network,contractId}=log[0];
assert.equal(network,TESTNET_PASSPHRASE);
assert.equal(contractId,process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID);
assert.equal(new Set(Object.values(keys)).size,6);
await verifyV2Deployment();
const rpc=new Server(TESTNET_RPC,{timeout:15000});
const chain=client();
const receipts=[...cleanup,...log].filter(row=>row.ledger);
assert.equal(new Set(receipts.map(row=>row.hash)).size,10);
const signers=["provider","provider","club-a","provider","club-b","provider","learner-a","club-a","learner-b","club-b"];
const calls=["reclaim","create_event","register_community","approve_community","register_community","approve_community","request_join","approve_member","request_join","approve_member"];
assert.equal(receipts.length,signers.length);
for (const [i,row] of receipts.entries()){
  const tx=await rpc.getTransaction(row.hash);
  assert.equal(tx.status,"SUCCESS");
  assert.equal(tx.ledger,row.ledger);
  assert.equal(String(tx.resultXdr.feeCharged),row.fee);
  const signed=TransactionBuilder.fromXDR(tx.envelopeXdr.toXDR("base64"),TESTNET_PASSPHRASE);
  assert.equal(Buffer.from(signed.hash()).toString("hex"),row.hash);
  assert.equal(signed.source,keys[signers[i]]);
  assert.ok(signed.signatures.some(s=>Keypair.fromPublicKey(signed.source).verify(signed.hash(),s.signature)));
  assert.equal(signed.operations.length,1);
  const call=signed.operations[0].func.invokeContract;
  assert.equal(Address.fromScAddress(call.contractAddress).toString(),contractId);
  assert.equal(Buffer.from(call.functionName.bytes).toString(),calls[i]);
  if(i!==1) assert.equal(Buffer.from(call.args[0].bytes.value).toString("hex"),i===0?cleanup.at(-1).cleanup:log.at(-1).eventId);
}
const refund=cleanup.at(-1);
assert.equal(BigInt(refund.after)-BigInt(refund.before)+BigInt(receipts[0].fee),30000000n);
const old=(await chain.read_event({event_id:eventId(refund.cleanup)})).result.unwrap();
assert.equal(old.organizer,keys.provider);
assert.ok(old.closed);
assert.equal(old.refunded,30000000n);
assert.equal(old.available+old.reserved,0n);
const event_id=eventId(log.find(row=>row.event).id);
const current=(await chain.read_event({event_id})).result.unwrap();
assert.equal(current.organizer,keys.provider);
assert.equal(current.vendor,keys.vendor);
assert.equal(current.funded,0n);
const hashes=log.filter(row=>row.metadata);
for(const {hashHex,metadata} of hashes) assert.equal(Buffer.from(await metadataHash(metadata)).toString("hex"),hashHex);
assert.equal(Buffer.from(current.terms).toString("hex"),hashes[0].hashHex);
const ids=log.find(row=>row.communities).communities;
assert.equal(new Set(ids).size,2);
for (const [i,suffix] of ["a","b"].entries()){
  const community=(await chain.read_community({event_id,id:eventId(ids[i])})).result.unwrap();
  assert.ok(community.approved);
  assert.equal(community.admin,keys["club-"+suffix]);
  assert.equal(Buffer.from(community.metadata).toString("hex"),hashes[i+1].hashHex);
  const member=(await chain.read_member({event_id,attendee:keys["learner-"+suffix]})).result.unwrap();
  assert.equal(Buffer.from(member.community).toString("hex"),ids[i]);
  assert.ok(member.approved);
}
console.log("Verified 10 signed receipts, organizer refund, zero new funding and two independent memberships.");

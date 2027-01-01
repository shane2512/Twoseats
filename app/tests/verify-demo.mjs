// Read-only. No wallet, private inputs or transaction submission.
import assert from "node:assert/strict";
import {Address, Keypair, TransactionBuilder, scValToNative} from "@stellar/stellar-sdk";
import {Server} from "@stellar/stellar-sdk/rpc";
import {TESTNET_PASSPHRASE, TESTNET_RPC} from "../.test-build/stellar/client.js";
import {client, eventId, verifyV2Deployment} from "../.test-build/stellar/v2-client.js";
import demo from "../../evidence/tech-conference-27.json" with {type:"json"};

const {accounts, transactions, event, groupA, groupB, pair, reverse} = demo;
const {organizer, vendor, adminA, adminB, attendeeA, attendeeB} = accounts;
assert.equal(demo.network, TESTNET_PASSPHRASE);
assert.equal(new Set(Object.values(accounts)).size, 6);
assert.equal(new Set(transactions.map(t=>t.hash)).size, 14);
assert.equal(transactions.length, 14);
assert.notEqual(groupA, groupB);
assert.notEqual(pair, reverse);
process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID = demo.contract;
process.env.NEXT_PUBLIC_TWOSEATS_V2_WASM_HASH = demo.wasm;
await verifyV2Deployment();
const server = new Server(TESTNET_RPC, {timeout:20000});
const chain = client();
const event_id = eventId(event);
const hex = bytes=>Buffer.from(bytes).toString("hex");
const amount = BigInt(demo.amount);
assert.equal(amount, 200000000n);
const state = (await chain.read_event({event_id})).result.unwrap();
assert.deepEqual([state.organizer,state.vendor,state.price,state.funded,state.paid,state.available,state.reserved,state.refunded],
  [organizer,vendor,amount,amount,amount,0n,0n,0n]);
const calls = [
  ["create_event",organizer,[organizer,vendor,amount,state.opens_at,state.expires_at,hex(state.terms)],event],
  ["fund_event",organizer,[event,amount]]
];
for(const [id,admin,attendee] of [[groupA,adminA,attendeeA],[groupB,adminB,attendeeB]]){
  const group = (await chain.read_community({event_id,id:eventId(id)})).result.unwrap();
  const member = (await chain.read_member({event_id,attendee})).result.unwrap();
  assert.equal(group.admin,admin);
  assert.ok(group.approved && member.approved && member.used);
  assert.equal(hex(member.community),id);
  calls.push(["register_community",admin,[event,admin,hex(group.metadata)],id],
    ["approve_community",organizer,[event,id]],["request_join",attendee,[event,id,attendee]],
    ["approve_member",admin,[event,id,attendee]]);
}
calls.push(["propose_pair",attendeeB,[event,attendeeB,attendeeA],reverse],
  ["propose_pair",attendeeA,[event,attendeeA,attendeeB],pair],
  ["accept_pair",attendeeB,[event,pair]],["redeem",vendor,[event,pair]]);
const voucher = (await chain.read_voucher({event_id,voucher_id:eventId(pair)})).result.unwrap();
assert.deepEqual([voucher.status.tag,voucher.amount,voucher.vendor],["Redeemed",amount,vendor]);
const p = voucher.pair;
assert.deepEqual([p.a,p.b,hex(p.community_a),hex(p.community_b),p.status.tag,p.redeemed],
  [attendeeA,attendeeB,groupA,groupB,"Accepted",true]);
const other = (await chain.read_pair({event_id,id:eventId(reverse)})).result.unwrap();
assert.ok(!other.redeemed && other.status.tag!=="Accepted");
console.log("Reverse proposal",other.status.tag,"paid",state.paid,"reserved",state.reserved);

for(const [i,{hash,ledger,fee,method,signer}] of transactions.entries()){
  const [name,source,args,created] = calls[i];
  const tx = await server.getTransaction(hash);
  assert.equal(tx.status,"SUCCESS",hash+" unavailable or unsuccessful");
  assert.equal(tx.ledger,ledger);
  assert.equal(String(tx.resultXdr.feeCharged),fee);
  const signed = TransactionBuilder.fromXDR(tx.envelopeXdr.toXDR("base64"),demo.network);
  assert.equal(hex(signed.hash()),hash);
  assert.equal(signed.source,source);
  assert.equal(accounts[signer],source);
  assert.ok(signed.signatures.some(s=>Keypair.fromPublicKey(source).verify(signed.hash(),s.signature)));
  assert.equal(signed.operations.length,1);
  const op = signed.operations[0];
  assert.equal(op.source ?? signed.source,source);
  const call = op.func.invokeContract;
  assert.equal(Address.fromScAddress(call.contractAddress).toString(),demo.contract);
  assert.equal(Buffer.from(call.functionName.bytes).toString(),name);
  assert.equal(name,method);
  const values = call.args.map(x=>x.type==="scvBytes"?hex(x.bytes.value):scValToNative(x));
  assert.deepEqual(values.slice(0,args.length),args);
  if(created) assert.equal(hex(scValToNative(tx.returnValue)),created);
  if(name==="fund_event" || name==="redeem"){
    const changes=tx.resultMetaXdr.value.operations[0].changes.filter(c=>c.value.data?.type==="account");
    assert.deepEqual(changes.map(c=>c.type),["ledgerEntryState","ledgerEntryUpdated"]);
    const [before,after]=changes.map(c=>{
      const account=c.value.data.account;
      assert.equal(account.accountId.toJSON(),source);
      return BigInt(account.balance);
    });
    assert.equal(after-before,name==="redeem"?amount:-amount);
    console.log("Operation balances after fee",before,after,"fee",fee);
  }
  console.log(ledger,new Date(tx.createdAt*1000).toISOString(),name,signer);
}

// Read-only. Requires the Testnet RPC to retain the receipts. Never signs or broadcasts.
import assert from "node:assert/strict";
import {Keypair,TransactionBuilder,scValToNative} from "@stellar/stellar-sdk";
import {Server} from "@stellar/stellar-sdk/rpc";
import {TESTNET_PASSPHRASE,TESTNET_RPC} from "../.test-build/stellar/client.js";
import {intent,observed} from "../.test-build/stellar/recovery.js";
import {client,eventId,verifyV2Deployment} from "../.test-build/stellar/v2-client.js";
import demo from "../../evidence/tech-conference-27.json" with {type:"json"};
import evidence from "../../evidence/post-submission-hardening.json" with {type:"json"};

const {network,contract,accounts,events}=evidence;
assert.equal(network,TESTNET_PASSPHRASE);
assert.equal(contract,demo.contract);
process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID=contract;
process.env.NEXT_PUBLIC_TWOSEATS_V2_WASM_HASH=demo.wasm;
await verifyV2Deployment();
const rpc=new Server(TESTNET_RPC,{timeout:15000});
const chain=client();
const hex=bytes=>Buffer.from(bytes).toString("hex");
const {organizer,vendor,adminA,adminB,attendeeA,attendeeB}=accounts;
assert.equal(new Set([organizer,vendor,adminA,adminB,attendeeA,attendeeB]).size,6);
assert.equal(new Set(events.map(e=>e.id)).size,3);
assert.equal(events.length,3);
const hashes=new Set();
for(const [i,{id,groups,pair,transactions,balance}] of events.entries()){
  const event_id=eventId(id);
  const state=(await chain.read_event({event_id})).result.unwrap();
  const funded=[0n,10000000n,30000000n][i];
  assert.deepEqual([state.organizer,state.vendor,state.funded,state.paid,state.refunded,state.reserved,state.available],
    [organizer,vendor,funded,i===1?funded:0n,i===2?funded:0n,0n,0n]);
  assert.notEqual(groups[0],groups[1]);
  const expected=[["create_event",organizer]];
  if(i===2)expected.push(["fund_event",organizer]);
  const admins=[adminA,adminB],members=[attendeeA,attendeeB];
  for(const [j,admin] of admins.entries()){
    expected.push(["register_community",admin,groups[j]],["approve_community",organizer,groups[j]]);
  }
  for(const [j,attendee] of members.entries()){
    const join=["request_join",attendee,groups[j]];
    expected.push(join);
    if(i===1 && j===0)expected.push(["approve_member",adminB,groups[j],attendee,"FAILED"],
      ["reject_member",adminA,groups[j],attendee],join);
    expected.push(["approve_member",admins[j],groups[j],attendee]);
  }
  if(i){
    expected.push(["propose_pair",attendeeA]);
    if(i===1)expected.push(["fund_event",organizer]);
    expected.push(["accept_pair",attendeeB],i===1?["redeem",vendor]:["reclaim",organizer]);
    const voucher=(await chain.read_voucher({event_id,voucher_id:eventId(pair)})).result.unwrap();
    const p=voucher.pair;
    assert.deepEqual([voucher.status.tag,voucher.vendor,voucher.amount,p.a,p.b,hex(p.community_a),hex(p.community_b),p.redeemed],
      [i===1?"Redeemed":"Expired",vendor,10000000n,attendeeA,attendeeB,...groups,i===1]);
  }
  assert.equal(transactions.length,expected.length);
  for(const [j,{hash,ledger,fee}] of transactions.entries()){
    const [method,account,group,member,status="SUCCESS"]=expected[j];
    assert(!hashes.has(hash));hashes.add(hash);
    const tx=await rpc.getTransaction(hash);
    assert.equal(transactions[j].status,status);
    assert.equal(tx.status,status,hash);
    assert.equal(tx.ledger,ledger);
    assert.equal(String(tx.resultXdr.feeCharged),fee);
    const xdr=tx.envelopeXdr.toXDR("base64");
    const signed=TransactionBuilder.fromXDR(xdr,network);
    assert(signed.signatures.some(s=>Keypair.fromPublicKey(account).verify(signed.hash(),s.signature)));
    const op=intent(xdr,account,true);
    assert.deepEqual([op.hash,op.method,op.event,op.group,op.member],[hash,method,id,group,member]);
    if(op.pair)assert.equal(op.pair,pair);
    if(method==="propose_pair")assert.equal(op.recipient,attendeeB);
    const created={create_event:id,register_community:group,propose_pair:pair}[method];
    if(created)assert.equal(hex(scValToNative(tx.returnValue)),created);
    if(method==="fund_event" || method==="redeem" || method==="reclaim"){
      const changes=tx.resultMetaXdr.value.operations[0].changes.filter(c=>c.value.data?.type==="account");
      assert.deepEqual(changes.map(c=>c.type),["ledgerEntryState","ledgerEntryUpdated"]);
      const [before,after]=changes.map(c=>{
        const entry=c.value.data.account;
        assert.equal(entry.accountId.toJSON(),account);
        return BigInt(entry.balance);
      });
      assert.equal(after-before,method==="fund_event"?-funded:funded);
      if(method==="fund_event"){
        assert.equal(BigInt(op.amount),funded);
        assert.equal(await observed(op),undefined);
      }else{
        // Operation metadata sits between the up-front fee debit and the unused fee refund.
        const debit=BigInt(signed.fee);
        assert(debit>=BigInt(fee));
        assert.deepEqual([before+debit,after+debit-BigInt(fee)],[BigInt(balance.before),BigInt(balance.after)]);
        assert.ok(await observed(op));
      }
    }
  }
  console.log(id,"paid",state.paid,"refunded",state.refunded,"verified",transactions.length);
}
console.log("Verified Testnet receipts including the failed wrong-admin call",hashes.size);

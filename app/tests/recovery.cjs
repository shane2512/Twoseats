const assert=require("node:assert/strict");
const {Account,Address,Contract,TransactionBuilder,Networks,nativeToScVal}=require("@stellar/stellar-sdk");
const d=require("../../evidence/tech-conference-27.json");
process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID=d.contract;
const {intent,encode,decode,observed}=require("../.test-build/stellar/recovery.js");
const {organizer,adminA,attendeeA,attendeeB,vendor}=d.accounts;
const bytes=id=>nativeToScVal(Buffer.from(id,"hex")),address=a=>Address.fromString(a).toScVal();
const make=(a,method,...args)=>new TransactionBuilder(new Account(a,"1"),{networkPassphrase:Networks.TESTNET,fee:"100"})
 .addOperation(new Contract(d.contract).call(method,bytes(d.event),...args)).setTimeout(60).build().toXDR();
(async()=>{
 const data=make(organizer,"fund_event",nativeToScVal(10000000n,{type:"i128"}));
 const op=intent(data,organizer);
 assert.equal(op.amount,"10000000");
 const bounds={firstLedger:123,expiresAt:op.expiresAt,hash:op.hash};
 const raw=encode(data,organizer,op.key,bounds);
 assert.deepEqual(decode(raw,organizer,op.key),{op,bounds});
 for(const change of [{hash:"0".repeat(64)},{expiresAt:1},{contract:"wrong"},{network:"wrong"}])
   assert.throws(()=>decode(JSON.stringify({...JSON.parse(raw),...change}),organizer,op.key));
 assert.throws(()=>decode(raw,vendor,op.key));assert.throws(()=>decode(raw,organizer,"reclaim:"+d.event));
 assert.throws(()=>encode(data,organizer,op.key));
 const result=x=>async()=>({result:{unwrap:()=>x}});
 const chain={read_event:result({vendor,price:1n,funded:10000000n,organizer}),
  read_voucher:result({status:{tag:"Redeemed"},vendor,pair:{redeemed:true},amount:1n})};
 assert.equal(await observed(op,chain),undefined);
 const spent=intent(make(vendor,"redeem",bytes(d.pair)),vendor);
 assert.equal(await observed(spent,chain),"/events/"+d.event+"/receipts/"+d.pair);
 assert.equal(await observed({...spent,signer:organizer},chain),undefined);
 const community=intent(make(adminA,"register_community",address(adminA),bytes(d.groupB)),adminA);
 assert.equal(community.group,d.groupA);
 const u64=x=>nativeToScVal(BigInt(x),{type:"u64"});
 const pair=intent(make(attendeeA,"propose_pair",address(attendeeA),address(attendeeB),u64(1),u64(2)),attendeeA);
 chain.read_pair=result({a:organizer,b:attendeeB,expiry:2n});
 assert.equal(await observed(pair,chain),undefined);
 chain.read_pair=result({a:attendeeA,b:attendeeB,expiry:2n});
 assert.ok(await observed(pair,chain));
 console.log("Envelope binding, funding ambiguity, deterministic IDs, proposal and spent state passed");
})();

const assert=require("node:assert/strict");
const {Account,Contract,TransactionBuilder,Networks,nativeToScVal}=require("@stellar/stellar-sdk");
const d=require("../../evidence/tech-conference-27.json");
process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID=d.contract;
process.env.NEXT_PUBLIC_TWOSEATS_V2_WASM_HASH=d.wasm;
const {intent,encode}=require("../.test-build/stellar/recovery.js");
const {recover,pendingKey}=require("../.test-build/stellar/tracked.js");
const memory=new Map();
global.localStorage={getItem:k=>memory.get(k)??null,removeItem:k=>memory.delete(k)};
(async()=>{
 const {Server}=await import("@stellar/stellar-sdk/rpc");
 Server.prototype.getNetwork=async()=>({passphrase:Networks.TESTNET});
 Server.prototype.getContractData=async()=>({val:{type:"contractData",contractData:{val:{type:"scvContractInstance",instance:{
   executable:{type:"contractExecutableWasm",wasmHash:{value:Buffer.from(d.wasm,"hex")}}
 }}}}});
 const a=d.accounts.organizer;
 const tx=new TransactionBuilder(new Account(a,"1"),{networkPassphrase:Networks.TESTNET,fee:"100"})
  .addOperation(new Contract(d.contract).call("fund_event",nativeToScVal(Buffer.from(d.event,"hex")),nativeToScVal(1n,{type:"i128"}))).setTimeout(60).build();
 const data=tx.toXDR(),op=intent(data,a),key=pendingKey(a,op.key);
 const raw=encode(data,a,op.key,{...op,firstLedger:10});
 const {send}=require("../.test-build/stellar/tracked.js");
 await navigator.locks.request(key,async()=>{
   await assert.rejects(send(null,a,op.key),/Another transaction/);
 });
 assert.equal(memory.size,0);
 const check=ack=>recover(a,op.key,ack);
 let called=0;
 const ack=async()=>{called++};
 memory.set(key,raw);
 Server.prototype.getTransaction=async()=>{throw Error("timeout")};
 assert((await check(ack)).pending);assert.equal(memory.get(key),raw);
 const reply={status:"NOT_FOUND",txHash:op.hash,oldestLedger:11,latestLedgerCloseTime:op.expiresAt+1};
 Server.prototype.getTransaction=async()=>reply;
 assert((await check(ack)).pending);assert.equal(memory.get(key),raw);
 reply.oldestLedger=10;
 assert.match((await check(ack)).message,/Expired/);assert(!memory.has(key));
 memory.set(key,raw);
 Object.assign(reply,{status:"SUCCESS",ledger:20,envelopeXdr:tx.toEnvelope()});
 assert((await check(async()=>{throw Error("interrupted")})).pending);
 assert.equal(memory.get(key),raw);assert.equal(called,0);
 assert((await check(ack)).done);assert(!memory.has(key));assert.equal(called,1);
 memory.set(key,raw);reply.status="FAILED";
 assert.match((await check(ack)).message,/failure/);assert(!memory.has(key));assert.equal(called,1);
 // Same browser and recipient, independent senders. Old records have no trusted signer.
 const {Address}=require("@stellar/stellar-sdk");
 const senders=[d.accounts.attendeeA,d.accounts.adminB],recipient=d.accounts.attendeeB;
 const proposal="proposal:"+d.event+":"+recipient;
 const keys=senders.map(s=>pendingKey(s,proposal));
 assert.notEqual(keys[0],keys[1]);
 for(const [i,s] of senders.entries()){
   const addr=x=>Address.fromString(x).toScVal();
   const env=new TransactionBuilder(new Account(s,"1"),{networkPassphrase:Networks.TESTNET,fee:"100"})
    .addOperation(new Contract(d.contract).call("propose_pair",nativeToScVal(Buffer.from(d.event,"hex")),addr(s),addr(recipient),
     nativeToScVal(1n,{type:"u64"}),nativeToScVal(2n,{type:"u64"}))).setTimeout(60).build();
   const op=intent(env.toXDR(),s);
   memory.set(keys[i],encode(env.toXDR(),s,proposal,{hash:op.hash,firstLedger:1,expiresAt:op.expiresAt}));
 }
 const {decode}=require("../.test-build/stellar/recovery.js");
 assert.throws(()=>decode(memory.get(keys[0]),senders[1],proposal));
 assert.notEqual(...keys.map((k,i)=>decode(memory.get(k),senders[i],proposal).op.pair));
 memory.set(op.key,op.hash);
 assert.equal((await recover(d.accounts.vendor,op.key,ack)).hash,undefined);
 assert.equal(memory.get(op.key),op.hash);
 assert.equal((await check(ack)).done,false);assert(!memory.has(op.key));
 console.log("Recovery timeout, retention gap, expired, failed and interrupted acknowledgement passed");
})();

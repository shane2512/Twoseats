const assert=require("node:assert/strict");
const {Contract,Address,nativeToScVal,Networks}=require("@stellar/stellar-sdk");
const {openDatabase}=require("../.test-build/server/database.js");
const {syncActivity,activityScope,coverageFor}=require("../.test-build/server/activity-index.js");
const d=require("../../evidence/tech-conference-27.json");
const {join}=require("node:path");
const {mkdtempSync}=require("node:fs");
const {tmpdir}=require("node:os");
if(process.env.TEST_DATABASE_URL)assert.match(process.env.TEST_DATABASE_URL,/^postgres(?:ql)?:\/\/[^/]+@(127\.0\.0\.1|localhost):\d+\/twoseats_ci$/);
const config=process.env.TEST_DATABASE_URL?{url:process.env.TEST_DATABASE_URL}:{path:join(mkdtempSync(join(tmpdir(),"idx-")),"db")};
process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID=d.contract;
(async()=>{
 const {Server}=await import("@stellar/stellar-sdk/rpc");
 const start=6523568;
 let oldest=start+5,latest=start+10,calls=0;
 Server.prototype.getNetwork=async()=>({passphrase:Networks.TESTNET});
 Server.prototype.getHealth=async()=>({oldestLedger:oldest,latestLedger:latest});
 const bytes=x=>nativeToScVal(Buffer.from(x,"hex"));
 const row={id:"test",ledger:oldest,contractId:new Contract(d.contract),type:"contract",
   topic:[nativeToScVal("join",{type:"symbol"}),bytes(d.event)],
   value:nativeToScVal([bytes(d.groupA),Address.fromString(d.accounts.attendeeA).toScVal()])};
 const page=events=>({events,latestLedger:latest,oldestLedger:oldest,cursor:"next"});
 let db=await openDatabase(config);
 const scope=activityScope();
 assert.equal((await db.all("SELECT scope FROM activity_progress")).length,0,"Use an empty test database.");
 Server.prototype.getEvents=async opts=>{
   calls++;
   if(opts.cursor){assert.equal(opts.cursor,"next");assert(!opts.startLedger&&!opts.endLedger);return page([row]);}
   return page(Array(250).fill(row));
 };
 const [first]=await Promise.all([syncActivity(db),syncActivity(db)]);
 assert.equal(calls,2);
 assert.deepEqual(first.gaps,[[start,start+4]]);assert.equal(first.through,start-1);assert(!first.complete);
 assert.equal((await db.all("SELECT * FROM activity_keys WHERE scope=?",scope)).length,1);
 await db.close();db=await openDatabase(config);
 assert.deepEqual((await syncActivity(db)).gaps,first.gaps);assert.equal(calls,2);
 oldest=start;
 Server.prototype.getEvents=async()=>{calls++;throw Error("offline")};
 const failure=await coverageFor(db);
 assert.equal(calls,4);assert.deepEqual(failure.gaps,first.gaps);assert(!failure.complete);
 Server.prototype.getEvents=async()=>({...page([]),latestLedger:start+2});
 await assert.rejects(syncActivity(db),/Incomplete/);
 Server.prototype.getEvents=async()=>page([]);
 const recovered=await syncActivity(db);
 assert(recovered.complete);assert.equal(recovered.through,latest);
 oldest=latest+5;latest+=8;
 const gap=await syncActivity(db);
 assert.deepEqual(gap.gaps,[[start+11,start+14]]);
 assert.equal(gap.through,start+10);
 latest+=1;oldest=start;
 const peer=await openDatabase(config);
 // Same-process SQLite serializes per connection. Concurrent independent PG connections use the transaction lock.
 const results=await Promise.all([syncActivity(db),syncActivity(config.url?peer:db)]);
 assert(results.every(x=>x.complete&&x.through===latest));
 Server.prototype.getNetwork=async()=>({passphrase:"wrong"});
 await assert.rejects(syncActivity(db),/network/);
 await peer.close();await db.close();
 console.log("Index pagination, replay, first gap, restart, retries, partial coverage, concurrent sync and backfill passed");
})();

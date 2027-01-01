// Regression reproducer for 82d62c9 only. Copy into the extracted baseline's app/tests.
const assert=require("node:assert/strict"),fs=require("node:fs");
const {Keypair}=require("@stellar/stellar-sdk");

const {openDatabase}=require("../.test-build/server/database.js");
const {WalletSessions}=require("../.test-build/server/auth.js");
const {syncActivity}=require("../.test-build/server/activity-index.js");
const {parsePending}=require("../.test-build/stellar/pending.js");
(async()=>{
  const db=await openDatabase({path:":memory:"});
  const auth=new WalletSessions(db,"https://local.example");
  const key=()=>Keypair.random().publicKey(), a=key();
  for(let i=0;i<5;i++)await auth.issue(a,100);
  await assert.rejects(auth.issue(a,100),/Too many/);
  for(let i=0;i<95;i++)await auth.issue(key(),100);
  await assert.rejects(auth.issue(key(),100),/Too many/);
  const saved=parsePending(JSON.stringify({hash:"ab".repeat(32),firstLedger:1,expiresAt:1,action:"fund",amount:10}));
  assert(!saved.action&&!saved.amount);
  const page=fs.readFileSync(__dirname+"/../app/events/[id]/matches/page.tsx","utf8");
  assert(page.includes('storageKey={"proposal:"+id+":"+match.address}')&&page.includes("record.b!==match.address"));
  process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID=require("../../evidence/tech-conference-27.json").contract;
  await db.run("INSERT INTO activity_sync VALUES(1,10)");
  const {Server}=await import("@stellar/stellar-sdk/rpc");
  Server.prototype.getHealth=async()=>({oldestLedger:20,latestLedger:25});
  Server.prototype.getEvents=async opts=>{assert.equal(opts.startLedger,20);return {events:[]}};
  await syncActivity(db);
  assert.equal((await db.get("SELECT through FROM activity_sync")).through,25);
  console.log("Reproduced quotas, loss of action data, sender key collision (source assertion), silent 11-19 gap");
  await db.close();
})();

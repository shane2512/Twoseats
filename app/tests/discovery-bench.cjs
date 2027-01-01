// Isolated fixture. Run against either compiled revision. No network or wallet calls.
const assert=require("node:assert/strict");
const {Keypair}=require("@stellar/stellar-sdk");
const {openDatabase}=require("../.test-build/server/database.js");
const {Profiles}=require("../.test-build/server/profiles.js");
const event="ab".repeat(32), contract=require("../../evidence/tech-conference-27.json").contract;
async function fixture(size) {
  const db=await openDatabase({path:":memory:"});
  const addresses=Array.from({length:size+1},()=>Keypair.random().publicKey());
  const [self,...others]=addresses;
  const profiles=new Profiles(db,{resolve:async()=>self},contract);
  for(const a of addresses)await db.run("INSERT INTO profiles VALUES (?,?,?,?,?,1)",event,a,"Fixture",'["design"]',"");
  const stats={calls:0,peak:0,active:0};
  profiles.rpc.getLatestLedger=async()=>({closeTime:Math.floor(Date.now()/1000)});
  profiles.chain.read_event=async()=>({result:{unwrap:()=>({closed:false,expires_at:BigInt(Math.floor(Date.now()/1000)+600),opens_at:0n})}});
  profiles.member=async(_,a)=>{
    stats.calls++;stats.active++;stats.peak=Math.max(stats.peak,stats.active);
    await new Promise(r=>setTimeout(r,4));stats.active--;
    return {community:Buffer.alloc(32,a===self?1:2),approved:true,used:false};
  };
  return {db,profiles,self,others,stats,event};
}
module.exports={fixture};
if(require.main===module)(async()=>{
  for(const n of [35,100,500]){
    const {db,profiles,stats}=await fixture(n);
    const t=performance.now(),res=await profiles.matches("fixture",event);
    const count=(res.matches??res).length;
    console.log({n,ms:Math.round(performance.now()-t),...stats,count});
    if(Array.isArray(res))assert.equal(stats.calls,n+1);
    else {assert(stats.calls<=17);assert(stats.peak<=6);assert.equal(count,16)}
    await db.close();
  }
})();

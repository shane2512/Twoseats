const assert=require("node:assert/strict");
const {createHash}=require("node:crypto");
const { openDatabase } = require("../.test-build/server/database.js");
const {WalletSessions}=require("../.test-build/server/auth.js");
const {Profiles}=require("../.test-build/server/profiles.js");
(async()=>{
 const db=await openDatabase({path:":memory:"});
 const sessions=new WalletSessions(db,"https://example.test");
 const profiles=new Profiles(db,sessions,"CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV");
 const token="A".repeat(43);
 const account="GCGVQDGF2V2QV33RMJLZI6MWRDAOJ5JHS4WUHGJGI36CJBXSWAXM67NQ";
 // Only the in-memory fixture is seeded. This check reads Testnet membership, not login.
 await db.run("INSERT INTO wallet_sessions VALUES (?,?,?)", createHash("sha256").update("https://example.test\n"+token).digest("hex"),account,Math.floor(Date.now()/1000)+3600);
 await assert.rejects(()=>profiles.put(token,"a427dbff95b79968f1c1ba7235e64de8c169877ce881e01f96bac349bcfa565a",{alias:"Fixture",interests:[],availability:"",optedIn:true}),/approved unused/);
 await assert.rejects(()=>profiles.put(token,"ff".repeat(32),{alias:"Fixture",interests:[],availability:"",optedIn:false}));
 console.log("Used membership and nonexistent event profiles rejected.");
})().catch(error=>{console.error(error);process.exitCode=1});

const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { openDatabase } = require("../.test-build/server/database.js");
const { WalletSessions } = require("../.test-build/server/auth.js");
const { Profiles } = require("../.test-build/server/profiles.js");

(async () => {
  const db = await openDatabase({path:":memory:"});
  const sessions = new WalletSessions(db, "https://example.test");
  const profiles = new Profiles(db, sessions, "CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV");
  const address = "GCGVQDGF2V2QV33RMJLZI6MWRDAOJ5JHS4WUHGJGI36CJBXSWAXM67NQ";
  const event = "ab".repeat(32);
  const token = "A".repeat(43);
  await db.run("INSERT INTO wallet_sessions VALUES (?,?,?)", createHash("sha256").update(token).digest("hex"),address,Math.floor(Date.now()/1000)+3600);
  await db.run("INSERT INTO profiles VALUES (?,?,?,?,?,?)", event,address,"Fixture",JSON.stringify(["design"]),"",0);
  assert.equal((await profiles.get(token,event)).alias,"Fixture");
  assert.equal((await profiles.get(token,event)).optedIn,false);
  await assert.rejects(()=>profiles.matches(token,event),/Opt in/);
  await assert.rejects(()=>profiles.get("invalid",event),/Sign in/);
  await profiles.remove(token,event);
  assert.equal(await profiles.get(token,event),undefined);
})().catch(error=>{console.error(error);process.exitCode=1});

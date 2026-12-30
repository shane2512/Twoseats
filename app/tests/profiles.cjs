const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");
const { WalletSessions } = require("../.test-build/server/auth.js");
const { Profiles } = require("../.test-build/server/profiles.js");

(async () => {
  const db = new DatabaseSync(":memory:");
  const sessions = new WalletSessions(db, "https://example.test");
  const profiles = new Profiles(db, sessions, "CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV");
  const address = "GCGVQDGF2V2QV33RMJLZI6MWRDAOJ5JHS4WUHGJGI36CJBXSWAXM67NQ";
  const event = "ab".repeat(32);
  const token = "A".repeat(43);
  db.prepare("INSERT INTO wallet_sessions VALUES (?,?,?)").run(createHash("sha256").update(token).digest("hex"),address,Math.floor(Date.now()/1000)+3600);
  db.prepare("INSERT INTO profiles VALUES (?,?,?,?,?,?)").run(event,address,"Fixture",JSON.stringify(["design"]),"",0);
  assert.equal(profiles.get(token,event).alias,"Fixture");
  assert.equal(profiles.get(token,event).optedIn,false);
  await assert.rejects(()=>profiles.matches(token,event),/Opt in/);
  assert.throws(()=>profiles.get("invalid",event),/Sign in/);
  profiles.remove(token,event);
  assert.equal(profiles.get(token,event),undefined);
})().catch(error=>{console.error(error);process.exitCode=1});

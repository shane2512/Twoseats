const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const { MetadataStore } = require("../.auth-build/server/metadata-store.js");
(async () => {
  const db = new DatabaseSync(":memory:");
  const store = new MetadataStore(db);
  const {hash,value} = await store.put({kind:"event",title:"Coffee",description:"A welcome",opensAt:"100",expiresAt:"200"});
  assert.deepEqual(await store.get(hash),value);
  assert.equal(await store.get("0".repeat(64)),undefined);
  db.prepare("UPDATE public_metadata SET body = ? WHERE hash = ?").run('{"kind":"event","title":"Altered","description":"x","opensAt":"100","expiresAt":"200"}',hash);
  await assert.rejects(()=>store.get(hash),/integrity/);
  await assert.rejects(()=>store.put({kind:"private"}),/Invalid/);
})().catch(error=>{console.error(error);process.exitCode=1});

const assert = require("node:assert/strict");
const { openDatabase } = require("../.test-build/server/database.js");
const { MetadataStore } = require("../.test-build/server/metadata-store.js");
(async () => {
  const db = await openDatabase({path:":memory:"});
  const store = new MetadataStore(db);
  const {hash,value} = await store.put({kind:"event",title:"Coffee",description:"A welcome",opensAt:"100",expiresAt:"200"});
  assert.deepEqual(await store.get(hash),value);
  assert.equal(await store.get("0".repeat(64)),undefined);
  await db.run("UPDATE public_metadata SET body = ? WHERE hash = ?", '{"kind":"event","title":"Altered","description":"x","opensAt":"100","expiresAt":"200"}',hash);
  await assert.rejects(()=>store.get(hash),/integrity/);
  await assert.rejects(()=>store.put({kind:"private"}),/Invalid/);
})().catch(error=>{console.error(error);process.exitCode=1});

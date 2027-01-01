const assert=require("node:assert/strict");
const {spawnSync}=require("node:child_process");
const {randomBytes}=require("node:crypto");
const path=require("node:path");
const {unlinkSync}=require("node:fs");
const db=path.join(require("node:os").tmpdir(),"binding-test-"+randomBytes(8).toString("hex")+".db");
const modulePath=path.resolve(__dirname,"../.test-build/server/services.js");
const script="require(process.argv[1]).services()";
const env={...process.env,TWOSEATS_DB_PATH:db,NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID:"CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV"};
delete env.TWOSEATS_DATABASE_URL;
delete env.TWOSEATS_SITE_ORIGIN;
const run=origin=>spawnSync(process.execPath,["-e",script,modulePath],{encoding:"utf8",env:{...env,TWOSEATS_ORIGIN:origin}});
assert.equal(run("https://first.example").status,0);
for(const site of ["http://localhost","https://new.example/path"]){
 env.TWOSEATS_SITE_ORIGIN=site;
 assert.notEqual(run("https://first.example").status,0);
}
env.TWOSEATS_SITE_ORIGIN="https://new.example";
assert.equal(run("https://first.example").status,0);
const mismatch=run("https://second.example");
assert.notEqual(mismatch.status,0);
assert.match(mismatch.stderr,/deployment binding/);
unlinkSync(db);

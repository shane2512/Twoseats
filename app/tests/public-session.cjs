// Run from the repo root with the disposable Testnet CLI configuration directory.
// Sign only a validated site authentication message. No transaction or profile writes.
const assert=require("node:assert/strict");
const {execFileSync}=require('node:child_process');
const {readFileSync}=require('node:fs');
const base="https://twoseats-shane2512.vercel.app";
const contract="CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV";
const accounts=JSON.parse(readFileSync("evidence/phase5-onboarding.jsonl","utf8").trim().split("\n")[0]).keys;
function cli(args,input) {
  return execFileSync(".tools/stellar.exe",[...args,"--config-dir",process.argv[2]],{input,encoding:"utf8",stdio:["pipe","pipe","ignore"]}).trim();
}
const request=(path,options={})=>fetch(base+"/api/"+path,{redirect:"error",signal:AbortSignal.timeout(85000),...options});
const post=(path,body,cookie="",Origin=base)=>request(path,{method:"POST",headers:{Origin,"Content-Type":"application/json",Cookie:cookie},body:JSON.stringify(body)});
async function signIn(role) {
  const alias="twoseats-proof-"+role;
  const address=cli(["keys","address",alias]);
  assert.equal(address,accounts[role]);
  const start=await post("session/challenge",{address});
  assert.equal(start.status,200,"challenge "+start.status);
  const {nonce,message,expiry}=await start.json();
  assert.match(nonce,/^[a-f0-9]{64}$/);
  const now=Math.floor(Date.now()/1000);
  assert.ok(Number.isInteger(expiry)&&expiry>now&&expiry<=now+320);
  const expected=["TwoSeats authentication","Origin: "+base,"Network: Test SDF Network ; September 2015","Account: "+address,"Nonce: "+nonce,"Expires: "+expiry].join("\n");
  assert.ok(message===expected,"Unexpected sign-in challenge");
  const signature=cli(["message","sign","--sign-with-key",alias],expected);
  const body={address,nonce,signature};
  const login=await post("session/verify",body);
  assert.equal(login.status,200,"login "+login.status);
  const cookie=login.headers.get("set-cookie")||"";
  for(const attribute of ["httponly","secure","samesite=strict","path=/"])assert.ok(cookie.toLowerCase().includes(attribute));
  assert.ok(!cookie.toLowerCase().includes("domain="));
  assert.equal((await post("session/verify",body)).status,401);
  const headers={Cookie:cookie.split(";")[0],"X-Wallet":address};
  const active=await request("session",{headers});
  assert.match(active.headers.get("cache-control"),/no-store/);
  assert.equal((await active.json()).active,true);
  return headers;
}
async function signOut(headers) {
  const out=await request("session",{method:"DELETE",headers:{...headers,Origin:base}});
  assert.equal(out.status,200);
  assert.equal((await (await request("session",{headers})).json()).active,false);
}

(async()=>{
  assert.ok(process.argv[2],"Supply the disposable CLI config directory.");
  assert.equal(new Set(Object.values(accounts)).size,6);
  const health=await request("health");
  assert.equal(health.status,200);
  assert.deepEqual(await health.json(),{network:"Testnet",contract,origin:base});
  const event="7e37a8b9509d282b7dad2a8071cc475d5767873314aa20eb2a731971ea7d2af6";
  const voucher="3b05d0346299180752c01b3a2807bf256cb14d8c2ecaa8065d18356cefe56f29";
  const prefix="events/"+event;
  const communities=await request(prefix+"/communities");
  const groups=(await communities.json()).communities;
  const first=groups.find(c=>c.admin===accounts["club-a"] && c.approved);
  assert.ok(first && groups.some(c=>c.admin===accounts["club-b"] && c.approved));
  const roster=prefix+"/communities/"+first.id+"/members";
  assert.equal((await request("activity")).status,401);
  assert.equal((await post("session/challenge",{address:accounts.vendor},"","https://example.invalid")).status,400);
  for(const role of Object.keys(accounts)){
    const headers=await signIn(role);
    try {
      const switched={...headers,"X-Wallet":role==="vendor"?accounts.provider:accounts.vendor};
      assert.equal((await request("activity",{headers:switched})).status,401);
      const profile=prefix+"/profile";
      assert.equal((await request(profile,{headers})).status,200);
      assert.equal((await request(profile,{headers:switched})).status,400);
      assert.equal((await request(profile,{headers:{Cookie:headers.Cookie}})).status,400);
      const activity=await request("activity",{headers});
      assert.equal(activity.status,200);
      const {address,lists,partial,ledger}=await activity.json();
      assert.equal(address,accounts[role]);
      assert.equal(partial,false);
      assert.ok(lists.events.some(e=>e.href==="/"+prefix),role);
      const receipt=lists.vouchers.find(v=>v.href==="/"+prefix+"/vouchers/"+voucher);
      assert.equal(receipt?.status,["vendor","learner-a","learner-b"].includes(role)?"Redeemed":undefined);
      if(role.startsWith("club-")){
        const members=await request(roster,{headers});
        if(role==="club-b")assert.equal(members.status,403);
        else {
          assert.equal(members.status,200);
          const data=await members.json();
          assert.ok(data.members.some(m=>m.address===accounts["learner-a"] && m.approved));
        }
      }
      console.log(role,"PASS at ledger",ledger);
    } finally {
      await signOut(headers);
    }
  }
})().catch(error=>{console.error(error.message.slice(0,150));process.exitCode=1});

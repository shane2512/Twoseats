const assert = require("node:assert/strict");
const { Keypair } = require("@stellar/stellar-sdk");
const base = "http://127.0.0.1:3039";
const address = Keypair.random();
const request = (path, body, origin=base) => fetch(base+path,{method:"POST",headers:{"Content-Type":"application/json","Origin":origin},body:JSON.stringify(body)});
(async()=>{
 const badOrigin=await request("/api/session/challenge",{address:address.publicKey()},"https://example.test");
 assert.equal(badOrigin.status,400);
 const challenge=await request("/api/session/challenge",{address:address.publicKey()});
 assert.equal(challenge.status,200);
 const data=await challenge.json();
 const signature=Buffer.from(address.signMessage(data.message)).toString("base64");
 const login=await request("/api/session/verify",{address:address.publicKey(),nonce:data.nonce,signature});
 assert.equal(login.status,200);
 for(let i=0;i<4;i++)assert.equal((await request("/api/session/challenge",{address:address.publicKey()})).status,200);
 const busy=await request("/api/session/challenge",{address:address.publicKey()});
 assert.equal(busy.status,429);
 assert.ok(Number(busy.headers.get("retry-after"))>0);
 assert.match((await busy.json()).error,/seconds/);
 const cookie=login.headers.get("set-cookie");
 assert(cookie.includes("HttpOnly") && cookie.includes("SameSite=strict"));
 const replay=await request("/api/session/verify",{address:address.publicKey(),nonce:data.nonce,signature});
 assert.equal(replay.status,401);
 const path=base+"/api/events/"+"a".repeat(64)+"/profile";
 const signed={Cookie:cookie.split(";")[0],Origin:base,"X-Wallet":address.publicKey()};
 assert.equal((await fetch(path,{headers:signed})).status,200);
 for(const method of ["GET","PUT","DELETE"]){
   for(const wallet of [undefined,Keypair.random().publicKey()]){
     const headers={...signed};
     if(wallet) headers["X-Wallet"]=wallet;
     else delete headers["X-Wallet"];
     const result=await fetch(path,{method,headers});
     assert.equal(result.status,400);
     assert.match(result.headers.get("cache-control"),/no-store/);
   }
 }
 assert.equal((await fetch(path,{method:"DELETE",headers:{...signed,Origin:"https://example.test"}})).status,400);
 const profile=await fetch(base+"/api/events/"+"a".repeat(64)+"/matches",{headers:{"Cookie":cookie.split(";")[0]}});
 assert.equal(profile.status,400);
 const noSession=await fetch(base+"/api/events/"+"a".repeat(64)+"/matches");
 assert.equal(noSession.status,400);
 const logout=await fetch(base+"/api/session",{method:"DELETE",headers:{"Origin":base,"Cookie":cookie.split(";")[0]}});
 assert.equal(logout.status,200);
 console.log("Wallet session HTTP checks passed.");
})().catch(error=>{console.error(error);process.exitCode=1});

// Isolated integration test against a production build. Only loopback HTTP is used.
const assert=require("node:assert/strict");
const {spawn}=require("node:child_process");
const {randomBytes}=require("node:crypto");
const {mkdtempSync}=require("node:fs");
const {tmpdir}=require("node:os");
const {join}=require("node:path");
const {setTimeout:sleep}=require("node:timers/promises");
const {Keypair}=require("@stellar/stellar-sdk");
const {forwarded}=require("../.test-build/server/ingress.js");
const demo=require("../../evidence/tech-conference-27.json");
const origin="https://"+randomBytes(8).toString("hex")+".test",base="http://127.0.0.1:3058";
process.env.TWOSEATS_INGRESS_SECRET=randomBytes(32).toString("hex");
const env={...process.env,TWOSEATS_ORIGIN:"https://old.test",TWOSEATS_SITE_ORIGIN:origin,TWOSEATS_BACKEND_URL:"",TWOSEATS_DATABASE_URL:"",
  TWOSEATS_DB_PATH:join(mkdtempSync(join(tmpdir(),"two-ingress-")),"test.db"),
  NEXT_TELEMETRY_DISABLED:"1",NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID:demo.contract,NEXT_PUBLIC_TWOSEATS_V2_WASM_HASH:demo.wasm};
const server=spawn(process.execPath,[require.resolve("next/dist/bin/next"),"start","-H","127.0.0.1","-p","3058"],
  {cwd:join(__dirname,".."),env,stdio:"inherit"});
const post=(route,body,headers)=>fetch(base+"/api/session/"+route,{method:"POST",redirect:"error",body,headers});
const trusted=(route,body,ip="192.0.2.1")=>forwarded(new Headers({origin,"x-vercel-forwarded-for":ip}),route,body);
(async()=>{
  for(let tries=0;;tries++){
    assert(tries<60 && server.exitCode===null,"Local server unavailable");
    await sleep(500);
    const health=await fetch(base+"/api/health",{redirect:"error"}).catch(()=>null);
    if(health?.ok && (await health.json()).origin===origin)break;
  }
  const key=Keypair.random(),address=key.publicKey(),body=JSON.stringify({address});
  const old=forwarded(new Headers({origin:env.TWOSEATS_ORIGIN,"x-vercel-forwarded-for":"192.0.2.1"}),"challenge",body);
  assert.equal((await post("challenge",body,old)).status,400);
  const direct={origin,"content-type":"application/json","x-vercel-forwarded-for":"192.0.2.3","x-forwarded-for":"192.0.2.4"};
  for(let i=0;i<6;i++)assert.equal((await post("challenge",body,direct)).status,400);
  const challenge=ip=>post("challenge",body,trusted("challenge",body,ip));
  const {message,nonce}=await (await challenge()).json();
  assert(message.includes(origin));
  const signed=JSON.stringify({address,nonce,signature:Buffer.from(key.signMessage(message)).toString("base64")});
  assert.equal((await post("verify",signed,direct)).status,401);
  const verify=()=>post("verify",signed,trusted("verify",signed));
  const login=await verify();
  assert.equal(login.status,200);
  assert.match(login.headers.get("set-cookie"),/Secure/i);
  assert.equal((await verify()).status,401);
  for(let i=0;i<4;i++)assert.equal((await challenge()).status,200);
  const denied=await challenge();
  assert.equal(denied.status,429);
  assert(Number(denied.headers.get("retry-after"))>0);
  assert.equal((await challenge("192.0.2.2")).status,200);
  console.log("Loopback HTTPS-origin trust, rejection, signed session, replay and separate networks passed");
})().finally(()=>server.kill());

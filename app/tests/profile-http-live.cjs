const assert=require("node:assert/strict");
const {execFileSync}=require("node:child_process");
const {checkedChallenge}=require("../.test-build/stellar/challenge.js");
const base="http://127.0.0.1:3042";
const [config,event]=process.argv.slice(2);
assert(config && /^[a-f0-9]{64}$/.test(event));
function cli(args,input){return execFileSync(".tools/stellar.exe",[...args,"--config-dir",config],{input,encoding:"utf8",stdio:["pipe","pipe","inherit"]}).trim()}
async function signIn(role) {
 const name="twoseats-proof-"+role;
 const address=cli(["keys","address",name]);
 const challenge=await fetch(base+"/api/session/challenge",{method:"POST",headers:{"Origin":base,"Content-Type":"application/json"},body:JSON.stringify({address})});
 assert.equal(challenge.status,200);
 const data=checkedChallenge(await challenge.json(),base,address);
 const signature=cli(["message","sign","--sign-with-key",name],data.message);
 const login=await fetch(base+"/api/session/verify",{method:"POST",headers:{"Origin":base,"Content-Type":"application/json"},body:JSON.stringify({address,nonce:data.nonce,signature})});
 assert.equal(login.status,200);
 return {Cookie:login.headers.get("set-cookie").split(";")[0],"X-Wallet":address};
}
async function profile(cookie,data) {
 const result=await fetch(base+"/api/events/"+event+"/profile",{method:"PUT",headers:{"Origin":base,...cookie,"Content-Type":"application/json"},body:JSON.stringify(data)});
 assert.equal(result.status,200);
}
async function matches(cookie) {
 return fetch(base+"/api/events/"+event+"/matches",{headers:cookie});
}
(async()=>{
 const membersPath=process.argv[4];
 if(membersPath){
   assert.match(membersPath,/^[a-f0-9]{64}$/);
   const admin=await signIn("club-a");
   const address=cli(["keys","address","twoseats-proof-club-a"]);
   const other=cli(["keys","address","twoseats-proof-club-b"]);
   const wrong=await signIn("club-b");
   const members=(cookie,wallet)=>fetch(base+"/api/events/"+event+"/communities/"+membersPath+"/members",{headers:{...cookie,"X-Wallet":wallet}});
   assert.equal((await members(admin,other)).status,403);
   assert.equal((await members(wrong,other)).status,403);
   const request=await members(admin,address);
   assert.equal(request.status,200);
   const data=await request.json();
   assert.deepEqual(data.members,[{address:cli(["keys","address","twoseats-proof-learner-a"]),approved:true}]);
   assert.equal((await fetch(base+"/api/events/"+event+"/profile",{headers:{...admin,"X-Wallet":other}})).status,400);
   console.log("Verified signed admin lookup, wrong admin and switched wallet denial.");
 }
 const [a,b]=await Promise.all([signIn("learner-a"),signIn("learner-b")]);
 await profile(a,{alias:"Fixture A",interests:["design","music"],availability:"",optedIn:true});
 await profile(b,{alias:"Fixture B",interests:["design","coffee"],availability:"",optedIn:true});
 const list=await matches(a);
 assert.equal(list.status,200);
 const data=await list.json();
 assert.equal(data.matches.length,1);
 assert.equal(data.matches[0].alias,"Fixture B");
 assert.deepEqual(data.matches[0].interests,["design"]);
 const target=base+"/api/events/"+event+"/matches?target="+data.matches[0].address;
 assert.equal((await (await fetch(target,{headers:a})).json()).matches.length,1);
 await profile(b,{alias:"Fixture B",interests:["design"],availability:"",optedIn:false});
 assert.equal((await (await fetch(target,{headers:a})).json()).matches.length,0);
 assert.equal((await (await matches(a)).json()).matches.length,0);
 assert.equal((await matches(b)).status,400);
 for (const cookie of [a,b]) {
   const removed=await fetch(base+"/api/events/"+event+"/profile",{method:"DELETE",headers:{"Origin":base,...cookie}});
   assert.equal(removed.status,200);
 }
 console.log("Real Testnet membership, wallet-signed sessions and profile opt-out passed.");
})().catch(error=>{console.error(error);process.exitCode=1});

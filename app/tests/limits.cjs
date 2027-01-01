const assert=require("node:assert/strict");
const {Keypair}=require("@stellar/stellar-sdk");
const {openDatabase}=require("../.test-build/server/database.js");
const {WalletSessions,SignInLimit,limited,budget}=require("../.test-build/server/auth.js");
const {mkdtempSync}=require("node:fs"),{tmpdir}=require("node:os"),{join}=require("node:path");
(async()=>{
 if(process.env.TEST_DATABASE_URL)assert.match(process.env.TEST_DATABASE_URL,/^postgres(?:ql)?:\/\/[^/]+@(127\.0\.0\.1|localhost):\d+\/twoseats_ci$/);
const config=process.env.TEST_DATABASE_URL?{url:process.env.TEST_DATABASE_URL}:{path:join(mkdtempSync(join(tmpdir(),"two-")),"test.db")};
 const db=await openDatabase(config);
 const sessions=new WalletSessions(db,"https://venue.test");
 const wallet=()=>Keypair.random().publicKey(), victim=wallet();
 const requests=await Promise.allSettled(Array.from({length:20},()=>sessions.issue(victim,100,"one")));
 assert.equal(requests.filter(r=>r.status==="fulfilled").length,5);
 const denial=requests.find(r=>r.status==="rejected").reason;
 assert(denial instanceof SignInLimit);
 assert.equal(limited(denial).status,429);assert.equal(limited(denial).headers.get("retry-after"),"60");
 await sessions.issue(victim,100,"two");
 for(let i=0;i<175;i++)await sessions.issue(wallet(),100,"one");
 await assert.rejects(sessions.issue(wallet(),100,"one"),SignInLimit);
 await sessions.issue(wallet(),100,"other");
 await db.close();
 const reopened=await openDatabase(config);
 await assert.rejects(budget(reopened,"issue","one",victim,159),e=>e.seconds===1);
 await budget(reopened,"issue","one",victim,160);
 for(let i=0;i<10;i++)await budget(reopened,"verify","v"+i,victim,170,"nonce");
 await assert.rejects(budget(reopened,"verify","v11",victim,171,"nonce"),SignInLimit);
 // Unverified addresses are a secondary limit, even across many networks.
 for(let i=0;i<40;i++)await budget(reopened,"issue","shared"+i,victim,300);
 await assert.rejects(budget(reopened,"issue","different",victim,301),SignInLimit);
 await budget(reopened,"issue","different",wallet(),301);
 // Seed only the isolated emergency counter. Exercise the last slot with competing requests.
 const id=require("node:crypto").createHash("sha256").update("session:issue:emergency").digest("hex");
 await reopened.run(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<2999)
   INSERT INTO request_limits(key,time) SELECT ?,400 FROM n`,id);
 const race=await Promise.allSettled(["a","b"].map(client=>budget(reopened,"issue",client,wallet(),401)));
 assert.equal(race.filter(r=>r.status==="fulfilled").length,1);
 assert.equal(race.find(r=>r.status==="rejected").reason.seconds,59);
 assert.equal(Number((await reopened.get("SELECT COUNT(*) AS n FROM request_limits WHERE time=401")).n),4);
 await budget(reopened,"issue","c",wallet(),460);
 await reopened.close();
 console.log("Durable concurrent limits, shared venue, separate network, nonce and recovery passed");
})();

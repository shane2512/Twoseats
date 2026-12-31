const assert=require("node:assert/strict");
const {connectMobile,walletAccess,walletState}=require("../.test-build/stellar/wallet.js");
(async()=>{
 global.window={location:{protocol:"http:",origin:"http://localhost"},dispatchEvent(){}};
 global.sessionStorage={getItem:()=>null};
 let prompts=0;
 window.dispatchEvent=e=>{if(e.type==="twoseats-connect")prompts++;};
 assert.deepEqual(await walletState(),{address:"",network:""});
 assert.equal(prompts,0);
 await assert.rejects(walletAccess(),/Connect a wallet/);
 assert.equal(prompts,1);
 delete process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;
 await assert.rejects(()=>connectMobile(()=>{},new AbortController().signal),/not configured/);
 process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID="fixture";
 await assert.rejects(()=>connectMobile(()=>{},new AbortController().signal),/HTTPS/);
 delete process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;
})().catch(error=>{console.error(error);process.exitCode=1});

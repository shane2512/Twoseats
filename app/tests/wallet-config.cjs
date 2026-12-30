const assert=require("node:assert/strict");
const {connectMobile}=require("../.test-build/stellar/wallet.js");
(async()=>{
 global.window={location:{protocol:"http:",origin:"http://localhost"},dispatchEvent(){}};
 delete process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;
 await assert.rejects(()=>connectMobile(()=>{}),/not configured/);
 process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID="fixture";
 await assert.rejects(()=>connectMobile(()=>{}),/HTTPS/);
 delete process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;
})().catch(error=>{console.error(error);process.exitCode=1});

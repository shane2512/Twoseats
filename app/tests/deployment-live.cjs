const assert=require("node:assert/strict");
const {verifyV2Deployment}=require("../.test-build/stellar/v2-client.js");
(async()=>{
 process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID="CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV";
 process.env.NEXT_PUBLIC_TWOSEATS_V2_WASM_HASH="7056ae08e79c14a62a8baa9fb207d565588faa0fab43f8d3f5139f32b3724640";
 await verifyV2Deployment();
 process.env.NEXT_PUBLIC_TWOSEATS_V2_WASM_HASH="0".repeat(64);
 await assert.rejects(()=>verifyV2Deployment(),/does not match/);
 console.log("Actual Testnet contract hash and mismatch checks passed.");
})().catch(error=>{console.error(error);process.exitCode=1});

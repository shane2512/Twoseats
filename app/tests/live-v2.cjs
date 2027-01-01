const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createHash, randomBytes } = require("node:crypto");
const { setTimeout: sleep } = require("node:timers/promises");
const { Address, Contract, TransactionBuilder, scValToNative } = require("@stellar/stellar-sdk");
const { Api, Server } = require("@stellar/stellar-sdk/rpc");
const { Client } = require("../.test-build/stellar/v2/client.js");
const { submitPrepared, TESTNET_PASSPHRASE, TESTNET_RPC, TESTNET_XLM } = require("../.test-build/stellar/client.js");
const [contractId, configDir] = process.argv.slice(2);
assert(contractId && configDir);
const hardening = process.argv[4] === "--hardening";
const onboarding = hardening || process.argv[4] === "--onboarding";
const rpc = new Server(TESTNET_RPC, { timeout: 15_000 });
const roles = ["provider", "vendor", "club-a", "club-b", "learner-a", "learner-b"];
const alias = role => "twoseats-proof-" + role;
const cli = (args, input) => execFileSync(".tools/stellar.exe", [...args, "--config-dir", configDir], { encoding: "utf8", input, stdio: ["pipe", "pipe", "inherit"] }).trim();
const keys = Object.fromEntries(roles.map(role => [role, cli(["keys", "address", alias(role)])]));
const client = role => new Client({ contractId, publicKey: keys[role], networkPassphrase: TESTNET_PASSPHRASE, rpcUrl: TESTNET_RPC });
const log = item => console.log(JSON.stringify(item, (_, value) => typeof value === "bigint" ? value.toString() : value));
const hex = value => Buffer.from(value).toString("hex");
async function read(method, args) {
  return (await client("provider")[method](args)).result.unwrap();
}
async function write(label, role, method, args) {
  const tx = await client(role)[method](args);
  const result = await submitPrepared(tx, keys[role], xdr => Promise.resolve(cli(["tx", "sign", "--network-passphrase", TESTNET_PASSPHRASE, "--sign-with-key", alias(role)], xdr + "\n")), (hash, bounds) => log({ label, pending: hash, bounds }));
  if(result.status!=="CONFIRMED")log({label,hash:result.hash,submission:result.status,reason:result.reason});
  const confirmed = await rpc.pollTransaction(result.hash, { attempts: 8 });
  assert.equal(confirmed.status, Api.GetTransactionStatus.SUCCESS, label);
  log({ label, hash: result.hash, ledger: confirmed.ledger, fee: confirmed.resultXdr.feeCharged.toString() });
  return { value: confirmed.returnValue && scValToNative(confirmed.returnValue), fee: BigInt(confirmed.resultXdr.feeCharged.toString()) };
}
async function reject(label, role, method, args, code) {
  const tx = await client(role)[method](args);
  assert(Api.isSimulationError(tx.simulation), label);
  assert(tx.simulation.error.includes("Contract, #" + code + ")"), tx.simulation.error);
  log({ label, simulationError: tx.simulation.error });
}
async function balance(address) {
  const source = await rpc.getAccount(keys.provider);
  const tx = new TransactionBuilder(source, {fee:"100",networkPassphrase:TESTNET_PASSPHRASE})
    .addOperation(new Contract(TESTNET_XLM).call("balance", Address.fromString(address).toScVal())).setTimeout(30).build();
  const simulation = await rpc.simulateTransaction(tx);
  assert(Api.isSimulationSuccess(simulation));
  return scValToNative(simulation.result.retval);
}
async function makeEvent(label, duration, description) {
  const now = BigInt((await rpc.getLatestLedger()).closeTime);
  const args = {organizer:keys.provider,vendor:keys.vendor,price:10_000_000n,opens_at:now-1n,expires_at:now+duration,terms:createHash("sha256").update(label).digest(),nonce:randomBytes(8).readBigUInt64BE() || 1n};
  if(description){
    const {eventMetadata,metadataHash}=require("../.test-build/metadata.js");
    const metadata=eventMetadata({title:label,description,opensAt:String(args.opens_at),expiresAt:String(args.expires_at)});
    args.terms=Buffer.from(await metadataHash(metadata));
    log({metadata,role:"provider",hashHex:hex(args.terms)});
  }
  const id = (await write(label,"provider","create_event",args)).value;
  log({event:label,id:hex(id),expiry:args.expires_at});
  return {id,expiry:args.expires_at};
}
async function setup(event, funded = true, pool = 30_000_000n, names) {
  if (funded) await write("fund pool","provider","fund_event",{event_id:event.id,amount:pool});
  const ids = [];
  for (const role of ["club-a","club-b"]) {
    const admin=keys[role];
    let digest=createHash("sha256").update(role).digest();
    if(names){
      const {communityMetadata,metadataHash}=require("../.test-build/metadata.js");
      const metadata=communityMetadata({name:names[role],description:"TwoSeats Testnet onboarding verification"});
      digest=Buffer.from(await metadataHash(metadata));
      log({metadata,role,hashHex:hex(digest)});
    }
    const id=(await write("register "+role,role,"register_community",{event_id:event.id,admin,metadata:digest})).value;
    ids.push(id);
    await write("approve "+role,"provider","approve_community",{event_id:event.id,community_id:id});
  }
  for (let i=0;i<2;i++) {
    const role=["learner-a","learner-b"][i];
    const args={event_id:event.id,community_id:ids[i],attendee:keys[role]};
    await write("join "+role,role,"request_join",args);
    if(onboarding && pool===10_000_000n && i===0){
      await reject("duplicate request",role,"request_join",args,4);
      const prepared=await client("club-b").approve_member(args);
      const wrong=await submitPrepared(prepared,keys["club-b"],xdr=>Promise.resolve(cli([
        "tx","sign","--network-passphrase",TESTNET_PASSPHRASE,"--sign-with-key",alias("club-b")
      ],xdr+"\n")));
      assert(["FAILED","REJECTED"].includes(wrong.status));
      log({label:"wrong admin",status:wrong.status,hash:wrong.hash,reason:wrong.reason});
      assert.equal((await read("read_member",{event_id:event.id,attendee:args.attendee})).approved,false);
      await write("reject pending","club-a","reject_member",args);
      await reject("removed request","club-a","read_member",{event_id:event.id,attendee:args.attendee},3);
      await write("request again",role,"request_join",args);
    }
    await write("approve "+role,["club-a","club-b"][i],"approve_member",args);
  }
  log({communities:ids.map(hex)});
}
async function pair(event, fundAfterProposal=false) {
  const args={event_id:event.id,a:keys["learner-a"],b:keys["learner-b"],nonce:1n,expiry:event.expiry};
  const id=(await write("propose","learner-a","propose_pair",args)).value;
  log({pair:hex(id),voucher:hex(id)});
  await reject("unilateral redeem","vendor","redeem",{event_id:event.id,voucher_id:id},10);
  assert.equal((await read("read_event",{event_id:event.id})).reserved,0n);
  if(fundAfterProposal){
    await reject("insufficient pool","learner-b","accept_pair",{event_id:event.id,pair_id:id},8);
    await write("fund pool","provider","fund_event",{event_id:event.id,amount:10_000_000n});
  }
  await write("accept","learner-b","accept_pair",{event_id:event.id,pair_id:id});
  await reject("duplicate acceptance","learner-b","accept_pair",{event_id:event.id,pair_id:id},10);
  return id;
}
async function main() {
  if(hardening){
    const demo=require("../../evidence/tech-conference-27.json");
    assert.equal(contractId,demo.contract);
    assert.equal(process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID,demo.contract);
    assert.equal(process.env.NEXT_PUBLIC_TWOSEATS_V2_WASM_HASH,demo.wasm);
    await require("../.test-build/stellar/v2-client.js").verifyV2Deployment();
  }
  assert.equal((await rpc.getNetwork()).passphrase,TESTNET_PASSPHRASE);
  assert.equal(new Set(Object.values(keys)).size,6);
  log({network:TESTNET_PASSPHRASE,contractId,keys});
  const event=await makeEvent("v2 settlement",3600n);
  await setup(event,!hardening,onboarding?10_000_000n:30_000_000n);
  const id=await pair(event,hardening);
  const before=await balance(keys.vendor);
  const redemption=await write("vendor redeem","vendor","redeem",{event_id:event.id,voucher_id:id});
  const after=await balance(keys.vendor);
  assert.equal(after-before+redemption.fee,10_000_000n);
  log({vendorBefore:before,vendorAfter:after,fee:redemption.fee,payout:10_000_000n});
  await reject("duplicate redeem","vendor","redeem",{event_id:event.id,voucher_id:id},10);
  const state=await read("read_event",{event_id:event.id});
  assert.equal(state.paid,10_000_000n);
  const expired=await makeEvent("v2 expiry",onboarding?360n:240n);
  await setup(expired);
  const reserved=await pair(expired);
  await reject("early reclaim","provider","reclaim",{event_id:expired.id},7);
  log({waitingForExpiry:expired.expiry});
  while (BigInt((await rpc.getLatestLedger()).closeTime)<expired.expiry) await sleep(5000);
  await reject("expired redemption","vendor","redeem",{event_id:expired.id,voucher_id:reserved},6);
  const sponsorBefore=await balance(keys.provider);
  const refund=await write("refund available and reserved","provider","reclaim",{event_id:expired.id});
  const sponsorAfter=await balance(keys.provider);
  assert.equal(sponsorAfter-sponsorBefore+refund.fee,30_000_000n);
  const final=await read("read_event",{event_id:expired.id});
  assert.equal(final.refunded,30_000_000n);
  assert.equal(final.reserved,0n);
  if(onboarding)await reject("duplicate refund","provider","reclaim",{event_id:expired.id},10);
  log({sponsorBefore,sponsorAfter,fee:refund.fee,refund:30_000_000n,outcome:"PASS"});
}
async function partial() {
  const {executeQueue}=require("../.test-build/stellar/approvals.js");
  const {onboarding,invitationState}=require("../.test-build/stellar/onboarding.js");
  const {chromium}=require("playwright-core");
  assert.equal((await rpc.getNetwork()).passphrase,TESTNET_PASSPHRASE);
  process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID=contractId;
  const resume=process.argv[5];
  const event=resume?{id:Buffer.from(resume,"hex")}:await makeEvent("Phase 5 queue verification",1200n);
  const event_id=event.id;
  const community_id=resume?Buffer.from(process.argv[6],"hex"):(await write("register","club-a","register_community",{event_id,admin:keys["club-a"],metadata:createHash("sha256").update("queue").digest()})).value;
  if(resume){
    const state=await read("read_event",{event_id});
    assert.equal(state.organizer,keys.provider);
    assert.equal(state.funded,0n);
    assert.equal(hex(state.terms),createHash("sha256").update("Phase 5 queue verification").digest("hex"));
    assert.equal((await read("read_community",{event_id,id:community_id})).admin,keys["club-a"]);
  }else{
    const base="/events/"+hex(event_id);
    const path=base+"/communities/"+hex(community_id)+"/manage";
    const browser=await chromium.launch({channel:"chrome"});
    try{
      const page=await browser.newPage({baseURL:"http://127.0.0.1:3000",viewport:{width:360,height:800},reducedMotion:"reduce"});
      await page.goto(base+"/join?community="+hex(community_id));
      await page.getByText(/Waiting for organizer approval/).waitFor();
      assert.equal(await page.getByText("Choose wallet").count(),0);
      await page.goto(path);
      await page.getByText("Waiting for organizer approval",{exact:true}).waitFor();
      assert.equal(await page.getByText("Copy invite link").count(),0);
      await page.screenshot({fullPage:true,path:"evidence/onboarding/pending-group.png"});
      await write("approve community","provider","approve_community",{event_id,community_id});
      await page.getByText("Copy invite link").waitFor({timeout:45000});
      assert.equal(new URL(page.url()).pathname,path);
      log({inPlaceApproval:true,group:hex(community_id)});
    }finally{await browser.close();}
  }
  const roles=["learner-a","learner-b"];
  const args=role=>({event_id,community_id,attendee:keys[role]});
  async function state(role){
    const data=await onboarding(hex(event_id),hex(community_id),keys[role]);
    return invitationState(data.closed,data.community.approved,hex(community_id),data.member);
  }
  for(const role of roles){
    if(resume && await state(role)==="waiting"){
      log({role,restored:"waiting"});
      continue;
    }
    assert.equal(await state(role),"ready");
    await write("request "+role,role,"request_join",args(role));
    assert.equal(await state(role),"waiting");
  }
  const items=roles.map(role=>({address:keys[role],role,approve:true}));
  let denied=false;
  await executeQueue(items,async item=>{
    if(item.role===roles[0]){
      await write("first decision","club-a","approve_member",args(item.role));
      return {done:await state(item.role)==="approved",message:"first decision"};
    }
    const tx=await client("club-b").approve_member(args(item.role));
    const result=await submitPrepared(tx,keys["club-b"],xdr=>Promise.resolve(cli(["tx","sign","--network-passphrase",TESTNET_PASSPHRASE,"--sign-with-key",alias("club-b")],xdr+"\n")));
    denied=["FAILED","REJECTED"].includes(result.status);
    return {hash:result.hash,message:result.status,done:result.status==="CONFIRMED"};
  },(address,result)=>log({address,result}));
  assert.equal(await state("learner-a"),"approved");
  assert.equal(await state("learner-b"),"waiting");
  assert(denied,"The second decision must have a definitive failure before retry.");
  await write("retry only second","club-a","approve_member",args("learner-b"));
  assert.equal(await state("learner-b"),"approved");
  log({partialQueue:"PASS"});
}
async function negative() {
  const event = await makeEvent("v2 negative", 1200n);
  const meta = createHash("sha256").update("one community").digest();
  const community = (await write("negative register","club-a","register_community",{event_id:event.id,admin:keys["club-a"],metadata:meta})).value;
  await write("negative community approval","provider","approve_community",{event_id:event.id,community_id:community});
  for (const role of ["learner-a","learner-b"]) {
    const args = {event_id:event.id,community_id:community,attendee:keys[role]};
    await write("negative join "+role,role,"request_join",args);
    await write("negative approve "+role,"club-a","approve_member",args);
  }
  await reject("same community","learner-a","propose_pair",{event_id:event.id,a:keys["learner-a"],b:keys["learner-b"],nonce:1n,expiry:event.expiry},2);
  await reject("repeat membership","learner-a","request_join",{event_id:event.id,community_id:community,attendee:keys["learner-a"]},4);
  log({negativeEvent:hex(event.id),outcome:"PASS"});
}
async function insufficient() {
  const event = await makeEvent("v2 insufficient", 1200n);
  await setup(event, false);
  const id = (await write("unfunded proposal","learner-a","propose_pair",{event_id:event.id,a:keys["learner-a"],b:keys["learner-b"],nonce:1n,expiry:event.expiry})).value;
  await reject("insufficient pool","learner-b","accept_pair",{event_id:event.id,pair_id:id},8);
  log({unfundedEvent:hex(event.id),outcome:"PASS"});
}
async function wrongVendor() {
  const event=await makeEvent("v2 unauthorized vendor",1200n);
  await setup(event,true,10_000_000n);
  const voucher=await pair(event);
  const prepared=await client("club-a").redeem({event_id:event.id,voucher_id:voucher});
  const result=await submitPrepared(prepared,keys["club-a"],xdr=>Promise.resolve(cli([
    "tx","sign","--network-passphrase",TESTNET_PASSPHRASE,"--sign-with-key",alias("club-a")
  ],xdr+"\n")),hash=>log({label:"wrong vendor",pending:hash}));
  assert(result.status === "FAILED" || result.status === "REJECTED","Unauthorized redemption was not rejected: "+result.status);
  const state=await read("read_voucher",{event_id:event.id,voucher_id:voucher});
  assert.equal(state.status.tag,"Unlocked");
  log({label:"wrong vendor",hash:result.hash,status:result.status,reason:result.reason});
  await write("rightful vendor redeem","vendor","redeem",{event_id:event.id,voucher_id:voucher});
  log({event:hex(event.id),voucher:hex(voucher),outcome:"PASS"});
}
async function cleanup() {
  const idText = process.argv[5];
  assert(/^[a-f0-9]{64}$/.test(idText), "Supply the exact event ID.");
  const id = Buffer.from(idText, "hex");
  let event = await read("read_event", {event_id:id});
  assert.equal(event.organizer, keys.provider);
  while (BigInt((await rpc.getLatestLedger()).closeTime) < event.expires_at) await sleep(30_000);
  event = await read("read_event", {event_id:id});
  if (event.closed) { log({cleanup:idText, outcome:"already closed"}); return; }
  const amount = event.available + event.reserved;
  const before = await balance(keys.provider);
  const result = await write("cleanup reclaim","provider","reclaim",{event_id:id});
  const after = await balance(keys.provider);
  assert.equal(after-before+result.fee, amount);
  log({cleanup:idText, refund:amount, before, after, fee:result.fee, outcome:"PASS"});
}
async function membershipOnly(){
  const {verifyV2Deployment}=require("../.test-build/stellar/v2-client.js");
  assert.equal(contractId,process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID);
  await verifyV2Deployment();
  assert.equal(new Set(Object.values(keys)).size,6);
  log({network:TESTNET_PASSPHRASE,contractId,keys});
  const event=await makeEvent("TwoSeats Testnet membership check",3600n,"Unfunded release check for community approvals and voluntary matching. No sponsored experience is available.");
  await setup(event,false,0n,{"club-a":"Testnet group A","club-b":"Testnet group B"});
  const state=await read("read_event",{event_id:event.id});
  assert.equal(state.funded,0n);
  assert.equal(state.vendor,keys.vendor);
  log({eventId:hex(event.id),funded:state.funded,outcome:"PASS"});
}
assert([undefined,"--hardening","--partial","--onboarding","--negative","--insufficient","--cleanup","--wrong-vendor","--membership-only"].includes(process.argv[4]),"Unrecognized proof mode.");
const run = process.argv[4] === "--partial" ? partial : process.argv[4] === "--negative" ? negative : process.argv[4] === "--insufficient" ? insufficient : process.argv[4] === "--cleanup" ? cleanup : process.argv[4] === "--wrong-vendor" ? wrongVendor : main;
(process.argv[4]==="--membership-only"?membershipOnly:run)().catch(error=>{console.error(error);process.exitCode=1});

import assert from "node:assert/strict";
import {invitePath,invitationState} from "../.test-build/stellar/onboarding.js";
import {checkFee,executeQueue} from "../.test-build/stellar/approvals.js";

const event="01".repeat(32),group="02".repeat(32);
assert.equal(invitePath(event,group),"/events/"+event+"/join?community="+group);
assert.throws(()=>invitePath(event,"bad&community="+group));
assert.throws(()=>invitePath("../"+event,group));
const member={community:Buffer.from(group,"hex"),approved:false,used:false};
assert.equal(invitationState(true,true,group),"closed");
assert.equal(invitationState(false,false,group),"pendingGroup");
assert.equal(invitationState(false,true,group),"ready");
assert.equal(invitationState(false,true,group,member),"waiting");
assert.equal(invitationState(false,true,event,member),"conflict");
assert.equal(invitationState(false,true,group,{...member,approved:true}),"approved");
assert.throws(()=>checkFee("101","100"),/fee increased/);
checkFee("99","100");

// Isolated control flow check. No wallet or ledger access.
const items=["a","b","c"].map(address=>({address,fee:"100",approve:true}));
for(const reason of ["declined","uncertain","stale"]){
  const calls=[],remaining=new Set(items.map(i=>i.address)),messages=[];
  await executeQueue(items,async item=>{
    calls.push(item.address);
    if(item.address==="a")return {done:true,message:"first"};
    if(reason==="uncertain")return {pending:true,message:reason};
    throw new Error(reason);
  },(address,result)=>{
    if(result.done)remaining.delete(address);
    messages.push(result.message);
  });
  assert.deepEqual(calls,["a","b"]);
  assert.deepEqual([...remaining],["b","c"]);
  assert.deepEqual(messages,["first",reason]);
}
console.log("Invitation validation, membership states, fee cap and interrupted queue passed.");

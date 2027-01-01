import {Transaction,TransactionBuilder} from "@stellar/stellar-sdk";

import {TESTNET_PASSPHRASE} from "./client.js";
import {hex,membership} from "./onboarding.js";
import {pendingKey,prefix,recover,send} from "./tracked.js";
import {client,eventId,verifyV2Deployment} from "./v2-client.js";
import {walletAccess} from "./wallet.js";

export type Scope={id:string;group:string;admin:string};
export type Decision={address:string;approve:boolean;fee:string};
export type Result={message:string;hash?:string;done?:boolean;pending?:boolean};

function legacy(scope:Scope){
  return ["members",scope.id,scope.group,scope.admin].join(":");
}

async function prepare({id,group,admin}:Scope,address:string,approve:boolean){
  if(await walletAccess()!==admin)throw new Error("Reconnect the reviewed admin wallet.");
  await verifyV2Deployment();
  const current=await membership(id,address);
  if(!current || current.approved || hex(current.community)!==group)throw new Error("Request changed. Refresh the list before reviewing.");
  const args={event_id:eventId(id),community_id:eventId(group),attendee:address};
  const chain=client(admin);
  const tx=await (approve?chain.approve_member(args,{timeoutInSeconds:600}):chain.reject_member(args,{timeoutInSeconds:600}));
  tx.result.unwrap();
  const envelope=TransactionBuilder.fromXdr(tx.toXdr(),TESTNET_PASSPHRASE);
  if(!(envelope instanceof Transaction) || envelope.source!==admin)throw new Error("Unexpected transaction.");
  return {tx,fee:envelope.fee};
}

export async function reviewDecision(scope:Scope,address:string,approve:boolean){
  const {fee}=await prepare(scope,address,approve);
  return {address,approve,fee};
}

export function checkFee(fee:string,reviewed:string){
  if(BigInt(fee)>BigInt(reviewed))throw new Error("The network fee increased. Review again.");
}

async function verified(scope:Scope,item:Decision,hash:string):Promise<Result>{
  const member=await membership(scope.id,item.address);
  if(item.approve?(!member?.approved || hex(member.community)!==scope.group):!!member)
    return {hash,message:"Transaction confirmed, but membership changed. Refresh requests."};
  return {done:true,hash,message:item.approve?"Approved":"Rejected"};
}

export function pendingDecision(scope:Scope){
  const base=legacy(scope);
  if(localStorage.getItem(base)!==null)return base;
  const start=pendingKey(scope.admin,base+":");
  return Object.keys(localStorage).find(key=>key.startsWith(start))?.slice(prefix(scope.admin).length);
}

export async function recoverDecision(scope:Scope){
  const key=pendingDecision(scope);
  if(!key)return;
  if(key===legacy(scope))throw Error("Older admin decision saved. Verify its original transaction manually before signing again.");
  const [, , , ,method,address]=key.split(":");
  const item={address,approve:method==="approve_member",fee:"0"};
  const result=await recover(scope.admin,key,async hash=>{
    if(!(await verified(scope,item,hash)).done)throw Error("Membership changed.");
  });
  if(result)return {address,state:result};
}

export async function submitDecision(scope:Scope,item:Decision):Promise<Result>{
  if(pendingDecision(scope))throw new Error("Check the pending transaction first.");
  const {tx,fee}=await prepare(scope,item.address,item.approve);
  checkFee(fee,item.fee);
  const key=[legacy(scope),item.approve?"approve_member":"reject_member",item.address].join(":");
  return send(tx,scope.admin,key,()=>{},async hash=>{
    if(!(await verified(scope,item,hash)).done)throw Error("Membership changed.");
  });
}

// A declined signature or uncertain ledger result stops all further wallet prompts.
export async function executeQueue(items:Decision[],send:(item:Decision)=>Promise<Result>,update:(address:string,result:Result)=>void){
  for(const item of items){
    try{
      const result=await send(item);
      update(item.address,result);
      if(!result.done)break;
    }catch(e){
      update(item.address,{message:e instanceof Error?e.message:"Approval interrupted. Recheck the list."});
      break;
    }
  }
}

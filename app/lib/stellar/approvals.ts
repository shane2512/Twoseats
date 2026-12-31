import {Transaction,TransactionBuilder} from "@stellar/stellar-sdk";
import {Api,Server} from "@stellar/stellar-sdk/rpc";
import {submitPrepared,TESTNET_PASSPHRASE,TESTNET_RPC} from "./client.js";
import {hex,membership} from "./onboarding.js";
import {parsePending,safelyExpired} from "./pending.js";
import {client,eventId,verifyV2Deployment} from "./v2-client.js";
import {walletAccess,walletSignTransaction} from "./wallet.js";

export type Scope={id:string;group:string;admin:string};
export type Decision={address:string;approve:boolean;fee:string};
export type Result={message:string;hash?:string;done?:boolean;pending?:boolean};

export function pendingKey(scope:Scope){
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

export async function recoverDecision(scope:Scope){
  const key=pendingKey(scope);
  const raw=localStorage.getItem(key);
  if(!raw)return;
  const {item,hash,pending}=JSON.parse(raw);
  if(!/^[a-f0-9]{64}$/.test(hash) || typeof item?.address!=="string" || typeof item.approve!=="boolean")throw new Error("Invalid saved transaction. Check the ledger before continuing.");
  const result=await new Server(TESTNET_RPC,{timeout:10000}).getTransaction(hash);
  const record=parsePending(JSON.stringify(pending));
  let state:Result;
  if(result.status===Api.GetTransactionStatus.SUCCESS)state=await verified(scope,item,hash);
  else if(result.status===Api.GetTransactionStatus.FAILED || (record && safelyExpired(record,result)))
    state={hash,message:"Failed or expired. Review the request again."};
  else return {address:item.address,state:{pending:true,hash,message:"Waiting for ledger confirmation."} as Result};
  if(localStorage.getItem(key)===raw)localStorage.removeItem(key);
  return {address:item.address as string,state};
}

export async function submitDecision(scope:Scope,item:Decision):Promise<Result>{
  const key=pendingKey(scope);
  if(localStorage.getItem(key))throw new Error("Check the pending transaction first.");
  const {tx,fee}=await prepare(scope,item.address,item.approve);
  checkFee(fee,item.fee);
  const result=await submitPrepared(tx,scope.admin,walletSignTransaction,(hash,pending)=>{
    if(localStorage.getItem(key))throw new Error("Another transaction is pending.");
    localStorage.setItem(key,JSON.stringify({item,hash,pending}));
  });
  const hash=result.hash;
  if(result.status==="UNKNOWN")return {hash,message:"Not yet confirmed. Recheck before continuing.",pending:true};
  const saved=localStorage.getItem(key);
  const state=result.status==="CONFIRMED"?await verified(scope,item,hash):{hash,message:"Transaction failed. Review and retry."};
  if(saved && JSON.parse(saved).hash===hash && localStorage.getItem(key)===saved)localStorage.removeItem(key);
  return state;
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

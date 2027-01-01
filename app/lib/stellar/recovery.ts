import {Address,hash as digest,scValToNative,Transaction,TransactionBuilder,xdr} from "@stellar/stellar-sdk";
import {Api,Server} from "@stellar/stellar-sdk/rpc";
import {TESTNET_PASSPHRASE,TESTNET_RPC} from "./client.js";
import {client,eventId,verifyV2Deployment} from "./v2-client.js";
import {parsePending,safelyExpired,type PendingTransaction} from "./pending.js";
import {hex} from "./onboarding.js";

export const createKey="twoseats-pending-event";
const invalid="Saved operation does not match this wallet or action. Keep the record and check the ledger.";
export const manual="Keep this record. Check the original hash in Stellar Expert or with a history provider before taking further action. Do not sign again.";
const deployment=()=>process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID||"";

// Decode the unsigned envelope again on reload. Its hash binds all call arguments,
// sequence and time bounds without retaining a signed, broadcastable transaction.
export function intent(unsigned:string,signer:string,allowSigned=false){
  const tx=TransactionBuilder.fromXdr(unsigned,TESTNET_PASSPHRASE);
  if(!(tx instanceof Transaction)||tx.source!==signer||tx.operations.length!==1||(!allowSigned && tx.signatures.length))throw Error(invalid);
  const op=tx.operations[0];
  if(op.type!=="invokeHostFunction" || (op.source && op.source!==signer) ||
     op.func.type!=="hostFunctionTypeInvokeContract")throw Error(invalid);
  const call=op.func.invokeContract;
  if(Address.fromScAddress(call.contractAddress).toString()!==deployment())throw Error(invalid);
  const method=new TextDecoder().decode(call.functionName.bytes);
  const args=call.args;
  const text=(i:number)=>String(scValToNative(args[i]));
  const bytes=(i:number)=>hex(scValToNative(args[i]));
  const id=(...indices:number[])=>hex(digest(xdr.ScVal.scvVec(indices.map(i=>args[i])).toXDR()));
  const event=method==="create_event"?id(0,6):bytes(0);
  eventId(event);
  const common={event,signer,hash:hex(tx.hash()),expiresAt:Number(tx.timeBounds?.maxTime)};
  switch(method){
    case "create_event":
      if(text(0)!==signer)throw Error(invalid);
      return {...common,method:method as typeof method,key:createKey,vendor:text(1),price:text(2),start:text(3),end:text(4),terms:bytes(5),nonce:text(6)};
    case "fund_event":return {...common,method:method as typeof method,key:"fund:"+event,amount:text(1)};
    case "reclaim":return {...common,method:method as typeof method,key:"reclaim:"+event};
    case "register_community":
      if(text(1)!==signer)throw Error(invalid);
      return {...common,method:method as typeof method,key:"community:"+event+":"+signer,group:id(0,1),metadata:bytes(2)};
    case "approve_community":return {...common,method:method as typeof method,key:"community-approval:"+event+":"+bytes(1),group:bytes(1)};
    case "request_join":
      if(text(2)!==signer)throw Error(invalid);
      return {...common,method:method as typeof method,key:"join:"+event+":"+bytes(1)+":"+signer,group:bytes(1)};
    case "approve_member":case "reject_member":
      return {...common,method:method as typeof method,key:["members",event,bytes(1),signer,method,text(2)].join(":"),group:bytes(1),member:text(2)};
    case "propose_pair":
      if(text(1)!==signer)throw Error(invalid);
      return {...common,method:method as typeof method,key:"proposal:"+event+":"+text(2),pair:id(0,1,3),recipient:text(2),nonce:text(3),expiry:text(4)};
    case "accept_pair":case "cancel_pair":case "decline_pair":case "redeem":
      return {...common,method:method as typeof method,key:method.split("_")[0]+":"+event+":"+bytes(1),pair:bytes(1)};
    default:throw Error(invalid);
  }
}
type Intent=ReturnType<typeof intent>;

export function encode(unsigned:string,signer:string,key:string,bounds?:PendingTransaction){
  const op=intent(unsigned,signer);
  if(!bounds||op.key!==key || bounds.hash!==op.hash || op.expiresAt!==bounds.expiresAt)throw Error(invalid);
  return JSON.stringify({...bounds,network:TESTNET_PASSPHRASE,contract:deployment(),signer,key,unsigned});
}

export function decode(raw:string,signer:string,key:string){
  const bounds=parsePending(raw);
  const data=JSON.parse(raw);
  if(!bounds || data.network!==TESTNET_PASSPHRASE || data.contract!==deployment() ||
    data.signer!==signer || data.key!==key || typeof data.unsigned!=="string")throw Error(invalid);
  const op=intent(data.unsigned,signer);
  if(op.hash!==bounds.hash || op.expiresAt!==bounds.expiresAt || op.key!==key)throw Error(invalid);
  return {op,bounds};
}

export async function observed(op:Intent,chain=client()){
  const event_id=eventId(op.event);
  const event=(await chain.read_event({event_id})).result.unwrap();
  const base="/events/"+op.event;
  switch(op.method){
    case "fund_event":return; // Other deposits can produce exactly the same balance.
    case "create_event":
      if(event.organizer===op.signer && event.vendor===op.vendor && event.price===BigInt(op.price)
        && event.opens_at===BigInt(op.start) && event.expires_at===BigInt(op.end) && hex(event.terms)===op.terms)return base;
      break;
    case "reclaim":
      if(event.organizer===op.signer && event.closed && event.reserved+event.available===0n)return base+"/manage";
      break;
    case "register_community":case "approve_community":case "approve_member":case "request_join":{
      const group=(await chain.read_community({event_id,id:eventId(op.group)})).result.unwrap();
      const path=base+"/communities/"+op.group+"/manage";
      if(op.method==="register_community")return group.admin===op.signer && hex(group.metadata)===op.metadata?path:undefined;
      if(op.method==="approve_community")return event.organizer===op.signer && group.approved?base+"/manage":undefined;
      const attendee=op.method==="request_join"?op.signer:op.member;
      const member=(await chain.read_member({event_id,attendee})).result.unwrap();
      if(hex(member.community)!==op.group)return;
      if(op.method==="request_join")return base+"/join?community="+op.group;
      if(group.admin===op.signer && member.approved)return path;
      break;
    }
    case "reject_member":return; // A missing request could also be missing history.
    case "redeem":{
      const v=(await chain.read_voucher({event_id,voucher_id:eventId(op.pair)})).result.unwrap();
      if(v.status.tag==="Redeemed" && v.pair.redeemed && v.vendor===op.signer && event.vendor===op.signer &&
          v.amount===event.price)return base+"/receipts/"+op.pair;
      break;
    }
    default:{
      const pair=(await chain.read_pair({event_id,id:eventId(op.pair)})).result.unwrap();
      const achieved=op.method==="propose_pair"?pair.a===op.signer && pair.b===op.recipient && pair.expiry===BigInt(op.expiry):
        op.method==="cancel_pair"?pair.a===op.signer && pair.status.tag==="Cancelled":
        pair.b===op.signer && pair.status.tag===(op.method==="accept_pair"?"Accepted":"Declined");
      if(achieved)return base+"/pairs/"+op.pair;
    }
  }
}

export async function reconcile(raw:string,signer:string,key:string){
  const {op,bounds}=decode(raw,signer,key);
  await verifyV2Deployment();
  const rpc=new Server(TESTNET_RPC,{timeout:10000});
  const result=await rpc.getTransaction(op.hash).catch(()=>undefined);
  if(result && result.txHash===op.hash){
    if(result.status===Api.GetTransactionStatus.SUCCESS || result.status===Api.GetTransactionStatus.FAILED){
      const tx=TransactionBuilder.fromXDR(result.envelopeXdr.toXDR("base64"),TESTNET_PASSPHRASE);
      if(!(tx instanceof Transaction)||hex(tx.hash())!==op.hash || tx.source!==signer)throw Error(invalid);
      if(result.status===Api.GetTransactionStatus.FAILED)return {kind:"failed",message:"The ledger recorded a failure. Review again."} as const;
      return {kind:"confirmed",message:"Confirmed on ledger "+result.ledger+".",value:result.returnValue} as const;
    }
    if(safelyExpired(bounds,result))return {kind:"expired",message:"Expired without being applied. Review again."} as const;
  }
  const link=await observed(op).catch(()=>undefined);
  if(link)return {kind:"observed",link,message:"The requested state exists on Testnet. This hash is unconfirmed. Do not repeat the action."} as const;
  return {kind:"uncertain",message:manual} as const;
}

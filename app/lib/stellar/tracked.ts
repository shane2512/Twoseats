import {type xdr} from "@stellar/stellar-sdk";
import {Api,Server} from "@stellar/stellar-sdk/rpc";
import type {AssembledTransaction,Result} from "@stellar/stellar-sdk/contract";
import {submitPrepared,TESTNET_PASSPHRASE,TESTNET_RPC} from "./client.js";
import {decode,encode,intent,manual,reconcile} from "./recovery.js";
import {walletAccess,walletSignTransaction} from "./wallet.js";
import {verifyV2Deployment} from "./v2-client.js";
import {parsePending} from "./pending.js";

export const prefix=(account:string)=>["twoseats-v2",TESTNET_PASSPHRASE,process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID,account,""].join(":");
export const pendingKey=(account:string,key:string)=>prefix(account)+key;
export function exists(account:string,key:string){
  return localStorage.getItem(pendingKey(account,key))!==null || localStorage.getItem(key)!==null;
}
function forget(key:string,raw:string){
  if(localStorage.getItem(key)===raw)localStorage.removeItem(key);
}
type Acknowledge=(hash:string,value?:xdr.ScVal)=>Promise<void>;
export type Outcome={hash?:string;message:string;link?:string;done?:boolean;pending?:boolean};
export async function recover(account:string,key:string,ack:Acknowledge):Promise<Outcome|undefined>{
  const slot=pendingKey(account,key);
  const raw=localStorage.getItem(slot);
  if(raw===null){
    const old=localStorage.getItem(key);
    if(old===null)return;
    // Legacy bounds and signer were not tied to the operation. Require a full ledger envelope.
    const blocked={pending:true,message:"An older transaction needs manual verification. "+manual};
    const hash=parsePending(old)?.hash||old;
    if(!/^[a-f0-9]{64}$/.test(hash))return blocked;
    try{
      await verifyV2Deployment();
      const tx=await new Server(TESTNET_RPC,{timeout:10000}).getTransaction(hash);
      if(tx.status===Api.GetTransactionStatus.NOT_FOUND || tx.txHash!==hash)return blocked;
      const record=intent(tx.envelopeXdr.toXDR("base64"),account,true);
      if(record.key!==key || record.hash!==hash)return blocked;
      const done=tx.status===Api.GetTransactionStatus.SUCCESS;
      if(done)await ack(hash,tx.returnValue);
      forget(key,old);
      return {done,hash,message:done?"Confirmed on ledger "+tx.ledger+".":"Previous transaction failed. Review again."};
    }catch{return blocked;}
  }
  const {op}=decode(raw,account,key);
  try{
    const result=await reconcile(raw,account,key);
    if(result.kind==="observed" || result.kind==="uncertain")
      return {pending:true,hash:op.hash,message:result.message,link:result.kind==="observed"?result.link:undefined};
    const done=result.kind==="confirmed";
    if(done)await ack(op.hash,result.value);
    forget(slot,raw);
    return {done,hash:op.hash,message:result.message};
  }catch{return {pending:true,hash:op.hash,message:manual};}
}

export async function send<T>(tx:AssembledTransaction<Result<T>>,account:string,key:string,
  show:(hash:string)=>void,ack:Acknowledge):Promise<Outcome>{
  if(!navigator.locks)throw Error("A secure browser with transaction locking is required.");
  const slot=pendingKey(account,key);
  return navigator.locks.request(slot,{ifAvailable:true},async lock=>{
    if(!lock||exists(account,key))throw Error("Another transaction needs verification. Refresh first.");
    const unsigned=tx.toXdr();
    const op=intent(unsigned,account);
    if(op.key!==key || !op.expiresAt)throw Error("Review this transaction again.");
    let raw="";
    if(await walletAccess()!==account)throw Error("Wallet changed. Review again.");
    const result=await submitPrepared(tx,account,async (data,signer)=>{
      const signed=await walletSignTransaction(data,signer);
      if(await walletAccess()!==account)throw Error("Wallet changed. Submission stopped.");
      return signed;
    },(hash,bounds)=>{
      if(exists(account,key))throw Error("Another transaction is pending.");
      raw=encode(unsigned,account,key,bounds);
      localStorage.setItem(slot,raw);
      show(hash);
    });
    const hash=result.hash;
    if(result.status==="FAILED"){
      forget(slot,raw);
      return {message:"The ledger recorded a failure. Review again.",hash};
    }
    if(result.status!=="CONFIRMED")return {hash,pending:true,message:manual};
    try{await ack(hash,result.returnValue);}
    catch{return {hash,pending:true,message:"Confirmed on ledger "+result.ledger+". Refresh to reload the result. Do not sign again."};}
    forget(slot,raw);
    return {hash,done:true,message:"Confirmed on ledger "+result.ledger+"."};
  });
}

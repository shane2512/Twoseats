import { nativeToScVal, scValToNative } from "@stellar/stellar-sdk";
import { Server } from "@stellar/stellar-sdk/rpc";
import { TESTNET_RPC } from "../stellar/client.js";

// The Testnet endpoint scans at most 10,000 ledgers per request. Adjacent
// half-open windows keep yesterday's still-active events in the directory.
export async function recentContractEvents(contract:string,topics:string[]){
  const rpc=new Server(TESTNET_RPC,{timeout:10000});
  const {latestLedger,oldestLedger}=await rpc.getHealth();
  const requests=[];
  for(let i=0;i<3;i++){
    const endLedger=latestLedger+1-i*10000;
    if(endLedger<=oldestLedger)break;
    requests.push(rpc.getEvents({
      startLedger:Math.max(oldestLedger,endLedger-10000),
      ...(i===0?{}:{endLedger}),
      filters:[{type:"contract",contractIds:[contract],topics:[topics]}],limit:100
    }));
  }
  return (await Promise.all(requests)).reverse().flatMap(page=>page.events);
}

export async function recentEventRecords(contract: string, eventId: string, name: string) {
  if (!/^[a-f0-9]{64}$/.test(eventId)) throw new Error("Invalid event ID.");
  const topics = [
    nativeToScVal(name, {type:"symbol"}).toXdr("base64"),
    nativeToScVal(Buffer.from(eventId,"hex"), {type:"bytes"}).toXdr("base64"),
  ];
  const result=await recentContractEvents(contract,topics);
  return result.map(event=>({value:scValToNative(event.value) as unknown, hash:event.txHash}));
}

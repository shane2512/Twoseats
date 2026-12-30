import { nativeToScVal, scValToNative } from "@stellar/stellar-sdk";
import { Server } from "@stellar/stellar-sdk/rpc";
import { TESTNET_RPC } from "../stellar/client.js";

export async function recentEventRecords(contract: string, eventId: string, name: string) {
  if (!/^[a-f0-9]{64}$/.test(eventId)) throw new Error("Invalid event ID.");
  const rpc = new Server(TESTNET_RPC, {timeout:10000});
  const health = await rpc.getHealth();
  const topics = [
    nativeToScVal(name, {type:"symbol"}).toXdr("base64"),
    nativeToScVal(Buffer.from(eventId,"hex"), {type:"bytes"}).toXdr("base64"),
  ];
  const result = await rpc.getEvents({
    startLedger:Math.max(health.oldestLedger, health.latestLedger-10000),
    filters:[{type:"contract",contractIds:[contract],topics:[topics]}],limit:100,
  });
  return result.events.map(event=>({value:scValToNative(event.value) as unknown, hash:event.txHash}));
}

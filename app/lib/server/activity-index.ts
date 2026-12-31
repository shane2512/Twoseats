import type { Database } from "./database.js";
import { scValToNative } from "@stellar/stellar-sdk";
import { Server } from "@stellar/stellar-sdk/rpc";
import { TESTNET_RPC } from "../stellar/client.js";
import { client, eventId } from "../stellar/v2-client.js";

export const hex=(value:Uint8Array)=>Buffer.from(value).toString("hex");

// Only public lookup keys live here. Roles and status must be read again from the contract.
export async function syncActivity(db:Database) {
  const contract=process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID||"";
  const chain=client();
  if(!contract) throw new Error("Missing contract.");
  let incomplete=false;
  const rpc=new Server(TESTNET_RPC,{timeout:10000});
  const health=await rpc.getHealth();
  const checkpoint=await db.get("SELECT through FROM activity_sync WHERE id=1");
  const start=Math.max(Number(checkpoint?.through||0)+1,health.oldestLedger);
  const save=`INSERT INTO activity VALUES (?,?,?,?,?)
    ON CONFLICT(account,event,kind,item) DO UPDATE SET ledger=excluded.ledger WHERE activity.ledger < excluded.ledger`;
  async function scan(from:number,end:number):Promise<void>{
    const {events}=await rpc.getEvents({startLedger:from,endLedger:end,
      filters:[{type:"contract",contractIds:[contract]}],limit:1000});
    if(events.length===1000){
      if(end-from===1) throw new Error("Ledger exceeds discovery capacity.");
      const mid=Math.floor((from+end)/2);
      await scan(from,mid);
      await scan(mid,end);
      return;
    }
    for(const row of events){
      if(row.topic.length!==2)continue;
      const name=scValToNative(row.topic[0]);
      const id=hex(scValToNative(row.topic[1]));
      const value=scValToNative(row.value);
      const add=(account:string,kind:string,item="")=>db.run(save,account,id,kind,item,row.ledger);
      if(name==="event"){
        await add(value,"host");
        try {
          const event=(await chain.read_event({event_id:eventId(id)})).result.unwrap();
          await add(event.vendor,"vendor");
        } catch { incomplete=true; }
      }
      if(name==="community")await add(value[1],"admin",hex(value[0]));
      if(name==="join" || name==="member")await add(value[1],"membership");
      if(name==="proposal"){
        await add(value[1],"pair",hex(value[0]));
        await add(value[2],"pair",hex(value[0]));
      }
      if(name==="voucher")await add("","voucher",hex(value));
    }
  }
  // Keep the RPC's 10,000-ledger scan limit and only advance past complete windows.
  for(let from=start;from<=health.latestLedger;from+=30000){
    const end=Math.min(from+30000,health.latestLedger+1);
    const windows=[];
    for(let i=from;i<end;i+=10000)windows.push(scan(i,Math.min(end,i+10000)));
    const results=await Promise.allSettled(windows);
    if(results.some(r=>r.status==="rejected"))incomplete=true;
    if(!incomplete)await db.run("INSERT INTO activity_sync VALUES (1,?) ON CONFLICT(id) DO UPDATE SET through=excluded.through WHERE activity_sync.through < excluded.through", end-1);
  }
  if(incomplete)throw new Error("Activity discovery incomplete.");
}

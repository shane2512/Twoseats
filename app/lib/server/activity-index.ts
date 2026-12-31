import type { DatabaseSync } from "node:sqlite";
import { scValToNative } from "@stellar/stellar-sdk";
import { Server } from "@stellar/stellar-sdk/rpc";
import { TESTNET_RPC } from "../stellar/client.js";
import { client, eventId } from "../stellar/v2-client.js";

export const hex=(value:Uint8Array)=>Buffer.from(value).toString("hex");

// Only public lookup keys live here. Roles and status must be read again from the contract.
export async function syncActivity(db:DatabaseSync) {
  const contract=process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID||"";
  const chain=client();
  if(!contract) throw new Error("Missing contract.");
  db.exec(`CREATE TABLE IF NOT EXISTS activity (
    account TEXT, event TEXT, kind TEXT, item TEXT, ledger INTEGER,
    PRIMARY KEY(account,event,kind,item)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS activity_sync (id INTEGER PRIMARY KEY, through INTEGER) STRICT;`);
  let incomplete=false;
  const rpc=new Server(TESTNET_RPC,{timeout:10000});
  const health=await rpc.getHealth();
  const checkpoint=db.prepare("SELECT through FROM activity_sync WHERE id=1").get();
  const start=Math.max(Number(checkpoint?.through||0)+1,health.oldestLedger);
  const save=db.prepare(`INSERT INTO activity VALUES (?,?,?,?,?)
    ON CONFLICT DO UPDATE SET ledger=max(ledger,excluded.ledger)`);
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
      const add=(account:string,kind:string,item="")=>save.run(account,id,kind,item,row.ledger);
      if(name==="event"){
        add(value,"host");
        try {
          const event=(await chain.read_event({event_id:eventId(id)})).result.unwrap();
          add(event.vendor,"vendor");
        } catch { incomplete=true; }
      }
      if(name==="community")add(value[1],"admin",hex(value[0]));
      if(name==="join" || name==="member")add(value[1],"membership");
      if(name==="proposal"){
        add(value[1],"pair",hex(value[0]));
        add(value[2],"pair",hex(value[0]));
      }
      if(name==="voucher")add("","voucher",hex(value));
    }
  }
  // Keep the RPC's 10,000-ledger scan limit and only advance past complete windows.
  for(let from=start;from<=health.latestLedger;from+=30000){
    const end=Math.min(from+30000,health.latestLedger+1);
    const windows=[];
    for(let i=from;i<end;i+=10000)windows.push(scan(i,Math.min(end,i+10000)));
    const results=await Promise.allSettled(windows);
    if(results.some(r=>r.status==="rejected"))incomplete=true;
    if(!incomplete)db.prepare("INSERT INTO activity_sync VALUES (1,?) ON CONFLICT DO UPDATE SET through=max(through,excluded.through)").run(end-1);
  }
  if(incomplete)throw new Error("Activity discovery incomplete.");
}

import type {Database} from "./database.js";
import {scValToNative,StrKey} from "@stellar/stellar-sdk";
import {Api,Server} from "@stellar/stellar-sdk/rpc";
import {TESTNET_PASSPHRASE,TESTNET_RPC} from "../stellar/client.js";
import {client,eventId} from "../stellar/v2-client.js";

export const hex=(value:Uint8Array)=>Buffer.from(value).toString("hex");
const deployed="CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV";
export function activityScope(){
  const contract=process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID||"";
  if(!StrKey.isValidContract(contract))throw Error("Missing contract.");
  return TESTNET_PASSPHRASE+"/"+contract;
}
type Gap=[number,number];
type Key=[string,string,string,string,number];
type Progress={through:number;head:number;gaps:string;checked:number};
export type Coverage={through:number;head:number;checked:number;gaps:Gap[];complete:boolean};

// Inclusive gaps are the durable work queue. Never advance through the first hole.
export function cover(gaps:Gap[],from:number,to:number):Gap[]{
  const result:Gap[]=[];
  for(const [a,b] of gaps){
    if(to<a || from>b)result.push([a,b]);
    else{
      if(a<from)result.push([a,from-1]);
      if(to<b)result.push([to+1,b]);
    }
  }
  return result;
}

async function record(db:Database,scope:string,start:number,latest:number,window?:{from:number;to:number;keys:Key[]}){
  return db.transaction(async tx=>{
    const old=await tx.get("SELECT * FROM activity_progress WHERE scope=?",scope) as Progress|undefined;
    const head=Math.max(old?.head??start-1,latest);
    const next=(old?.head??start-1)+1;
    let gaps:Gap[]=JSON.parse(old?.gaps??"[]");
    if(next<=head){
      const last=gaps.at(-1);
      if(last && last[1]===next-1)last[1]=head;
      else gaps.push([next,head]);
    }
    if(window){
      for(const row of window.keys)await tx.run(`INSERT INTO activity_keys VALUES (?,?,?,?,?,?)
        ON CONFLICT(scope,account,event,kind,item) DO UPDATE SET ledger=excluded.ledger
        WHERE activity_keys.ledger < excluded.ledger`,scope,...row);
      gaps=cover(gaps,window.from,window.to);
    }
    const through=gaps.length?gaps[0][0]-1:head;
    const checked=Math.floor(Date.now()/1000);
    await tx.run(`INSERT INTO activity_progress VALUES (?,?,?,?,?) ON CONFLICT(scope)
      DO UPDATE SET through=excluded.through,head=excluded.head,gaps=excluded.gaps,checked=excluded.checked`,
      scope,through,head,JSON.stringify(gaps),checked);
    return {through,head,gaps,checked,complete:!gaps.length && latest===head};
  });
}

async function retry<T>(read:()=>Promise<T>){
  try{return await read();}
  catch{await new Promise(r=>setTimeout(r,150));return read();}
}

async function scan(rpc:Server,contract:string,from:number,to:number){
  const keys:Key[]=[];
  const seen=new Set<string>();
  const chain=client();
  const filters=[{type:"contract" as const,contractIds:[contract]}];
  let cursor="";
  for(let page=0;page<16;page++){
    const result:Api.GetEventsResponse=await retry(()=>rpc.getEvents(cursor?
      {cursor,filters,limit:250}:{startLedger:from,endLedger:to+1,filters,limit:250}));
    if(!(result.latestLedger>=to && result.oldestLedger<=from) || !result.cursor)throw Error("Incomplete RPC window.");
    let beyond=false;
    for(const row of result.events){
      if(!Number.isSafeInteger(row.ledger)||row.ledger<from || !row.id)throw Error("Invalid event ledger.");
      if(row.ledger>to){beyond=true;continue;}
      if(beyond || row.type!=="contract" || row.contractId?.toString()!==contract || row.topic.length!==2)
        throw Error("Unexpected contract event.");
      if(seen.has(row.id)||row.inSuccessfulContractCall===false)continue;
      seen.add(row.id);
      const name=scValToNative(row.topic[0]);
      const id=hex(scValToNative(row.topic[1]));
      const event_id=eventId(id);
      const value=scValToNative(row.value);
      const add=(account:string,kind:string,item="")=>{
        if(kind!=="voucher" && !StrKey.isValidEd25519PublicKey(account) && !StrKey.isValidContract(account))throw Error("Invalid role.");
        if(item)eventId(item);
        keys.push([account,id,kind,item,row.ledger]);
      };
      if(name==="event"){
        const event=await retry(async()=>(await chain.read_event({event_id})).result.unwrap());
        if(event.organizer!==value)throw Error("Wrong organizer.");
        add(value,"host");add(event.vendor,"vendor");
      }else if(name==="community")add(value[1],"admin",hex(value[0]));
      else if(name==="join"||name==="member")add(value[1],"membership");
      else if(name==="proposal"){
        add(value[1],"pair",hex(value[0]));add(value[2],"pair",hex(value[0]));
      }else if(name==="voucher")add("","voucher",hex(value));
      else if(!["fund","approve","reject","decline","cancel","redeem","reclaim"].includes(name))throw Error("Unknown activity.");
    }
    if(beyond || result.events.length<250)return keys;
    if(result.cursor===cursor)throw Error("Stalled event pagination.");
    cursor=result.cursor;
  }
  throw Error("Window too dense. Backfill a smaller window.");
}

const jobs=new WeakMap<Database,Map<string,Promise<Coverage>>>();
export function syncActivity(db:Database,source=TESTNET_RPC,width=10000):Promise<Coverage>{
  const scope=activityScope();
  if(!Number.isInteger(width)||width<1||width>10000)throw Error("Invalid window size.");
  const key=scope+"/"+source;
  const running=jobs.get(db)??new Map<string,Promise<Coverage>>();
  jobs.set(db,running);
  const existing=running.get(key);
  if(existing)return existing;
  const job=sync(db,scope,new Server(source,{timeout:10000}),width).finally(()=>running.delete(key));
  running.set(key,job);
  return job;
}

async function sync(db:Database,scope:string,rpc:Server,width:number){
  const contract=scope.split("/").at(-1)!;
  if((await retry(()=>rpc.getNetwork())).passphrase!==TESTNET_PASSPHRASE)throw Error("Unexpected network.");
  const {latestLedger:latest,oldestLedger:oldest}=await retry(()=>rpc.getHealth());
  // Verified deployment transaction f642abe7… on Testnet. Unknown instances start at genesis.
  const start=contract===deployed?6523568:1;
  if(!Number.isSafeInteger(oldest)||!Number.isSafeInteger(latest)||oldest<1||latest<oldest||latest<start)
    throw Error("Invalid Testnet history.");
  let coverage=await record(db,scope,start,latest);
  for(let count=0;count<5;count++){
    const gap=coverage.gaps.find(([a,b])=>b>=oldest && a<=latest);
    if(!gap)break;
    const from=Math.max(oldest,gap[0]);
    const to=Math.min(from+width-1,gap[1],latest);
    const keys=await scan(rpc,contract,from,to);
    coverage=await record(db,scope,start,latest,{from,to,keys});
  }
  return coverage;
}

export async function coverageFor(db:Database){
  try{return await syncActivity(db);}
  catch{
    const row=await db.get("SELECT * FROM activity_progress WHERE scope=?",activityScope()) as Progress|undefined;
    return row?{...row,gaps:JSON.parse(row.gaps) as Gap[],complete:false}:
      {through:0,head:0,gaps:[] as Gap[],checked:0,complete:false};
  }
}

import {Discovery,DiscoveryBusy} from "./discovery.js";
import {createHash} from "node:crypto";
import type { Database } from "./database.js";
import { StrKey } from "@stellar/stellar-sdk";
import { Api, Server } from "@stellar/stellar-sdk/rpc";
import { Client } from "../stellar/v2/client.js";
import { TESTNET_PASSPHRASE, TESTNET_RPC } from "../stellar/client.js";
import { WalletSessions } from "./auth.js";

type Input = { alias: unknown; interests: unknown; availability: unknown; optedIn: unknown };
type Profile = { address: string; alias: string; interests: string[]; availability: string };

function safeText(value: unknown, max: number, required: boolean) {
  if (typeof value !== "string") throw new Error("Invalid profile text.");
  const result = value.trim().normalize("NFC");
  if ((required && !result) || Array.from(result).length > max || /[\u0000-\u001f\u007f]/u.test(result)) {
    throw new Error("Invalid profile text.");
  }
  return result;
}

function eventBytes(id: string) {
  if (!/^[a-f0-9]{64}$/.test(id)) throw new Error("Invalid event ID.");
  return Uint8Array.from(id.match(/../g)!, value => parseInt(value, 16));
}

export class Profiles {
  private readonly chain: Client;
  private readonly rpc = new Server(TESTNET_RPC, { timeout: 10_000 });

  constructor(private readonly db: Database, private readonly sessions: WalletSessions, private readonly contractId: string) {
    if (!StrKey.isValidContract(contractId)) throw new Error("Invalid contract.");
    this.chain = new Client({ contractId, networkPassphrase: TESTNET_PASSPHRASE, rpcUrl: TESTNET_RPC });
  }

  private async account(token: string) {
    const address = await this.sessions.resolve(token);
    if (!address) throw new Error("Sign in again.");
    return address;
  }

  private async member(eventId: Uint8Array, address: string) {
    const tx = await this.chain.read_member({event_id: eventId, attendee: address});
    if (tx.simulation && Api.isSimulationError(tx.simulation)) {
      if (tx.simulation.error.includes("Error(Contract, #3)")) return undefined;
      throw new Error("Membership could not be verified.");
    }
    return tx.result.unwrap();
  }

  async get(token: string, eventId: string) {
    const address = await this.account(token);
    eventBytes(eventId);
    const row = await this.db.get("SELECT alias, interests, availability, opted_in FROM profiles WHERE event_id = ? AND address = ?", eventId, address) as {alias:string; interests:string; availability:string; opted_in:number} | undefined;
    return row && {alias:row.alias, interests:JSON.parse(row.interests) as string[], availability:row.availability, optedIn:row.opted_in === 1};
  }
  async put(token: string, eventId: string, input: Input) {
    const address = await this.account(token);
    const id = eventBytes(eventId);
    if (typeof input.optedIn !== "boolean" || !Array.isArray(input.interests) || input.interests.length > 12) throw new Error("Invalid profile.");
    const alias = safeText(input.alias, 50, true);
    const availability = safeText(input.availability, 120, false);
    const interests = [...new Set(input.interests.map(value => safeText(value, 30, true)))].sort();
    const existing = await this.db.get("SELECT 1 FROM profiles WHERE event_id = ? AND address = ?", eventId, address);
    if (input.optedIn || !existing) {
      const member = await this.member(id, address);
      if (!member) throw new Error("A community membership request is required.");
      if (input.optedIn && (!member.approved || member.used)) throw new Error("An approved unused membership is required.");
      const event = (await this.chain.read_event({event_id: id})).result.unwrap();
      const now = BigInt((await this.rpc.getLatestLedger()).closeTime);
      if (event.closed || now >= event.expires_at) throw new Error("This event has closed.");
    }
    await this.db.run(`INSERT INTO profiles(event_id,address,alias,interests,availability,opted_in)
      VALUES(?,?,?,?,?,?) ON CONFLICT(event_id,address) DO UPDATE SET
      alias=excluded.alias, interests=excluded.interests, availability=excluded.availability, opted_in=excluded.opted_in`, eventId, address, alias, JSON.stringify(interests), availability, input.optedIn ? 1 : 0);
  }

  async remove(token: string, eventId: string) {
    const address = await this.account(token);
    eventBytes(eventId);
    await this.db.run("DELETE FROM profiles WHERE event_id = ? AND address = ?", eventId, address);
  }

  private discovery=new Discovery();

  async matches(token:string,eventId:string,cursor="",target=""){
    const id=eventBytes(eventId);
    const address=await this.account(token);
    const scope=[TESTNET_PASSPHRASE,this.contractId,eventId].join("/");
    if(target && (!StrKey.isValidEd25519PublicKey(target)||target===address||cursor))throw new Error("Invalid recipient.");
    if(cursor && !/^[a-f0-9]{64}$/.test(cursor))throw new Error("Invalid cursor.");
    // Fresh, independent reads for a proposal. Never share a discovery page with authorization.
    const key=scope+"/"+address+"/"+cursor+(target?"/"+target+"/"+crypto.randomUUID():"");
    return this.discovery.page(key,async end=>{
      const own=await this.db.get("SELECT interests FROM profiles WHERE event_id=? AND address=? AND opted_in=1",eventId,address);
      if(!own)throw new Error("Opt in to discover people.");
      const interests=new Set<string>(JSON.parse(String(own.interests)));
      const shared=(s:string)=>(JSON.parse(s) as string[]).filter(t=>interests.has(t));
      const read=(a:string,cache=false)=>this.discovery.read(scope+"/"+a,()=>this.member(id,a),end,cache);
      const [member,event,latest]=await Promise.all([
        read(address),this.discovery.read(scope,()=>this.chain.read_event({event_id:id}),end),
        this.discovery.read(scope,()=>this.rpc.getLatestLedger(),end)
      ]).catch(()=>{throw new DiscoveryBusy()});
      if(!member?.approved||member.used)throw new Error("An approved unused membership is required.");
      const state=event.result.unwrap();
      const open=()=>!state.closed && BigInt(latest.closeTime)>=state.opens_at &&
        BigInt(latest.closeTime)<state.expires_at && BigInt(Math.floor(Date.now()/1000))<state.expires_at;
      if(!open())throw new Error("Event is not open.");

      // Rank a bounded, indexed snapshot. Invalidate the cursor on profile or consent changes.
      const rows=await this.db.all("SELECT address,interests FROM profiles WHERE event_id=? AND opted_in=1 AND address<>?"+
        (target?" AND address=?":"")+" ORDER BY address LIMIT 4097",eventId,address,...(target?[target]:[])) as {address:string;interests:string}[];
      if(rows.length>4096)throw new DiscoveryBusy("Event exceeds discovery capacity.");
      const ranked=rows.map(row=>({...row,score:shared(row.interests).length}))
        .sort((a,b)=>b.score-a.score||a.address.localeCompare(b.address,"en"));
      const revision=createHash("sha256").update(JSON.stringify([scope,address,own.interests,rows])).digest("hex");
      const marker=(offset:number)=>offset.toString(16).padStart(4,"0")+revision.slice(0,60);
      const start=cursor?parseInt(cursor.slice(0,4),16):0;
      if(cursor && (start%16 || start>=ranked.length || marker(start)!==cursor))throw new Error("Refresh suggestions.");
      const page=ranked.slice(start,start+16);
      let partial=false;
      const eligible=new Set<string>();
      // Do not queue a whole population behind one visitor.
      for(let i=0;i<page.length;i+=4){
        if(Date.now()>=end-100){partial=true;break;}
        await Promise.all(page.slice(i,i+4).map(async row=>{
          try{
            const other=await read(row.address,!target);
            if(other?.approved && !other.used && !Buffer.from(member.community).equals(Buffer.from(other.community)))eligible.add(row.address);
          }catch{partial=true;}
        }));
      }
      const accounts=[address,...eligible];
      const current=await this.db.all("SELECT address,alias,interests,availability FROM profiles WHERE event_id=? AND opted_in=1 AND address IN ("+
        accounts.map(()=>"?").join(",")+")",eventId,...accounts) as (Omit<Profile,"interests">&{interests:string})[];
      const byAddress=new Map(current.map(p=>[p.address,p]));
      if(!open() || byAddress.get(address)?.interests!==own.interests)throw new Error("Refresh suggestions.");
      const matches:Profile[]=[];
      for(const row of page){
        const profile=byAddress.get(row.address);
        if(!profile)continue;
        if(profile.interests!==row.interests){partial=true;continue;}
        matches.push({...profile,interests:shared(profile.interests)});
      }
      return {matches,partial,next:partial?cursor:start+16<ranked.length?marker(start+16):null};
    });
  }
}

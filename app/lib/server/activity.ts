import { Api, Server } from "@stellar/stellar-sdk/rpc";
import { TESTNET_RPC } from "../stellar/client.js";
import { client, displayXlm, eventId } from "../stellar/v2-client.js";
import { hex, syncActivity } from "./activity-index.js";
import { services } from "./services.js";

export type Item={title:string;detail:string;status:string;href:string;closed?:boolean};
export type Activity=Record<"events"|"incoming"|"sent"|"vouchers"|"joined"|"communities",Item[]>;
let syncing:Promise<void>|undefined;

export async function walletActivity(address:string) {
  const {db,metadata}=await services();
  const chain=client();
  let partial=false;
  syncing??=syncActivity(db).finally(()=>{syncing=undefined;});
  await syncing.catch(()=>{partial=true;});
  const latest=await new Server(TESTNET_RPC,{timeout:10000}).getLatestLedger();
  const now=BigInt(latest.closeTime);
  const entries=await db.all("SELECT event,kind,item FROM activity WHERE account=? ORDER BY ledger DESC", address) as {event:string;kind:string;item:string}[];
  const lists:Activity={events:[],incoming:[],sent:[],vouchers:[],joined:[],communities:[]};
  const getName=(hash:Uint8Array)=>metadata.get(hex(hash)).catch(()=>undefined);
  const groups=new Map<string,typeof entries>();
  for(const row of entries){
    if(!groups.has(row.event))groups.set(row.event,[]);
    groups.get(row.event)!.push(row);
  }
  for(const [id,rows] of groups){
    const base="/events/"+id;
    const event_id=eventId(id);
    try{
      const event=(await chain.read_event({event_id})).result.unwrap();
      const meta=await getName(event.terms);
      const title=meta?.kind==="event" && meta.opensAt===String(event.opens_at) && meta.expiresAt===String(event.expires_at)
        ?meta.title:"Event "+id.slice(0,10)+"…";
      const status=event.closed || now>=event.expires_at?"Closed":now<event.opens_at?"Upcoming":"Open";
      const roles=new Set<string>();
      const pairs=new Set<string>();
      if(event.organizer===address)roles.add("Organizer");
      if(event.vendor===address){
        roles.add("Vendor");
        for(const v of await db.all("SELECT item FROM activity WHERE account='' AND event=? AND kind='voucher' ORDER BY ledger DESC", id))pairs.add(String(v.item));
      }
      for(const {kind,item} of rows){
        if(kind==="pair")pairs.add(item);
        if(kind!=="admin" && kind!=="membership")continue;
        try{
          let cid=item;
          let approved=false;
          if(kind==="membership"){
            const tx=await chain.read_member({event_id,attendee:address});
            if(tx.simulation && Api.isSimulationError(tx.simulation) && tx.simulation.error.includes("Error(Contract, #3)"))continue;
            const member=tx.result.unwrap();
            cid=hex(member.community);
            approved=member.approved;
          }
          const group=(await chain.read_community({event_id,id:eventId(cid)})).result.unwrap();
          const info=await getName(group.metadata);
          const name=info?.kind==="community"?info.name:"Community "+cid.slice(0,10)+"…";
          if(kind==="admin"){
            if(group.admin!==address)continue;
            roles.add("Community admin");
            lists.communities.push({title:name,detail:title,status:group.approved?"Admin":"Awaiting approval",closed:status==="Closed",href:base+"/communities/"+cid+"/manage"});
          }else if(approved && group.approved){
            roles.add("Attendee");
            lists.joined.push({title,detail:name,status,href:base});
            lists.communities.push({title:name,detail:title,status:"Member",closed:status==="Closed",href:base+"/join"});
          }else roles.add(status==="Closed"?"Request expired":"Membership pending");
        }catch{partial=true;}
      }
      if(roles.size)lists.events.push({title,detail:[...roles].join(" · ")+" · "+new Date(Number(event.opens_at)*1000).toUTCString(),status,href:base});
      for(const pid of pairs){
        try{
          const pairId=eventId(pid);
          const pair=(await chain.read_pair({event_id,id:pairId})).result.unwrap();
          const sent=pair.a===address;
          if(sent || pair.b===address){
            const other=sent?pair.b:pair.a;
            const state=pair.status.tag==="Pending" && now>=pair.expiry?"Expired":pair.status.tag;
            lists[sent?"sent":"incoming"].push({title,detail:(sent?"To ":"From ")+other.slice(0,7)+"…"+other.slice(-5),status:state,href:base+"/pairs/"+pid});
          }
          if(pair.status.tag!=="Accepted")continue;
          const voucher=(await chain.read_voucher({event_id,voucher_id:pairId})).result.unwrap();
          if(![voucher.pair.a,voucher.pair.b,voucher.vendor].includes(address))continue;
          const redeem=address===voucher.vendor && voucher.status.tag==="Unlocked";
          lists.vouchers.push({title,detail:displayXlm(voucher.amount)+" · "+pid.slice(0,10)+"…",status:voucher.status.tag,href:base+"/vouchers/"+pid+(redeem?"/redeem":"")});
        }catch{partial=true;}
      }
    }catch{partial=true;}
  }
  return {address,lists,partial,ledger:latest.sequence};
}

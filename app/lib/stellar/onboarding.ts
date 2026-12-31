import {Api, Server} from "@stellar/stellar-sdk/rpc";
import {metadataHash} from "../metadata.js";
import {TESTNET_RPC} from "./client.js";
import {client,eventId} from "./v2-client.js";
import type {Member} from "./v2/types.js";

export const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
export const invitePath=(id:string,group:string)=>"/events/"+hex(eventId(id))+"/join?community="+hex(eventId(group));

export function invitationState(closed:boolean,approved:boolean,group:string,member?:Member){
  if(closed)return "closed";
  if(!approved)return "pendingGroup";
  if(!member)return "ready";
  if(hex(member.community)!==group)return "conflict";
  return member.approved?"approved":"waiting";
}

async function details(bytes:Uint8Array){
  const hash=hex(bytes);
  try{
    const response=await fetch("/api/metadata/"+hash);
    if(!response.ok)return;
    const data=await response.json();
    if(hex(await metadataHash(data))===hash)return data;
  }catch{ /* Keep the verified IDs visible without public display metadata. */ }
}

function check(simulation:Api.SimulateTransactionResponse|undefined){
  if(simulation && Api.isSimulationRestore(simulation))throw new Error("Archived record. Ask the organizer to restore it before continuing.");
  if(simulation && Api.isSimulationError(simulation) && simulation.error.includes("Error(Contract, #3)"))return false;
  return true;
}

export async function membership(id:string,address:string){
  const tx=await client().read_member({event_id:eventId(id),attendee:address});
  return check(tx.simulation)?tx.result.unwrap():undefined;
}

export async function onboarding(id:string,group?:string,address?:string){
  if(group!==undefined && !/^[a-f0-9]{64}$/.test(group))throw new Error("Invalid invitation. Ask the admin for the complete community link.");
  const event_id=eventId(id);
  const chain=client();
  const [eventTx,communityTx,member,ledger]=await Promise.all([
    chain.read_event({event_id}),
    group?chain.read_community({event_id,id:eventId(group)}):undefined,
    address?membership(id,address):undefined,
    new Server(TESTNET_RPC,{timeout:10000}).getLatestLedger()
  ]);
  if(!check(eventTx.simulation))throw new Error("Event not found. Check the invitation.");
  if(communityTx && !check(communityTx.simulation))throw new Error("Invalid invitation. This community was not found at this event.");
  const event=eventTx.result.unwrap();
  const community=communityTx?.result.unwrap();
  const [meta,info]=await Promise.all([details(event.terms),community && details(community.metadata)]);
  const title=meta?.kind==="event" && meta.opensAt===String(event.opens_at) && meta.expiresAt===String(event.expires_at)?String(meta.title):"Event "+id.slice(0,10)+"…";
  const name=info?.kind==="community"?String(info.name):"Community "+group?.slice(0,10)+"…";
  const closed=event.closed || BigInt(ledger.closeTime)>=event.expires_at;
  return {title,name,event,community,member,closed,remaining:Number(event.expires_at-BigInt(ledger.closeTime))};
}

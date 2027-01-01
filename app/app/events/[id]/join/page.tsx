"use client";

import {use,useCallback,useEffect,useState} from "react";
import {useSearchParams} from "next/navigation";
import {client,eventId} from "../../../../lib/stellar/v2-client";
import {hex,invitationState,invitePath,membership,onboarding} from "../../../../lib/stellar/onboarding";
import {useOnboarding} from "../../../components/use-onboarding";
import {Screen,Action} from "../../../components/screen";
import {useWallet} from "../../../components/wallet-badge";
import {prefix} from "../../../../lib/stellar/tracked";
import TransactionAction from "../../../components/transaction-action";

export default function Join({params}:{params:Promise<{id:string}>}){
  const {id}=use(params);
  const codes=useSearchParams().getAll("community");
  const group=codes.length===0?undefined:codes.length===1?codes[0].toLowerCase():"";
  const {address,network}=useWallet();
  return <Invitation key={JSON.stringify([id,group,address,network])} id={id} group={group}/>;
}

function Invitation({id,group}:{id:string;group?:string}){
  const {address,network,open}=useWallet();
  const base="/events/"+id;
  const {data,error,refresh}=useOnboarding(id,group,network==="Testnet"?address:undefined);
  const [recent,setRecent]=useState<{id:string;name:string;approved:boolean}[]>();
  const [code,setCode]=useState("");
  const [warning,setWarning]=useState("");
  const [requested,setRequested]=useState(false);
  const member=data?.member;
  const own=member && hex(member.community);
  const status=data && group?invitationState(data.closed,!!data.community?.approved,group,member):undefined;
  const matches=base+"/matches"+(own?"?community="+own:"");
  useEffect(()=>{
    if(group!==undefined)return;
    if(own){location.replace(invitePath(id,own));return;}
    const controller=new AbortController();
    void fetch("/api/events/"+id+"/communities",{cache:"no-store",signal:controller.signal})
      .then(r=>{if(!r.ok)throw new Error();return r.json();}).then(r=>setRecent(r.communities))
      .catch(()=>{if(!controller.signal.aborted)setWarning("Recent groups unavailable. Use the community ID.");});
    return ()=>controller.abort();
  },[id,group,own]);
  useEffect(()=>{
    if(status==="approved")location.replace(matches);
  },[status,matches]);
  const pendingKey=[prefix(address),"join-request",id,group].join(":");
  useEffect(()=>{
    if(!address || !group)return;
    if(status==="waiting")sessionStorage.setItem(pendingKey,"pending");
    setRequested(sessionStorage.getItem(pendingKey)==="pending");
  },[pendingKey,group,address,status]);
  async function recheck(account:string){
    const latest=await onboarding(id,group,account);
    if(!group || !latest.community?.approved || latest.closed || latest.member){
      refresh();
      throw new Error("Eligibility changed. Checking your membership again.");
    }
  }
  const prepare=useCallback(async(account:string)=>{
    if(!group || account!==address)throw new Error("Reconnect the selected wallet.");
    const tx=await client(account).request_join({event_id:eventId(id),community_id:eventId(group),attendee:account},{timeoutInSeconds:600});
    if(tx.simulation && "error" in tx.simulation)throw new Error("This wallet cannot join. Check your event role or refresh membership.");
    return tx;
  },[address,group,id]);
  const confirmed=useCallback(async()=>{
    const current=await membership(id,address);
    if(!current || hex(current.community)!==group)throw new Error("Unable to confirm membership. Refresh to check.");
    sessionStorage.setItem(pendingKey,"pending");refresh();
  },[id,address,group,refresh,pendingKey]);
  return <Screen title={data?.community?data.name:"Join your community"} label="Attendee · 01 / 03" back={[base,"Event"]}
    lead={data?.title || "Check your community invitation on Stellar Testnet."} art={3}>
    <section className="panel stack">
      {error?<><p role="alert">{error}</p><button onClick={refresh}>Retry</button><Action quiet href={base+"/join"}>Browse communities</Action></>:!data?<p role="status">Checking the event and membership…</p>:<>
        {data.community && <p className="address">Admin · {data.community.admin}</p>}
        {data.closed?<><h2>Event closed</h2><p>New requests are closed.</p><Action quiet href={matches}>Manage my profile</Action></>:
        network==="Wrong network"?<p role="alert">Switch your wallet to Stellar Testnet to continue.</p>:
        group===undefined?<><h2>Approved communities</h2>
          {recent?<div className="actions">{recent.filter(r=>r.approved).map(r=><Action key={r.id} href={invitePath(id,r.id)}>{r.name}</Action>)}
            {!recent.some(r=>r.approved) && <p>No recent approved groups found.</p>}</div>:!warning && <p role="status">Loading groups…</p>}
          <form className="fields" onSubmit={e=>{e.preventDefault();location.assign(invitePath(id,code));}}>
            <label>Community ID<input id="community-id" value={code} required pattern="[a-f0-9]{64}" onChange={e=>setCode(e.target.value.trim().toLowerCase())}/></label>
            <button className="quiet">Find community</button>
          </form><p role="alert">{warning}</p>
        </>:status==="pendingGroup"?<><p role="status">Waiting for organizer approval. Joining is unavailable.</p><button onClick={refresh}>Refresh status</button></>:
        status==="conflict"?<><p role="alert">This wallet already requested or joined another community at this event.</p><Action href={invitePath(id,own!)}>View my membership</Action></>:
        status==="approved"?<p role="status">Membership verified. Opening your networking options…</p>:
        status==="waiting"?<><h2 role="status">Waiting for community approval</h2><p>We’ll check every 15 seconds. You can return to this link later.</p><button onClick={refresh}>Refresh status</button></>:
        !address?<><h2>Request membership</h2><p>Connect a Testnet wallet to review the fee. You choose whether to meet someone after approval.</p><button onClick={open}>Choose wallet</button></>:
        [data.event.organizer,data.event.vendor,data.community?.admin].includes(address)?<p role="alert">Use a separate attendee wallet for this event.</p>:
        <>
          {requested && <p role="status">Your previous request was removed. The admin may have rejected it. Check with them before requesting again.</p>}
          <p>Only your public wallet is shared. Joining costs a network fee and does not opt you into matching.</p>
          <TransactionAction label="Request to join" storageKey={"join:"+id+":"+group+":"+address}
            summary={"Join "+data.name+" ("+group+") at "+data.title+" ("+id+")."} previewFor={address}
            prepare={prepare} beforeSign={recheck} onConfirmed={confirmed}/>
        </>}
        {address && <p className="address">Wallet · {address}</p>}
        {group && <><p>Membership requests close {new Date(Number(data.event.expires_at)*1000).toUTCString()}.</p>
          <a href={base}>Back to event</a></>}
      </>}
    </section>
  </Screen>;
}

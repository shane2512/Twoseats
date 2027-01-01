"use client";

import {use,useCallback,useEffect,useState} from "react";
import {scValToNative,type xdr} from "@stellar/stellar-sdk";
import {communityMetadata,metadataHash} from "../../../../../lib/metadata";
import {client,eventId} from "../../../../../lib/stellar/v2-client";
import {hex} from "../../../../../lib/stellar/onboarding";
import {json,signIn} from "../../../../../lib/stellar/session";
import {Action,Screen} from "../../../../components/screen";
import ShareEvent from "../../../../components/share-event";
import {useWallet} from "../../../../components/wallet-badge";
import {useOnboarding} from "../../../../components/use-onboarding";
import {walletState} from "../../../../../lib/stellar/wallet";
import {exists} from "../../../../../lib/stellar/tracked";
import TransactionAction from "../../../../components/transaction-action";

export default function RegisterCommunity({params}:{params:Promise<{id:string}>}){
  const {id}=use(params);
  const {address,network,open}=useWallet();
  const [name,setName]=useState("");
  const {data,error,refresh}=useOnboarding(id);
  const key="community:"+id+":"+address;
  const [recovery,setRecovery]=useState("");
  useEffect(()=>{if(address && exists(address,key))setRecovery(key);},[address,key]);
  const base="/events/"+id;
  const valid=!!name.trim() && !/[\u0000-\u001f\u007f]/u.test(name);
  const prepare=useCallback(async(account:string)=>{
    if(!name.trim())throw new Error("Enter your community name.");
    if(account!==address)throw new Error("Wallet changed. Reconnect.");
    const metadata=await metadataHash(communityMetadata({name,description:""}));
    const tx=await client(account).register_community({event_id:eventId(id),admin:account,metadata},{timeoutInSeconds:600});
    if(tx.simulation && "error" in tx.simulation)throw new Error("Registration unavailable. Check your role, existing communities and the event cutoff.");
    return tx;
  },[address,name,id]);
  async function save(account:string){
    const details=communityMetadata({name,description:""});
    if(await signIn()!==account)throw new Error("Wallet changed. Try again.");
    const saved=await json(await fetch("/api/metadata",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(details)}));
    if(saved.hash!==hex(await metadataHash(details)))throw new Error("Community details failed verification.");
  }
  const confirmed=useCallback(async(hash:string,value?:xdr.ScVal)=>{
    if(!value)throw new Error("The confirmed transaction did not return a community ID.");
    const bytes=scValToNative(value) as Uint8Array;
    const group=(await client().read_community({event_id:eventId(id),id:bytes})).result.unwrap();
    const current=await walletState();
    if(current.address!==address || current.network!=="Testnet" || group.admin!==address)throw new Error("Reconnect the registering wallet.");
    location.replace("/events/"+id+"/communities/"+hex(bytes)+"/manage?tx="+hash);
  },[id,address]);
  const reservedRole=address===data?.event.organizer || address===data?.event.vendor;
  return <Screen title="Create community" label="Community admin · 01 / 02" back={[base,"Event"]}
    lead={data?.title || "Ask the organizer to include your group."} art={3}>
    <section className="panel stack">
      {error?<><p role="alert">{error}</p><button onClick={refresh}>Retry</button></>:!data?<p role="status">Checking event…</p>:
      data.closed?<><p role="alert">Registration closed. This event has ended.</p><Action href="/events#communities">Choose another event</Action></>:<>
        <p>Use a different admin wallet for each community at this event. The organizer, vendor and attendees cannot register a community here.</p>
        <ShareEvent label="Copy registration link"/>
        {reservedRole?<><p role="status">You’re connected as the {address===data.event.organizer?"organizer":"vendor"}. Share this page with the admin, or disconnect and reconnect with the admin wallet.</p>
          <button onClick={open}>Wallet options</button></>:<>
        <label>Community name<input id="community-name" required value={name} onChange={e=>setName(e.target.value)} maxLength={80}/></label>
        {!valid && name && <p role="alert">Enter a public name without control characters.</p>}
        <p>The name is public. As admin, you verify each member. Sign a free message to save the name, then approve the registration fee in your wallet.</p>
        {!address?<button onClick={open}>Choose wallet</button>:network!=="Testnet"?<p role="alert">Switch to Stellar Testnet.</p>:<>
          <p className="address">Admin · {address}</p>
          {(valid || recovery===key) && <TransactionAction key={address+":"+name} label="Register community" previewFor={address}
            storageKey={key} summary={"Register "+name.trim()+" for "+data.title+" ("+id+"). The organizer must approve it."}
            beforeSign={save} onConfirmed={confirmed} prepare={prepare}/>}
          <a href="/profile?tab=communities">View my communities</a>
        </>}
        </>}
      </>}
    </section>
  </Screen>;
}

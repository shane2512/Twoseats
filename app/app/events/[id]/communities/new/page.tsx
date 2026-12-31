"use client";

import { use, useCallback, useState } from "react";
import { scValToNative, xdr } from "@stellar/stellar-sdk";
import { communityMetadata, metadataHash } from "../../../../../lib/metadata";
import { client, eventId } from "../../../../../lib/stellar/v2-client";
import { json, signIn } from "../../../../../lib/stellar/session";
import {Screen,Action} from "../../../../components/screen";
import ShareEvent from "../../../../components/share-event";
import TransactionAction from "../../../../components/transaction-action";

export default function RegisterCommunity({params}: {params:Promise<{id:string}>}) {
  const {id} = use(params);
  const [name,setName] = useState("");
  const [description,setDescription] = useState("");
  const [community,setCommunity] = useState("");
  const confirmed = useCallback(async (_hash:string, value?:xdr.ScVal) => {
    if (!value) throw new Error("The confirmed transaction did not return a community ID.");
    const bytes = scValToNative(value) as Uint8Array;
    const communityId = Array.from(bytes, byte=>byte.toString(16).padStart(2,"0")).join("");
    const record = (await client().read_community({event_id:eventId(id),id:bytes})).result.unwrap();
    if (!record.admin) throw new Error("Could not verify community state.");
    setCommunity(communityId);
  },[id]);

  const base="/events/"+id;
  return <Screen title="Register a community" label="Community admin · 01 / 02" back={[base,"Event"]}
    lead="Ask the organizer to include your group. Once approved, you’ll manage membership requests." art={3}>
    <div className="split">
    <section className="panel fields">
    <h2>Public details</h2>
    <p>Leave out personal information. Sign in to save the details before reviewing your registration.</p>
    <label htmlFor="community-name">Community name</label><input id="community-name" value={name} onChange={e=>setName(e.target.value)} maxLength={80}/>
    <label htmlFor="community-description">Public description</label><textarea id="community-description" value={description} onChange={e=>setDescription(e.target.value)} maxLength={500}/>
    <TransactionAction label="Review registration" storageKey={"community:"+id}
      summary={"Register " + name + " for organizer approval. Public description: " + description}
      onConfirmed={confirmed} prepare={async account=>{
        const details = communityMetadata({name,description});
        const signedIn = await signIn();
        if (signedIn !== account) throw new Error("The wallet account changed. Try again.");
        const saved = await json(await fetch("/api/metadata",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(details)}));
        const hash = await metadataHash(details);
        if (saved.hash !== Array.from(hash, byte=>byte.toString(16).padStart(2,"0")).join("")) throw new Error("Community details failed verification.");
        return client(account).register_community({event_id:eventId(id),admin:account,metadata:hash},{timeoutInSeconds:600});
      }}/>
    </section>
    <aside className="panel stack">
      {community ? <>
        <h2>Registration confirmed</h2><p>Send your community ID to the organizer for approval.</p><p className="address">{community}</p>
        <ShareEvent label="Copy review link" path={base+"/communities/review?community="+community}/>
        <Action href={base+"/communities/"+community+"/manage"}>Manage members</Action>
      </> : <>
        <span className="tag">Admin responsibilities</span><h2>Know your group</h2>
        <p>The wallet you sign with becomes the admin. Check each request before approving it.</p>
        <Action quiet href={base}>See approved groups</Action>
      </>}
    </aside>
    </div>
  </Screen>;
}

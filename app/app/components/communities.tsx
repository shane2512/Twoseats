"use client";

import {invitePath} from "../../lib/stellar/onboarding";
import { useEffect, useState } from "react";

type Community={id:string;name:string;approved:boolean};
export default function Communities({eventId,compact=false,closed=false}: {eventId:string;compact?:boolean;closed?:boolean}) {
  const [communities,setCommunities]=useState<Community[]>();
  const [error,setError]=useState("");
  useEffect(()=>{
    void fetch("/api/events/"+eventId+"/communities",{cache:"no-store"})
      .then(async response=>{if(!response.ok) throw new Error(); return response.json();})
      .then(data=>setCommunities(data.communities.filter((item:Community)=>item.approved)))
      .catch(()=>setError("Recent communities are unavailable. You can still join using a community ID."));
  },[eventId]);
  return <section className={compact?"stack":"panel stack"}>{!compact && <h2>Approved communities</h2>}
    {error?<p>{error}</p>:communities ? communities.length ? <ul className="list">{communities.map(item=><li key={item.id}>
      <div className="row"><strong>{item.name}</strong>{!closed && <a className="button quiet" href={invitePath(eventId,item.id)}>Join {item.name}</a>}{!compact && <a href={"/events/"+eventId+"/communities/"+item.id+"/manage"}>Manage members</a>}</div>{!compact && <p className="address">{item.id}</p>}
    </li>)}</ul> : <p>No recent approved communities found.</p> : <p>Loading communities...</p>}
    <p>Have a community ID? <a href={"/events/"+eventId+"/join"}>Open the join screen</a>.</p>
  </section>;
}

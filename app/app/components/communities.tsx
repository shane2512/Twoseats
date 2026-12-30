"use client";

import { useEffect, useState } from "react";

type Community={id:string;name:string;approved:boolean};
export default function Communities({eventId}: {eventId:string}) {
  const [communities,setCommunities]=useState<Community[]>();
  const [error,setError]=useState("");
  useEffect(()=>{
    void fetch("/api/events/"+eventId+"/communities",{cache:"no-store"})
      .then(async response=>{if(!response.ok) throw new Error(); return response.json();})
      .then(data=>setCommunities(data.communities.filter((item:Community)=>item.approved)))
      .catch(()=>setError("Recent communities are unavailable. You can still join using a community ID."));
  },[eventId]);
  return <section><h2>Approved communities</h2>
    {error?<p>{error}</p>:communities ? communities.length ? <ul>{communities.map(item=><li key={item.id}>
      {item.name} <a href={"/events/"+eventId+"/communities/"+item.id+"/manage"}>Community management</a>
    </li>)}</ul> : <p>No recent approved communities found.</p> : <p>Loading communities...</p>}
    <p>Older communities can be opened by ID on the join screen.</p>
  </section>;
}

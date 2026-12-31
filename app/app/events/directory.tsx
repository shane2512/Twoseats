"use client";
import {useState} from "react";
import Communities from "../components/communities";
import {Action} from "../components/screen";
export type Listing={id:string;title:string;price:string;status:string;start:string;close:string;seats:string};

export default function Directory({listings,unavailable}:{listings:Listing[];unavailable:boolean}){
  const [filter,setFilter]=useState("All");
  const [limit,setLimit]=useState(3);
  const [group,setGroup]=useState("");
  const results=listings.filter(item=>filter==="All"||item.status===filter);
  return <section className="panel stack">
    <div className="row"><h2>Recent events</h2><a href="/events">Refresh</a></div>
    <div className="tabs" role="group" aria-label="Event status">
      {["All","Open","Upcoming","Closed"].map(option=><button key={option} aria-pressed={filter===option} onClick={()=>{setFilter(option);setLimit(3);setGroup("");}}>{option}</button>)}
    </div>
    {unavailable?<p role="alert">Recent events are unavailable. Try refreshing or open an event by ID.</p>:
      results.length?<ul className="list">{results.slice(0,limit).map(card=><li className="stack" key={card.id}>
        <div className="row"><span className="tag">{card.status}</span><span>{card.status==="Closed"?"Redemption ended":card.seats+" vouchers available"}</span></div>
        <h3>{card.title}</h3>
        <p>Starts {card.start}<br/>Ends {card.close}</p>
        <div className="row"><span>{card.price} per voucher</span>
        <Action quiet={card.status==="Closed"} href={"/events/"+card.id}>View event</Action></div>
        {card.status!=="Closed" && <button className="quiet" aria-expanded={group===card.id} onClick={()=>setGroup(group===card.id?"":card.id)}>
          {group===card.id?"Hide communities":"Approved communities"}
        </button>}
        {group===card.id && <Communities key={card.id} eventId={card.id} closed={card.status==="Closed"} compact/>}
      </li>)}</ul>:<p role="status">No {filter==="All"?"recent":filter.toLowerCase()} events found.</p>}
    {results.length>limit && <button className="quiet" onClick={()=>setLimit(limit+5)}>Show more events</button>}
    <p>Listings cover recent Testnet activity. For an older event, use its ID.</p>
  </section>;
}

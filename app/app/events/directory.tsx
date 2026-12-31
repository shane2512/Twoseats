"use client";
import {useState} from "react";
import {Action} from "../components/screen";
export type Listing={id:string;title:string;price:string;status:string;start:string;close:string;seats:string};

export default function Directory({listings,unavailable}:{listings:Listing[];unavailable:boolean}){
  const [filter,setFilter]=useState("All");
  const results=listings.filter(item=>filter==="All"||item.status===filter);
  return <section className="panel stack">
    <div className="row"><h2>Recent events</h2><a href="/events">Refresh</a></div>
    <div className="tabs" role="group" aria-label="Event status">
      {["All","Open","Upcoming","Closed"].map(option=><button key={option} aria-pressed={filter===option} onClick={()=>setFilter(option)}>{option}</button>)}
    </div>
    {unavailable?<p role="alert">Recent events are unavailable. Try refreshing or open an event by ID.</p>:
      results.length?<ul className="list">{results.map(card=><li className="stack" key={card.id}>
        <div className="row"><span className="tag">{card.status}</span><span>{card.status==="Closed"?"Redemption ended":card.seats+" vouchers available"}</span></div>
        <h3>{card.title}</h3>
        <p>{card.start}<br/>Ends {card.close}</p>
        <div className="row"><span>{card.price} per voucher</span>
        <Action quiet href={"/events/"+card.id}>View event</Action></div>
      </li>)}</ul>:<p role="status">No {filter==="All"?"recent":filter.toLowerCase()} events found.</p>}
    <p>Only recent Testnet listings appear here. Open an event to see its approved communities.</p>
  </section>;
}

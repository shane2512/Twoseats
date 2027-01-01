"use client";
import {useState} from "react";
import {useWallet} from "../../components/wallet-badge";
import {Action} from "../../components/screen";
import ShareEvent from "../../components/share-event";

export default function EventActions({base,organizer,vendor,closed}:{base:string;organizer:string;vendor:string;closed:boolean}){
  const {address}=useWallet();
  const [voucher,setVoucher]=useState("");
  const owner=address===organizer;
  const seller=address===vendor;
  return <aside className="stack event-actions">
    <section className="panel stack">
      <span className="tag">{owner?"Organizer wallet":seller?"Vendor wallet":"Event actions"}</span>
      <h2>{owner?"Manage sponsorship":seller?"Check a voucher":closed?"This event has ended":"Take a seat"}</h2>
      <div className="actions">
        {owner && <Action href={base+"/manage"}>Manage event</Action>}
        {!owner && !seller && !closed && <Action href={base+"/join"}>Join this event</Action>}
        {!closed && <Action href={base+"/communities/new"}>Create community</Action>}
        {!owner && !seller && !closed && <Action quiet href={base+"/matches"}>Find a seat</Action>}
        {(owner || !address) && !closed && <Action quiet href={base+"/fund"}>Fund event</Action>}
        {owner && closed && <Action href={base+"/reclaim"}>Check refund</Action>}
      </div>
      {!closed && (owner || seller) && <p>Share the community registration link with each admin. They need separate wallets from the organizer and vendor.</p>}
      {closed && <><p>Community registration has ended. A new event starts with no communities.</p><Action href="/events/new">Create event</Action><Action quiet href="/events">Find another event</Action></>}
      <ShareEvent/>
      {!owner && <a href={base+"/join"}>My membership & profile</a>}
      {!owner && <a href={base+"/manage"}>Organizer dashboard</a>}
      {owner && <a href={base+"/communities/review"}>Review communities</a>}
    </section>
    <section className="panel stack">
      <h2>Open a voucher</h2>
      <p>Follow the shared link or enter its ID. Only the event vendor can redeem it.</p>
      <form className="fields" onSubmit={e=>{
        e.preventDefault();
        const code=voucher.trim().toLowerCase();
        if(/^[a-f0-9]{64}$/.test(code)) location.assign(base+"/vouchers/"+code+(seller?"/redeem":""));
      }}>
        <label>Voucher ID<input value={voucher} required pattern="[A-Fa-f0-9]{64}" title="Enter the full 64-character voucher ID" onChange={e=>setVoucher(e.target.value.trim())}/></label>
        <button className="quiet">Check voucher</button>
      </form>
    </section>
  </aside>;
}

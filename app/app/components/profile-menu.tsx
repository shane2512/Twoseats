"use client";

import Link from "next/link";
import {useWallet} from "./wallet-badge";
import type {Activity} from "../../lib/server/activity";

export const sections={
  events:"My Events",incoming:"Incoming invitations",sent:"Sent invitations",
  vouchers:"My Vouchers",communities:"My Communities",joined:"Joined events"
} satisfies Record<keyof Activity,string>;

export function ProfileLinks({selected}:{selected?:keyof Activity}){
  return Object.entries(sections).map(([tab,label])=>
    <Link key={tab} href={"/profile?tab="+tab} prefetch={false} aria-current={selected===tab?"page":undefined}>{label}</Link>);
}

export default function ProfileMenu(){
  const {address,open}=useWallet();
  return <>
    <button type="button" className="profile-trigger round" title="Profile" aria-label="Profile" popoverTarget="profile-menu">
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="7.5" r="4" fill="none"/><path d="M4 21a8 7 0 0 1 16 0" fill="none" strokeLinecap="round"/>
      </svg>
    </button>
    <div id="profile-menu" popover="auto" role="group" aria-label="Profile shortcuts" data-lenis-prevent=""
      onClick={e=>{if((e.target as Element).closest("a,button"))e.currentTarget.hidePopover();}}>
      <div className="row"><strong>Profile</strong><small>{address?address.slice(0,5)+"…"+address.slice(-4):"Disconnected"}</small></div>
      <ProfileLinks/>
      <button type="button" onClick={open} aria-haspopup="dialog">Wallet options</button>
      <a href="/help">Help & privacy</a>
    </div>
  </>;
}

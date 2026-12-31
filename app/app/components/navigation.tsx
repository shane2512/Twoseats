"use client";

import {usePathname} from "next/navigation";
import {Mark} from "../landing/art";
import ProfileMenu from "./profile-menu";
import {WalletButton} from "./wallet-badge";

export default function Navigation(){
  const path=usePathname();
  if(path==="/") return null;
  return <header>
    <a className="brand" href="/"><Mark/>TwoSeats</a>
    <nav aria-label="Main navigation">
      {Object.entries({"/events":"Find an event","/events/new":"Create event","/help":"Help"}).map(([href,label])=>
        <a key={href} href={href} aria-current={path===href?"page":undefined}>{label}</a>)}
    </nav>
    <a className="network" href="/help#testnet">Stellar Testnet</a>
    <div className="account"><WalletButton/><ProfileMenu/></div>
  </header>;
}

"use client";

import {useRef, useState} from "react";
import WalletBadge from "../components/wallet-badge";
import {Mark} from "./art";

export default function Controls(){
  const dialog=useRef<HTMLDialogElement>(null);
  const [wallet,setWallet]=useState(false);
  function open(showWallet:boolean){
    setWallet(showWallet);
    dialog.current?.showModal();
  }
  return <>
    <a href="#top" className="home-mark" aria-label="TwoSeats, back to top"><Mark/></a>
    <nav aria-label="Main navigation" className="home-nav">
      <a href="/help" title="Help" aria-label="Help"><svg viewBox="0 0 24 24"><path d="M7 3H17Q22 3 22 8V14Q22 19 17 19H15L12 23 9 19H7Q2 19 2 14V8Q2 3 7 3"/><path stroke="#e3350b" strokeWidth="2.5" d="M7 11h2m2 0h2m2 0h2"/></svg></a>
      <button type="button" data-motion-toggle="" title="Pause motion" aria-label="Pause motion">
        <svg viewBox="0 0 24 24"><path d="M6 4H10V20H6ZM14 4H18V20H14Z"/></svg>
        <svg viewBox="0 0 24 24"><path d="M6 3L21 12 6 21Z"/></svg>
      </button>
      <button type="button" title="Wallet" aria-label="Wallet" onClick={()=>open(true)}><svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="5"/><ellipse cx="12" cy="18" rx="8" ry="5"/></svg></button>
      <button type="button" title="Menu" aria-label="Menu" onClick={()=>open(false)}><svg viewBox="0 0 24 24">{[6,18].map(x=>[6,18].map(y=><circle key={x+'-'+y} cx={x} cy={y} r="2.6"/>))}</svg></button>
    </nav>
    <dialog ref={dialog} aria-labelledby="panel-title" data-lenis-prevent="" onClick={e=>{if(e.target===e.currentTarget) dialog.current?.close();}}>
      <div><button className="dismiss" aria-label="Close" onClick={()=>dialog.current?.close()}>×</button>
        <h2 id="panel-title">{wallet?"Stellar Testnet":"TwoSeats"}</h2>
        {wallet ? <WalletBadge/> : <nav aria-label="Explore TwoSeats">
          <a href="/events">Find an event</a><a href="/events#event-id">Join by code</a>
          <a href="/events/new">Create an event</a><a href="/help">Help</a>
        </nav>}
      </div>
    </dialog>
    <a className="network-tab" href="/help" aria-label="Stellar Testnet help"><b>✳</b><span>Testnet</span></a>
  </>;
}

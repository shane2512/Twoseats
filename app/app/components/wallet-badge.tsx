"use client";

import { Fragment, createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {PendingRecords} from "./pending-records";
import QRCode from "qrcode";
import { connectDesktop, connectMobile, disconnectWallet, inVarialBrowser, type SigningPrompt, varialAppLink, varialPairingLink, walletState, walletView } from "../../lib/stellar/wallet";

const Wallet = createContext({address:"",network:"",open:()=>{}});
export const useWallet = ()=>useContext(Wallet);

export function WalletButton(){
  const {address,network,open}=useWallet();
  return <button type="button" className="connect" aria-haspopup="dialog" onClick={open}>
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M20 7H5a2 2 0 0 1 0-4h13v4M3 5v13a3 3 0 0 0 3 3h14V7M21 11h-5a3 3 0 0 0 0 6h5z"/>
    </svg>
    {network==="Wrong network"?"Wrong network":address?address.slice(0,5)+"…"+address.slice(-4):"Connect wallet"}
  </button>;
}

function SigningDialog(){
  const modal=useRef<HTMLDialogElement>(null);
  const [prompt,setPrompt]=useState<SigningPrompt|null>(null);
  useEffect(()=>{
    function update(event:Event){
      setPrompt((event as CustomEvent<SigningPrompt|null>).detail);
    }
    window.addEventListener("twoseats-signing",update);
    return ()=>window.removeEventListener("twoseats-signing",update);
  },[]);
  useEffect(()=>{
    if(!prompt)modal.current?.close();
    else if(!modal.current?.open)modal.current?.showModal();
  },[prompt]);
  return <dialog className="wallet" ref={modal} aria-labelledby="signing-title" data-lenis-prevent=""
    onCancel={event=>{event.preventDefault();prompt?.cancel();}}>
    {prompt && <div>
      <span className="kicker">Stellar Testnet</span>
      <h2 id="signing-title">{prompt.kind==="message"?"Sign in with your wallet":"Review in your wallet"}</h2>
      <p role="status">{prompt.sent?"Waiting for wallet approval…":"Sending the request to your wallet…"}</p>
      <p>{prompt.kind==="message"?"Review the TwoSeats sign-in message. It costs no fee and moves no funds.":"Check the account, action and maximum fee before signing."} Return to this tab when you finish.</p>
      <a className="button" href={varialAppLink} referrerPolicy="no-referrer">Open Varial</a>
      <p>If nothing opens, switch to your connected wallet. If no request appears, stop waiting and reconnect.</p>
      <button type="button" onClick={prompt.cancel}>Stop waiting</button>
    </div>}
  </dialog>;
}

export default function WalletProvider({children}:{children:ReactNode}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const pairing=useRef<AbortController | null>(null);
  function cancelPairing(){pairing.current?.abort(new Error("Mobile wallet connection cancelled."));}
  const [inApp,setInApp]=useState(false);
  function open(){setInApp(inVarialBrowser());dialog.current?.showModal();}
  const [{address,network,revision:view},setSelection]=useState({address:"",network:"",revision:0});
  const [message,setMessage]=useState("");
  const [uri,setUri]=useState("");
  const [qr,setQr]=useState("");
  const varialLink=varialPairingLink(uri);
  const [busy,setBusy]=useState(false);
  const revision=useRef(0);
  async function refresh() {
    const ticket=++revision.current;
    const state=await walletState().catch(()=>({address:"",network:""}));
    if(ticket!==revision.current)return;
    setSelection(previous=>walletView(previous,state));
  }
  useEffect(()=>{
    const update=()=>void refresh();
    update();
    window.addEventListener("twoseats-connect",open);
    window.addEventListener("focus",update);
    window.addEventListener("twoseats-wallet-changed",update);
    const timer=setInterval(()=>{
      if(!document.hidden && sessionStorage.getItem("twoseats-wallet-mode")==="desktop")update();
    },5000);
    return ()=>{
      revision.current++;clearInterval(timer);
      window.removeEventListener("twoseats-connect",open);
      window.removeEventListener("focus",update);
      window.removeEventListener("twoseats-wallet-changed",update);
    };
  },[]);
  useEffect(()=>{
    if(!uri || inApp){setQr("");return;}
    let current=true;
    void QRCode.toDataURL(uri,{width:240,margin:2}).then(data=>{if(current)setQr(data);})
      .catch(()=>{if(current)setMessage("QR unavailable. Copy the connection link instead.");});
    return ()=>{current=false;};
  },[uri,inApp]);
  async function connect(mobile:boolean) {
    setBusy(true);
    setMessage(mobile?"Opening WalletConnect…":"Check your Varial extension…");
    try {
      if(mobile) {
        pairing.current=new AbortController();
        await connectMobile(link=>{
          setUri(link);
          if(link)setMessage("Waiting for wallet approval…");
        },pairing.current.signal);
        pairing.current=null;
      } else await connectDesktop();
      await refresh(); setMessage(""); dialog.current?.close();
    } catch(error){setMessage(error instanceof Error?error.message:"Could not connect wallet.");}
    finally {pairing.current=null;setBusy(false);setUri("");}
  }
  async function disconnect() {
    setBusy(true);
    try {
      const response=await fetch("/api/session",{method:"DELETE"}).catch(()=>undefined);
      await disconnectWallet();
      revision.current++;
      setSelection(previous=>walletView(previous,{address:"",network:""}));
      setMessage(response?.ok ? "Wallet disconnected." : "Wallet disconnected, but the server session could not be cleared.");
    } catch(error){setMessage(error instanceof Error?error.message:"Could not disconnect wallet.");}
    finally {setBusy(false);}
  }
  return <Wallet.Provider value={{address,network,open}}>
    <Fragment key={view}>{children}</Fragment>
    <SigningDialog/>
    <dialog className="wallet" aria-labelledby="wallet-title" ref={dialog} data-lenis-prevent=""
      onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close();}}
      onClose={cancelPairing}>
    <div>
    <button className="round" type="button" aria-label="Close wallet options" onClick={()=>dialog.current?.close()}>×</button>
    <span className="kicker">Stellar Testnet</span>
    <h2 id="wallet-title">{address?"Your wallet":"Connect wallet"}</h2>
    {!address && !uri && <p>{inApp?"Use Mobile wallet to connect inside Varial. Select Testnet first.":"Choose how to connect. You’ll review each transaction separately."}</p>}
    {address ? <><p>{network==="Wrong network"?"Switch to Testnet in your wallet before continuing.":"Connected on Testnet"}</p><p className="address">{address}</p> <button disabled={busy} onClick={()=>void disconnect()}>Disconnect</button></> :
      !uri && <>
        {!inApp && <button disabled={busy} onClick={()=>void connect(false)}><strong>Browser wallet</strong><small>Varial extension</small></button>}
        <button disabled={busy} onClick={()=>void connect(true)}><strong>Mobile wallet</strong><small>{inApp?"Varial · WalletConnect":"Open Varial, scan QR or copy link"}</small></button>
      </>}
    {uri && <section aria-label="Connect mobile wallet">
      <p>Check the TwoSeats site address and your Testnet account in Varial. Approve the connection, then return here.</p>
      {varialLink && <a className="button" href={varialLink} referrerPolicy="no-referrer">Open Varial</a>}
      <p>If Varial doesn’t open, copy the link and paste it into Varial’s QR scanner. Keep this link private.</p>
      {!inApp && <p>On a computer? Scan this code with Varial on your phone.</p>}
      {qr && <img src={qr} width="240" height="240" alt="WalletConnect pairing code" />}
      <button onClick={cancelPairing}>Cancel connection</button>{" "}<button onClick={()=>void navigator.clipboard.writeText(uri).then(()=>setMessage("Connection link copied.")).catch(()=>setMessage("Could not copy the connection link."))}>Copy connection link</button>
    </section>}
    {address && network==="Testnet" && <PendingRecords key={address} account={address}/>}
    {message && <span role="status">{message}</span>}
    </div></dialog>
  </Wallet.Provider>;
}

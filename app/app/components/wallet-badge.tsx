"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { cancelMobileConnection, connectDesktop, connectMobile, disconnectWallet, walletState } from "../../lib/stellar/wallet";

export default function WalletBadge() {
  const [address,setAddress]=useState("");
  const [network,setNetwork]=useState("");
  const [message,setMessage]=useState("");
  const [uri,setUri]=useState("");
  const [qr,setQr]=useState("");
  const [busy,setBusy]=useState(false);
  async function refresh() {
    const state=await walletState();
    setAddress(state.address); setNetwork(state.network);
  }
  useEffect(()=>{
    void refresh().catch(()=>{});
    const update=()=>void refresh().catch(()=>{setAddress("");setNetwork("");});
    window.addEventListener("focus",update);
    window.addEventListener("twoseats-wallet-changed",update);
    return ()=>{window.removeEventListener("focus",update);window.removeEventListener("twoseats-wallet-changed",update);};
  },[]);
  useEffect(()=>{
    if(!uri){setQr("");return;}
    void QRCode.toDataURL(uri,{width:240,margin:2}).then(setQr).catch(()=>setMessage("QR unavailable. Copy the connection link instead."));
  },[uri]);
  async function connect(mobile:boolean) {
    setBusy(true);
    try {
      if(mobile) await connectMobile(setUri); else await connectDesktop();
      await refresh(); setMessage("");
    } catch(error){setMessage(error instanceof Error?error.message:"Could not connect wallet.");}
    finally {setBusy(false);setUri("");}
  }
  async function disconnect() {
    setBusy(true);
    try {
      const response=await fetch("/api/session",{method:"DELETE"}).catch(()=>undefined);
      await disconnectWallet();
      setAddress(""); setNetwork("");
      setMessage(response?.ok ? "Wallet disconnected." : "Wallet disconnected, but the server session could not be cleared.");
    } catch(error){setMessage(error instanceof Error?error.message:"Could not disconnect wallet.");}
    finally {setBusy(false);}
  }
  return <div className="wallet">
    {address ? <><span>{network}: {address.slice(0,6)}...{address.slice(-4)}</span> <button disabled={busy} onClick={()=>void disconnect()}>Disconnect</button></> :
      <><button disabled={busy} onClick={()=>void connect(false)}>Connect browser wallet</button>{" "}<button disabled={busy} onClick={()=>void connect(true)}>Connect mobile wallet</button></>}
    {uri && <section aria-label="Connect mobile wallet">
      <p>Scan this code in Varial, or copy the connection link into the wallet app. Approve only the Testnet connection.</p>
      {qr && <img src={qr} width="240" height="240" alt="WalletConnect pairing code" />}
      <button onClick={()=>void cancelMobileConnection().catch(()=>setMessage("Could not cancel the connection."))}>Cancel connection</button>{" "}<button onClick={()=>void navigator.clipboard.writeText(uri).then(()=>setMessage("Connection link copied.")).catch(()=>setMessage("Could not copy the connection link."))}>Copy connection link</button>
    </section>}
    {message && <span role="status">{message}</span>}
  </div>;
}

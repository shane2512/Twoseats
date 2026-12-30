"use client";

import { useEffect, useState } from "react";
import { disconnect, getAddress, getNetworkDetails, requestAccess } from "@stellar/varial-sdk";
import { TESTNET_PASSPHRASE } from "../../lib/stellar/client";

export default function WalletBadge() {
  const [address,setAddress]=useState("");
  const [network,setNetwork]=useState("");
  const [message,setMessage]=useState("");
  async function refresh() {
    const [account, selected]=await Promise.all([getAddress(),getNetworkDetails()]);
    setAddress(account.error?"":account.address);
    setNetwork(!selected.error && selected.networkPassphrase===TESTNET_PASSPHRASE?"Testnet":"Wrong network");
  }
  useEffect(()=>{
    void refresh().catch(()=>{});
    const update=()=>void refresh().catch(()=>{});
    window.addEventListener("focus",update);
    return ()=>window.removeEventListener("focus",update);
  },[]);
  async function connect() {
    try {
      const selected=await getNetworkDetails();
      if(selected.error || selected.networkPassphrase!==TESTNET_PASSPHRASE) throw new Error("Select Testnet in Varial.");
      const access=await requestAccess();
      if(access.error || !access.address) throw new Error(access.error?.message || "Wallet connection declined.");
      await refresh(); setMessage("");
    } catch(error){setMessage(error instanceof Error?error.message:"Could not connect wallet.");}
  }
  async function disconnectWallet() {
    try {
      const response=await fetch("/api/session",{method:"DELETE"}).catch(()=>undefined);
      const result=await disconnect();
      if(result.error) throw new Error(result.error.message);
      setAddress(""); setNetwork("");
      setMessage(response?.ok ? "Wallet disconnected." : "Wallet disconnected, but the server session could not be cleared.");    } catch(error){setMessage(error instanceof Error?error.message:"Could not disconnect wallet.");}
  }
  return <div className="wallet">
    {address ? <><span>{network}: {address.slice(0,6)}...{address.slice(-4)}</span> <button onClick={()=>void disconnectWallet()}>Disconnect</button></> :
      <button onClick={()=>void connect()}>Connect wallet</button>}
    {message && <span role="status">{message}</span>}
  </div>;
}

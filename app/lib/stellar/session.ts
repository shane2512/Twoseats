import { walletAccess, walletSignMessage, walletState } from "./wallet.js";
import { checkedChallenge } from "./challenge.js";

export async function json(response: Response) {
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "The request failed.");
  return body;
}

export async function sessionJson(path:string,init:RequestInit){
  const signal=AbortSignal.timeout(30000);
  try {
    const response=await fetch(path,{...init,signal});
    if(response.status===429){
      const seconds=Number(response.headers.get("Retry-After"))||60;
      throw new Error("Sign-in is busy. Wait "+seconds+" seconds, then try again in this tab. No transaction was sent.");
    }
    return await json(response);
  } catch(error) {
    if(signal.aborted)throw new Error("TwoSeats took too long to respond. Check your connection and retry.");
    throw error;
  }
}

type Progress=(message:string)=>void;
export async function signIn(progress?:Progress) {
  const address = await walletAccess();
  progress?.("Preparing your sign-in message…");
  const response = await sessionJson("/api/session/challenge", {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({address})
  });
  const challenge = checkedChallenge(response, window.location.origin, address);
  progress?.("Review the free sign-in message in your wallet.");
  const signature = await walletSignMessage(challenge.message,address);
  progress?.("Verifying your signature…");
  const selected = await walletState();
  if (selected.address !== address || selected.network !== "Testnet") throw new Error("The wallet account or network changed. Try again.");
  await sessionJson("/api/session/verify", {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({address,nonce:challenge.nonce,signature})
  });
  const current=await walletState();
  if(current.address!==address || current.network!=="Testnet")throw new Error("Wallet changed during sign-in. Reconnect.");
  return address;
}

export async function hasSession(address:string){
  return (await sessionJson("/api/session",{headers:{"X-Wallet":address},cache:"no-store"})).active===true;
}

export async function authenticated(address:string,progress?:Progress){
  if(await walletAccess()!==address || (!await hasSession(address) && await signIn(progress)!==address))
    throw new Error("The wallet account changed. Reconnect.");
  if(await walletAccess()!==address)throw new Error("Wallet changed. Reconnect.");
  return {"X-Wallet":address};
}

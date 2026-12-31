import { walletAccess, walletSignMessage, walletState } from "./wallet.js";
import { checkedChallenge } from "./challenge.js";

export async function json(response: Response) {
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "The request failed.");
  return body;
}

export async function signIn() {
  const address = await walletAccess();
  const response = await json(await fetch("/api/session/challenge", {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({address})
  }));
  const challenge = checkedChallenge(response, window.location.origin, address);
  const signature = await walletSignMessage(challenge.message,address);
  const selected = await walletState();
  if (selected.address !== address || selected.network !== "Testnet") throw new Error("The wallet account or network changed. Try again.");
  await json(await fetch("/api/session/verify", {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({address,nonce:challenge.nonce,signature})
  }));
  return address;
}

export async function hasSession(address:string){
  return (await json(await fetch("/api/session",{headers:{"X-Wallet":address},cache:"no-store"}))).active===true;
}

export async function authenticated(address:string){
  if(await walletAccess()!==address || (!await hasSession(address) && await signIn()!==address))
    throw new Error("The wallet account changed. Reconnect.");
  return {"X-Wallet":address};
}

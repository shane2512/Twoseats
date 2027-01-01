"use client";

import { StrKey } from "@stellar/stellar-sdk";

type UniversalProvider = InstanceType<typeof import("@walletconnect/universal-provider").UniversalProvider>;

const passphrase = "Test SDF Network ; September 2015";
const chain = "stellar:testnet";
const modeKey = "twoseats-wallet-mode";
export const varialAppLink="freighterwallet://wc-redirect";
let providerPromise: Promise<UniversalProvider> | undefined;

// Varial still injects its former provider name. This hint only selects the UI.
export function inVarialBrowser(): boolean {
  const marker=(window as Window & {stellar?:{provider?:string;platform?:string}}).stellar;
  return marker?.platform==="mobile" && marker.provider==="freighter";
}

export function varialPairingLink(uri:string):string {
  // WalletConnect's Varial native redirect, with the WC v2 URI encoded once.
  if(!/^wc:[a-f0-9]{64}@2\?[^\s#]+$/.test(uri))return "";
  return varialAppLink+"/wc?uri="+encodeURIComponent(uri);
}

async function mobileProvider() {
  const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;
  if (!projectId) throw new Error("Mobile wallet connection is not configured.");
  if (window.location.protocol !== "https:") throw new Error("Mobile wallet connection requires the published HTTPS site.");
  if (!providerPromise) {
    providerPromise = import("@walletconnect/universal-provider").then(async ({UniversalProvider})=>{
      const provider = await UniversalProvider.init({
        projectId,
        logger:"silent",
        metadata:{name:"TwoSeats",description:"Voluntary event introductions on Stellar Testnet",url:window.location.origin,icons:[]},
      });
      const clearSession=()=>{
        if(sessionStorage.getItem(modeKey)==="mobile") sessionStorage.removeItem(modeKey);
        window.dispatchEvent(new Event("twoseats-wallet-changed"));
      };
      provider.on("session_delete",clearSession);
      provider.on("session_expire",clearSession);
      provider.on("accountsChanged",()=>window.dispatchEvent(new Event("twoseats-wallet-changed")));
      provider.on("session_update",()=>window.dispatchEvent(new Event("twoseats-wallet-changed")));
      return provider;
    }).catch(error=>{providerPromise=undefined; throw error;});
  }
  return providerPromise;
}

function mobileAccount(provider:UniversalProvider): string {
  if (!provider.session || provider.session.expiry <= Math.floor(Date.now()/1000)) throw new Error("The mobile wallet session expired. Reconnect.");
  const namespace = provider.session.namespaces.stellar;
  if (!namespace || !namespace.methods.includes("stellar_signXDR") || !namespace.methods.includes("stellar_signMessage")) {
    throw new Error("The wallet session does not support Testnet transaction and message signing.");
  }
  const accounts=namespace.accounts.filter(account=>account.startsWith(chain+":")).map(account=>account.slice((chain+":").length));
  if (accounts.length!==1 || !StrKey.isValidEd25519PublicKey(accounts[0])) throw new Error("Connect one Stellar Testnet account in your mobile wallet.");
  return accounts[0];
}

export async function connectMobile(onUri:(uri:string)=>void, signal:AbortSignal): Promise<string> {
  const provider=await mobileProvider();
  signal.throwIfAborted();
  if (provider.session) {
    try {
      const address=mobileAccount(provider);
      sessionStorage.setItem(modeKey,"mobile");
      window.dispatchEvent(new Event("twoseats-wallet-changed"));
      return address;
    } catch {
      await provider.disconnect();
    }
  }
  signal.throwIfAborted();
  let topic="";
  const display=(uri:string)=>{
    topic=/^wc:([a-f0-9]{64})@2\?/.exec(uri)?.[1] || "";
    if(!signal.aborted)onUri(uri);
    else if(topic)provider.client.core.expirer.set(topic,0);
  };
  // UniversalProvider 2.26 abortPairingAttempt is a no-op. Expire just this QR.
  let rejectPairing:(reason:unknown)=>void;
  const cancelled=new Promise<never>((_,reject)=>{rejectPairing=reject;});
  const abort=()=>{
    rejectPairing(signal.reason);
    if(topic)provider.client.core.expirer.set(topic,0);
  };
  signal.addEventListener("abort",abort,{once:true});
  provider.on("display_uri",display);
  try {
    const pending=provider.connect({namespaces:{stellar:{chains:[chain],methods:["stellar_signXDR","stellar_signMessage"],events:["accountsChanged"]}}});
    const session=await Promise.race([cancelled,pending.then(async approved=>{
      if(signal.aborted && approved) {
        await provider.client.disconnect({topic:approved.topic,reason:{code:6000,message:"Pairing cancelled"}});
      }
      return approved;
    })]);
    signal.throwIfAborted();
    if (!session) throw new Error("Mobile wallet connection was cancelled.");
    const address=mobileAccount(provider);
    sessionStorage.setItem(modeKey,"mobile");
    window.dispatchEvent(new Event("twoseats-wallet-changed"));
    return address;
  } finally {
    signal.removeEventListener("abort",abort);
    provider.off("display_uri",display);
    onUri("");
  }
}

export async function connectDesktop(): Promise<string> {
  const {getNetworkDetails,isConnected,requestAccess}=await import("@stellar/varial-sdk");
  if(!(await isConnected()).isConnected) throw new Error("Open this page in a browser with the Varial extension enabled.");
  const network=await getNetworkDetails();
  if(network.error || network.networkPassphrase!==passphrase) throw new Error("Select Stellar Testnet in Varial.");
  const access=await requestAccess();
  if(access.error || !StrKey.isValidEd25519PublicKey(access.address)) throw new Error(access.error?.message || "Wallet connection declined.");
  sessionStorage.setItem(modeKey,"desktop");
  window.dispatchEvent(new Event("twoseats-wallet-changed"));
  return access.address;
}

type Selection={address:string;network:string};
// Keep an unsigned form across first connection. Drop account-bound state on any later switch.
export function walletView(previous:Selection & {revision:number},next:Selection){
  if(previous.address===next.address && previous.network===next.network)return previous;
  return {...next,revision:previous.revision+(previous.address?1:0)};
}

export async function walletState(): Promise<{address:string;network:string}> {
  const mode=sessionStorage.getItem(modeKey);
  if(!mode)return {address:"",network:""};
  if(mode==="mobile") {
    return {address:mobileAccount(await mobileProvider()),network:"Testnet"};
  }
  const {getAddress,getNetworkDetails}=await import("@stellar/varial-sdk");
  const [account,network]=await Promise.all([getAddress(),getNetworkDetails()]);
  if(account.error || !account.address) return {address:"",network:""};
  return {address:account.address,network:!network.error && network.networkPassphrase===passphrase?"Testnet":"Wrong network"};
}

export async function walletAccess(): Promise<string> {
  const state=await walletState().catch(()=>undefined);
  if (state?.address && state.network==="Testnet") return state.address;
  window.dispatchEvent(new Event("twoseats-connect"));
  throw new Error(state?.address ? "Switch to Stellar Testnet and try again." : "Connect a wallet, then try this action again.");
}

export type SigningPrompt={kind:"message"|"transaction";sent:boolean;cancel:()=>void};
let signing=false;

// A WalletConnect request does not bring the paired Android app to the foreground.
// Keep the handoff separate from pairing. No signing payload is sent through the URL.
export async function requestMobileSignature<T>(provider:UniversalProvider,account:string,
  request:{method:"stellar_signMessage";params:{message:string}}|{method:"stellar_signXDR";params:{xdr:string}}):Promise<T>{
  if(signing)throw new Error("Review the existing request in your wallet first.");
  if(mobileAccount(provider)!==account)throw new Error("The wallet account changed. Reconnect.");
  const topic=provider.session!.topic;
  const kind=request.method==="stellar_signMessage"?"message":"transaction";
  let stop:(error:Error)=>void;
  const stopped=new Promise<never>((_,reject)=>{stop=reject;});
  const cancel=()=>stop(new Error("Stopped waiting. Decline any old prompt in your wallet before retrying."));
  const show=(sent:boolean)=>window.dispatchEvent(new CustomEvent<SigningPrompt>("twoseats-signing",{detail:{kind,sent,cancel}}));
  const published=(event:{topic:string;chainId:string;request:{method:string}})=>{
    if(event.topic===topic && event.chainId===chain && event.request.method===request.method)show(true);
  };
  const changed=()=>stop(new Error("Wallet session changed. Reconnect and try again."));
  signing=true;
  const timer=setTimeout(()=>stop(new Error("Wallet approval timed out. Decline any old prompt and reconnect.")),120000);
  try{
    provider.client.on("session_request_sent",published);
    window.addEventListener("twoseats-wallet-changed",changed);
    show(false);
    const result=await Promise.race([provider.request<T>(request,chain),stopped]);
    if(sessionStorage.getItem(modeKey)!=="mobile" || provider.session?.topic!==topic || mobileAccount(provider)!==account){
      throw new Error("Wallet session changed. Review the request again.");
    }
    return result;
  }finally{
    clearTimeout(timer);
    window.removeEventListener("twoseats-wallet-changed",changed);
    provider.client.off("session_request_sent",published);
    signing=false;
    window.dispatchEvent(new CustomEvent("twoseats-signing",{detail:null}));
  }
}

export async function walletSignMessage(message:string, account:string): Promise<string> {
  if(sessionStorage.getItem(modeKey)==="mobile") {
    const provider=await mobileProvider();
    const response=await requestMobileSignature<{signature:string}>(provider,account,{method:"stellar_signMessage",params:{message}});
    if(!response.signature) throw new Error("The wallet did not sign the message.");
    return response.signature;
  }
  const {getAddress,getNetworkDetails,signMessage}=await import("@stellar/varial-sdk");
  const network=await getNetworkDetails();
  const selected=await getAddress();
  if(network.error || network.networkPassphrase!==passphrase || selected.error || selected.address!==account) throw new Error("Select the reviewed account on Stellar Testnet.");
  const result=await signMessage(message,{address:account,networkPassphrase:passphrase});
  if(result.error || !result.signedMessage || result.signerAddress!==account) throw new Error(result.error?.message || "Wallet sign-in was not approved.");
  return typeof result.signedMessage==="string" ? result.signedMessage : btoa(Array.from(result.signedMessage,byte=>String.fromCharCode(byte)).join(""));
}

export async function walletSignTransaction(xdr:string, account:string): Promise<string> {
  if(sessionStorage.getItem(modeKey)==="mobile") {
    const provider=await mobileProvider();
    const result=await requestMobileSignature<{signedXDR:string}>(provider,account,{method:"stellar_signXDR",params:{xdr}});
    if(!result.signedXDR) throw new Error("The wallet did not sign the transaction.");
    return result.signedXDR;
  }
  const {getAddress,getNetworkDetails,signTransaction}=await import("@stellar/varial-sdk");
  const network=await getNetworkDetails();
  const selected=await getAddress();
  if(network.error || network.networkPassphrase!==passphrase || selected.error || selected.address!==account) throw new Error("Select the reviewed account on Stellar Testnet.");
  const signed=await signTransaction(xdr,{address:account,networkPassphrase:passphrase});
  if(signed.error || signed.signerAddress!==account || !signed.signedTxXdr) throw new Error(signed.error?.message || "Wallet signing was declined.");
  return signed.signedTxXdr;
}

export async function disconnectWallet() {
  if(sessionStorage.getItem(modeKey)==="mobile") await (await mobileProvider()).disconnect();
  else {
    const {disconnect}=await import("@stellar/varial-sdk");
    const result=await disconnect();
    if(result.error) throw new Error(result.error.message);
  }
  sessionStorage.removeItem(modeKey);
  window.dispatchEvent(new Event("twoseats-wallet-changed"));
}

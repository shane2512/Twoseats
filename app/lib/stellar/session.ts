import { StrKey } from "@stellar/stellar-sdk";
import { getAddress, getNetworkDetails, requestAccess, signMessage } from "@stellar/varial-sdk";
import { TESTNET_PASSPHRASE } from "./client.js";
export async function json(response: Response) {
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "The request failed.");
  return body;
}

export async function signIn() {
  const network = await getNetworkDetails();
  if (network.error || network.networkPassphrase !== TESTNET_PASSPHRASE) throw new Error("Select Stellar Testnet in Varial.");
  const access = await requestAccess();
  if (access.error || !StrKey.isValidEd25519PublicKey(access.address)) throw new Error(access.error?.message || "Connect a Stellar account.");
  const challenge = await json(await fetch("/api/session/challenge", {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({address:access.address})
  }));
  const signed = await signMessage(challenge.message, {address:access.address, networkPassphrase:TESTNET_PASSPHRASE});
  if (signed.error || !signed.signedMessage || signed.signerAddress !== access.address) throw new Error(signed.error?.message || "Wallet sign-in was not approved.");
  const signature = typeof signed.signedMessage === "string" ? signed.signedMessage : btoa(Array.from(signed.signedMessage, byte => String.fromCharCode(byte)).join(""));
  const selected = await getAddress();
  const currentNetwork = await getNetworkDetails();
  if (selected.error || selected.address !== access.address || currentNetwork.error || currentNetwork.networkPassphrase !== TESTNET_PASSPHRASE) throw new Error("The wallet account or network changed. Try again.");
  await json(await fetch("/api/session/verify", {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({address:access.address, nonce:challenge.nonce, signature})
  }));
  return access.address;
}

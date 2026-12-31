import { Networks } from "@stellar/stellar-sdk";

export function signInMessage(origin: string, address: string, nonce: string, expiry: number) {
  return `TwoSeats authentication\nOrigin: ${origin}\nNetwork: ${Networks.TESTNET}\nAccount: ${address}\nNonce: ${nonce}\nExpires: ${expiry}`;
}

export function checkedChallenge(input: Record<string, unknown>, origin: string, address: string, now = Math.floor(Date.now()/1000)) {
  const {nonce, expiry, message} = input;
  if (typeof nonce !== "string" || !/^[a-f0-9]{64}$/.test(nonce) ||
      typeof expiry !== "number" || !Number.isSafeInteger(expiry) || expiry <= now || expiry > now + 330 ||
      typeof message !== "string" || message !== signInMessage(origin, address, nonce, expiry)) {
    throw new Error("Invalid or expired Testnet sign-in request. Check your clock and try again.");
  }
  return {message, nonce};
}

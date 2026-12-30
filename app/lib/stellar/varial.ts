import { getAddress, getNetworkDetails, signTransaction } from "@stellar/varial-sdk";
import { TESTNET_PASSPHRASE } from "./client.js";

export async function signWithVarial(xdr: string, account: string): Promise<string> {
  const [network, selected] = await Promise.all([getNetworkDetails(), getAddress()]);
  if (network.error || network.networkPassphrase !== TESTNET_PASSPHRASE) {
    throw new Error("Select Stellar Testnet in Varial before signing.");
  }
  if (selected.error || selected.address !== account) {
    throw new Error("Select the account shown in the transaction review.");
  }
  const signed = await signTransaction(xdr, { address: account, networkPassphrase: TESTNET_PASSPHRASE });
  if (signed.error || signed.signerAddress !== account || !signed.signedTxXdr) {
    throw new Error(signed.error?.message || "Varial did not return the expected signature.");
  }
  return signed.signedTxXdr;
}

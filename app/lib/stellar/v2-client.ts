import { StrKey, xdr } from "@stellar/stellar-sdk";
import { Server, Durability } from "@stellar/stellar-sdk/rpc";
import { Client } from "./v2/client.js";

export function eventId(value: string): Uint8Array {
  if (!/^[a-f0-9]{64}$/.test(value)) throw new Error("Invalid event ID.");
  return Uint8Array.from(value.match(/../g)!, byte => parseInt(byte, 16));
}

export function client(publicKey?: string) {
  const contractId = process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID || "";
  if (!StrKey.isValidContract(contractId)) throw new Error("The Testnet contract is not configured.");
  return new Client({
    contractId, publicKey,
    networkPassphrase:"Test SDF Network ; September 2015",
    rpcUrl:"https://soroban-testnet.stellar.org",
  });
}

export function stroops(value: string) {
  if (!/^(0|[1-9]\d*)(\.\d{1,7})?$/.test(value)) throw new Error("Enter an XLM amount with at most seven decimal places.");
  const [whole, fraction = ""] = value.split(".");
  const n = BigInt(whole) * 10_000_000n + BigInt(fraction.padEnd(7, "0"));
  if (n <= 0n || n > 9_223_372_036_854_775_807n) throw new Error("Enter a positive amount.");
  return n;
}

export function displayXlm(value: bigint) {
  return (value / 10_000_000n).toString() + "." + (value % 10_000_000n).toString().padStart(7, "0") + " test XLM";
}

export async function verifyV2Deployment() {
  const contractId = process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID || "";
  const expected = process.env.NEXT_PUBLIC_TWOSEATS_V2_WASM_HASH || "";
  if (!StrKey.isValidContract(contractId) || !/^[a-f0-9]{64}$/.test(expected)) throw new Error("The Testnet contract verification is not configured.");
  const rpc = new Server("https://soroban-testnet.stellar.org", {timeout:10000});
  const network = await rpc.getNetwork();
  if (network.passphrase !== "Test SDF Network ; September 2015") throw new Error("The RPC is not Stellar Testnet.");
  const entry = await rpc.getContractData(contractId, xdr.ScVal.scvLedgerKeyContractInstance(), Durability.Persistent);
  if (entry.val.type !== "contractData" || entry.val.contractData.val.type !== "scvContractInstance") throw new Error("The contract instance is unavailable.");
  const executable = entry.val.contractData.val.instance.executable;
  if (executable.type !== "contractExecutableWasm") throw new Error("The configured contract is not the expected Wasm.");
  const actual = Array.from(executable.wasmHash.value, byte=>byte.toString(16).padStart(2,"0")).join("");
  if (actual !== expected) throw new Error("The configured contract does not match the verified Wasm.");
}

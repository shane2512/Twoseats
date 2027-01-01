import { Keypair, Networks, StrKey, Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
import type { AssembledTransaction, Result } from "@stellar/stellar-sdk/contract";
import { Api, Server } from "@stellar/stellar-sdk/rpc";
import { Client } from "./bindings/client.js";
import type { PendingTransaction } from "./pending.js";

export const TESTNET_PASSPHRASE = Networks.TESTNET;
export const TESTNET_RPC = "https://soroban-testnet.stellar.org";
export const TESTNET_XLM = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";

const server = new Server(TESTNET_RPC, { timeout: 10_000 });

export function escrowClient(contractId: string, publicKey?: string): Client {
  if (!StrKey.isValidContract(contractId)) throw new Error("Enter a valid TwoSeats contract address.");
  if (publicKey !== undefined && !StrKey.isValidEd25519PublicKey(publicKey)) {
    throw new Error("Connect a Stellar account.");
  }
  return new Client({
    contractId,
    networkPassphrase: TESTNET_PASSPHRASE,
    rpcUrl: TESTNET_RPC,
    publicKey,

  });
}

export async function readBooking(contractId: string, id: Uint8Array) {
  const transaction = await escrowClient(contractId).get({ id });
  return transaction.result.unwrap();
}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

type Sign = (xdr: string, account: string) => Promise<string>;

export async function submitPrepared<T>(
  transaction: AssembledTransaction<Result<T>>,
  account: string,
  sign: Sign,
  onSubmitted?: (hash: string, pending?: PendingTransaction) => void,
) {
  if (transaction.options.networkPassphrase !== TESTNET_PASSPHRASE || transaction.options.rpcUrl !== TESTNET_RPC) {
    throw new Error("Prepare the transaction against Stellar Testnet.");
  }
  if (transaction.simulation && Api.isSimulationError(transaction.simulation)) {
    throw new Error(transaction.simulation.error);
  }
  transaction.result.unwrap();
  const xdr = transaction.toXdr();
  const unsigned = TransactionBuilder.fromXdr(xdr, TESTNET_PASSPHRASE);
  if (!(unsigned instanceof Transaction) || unsigned.source !== account) {
    throw new Error("The prepared transaction belongs to a different account.");
  }
  const network = await server.getNetwork();
  if (network.passphrase !== TESTNET_PASSPHRASE) {
    throw new Error("The RPC did not report Stellar Testnet.");
  }
  const latest = await server.getLatestLedger();
  const signed = TransactionBuilder.fromXdr(await sign(xdr, account), TESTNET_PASSPHRASE);
  const unsignedHash = unsigned.hash();
  const hash = hex(unsignedHash);
  if (!(signed instanceof Transaction) || hex(signed.hash()) !== hash
    || !signed.signatures.some(({ signature }) => Keypair.fromPublicKey(account).verify(unsignedHash, signature))) {
    throw new Error("The wallet returned an invalid signed transaction.");
  }

  const expiresAt = Number(unsigned.timeBounds?.maxTime || 0);
  const pending = Number.isSafeInteger(expiresAt) && expiresAt > 0
    ? {hash, firstLedger:latest.sequence, expiresAt}
    : undefined;
  // Record the hash before broadcast because the request can reach RPC even if its response is lost.
  onSubmitted?.(hash, pending);
  let response: Api.SendTransactionResponse;
  try {
    response = await server.sendTransaction(signed);
  } catch {
    return { hash, status: "UNKNOWN" as const };
  }

  if (response.hash !== hash) return { hash, status: "UNKNOWN" as const };
  if (response.status === "ERROR") {
    return { hash, status: "REJECTED" as const, reason: response.errorResult?.result.type };
  }
  if (response.status === "TRY_AGAIN_LATER") return { hash, status: "UNKNOWN" as const };
  try {
    const result = await server.pollTransaction(hash, { attempts: 5, sleepStrategy: () => 1_500 });
    if (result.txHash!==hash) return {hash,status:"UNKNOWN" as const};
    if (result.status === Api.GetTransactionStatus.SUCCESS) {
      return { hash, status: "CONFIRMED" as const, ledger: result.ledger, returnValue: result.returnValue };
    }
    if (result.status === Api.GetTransactionStatus.FAILED) {
      return { hash, status: "FAILED" as const, ledger: result.ledger, reason: result.resultXdr.result.type };
    }
  } catch {
    return { hash, status: "UNKNOWN" as const };
  }
  return { hash, status: "UNKNOWN" as const };
}

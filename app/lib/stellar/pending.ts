import type { Api } from "@stellar/stellar-sdk/rpc";

export type PendingTransaction = {
  hash:string;
  firstLedger:number;
  expiresAt:number;
};

export function parsePending(value:string): PendingTransaction | undefined {
  try {
    const data:unknown=JSON.parse(value);
    if (!data || typeof data!=="object") return undefined;
    const record=data as Record<string,unknown>;
    if (typeof record.hash!=="string" || !/^[a-f0-9]{64}$/.test(record.hash) ||
        !Number.isSafeInteger(record.firstLedger) || Number(record.firstLedger)<=0 ||
        !Number.isSafeInteger(record.expiresAt) || Number(record.expiresAt)<=0) return undefined;
    return {hash:record.hash,firstLedger:Number(record.firstLedger),expiresAt:Number(record.expiresAt)};
  } catch { return undefined; }
}

export function safelyExpired(record:PendingTransaction, result:Api.GetTransactionResponse) {
  return result.status==="NOT_FOUND" && result.txHash===record.hash &&
    result.oldestLedger<=record.firstLedger && result.latestLedgerCloseTime>record.expiresAt;
}

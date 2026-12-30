import {Address} from '@stellar/stellar-sdk';

    /**
 * Struct: Pair
 */
export interface Pair {
  a: string;
  accepted_at: bigint;
  b: string;
  community_a: Uint8Array;
  community_b: Uint8Array;
  expiry: bigint;
  redeemed: boolean;
  status: PairStatus;
  terms: Uint8Array;
}

/**
 * Error Enum: Error
 */
export const Error = {
  1 : { message: "Network" },
  2 : { message: "Invalid" },
  3 : { message: "Missing" },
  4 : { message: "Exists" },
  5 : { message: "Unauthorized" },
  6 : { message: "Expired" },
  7 : { message: "NotOpen" },
  8 : { message: "Insufficient" },
  9 : { message: "Used" },
  10 : { message: "State" },
  11 : { message: "Overflow" }
}

/**
 * Struct: Event
 */
export interface Event {
  available: bigint;
  closed: boolean;
  expires_at: bigint;
  funded: bigint;
  opens_at: bigint;
  organizer: string;
  paid: bigint;
  price: bigint;
  refunded: bigint;
  reserved: bigint;
  terms: Uint8Array;
  vendor: string;
}

/**
 * Struct: Member
 */
export interface Member {
  approved: boolean;
  community: Uint8Array;
  used: boolean;
}

/**
 * Struct: Voucher
 */
export interface Voucher {
  amount: bigint;
  expiry: bigint;
  pair: Pair;
  status: VoucherStatus;
  vendor: string;
}

/**
 * Struct: Community
 */
export interface Community {
  admin: string;
  approved: boolean;
  metadata: Uint8Array;
}

/**
 * Union: PairStatus
 */
 export type PairStatus =
  { tag: "Pending"; values: void } |
  { tag: "Cancelled"; values: void } |
  { tag: "Declined"; values: void } |
  { tag: "Accepted"; values: void };

/**
 * Union: VoucherStatus
 */
 export type VoucherStatus =
  { tag: "Unlocked"; values: void } |
  { tag: "Redeemed"; values: void } |
  { tag: "Expired"; values: void };

import {Address} from '@stellar/stellar-sdk';

    /**
 * Struct: Seat
 */
export interface Seat {
  accepted: boolean;
  club: string;
  nominee: string | null;
  reclaimed: boolean;
  share: bigint;
}

/**
 * Error Enum: Error
 */
export const Error = {
  1 : { message: "WrongNetwork" },
  2 : { message: "InvalidRoles" },
  3 : { message: "InvalidAmount" },
  4 : { message: "InvalidDates" },
  5 : { message: "InvalidTerms" },
  6 : { message: "InvalidNonce" },
  7 : { message: "AlreadyExists" },
  8 : { message: "NotFound" },
  9 : { message: "WrongRole" },
  10 : { message: "Expired" },
  11 : { message: "AlreadyFunded" },
  12 : { message: "AlreadyAccepted" },
  13 : { message: "AlreadySettled" },
  14 : { message: "NotReady" },
  15 : { message: "BeforeExpiry" },
  16 : { message: "NotFunded" },
  17 : { message: "AlreadyReclaimed" }
}

/**
 * Union: Status
 */
 export type Status =
  { tag: "Open"; values: void } |
  { tag: "Ready"; values: void } |
  { tag: "Settled"; values: void } |
  { tag: "Expired"; values: void };

/**
 * Event: Funded
 */
export interface FundedEvent {
  name: "Funded";
  data: {
    id: Uint8Array;
    slot: number;
    club?: string;
    nominee?: string;
    amount?: bigint;
  };
}

/**
 * Struct: Booking
 */
export interface Booking {
  a: Seat;
  b: Seat;
  expiry: bigint;
  provider: string;
  settled: boolean;
  starts_at: bigint;
  terms_hash: Uint8Array;
}

/**
 * Event: Created
 */
export interface CreatedEvent {
  name: "Created";
  data: {
    id: Uint8Array;
    provider?: string;
  };
}

/**
 * Event: Settled
 */
export interface SettledEvent {
  name: "Settled";
  data: {
    id: Uint8Array;
    provider?: string;
    amount?: bigint;
  };
}

/**
 * Event: Accepted
 */
export interface AcceptedEvent {
  name: "Accepted";
  data: {
    id: Uint8Array;
    slot: number;
    learner?: string;
  };
}

/**
 * Event: Reclaimed
 */
export interface ReclaimedEvent {
  name: "Reclaimed";
  data: {
    id: Uint8Array;
    slot: number;
    club?: string;
    amount?: bigint;
  };
}

/**
 * Struct: BookingView
 */
export interface BookingView {
  booking: Booking;
  ledger_time: bigint;
  status: Status;
}
    export type ContractEvent = FundedEvent | CreatedEvent | SettledEvent | AcceptedEvent | ReclaimedEvent;
    
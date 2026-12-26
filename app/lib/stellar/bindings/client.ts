import {BookingView, Error, ContractEvent} from './types.js';
import {Result, Spec, AssembledTransaction, Client as ContractClient, ClientOptions as ContractClientOptions, MethodOptions, ExternalExecutableRef} from '@stellar/stellar-sdk/contract';
import {Address, xdr} from '@stellar/stellar-sdk';

export interface Client {
  get(args: { id: Uint8Array }, options?: MethodOptions): Promise<AssembledTransaction<Result<BookingView, Error>>>;
  fund(args: { id: Uint8Array; club: string | Address; nominee: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
  asset(options?: MethodOptions): Promise<AssembledTransaction<string>>;
  accept(args: { id: Uint8Array; learner: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
  create(args: { provider: string | Address; club_a: string | Address; club_b: string | Address; share_a: bigint; share_b: bigint; terms_hash: Uint8Array; starts_at: bigint; expiry: bigint; nonce: bigint }, options?: MethodOptions): Promise<AssembledTransaction<Result<Uint8Array, Error>>>;
  reclaim(args: { id: Uint8Array; club: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
  confirm_booking(args: { id: Uint8Array; provider: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
}

export class Client extends ContractClient {
  constructor(public readonly options: ContractClientOptions) {
    super(
      new Spec(["AAAAAQAAAAAAAAAAAAAABFNlYXQAAAAFAAAAAAAAAAhhY2NlcHRlZAAAAAEAAAAAAAAABGNsdWIAAAATAAAAAAAAAAdub21pbmVlAAAAA+gAAAATAAAAAAAAAAlyZWNsYWltZWQAAAAAAAABAAAAAAAAAAVzaGFyZQAAAAAAAAs=", "AAAABAAAAAAAAAAAAAAABUVycm9yAAAAAAAAEQAAAAAAAAAMV3JvbmdOZXR3b3JrAAAAAQAAAAAAAAAMSW52YWxpZFJvbGVzAAAAAgAAAAAAAAANSW52YWxpZEFtb3VudAAAAAAAAAMAAAAAAAAADEludmFsaWREYXRlcwAAAAQAAAAAAAAADEludmFsaWRUZXJtcwAAAAUAAAAAAAAADEludmFsaWROb25jZQAAAAYAAAAAAAAADUFscmVhZHlFeGlzdHMAAAAAAAAHAAAAAAAAAAhOb3RGb3VuZAAAAAgAAAAAAAAACVdyb25nUm9sZQAAAAAAAAkAAAAAAAAAB0V4cGlyZWQAAAAACgAAAAAAAAANQWxyZWFkeUZ1bmRlZAAAAAAAAAsAAAAAAAAAD0FscmVhZHlBY2NlcHRlZAAAAAAMAAAAAAAAAA5BbHJlYWR5U2V0dGxlZAAAAAAADQAAAAAAAAAITm90UmVhZHkAAAAOAAAAAAAAAAxCZWZvcmVFeHBpcnkAAAAPAAAAAAAAAAlOb3RGdW5kZWQAAAAAAAAQAAAAAAAAABBBbHJlYWR5UmVjbGFpbWVkAAAAEQ==", "AAAAAgAAAAAAAAAAAAAABlN0YXR1cwAAAAAABAAAAAAAAAAAAAAABE9wZW4AAAAAAAAAAAAAAAVSZWFkeQAAAAAAAAAAAAAAAAAAB1NldHRsZWQAAAAAAAAAAAAAAAAHRXhwaXJlZAA=", "AAAABQAAAAAAAAAAAAAABkZ1bmRlZAAAAAAAAQAAAAZmdW5kZWQAAAAAAAUAAAAAAAAAAmlkAAAAAAPuAAAAIAAAAAEAAAAAAAAABHNsb3QAAAAEAAAAAQAAAAAAAAAEY2x1YgAAABMAAAAAAAAAAAAAAAdub21pbmVlAAAAABMAAAAAAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAAAAAAAg==", "AAAAAQAAAAAAAAAAAAAAB0Jvb2tpbmcAAAAABwAAAAAAAAABYQAAAAAAB9AAAAAEU2VhdAAAAAAAAAABYgAAAAAAB9AAAAAEU2VhdAAAAAAAAAAGZXhwaXJ5AAAAAAAGAAAAAAAAAAhwcm92aWRlcgAAABMAAAAAAAAAB3NldHRsZWQAAAAAAQAAAAAAAAAJc3RhcnRzX2F0AAAAAAAABgAAAAAAAAAKdGVybXNfaGFzaAAAAAAD7gAAACA=", "AAAABQAAAAAAAAAAAAAAB0NyZWF0ZWQAAAAAAQAAAAdjcmVhdGVkAAAAAAIAAAAAAAAAAmlkAAAAAAPuAAAAIAAAAAEAAAAAAAAACHByb3ZpZGVyAAAAEwAAAAAAAAAC", "AAAABQAAAAAAAAAAAAAAB1NldHRsZWQAAAAAAQAAAAdzZXR0bGVkAAAAAAMAAAAAAAAAAmlkAAAAAAPuAAAAIAAAAAEAAAAAAAAACHByb3ZpZGVyAAAAEwAAAAAAAAAAAAAABmFtb3VudAAAAAAACwAAAAAAAAAC", "AAAABQAAAAAAAAAAAAAACEFjY2VwdGVkAAAAAQAAAAhhY2NlcHRlZAAAAAMAAAAAAAAAAmlkAAAAAAPuAAAAIAAAAAEAAAAAAAAABHNsb3QAAAAEAAAAAQAAAAAAAAAHbGVhcm5lcgAAAAATAAAAAAAAAAI=", "AAAABQAAAAAAAAAAAAAACVJlY2xhaW1lZAAAAAAAAAEAAAAJcmVjbGFpbWVkAAAAAAAABAAAAAAAAAACaWQAAAAAA+4AAAAgAAAAAQAAAAAAAAAEc2xvdAAAAAQAAAABAAAAAAAAAARjbHViAAAAEwAAAAAAAAAAAAAABmFtb3VudAAAAAAACwAAAAAAAAAC", "AAAAAQAAAAAAAAAAAAAAC0Jvb2tpbmdWaWV3AAAAAAMAAAAAAAAAB2Jvb2tpbmcAAAAH0AAAAAdCb29raW5nAAAAAAAAAAALbGVkZ2VyX3RpbWUAAAAABgAAAAAAAAAGc3RhdHVzAAAAAAfQAAAABlN0YXR1cwAA", "AAAAAAAAAAAAAAADZ2V0AAAAAAEAAAAAAAAAAmlkAAAAAAPuAAAAIAAAAAEAAAPpAAAH0AAAAAtCb29raW5nVmlldwAAAAfQAAAABUVycm9yAAAA", "AAAAAAAAAAAAAAAEZnVuZAAAAAMAAAAAAAAAAmlkAAAAAAPuAAAAIAAAAAAAAAAEY2x1YgAAABMAAAAAAAAAB25vbWluZWUAAAAAEwAAAAEAAAPpAAAAAgAAB9AAAAAFRXJyb3IAAAA=", "AAAAAAAAAAAAAAAFYXNzZXQAAAAAAAAAAAAAAQAAABM=", "AAAAAAAAAAAAAAAGYWNjZXB0AAAAAAACAAAAAAAAAAJpZAAAAAAD7gAAACAAAAAAAAAAB2xlYXJuZXIAAAAAEwAAAAEAAAPpAAAAAgAAB9AAAAAFRXJyb3IAAAA=", "AAAAAAAAAAAAAAAGY3JlYXRlAAAAAAAJAAAAAAAAAAhwcm92aWRlcgAAABMAAAAAAAAABmNsdWJfYQAAAAAAEwAAAAAAAAAGY2x1Yl9iAAAAAAATAAAAAAAAAAdzaGFyZV9hAAAAAAsAAAAAAAAAB3NoYXJlX2IAAAAACwAAAAAAAAAKdGVybXNfaGFzaAAAAAAD7gAAACAAAAAAAAAACXN0YXJ0c19hdAAAAAAAAAYAAAAAAAAABmV4cGlyeQAAAAAABgAAAAAAAAAFbm9uY2UAAAAAAAAGAAAAAQAAA+kAAAPuAAAAIAAAB9AAAAAFRXJyb3IAAAA=", "AAAAAAAAAAAAAAAHcmVjbGFpbQAAAAACAAAAAAAAAAJpZAAAAAAD7gAAACAAAAAAAAAABGNsdWIAAAATAAAAAQAAA+kAAAACAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAAAAAAAAAAANX19jb25zdHJ1Y3RvcgAAAAAAAAAAAAABAAAD6QAAAAIAAAfQAAAABUVycm9yAAAA", "AAAAAAAAAAAAAAAPY29uZmlybV9ib29raW5nAAAAAAIAAAAAAAAAAmlkAAAAAAPuAAAAIAAAAAAAAAAIcHJvdmlkZXIAAAATAAAAAQAAA+kAAAACAAAH0AAAAAVFcnJvcgAAAA=="]),
      options
    );
  }

   static deploy<T = Client>(options: MethodOptions & Omit<ContractClientOptions, 'contractId'> & { salt?: Uint8Array; address?: string; } & ({ wasmHash: Uint8Array | string; format?: "hex" | "base64"; externalRef?: never; } | { externalRef: ExternalExecutableRef; wasmHash?: never; format?: never; })): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(null, options);
  }
  public readonly fromJson = {
    get : this.txFromJson<Result<BookingView, Error>>,  fund : this.txFromJson<Result<null, Error>>,  asset : this.txFromJson<string>,  accept : this.txFromJson<Result<null, Error>>,  create : this.txFromJson<Result<Uint8Array, Error>>,  reclaim : this.txFromJson<Result<null, Error>>,  confirm_booking : this.txFromJson<Result<null, Error>>
  };

  /** @deprecated Use fromJson instead. */
  public readonly fromJSON = this.fromJson;

  /**
   * Parse a raw contract event (topics + data) into a typed {@link ContractEvent}.
   */
  parseEvent(topics: xdr.ScVal[] | string[], data: xdr.ScVal | string): ContractEvent | undefined {
    return this.spec.parseEvent(topics, data) as ContractEvent | undefined;
  }
  /**
   * Build a topics filter row for the "Funded" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  fundedEventFilter(topicValues?: { id?: Uint8Array; slot?: number }): string[] {
    return this.spec.eventTopicFilter("Funded", topicValues);
  }
  /**
   * Build a topics filter row for the "Created" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  createdEventFilter(topicValues?: { id?: Uint8Array }): string[] {
    return this.spec.eventTopicFilter("Created", topicValues);
  }
  /**
   * Build a topics filter row for the "Settled" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  settledEventFilter(topicValues?: { id?: Uint8Array }): string[] {
    return this.spec.eventTopicFilter("Settled", topicValues);
  }
  /**
   * Build a topics filter row for the "Accepted" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  acceptedEventFilter(topicValues?: { id?: Uint8Array; slot?: number }): string[] {
    return this.spec.eventTopicFilter("Accepted", topicValues);
  }
  /**
   * Build a topics filter row for the "Reclaimed" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  reclaimedEventFilter(topicValues?: { id?: Uint8Array; slot?: number }): string[] {
    return this.spec.eventTopicFilter("Reclaimed", topicValues);
  }
}
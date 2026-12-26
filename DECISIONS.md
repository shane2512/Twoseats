# TwoSeats decisions

## Phase 0

- The workspace contained six product documents and no Git repository, application, contract, or remote. Initialize Git in place and preserve the supplied documents byte for byte. The latest user instruction calls for at least five meaningful local commits per implementation phase where the actual changes justify them. Push and public release require authorization.
- Use native Windows tooling when it passes the gates. Ubuntu WSL is available as a fallback against the same source tree. Keep host-generated dependency outputs separate when switching.
- Pin Rust 1.99.1, Soroban SDK 30.1.0, Stellar CLI 30.1.0, Node 26.12.1 and npm 11.11.0. Use Next.js 16.5.3 and React 19.3.1 with TypeScript 6.0.3, Stellar JS SDK 17.5.0 and Varial SDK 7.0.0. Next's published TypeScript peer range excludes 7. Use npm and Cargo lockfiles. Serve the dynamic opportunity routes with Next's runtime. Wallet and device support requires live verification.
- Hardcode the Testnet native XLM SAC in escrow. Bound the checked combined total to the SAC's signed 64-bit amount domain. Use persistent records and emit lifecycle events. Use the current ledger timestamp for expiry; settlement is barred and reclaim is permitted at equality. Keep the escrow free of update, sweep and configurable asset entry points.
- The normative escrow record holds a terms digest. For durable unauthenticated retrieval by ID, plan a separate persistent Testnet metadata registry keyed by digest. Canonical serialization, bounded title and description, and timestamp binding let clients verify the public terms. No contact or meeting details belong in the record. Phase 3 will exercise recovery across fresh sessions. Confirm archival behavior in Phase 4; archived escrow records must remain recoverable.
- Use event-backed discovery where history is available, with canonical direct-ID lookup. An unavailable event transaction hash is unverified. Testnet resets can erase state and evidence; deployment and reset details belong in the report.
- Run host tests with real Soroban token behavior and scoped authorization fixtures, then compile Wasm. Live Testnet checks require actual signed transactions and ledger balance or transfer evidence. Phase 5 requires Shane's reference before design work. Deployments and public publishing wait at the applicable approval gate.

## Official references

- [Stellar CLI 30.1.0](https://github.com/stellar/stellar-cli/releases/tag/v30.1.0)
- [Soroban SDK](https://docs.rs/soroban-sdk/30.1.0/soroban_sdk/)
- [Stellar assets and network-specific SAC addresses](https://developers.stellar.org/docs/learn/fundamentals/stellar-data-structures/assets)
- [Soroban persistent storage and restoration](https://developers.stellar.org/docs/build/guides/storage/choosing-the-right-storage)
- [Soroban authorization](https://developers.stellar.org/docs/learn/fundamentals/contract-development/authorization)
- [Varial wallet API](https://github.com/stellar/freighter-developer-docs)
- [Next.js dynamic routes](https://nextjs.org/docs/app/api-reference/file-conventions/dynamic-routes)

Mobile Varial signing uses WalletConnect on stellar:testnet. The official path requires a project ID. Verify this on a separate phone before claiming mobile signing; setup can wait until the first mobile signing gate.

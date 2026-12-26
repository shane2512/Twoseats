# TwoSeats build report

| Phase | Status |
| --- | --- |
| 0 Audit and setup | PASS |
| 1 Soroban contract | IN PROGRESS |
| 2 Live Testnet proof | PENDING |
| 3 Functional frontend | PENDING |
| 4 Security, reliability and accessibility | PENDING |
| 5 Design reference and refinement | PENDING |
| 6 Public release | PENDING |
| 7 Final audit | PENDING |

## Phase 0

- Read the five normative documents and master prompt in docs. Git audit found no repository or remote. Initialized main locally. Architecture and conflict resolutions are in DECISIONS.md.
- Windows Node 26.12.1, npm 11.11.0, Rust 1.99.1 and wasm32v1-none are available. Ubuntu WSL 2 was inventoried.
- Verified the downloaded Windows Stellar CLI release archive against GitHub's SHA-256 digest. The executable reports Stellar CLI 30.1.0.
- RPC getNetwork at https://soroban-testnet.stellar.org reported Test SDF Network ; September 2015, protocol 30 and https://friendbot.stellar.org/. RPC getLatestLedger returned protocol 30 at ledger 6447515.
- .tools/stellar.exe contract id asset --asset native --network testnet returned CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC.
- From the workspace root, install the frontend lockfile with npm.cmd --prefix app ci. Phase 1 commands will be cargo test --locked --manifest-path contract/Cargo.toml and .tools/stellar.exe contract build --manifest-path contract/Cargo.toml --locked, after creating the contract. Keep wallet signing in Freighter and CLI identities in a private CLI config directory outside Git.

## Product acceptance evidence

Public HTTPS and direct links, real wallet signing, five-role settlement, negative on-chain authorization, partial and independent expiry reclaim, exact balances and transaction hashes, reload and device handoff, mobile and keyboard accessibility, and production build are all NOT VERIFIED. No TwoSeats contract ID, deployment transaction, receipt hashes or public URL exist yet.

Next step: implement and verify the Phase 1 escrow.


Phase 0 gate evidence: npm.cmd --prefix app ci --no-audit --no-fund and npm.cmd --prefix app ls --depth=0 completed successfully. The JS SDK independently derived the same native XLM address. Use $env:RUSTUP_TOOLCHAIN='1.99.1-x86_64-pc-windows-gnu' on this Windows host. Rust and the target are installed; an unrelated rustup self-update hit low free space on C:. Keep Cargo's dependency cache and builds on D:. Wallet presence and mobile signing are live gates, with Varial SDK 7.0.0 for desktop and WalletConnect project setup required for mobile.

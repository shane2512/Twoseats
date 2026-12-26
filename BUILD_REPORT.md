# TwoSeats build report

| Phase | Status |
| --- | --- |
| 0 Audit and setup | PASS |
| 1 Soroban contract | PASS |
| 2 Live Testnet proof | BLOCKED |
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

Next step: obtain approval to fund disposable Testnet CLI accounts and deploy. Then verify the booking and reclaim flows against confirmed ledger state and obtain real browser wallet consent.


Phase 0 gate evidence: npm.cmd --prefix app ci --no-audit --no-fund and npm.cmd --prefix app ls --depth=0 completed successfully. The JS SDK independently derived the same native XLM address. Use $env:RUSTUP_TOOLCHAIN='1.99.1-x86_64-pc-windows-gnu' on this Windows host. Rust and the target are installed; an unrelated rustup self-update hit low free space on C:. Keep Cargo's dependency cache and builds on D:. Wallet presence and mobile signing are live gates, with Varial SDK 7.0.0 for desktop and WalletConnect project setup required for mobile.

## Phase 1

- Initial setup commit: 8f07d4b800830bd30b80095ccaf151cb9a5102db.
- Implemented immutable escrow terms, scoped authorization, exact native asset transfers and persistent status. The local Phase 1 gate passed. Live archival restoration remains a Phase 4 verification.
- Testnet RPC read independently verified that the native XLM address is a Stellar Asset executable, with live-until ledger 9555121 at the time of the check.
- Windows GNU cargo test initially failed linking a host DLL because MinGW reached its export ordinal limit. The Wasm build is separate. Run the contract unit test target directly with cargo test --lib --locked --manifest-path contract/Cargo.toml -j 3.


- Local Soroban host unit tests: PASS, 7 passed and 0 failed. The host invoked the actual built-in native asset implementation. Cases covered exact authorization and a wrong-amount authorization tree, insufficient balance rollback, five distinct roles, exact payout and conservation, replay rejection, partial refund, both independent refund orders, expiry equality, TTL extension and constructor network rejection.
- Stellar CLI 30.1.0 build: PASS. Set CARGO_TARGET_DIR to .tools/wasm-target for the recorded run, then ran contract build --manifest-path contract/Cargo.toml --locked. Optimized Wasm: 10,699 bytes, SHA-256 0c651ff602b7a73d5d0c96c82e065f54399d4809e40a064c565be3861b8d1972. Eight exports included the constructor and all seven public contract functions.
- Tracked-file scan for Stellar seed and private-key PEM patterns returned no matches. No public deployment exists.
- Implementation commits:
  - f05ab898d51a7e6d5380c6063e26535e9d0d8009 Verify exact token authorization, replay rejection and rollback
  - 07c5d4f39c3dfac15b38a831c607b580870969e8 Exercise native XLM settlement and expiry in the Soroban host
  - 6f807a6e96585dc69270b9ab62a59dea05b3af4c Settle exact payouts and support independent cutoff reclaims
  - 29cada7cb31aa33c028ae1fa3f6099662957c2dc Model Testnet escrow terms and authorize deposits and seat acceptance


- Phase 1 reproducibility/evidence commit: 91f96248b4041d8a70a9c8999ca6d46c1993897d.

## Phase 2

- Generated TypeScript bindings using app/node_modules/.bin/stellar-js.cmd generate --wasm .tools/wasm-target/wasm32v1-none/release/twoseats.wasm --output-dir .tools/sdk-bindings --contract-name TwoSeatsClient. Copied the generated client and types into the app. Implemented RPC simulation/prepare, Varial account and network checks, signature verification, submission and ledger polling with an unconfirmed state.
- app/node_modules/.bin/tsc.cmd --project app/tsconfig.json passed. This checks the typed client. The app routes and production build are pending.
- Blocked at the approval boundary before generating any keys, using Friendbot or submitting to Testnet. Approve local disposable account setup and Testnet deployment to run signed CLI proof. Real wallet consent is a separate verification.
- No tests that depend on the deployment were run. There are no deployment, settlement or refund hashes, balance deltas or public URLs to record.
- Phase 2 commits so far:
  - d4d69cfec8244b53105ade0a4fb055fe1f5effee Distinguish rejected submissions from ledger failures
  - 339333aeb6fbfec38dd50924c9908c42e90beb56 Prepare and track Testnet transactions signed by Varial
  - 1fe41116a5a3ac04193d372a0f1eeeb6d6034052 Generate typed bindings from the verified escrow Wasm

# TwoSeats build report

## Post-submission release · 1 January 2027

The [submitted revision](https://github.com/shane2512/Twoseats/tree/82d62c9) and original evidence remain available. The [hardening run](https://github.com/shane2512/Twoseats/actions/runs/53159273293) passed both Linux jobs at `bfb9eab`, including PostgreSQL, frontend build, local sign-in boundary, pinned Wasm hash, native and compiled contract tests. The [hardening report](docs/post-submission-hardening-report.md) covers 38 additional Testnet receipts, recovery and rollback. No contract upgrade was required.

The owner authorized publication after the local review. The release uses the existing GitHub main integrations and a new private sign-in relay setting on both services. [Deployment status](https://github.com/shane2512/Twoseats/deployments) and [frontend health](https://twoseats-shane2512.vercel.app/api/health) are separate from CI. The free PostgreSQL instance expires on **30 January 2027 at 15:58 UTC**. External access was disabled and the pre-release export failed. No backup or restore was verified. Keep network restrictions in place and arrange a private backup and migration before expiry.

The initial release at `9dd1505` reached Vercel and Render. Its health response still named the original Vercel host even though the submitted links redirected to the verified custom domain. The follow-up uses a server-configured HTTPS site origin for wallet messages, session lookup and write checks. The database stays bound to its original deployment. Check the [canonical site](https://twoseats.shinc.tech) and [health](https://twoseats.shinc.tech/api/health). Origin changes require fresh sign-in. No old browser storage is migrated.

## Current v2 phase status

| Phase | Status |
| --- | --- |
| 0 Migration audit | PASS |
| 1 Contract adaptation | PASS locally, archival restoration remains unverified |
| 2 Testnet proof | PASS, CLI six-role flow and browser event signature verified |
| 3 Functional frontend | PARTIAL, six-wallet laptop redemption verified, app reclaim and rejection checks deferred |
| 4 Security and accessibility | PARTIAL, device and full browser verification pending |
| 5 Inspiration redesign | PARTIAL, all 17 routes styled and checked in Chrome, signed and physical-device regression pending |
| 6 Public release | [PARTIAL](#phase-6-public-testnet-release). Public receipt and six-account settlement verified. Independent phone and network checks remain open. |
| 7 Final audit | [Audit complete with exceptions](docs/phase7-audit.md). Evidence and submission materials ready locally. Official window and eligibility unverified. No submission or new push. |

### January 1 release audit and submission preparation

[Video](https://youtu.be/reY_Gy3ZXXk) · [Demo runbook](DEMO_RUNBOOK.md) · [Entry copy](SUBMISSION.md) · [14 transactions and balances](docs/demo-transactions.md)

Audited public revision `f79d99a`. [Tech Conference ’27](https://twoseats-shane2512.vercel.app/events/e6b5ab339e6d95a6a76e2e26884dada8eafbf532d1458d8e9b3d4bf2c7d14c72) settled one 20 test XLM [voucher](https://twoseats-shane2512.vercel.app/events/e6b5ab339e6d95a6a76e2e26884dada8eafbf532d1458d8e9b3d4bf2c7d14c72/receipts/b2011775029894876f05cb356181c99acfebf1b2a405c97406a8ad007113f3de) at [ledger 6553606](https://stellar.expert/explorer/testnet/tx/648bd7a709b96ffa175600d88117cc70257978f69a6d7d911cbb4aee8a009a62). Six distinct sources signed. The opposite invitation did not settle. The operation credited 200,000,000 stroops. The vendor paid 10,775 in fees. The 19-event reconciliation at 6555973–6555975 found zero outstanding and zero held. Two unsigned redemption simulations failed as expected. No funds were moved during this audit.

Local commits `b0b6624` added the verifier and evidence, and `ad2789e` added the runbook and submission copy. The report commit can be identified with `git log -1 --format=%H --grep="^Record release audit, hosted receipt checks and submission limitations$"`. See the [audit](docs/phase7-audit.md) for deployments, commands, browser retries, advisory and secret-scan review and unresolved gates. This update supersedes earlier exclusions of submission preparation.

The table below records the prior v1 project state at its earlier checkpoint.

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

## v2 migration audit

The v1 phase statuses above refer to the superseded mentor-clinic product. For v2, Phase 0 audit, local Phase 1 contract gate and Phase 2 Testnet proof passed. Phase 3 is implemented in part and not verified end to end. Phases 4 through 7 remain open. See MIGRATION_REPORT.md for preserved work and old-chain evidence. Subsequent Testnet IDs and evidence are recorded below; no public URL exists.

The prior v1 Testnet contract was deployed at CAGPEQ66JCWPHJIPOVWWFHECAJXPVQ4VQG43HIT2MT3XJMTDJADT6X3O. Confirmed settlement and both expiry reclaims are recorded in MIGRATION_REPORT.md. The prior blanket statement that no deployment or transactions existed is superseded by this audit.

Audit commands: git status --short --branch; git log -10 --oneline; cargo test --lib --locked --manifest-path contract/Cargo.toml -j 3 (7 passed); app/node_modules/.bin/tsc.cmd --project app/tsconfig.json (passed); Get-FileHash of the v1 Wasm matched the recorded hash. Read-only RPC booking queries confirmed the recorded settlement and refunds. Existing modified specifications, wallet files, tests and untracked files were preserved.

## v2 implementation and live proof in progress

- Separate v2 contract package created without changing v1 source. Commits 702a82e, 8a8ec23, 691d6ca and c981270 cover the event contract and its tests.
- cargo test --lib --locked --manifest-path contract-v2/Cargo.toml -j 3 passed 17 tests with TWOSEATS_V2_WASM set to the compiled Wasm. This does not establish live browser wallet or full public application behavior.
- Stellar CLI 30.1.0 built 23,040-byte Wasm with SHA-256 7056ae08e79c14a62a8baa9fb207d565588faa0fab43f8d3f5139f32b3724640. The SDK reports deprecated event publishing; address that before treating indexing as final.
- Separate v2 contract CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV was deployed on Testnet in f642abe73e1d913b46845b69e656348eb6a0a53230725c1104fabf7fb43f61ee. Six locally secured disposable testnet accounts participated in the ongoing proof.
- Event c1233470d57177e0aee5c30df41c6c535aa7a25731d21bd3598eb6baaa309a5f and pair/voucher 0455200a3ad82222686be4d43cc4eb45cf4e8748122441ac073793e241033940: unilateral redemption simulation rejected, both approvals observed, vendor received exactly 10,000,000 stroops before fee in 0a369ca2cbb10917c89ad2d584e6efdbc5c80c4ee0f9cb5c207cda9522a47235. Vendor balance changed from 100000000000 to 100009989225 stroops with a fee of 10775.
- Event 2f937a9ea79a758373e9c94ac23c8ed88abce26c2c47496e6718757c8f3a6b57 completed its independent expiry/refund proof below. Full frontend, public HTTPS and real browser signatures remain NOT VERIFIED. Detailed public transaction records are in evidence/.

### v2 Testnet refund

- The separately funded expiry event had 20,000,000 available stroops and 10,000,000 reserved stroops. After cutoff the vendor redemption simulation returned contract error 6. Sponsor reclaim succeeded in transaction 7d3bfbd43bd20ab7f6a2d1f4d44d936990024b528b10d834eac81736d73f9a56 at ledger 6523637.
- Sponsor balance was 98922821532 stroops before and 98952812909 after. Adding the 8623-stroop transaction fee confirms a refund of 30000000 stroops. The event recorded refunded = 30000000 and reserved = 0.
- A separate Testnet event 093943d65e03fef53216361aa22ddf7f03d2bba187d6942790857ac2493ddcf9 confirmed same-community proposal and duplicate membership were rejected during simulation. No transaction hash exists for those rejected simulations.
- The settlement event c1233470d57177e0aee5c30df41c6c535aa7a25731d21bd3598eb6baaa309a5f reclaimed its remaining 20,000,000 test stroops after cutoff in 0f2bcaa9a5c51537e7dc1850ba351f22019a0717d790f1b37177a3b0ba92f448 at ledger 6524299. The sponsor balance changed from 98934191145 to 98954182522 stroops and the fee was 8623 stroops.
- Compiled Wasm host check and v2 unit suite passed together: 17 tests using TWOSEATS_V2_WASM pointing at the verified build. Windows GNU integration-test linking initially failed with export ordinal too large; running the Wasm test as a library unit test succeeded.

### Additional v2 evidence and work in progress

- Same-community proposal and repeat membership were rejected in Testnet simulation in the negative event documented above. Unfunded event 76b63489017fcb244c0f918c8d1b62c4539240c06cdd23e3b92ec8cee2721336 rejected pair acceptance with contract error 8. These failed simulations have no transaction hashes.
- Reusable typed v2 bindings and live proof are committed at 73d1275 and 1c1bd82. Phase 2 remains open pending the real browser wallet signature and additional live role/replay verification. The local wallet check is at http://127.0.0.1:3037/ while its server is running.
- Independent Phase 3 groundwork: canonical public metadata at b263afe and wallet session verification at bf7acca. A public Testnet event lookup and landing page were built at 94d3e4b. The production build passed and an HTTP request to the known event rendered the actual vendor. These components do not complete the application or prove browser accessibility and wallet flows.

### v2 unauthorized vendor proof

In event a427dbff95b79968f1c1ba7235e64de8c169877ce881e01f96bac349bcfa565a, voucher 5e93f6b962d1283b403f6e3a914d22f50359ca9a14e2a5a67cc795e64efe5aa3 remained unlocked after transaction 0b5f9c7f5655b200d52f16853f83cebb4f5544937c142556fccf06afe07f1b40 failed at ledger 6524026. RPC diagnostic events report failed vendor account authentication at require_auth and zero ledger writes. The actual vendor then redeemed successfully in 3338b8fdc2e368de5150d463798bbf4ea907209b07646454b68bb9d775592bac. Duplicate acceptance was also rejected in simulation with contract error 10.

### Current verification

- PASS: v2 native host tests and compiled Wasm flow, 17 tests; Testnet six-role settlement, exact vendor payout, incorrect-vendor ledger rejection, same-community and insufficient-pool simulation rejection, replay checks and independent expiry refund.
- PASS: npm run lint, npm run typecheck, npm run test:unit and the most recent production build. Authenticated profile API was exercised using real CLI-signed Testnet accounts and an isolated test SQLite database. Opt-out and deletion were checked. HTTP checks rendered a real event and its verified redemption transaction.
- NOT VERIFIED: end-to-end UI transactions with actual browser wallet signatures, phone wallet flow, independent device/network behavior, visual and accessibility walkthrough, full archive restoration, public HTTPS deployment and production hosting.
- Browser automation inventory failed with native pipe and browser access host unavailable. The local wallet test server is available at http://127.0.0.1:3037/ for Shane to sign. The verification is pending the confirmed browser transaction. WalletConnect mobile integration, persistent production hosting and the mandatory Phase 5 inspiration video remain outstanding.
- Test snapshot and TypeScript changes in the workspace are preserved alongside the user's uncommitted v2 specifications. No public push or release was made.

### Mobile wallet groundwork

A Testnet-only WalletConnect path was added using @walletconnect/universal-provider 2.26.2. It requests stellar:testnet, transaction signing and SEP-53 message signing. It validates the selected account before and after wallet requests, and transaction submission verifies the returned signature and configured contract hash. The mobile pairing URI is presented as a QR code or copyable link. Typecheck, lint, configuration guard tests and the production build passed. This path is NOT VERIFIED with an actual wallet. It requires a WalletConnect/Reown project ID, an allowlisted public HTTPS origin and a separate phone test. Desktop browser wallet verification also remains pending.

### Latest recovery and next actions

- Commit 518acaa adds mobile wallet groundwork. Commit 1434905 records the transaction hash, earliest possible ledger and expiry before broadcast; a retry is unlocked only when RPC still covers the relevant ledger range and confirms the transaction was absent after expiry. Existing hash-only records stay locked pending manual verification.
- PASS: `npm.cmd --prefix app run test:unit` after the recovery change, including pending-record parsing and expiry boundary tests. Lint and production build also passed after this change. The local wallet check returned HTTP 200 at http://127.0.0.1:3037/; HTTP availability is not signature evidence.
- At that checkpoint, the Varial signature remained pending; it was subsequently confirmed below. Shane supplied a Reown project ID, configured in the ignored local app/.env.local. The mobile path needs an approved public HTTPS deployment, the origin allowlisted in Reown and a real phone test. Phase 5 redesign remains gated on the inspiration video after earlier phase gates.
- At that checkpoint Phase 2 was partial; its later result is recorded below. Phase 3 and 4 work remains PARTIAL, and Phases 5–7 are NOT VERIFIED. No public URL or full application browser/device acceptance evidence exists.
- After the project ID was configured locally, `npm.cmd --prefix app run build` passed with `.env.local` loaded. This establishes build compatibility only; it does not establish that the project or any wallet session works over HTTPS.

### Confirmed browser wallet and current gate

- Shane signed a real Varial Testnet transaction creating unfunded event `b8fafc7b24662407fbe6ef271b8471dcc4ee03798b05fa450ccaa289d22f8a63`. RPC returned SUCCESS at ledger 6524717 for [transaction 04cf2696e0dd3ae3456771a675c5437fc91d4736fbbb4ace046930cf897005b5](https://stellar.expert/explorer/testnet/tx/04cf2696e0dd3ae3456771a675c5437fc91d4736fbbb4ace046930cf897005b5). The 1 XLM voucher price was not funded; actual network fee was 2,872,063 stroops versus a displayed maximum of 3,307,018.
- `node app/tests/verify-v2-browser.cjs` passed: checked RPC status, ledger, transaction hash, organizer signature, returned event ID and live contract state including organizer, vendor, price and zero funding. Raw RPC evidence and verification script were committed in 79b2f9b. The script uses generated `.proof-build` bindings and RPC transaction history, which is retained only for a limited time.
- This supersedes earlier statements that browser signing was pending. Phase 2's documented Testnet proof gate is PASS. Phase 3 remains PARTIAL: this was a dedicated local verification page, not the complete six-role consumer application flow. Phase 4 device/accessibility checks, Phase 5 reference video, and public HTTPS remain unverified. Next: independently approve and verify all application role flows, then complete the Phase 4 gates. No public URL exists.
- Local production server started with `npm.cmd --prefix app run start -- --hostname 127.0.0.1 --port 3000`. HTTP checks returned 200 for the home page and the browser-signed event's direct route; its rendered response included the confirmed organizer address. These HTTP checks do not prove a browser walkthrough or a signed application transaction.

### Additional terminal role run

- At Shane's request, repeated the six-role flow with the existing disposable Testnet CLI identities using `node app/tests/live-v2.cjs <v2-contract-id> <private-cli-config-dir> --wrong-vendor`. Output is in `evidence/v2-terminal-roles-rerun.jsonl`. These are locally controlled CLI signatures, not independent human browser approvals.
- Event `bb5e50d61308c3af526164aceb129840ea1f8fbedfeb89932c5d0e61c5634e83` and voucher `4d4cc51ee1d129e4c1a24fa1c84464456d6c44a61ce0d032f354d5010d1602b1` were created. Unilateral redemption and duplicate acceptance were rejected in simulation. [Wrong-vendor transaction](https://stellar.expert/explorer/testnet/tx/75eee8b3db44762c563f0b303ad23bfd6e98e8b52d9ca2f53fdc3dad2d5c78ca) failed; the [authorized vendor redemption](https://stellar.expert/explorer/testnet/tx/42a95b6ff7640f5be1cfce44da9357a41f6f99e3f23fe87db5609418472ea2a7) succeeded at ledger 6524893.
- A subsequent live contract read returned funded = paid = 10,000,000 stroops and available = reserved = 0; no event funds remain to reclaim. The earlier six-role run contains the independently verified vendor balance delta and expiry refund. The new run does not replace Phase 3 browser flow or independent-device evidence.

### Phase 3–4 continuation

- Commit 1ee6c88 adds cancellation to prepared transaction reviews, displays the event's committed title, description and start time, and freezes form edits until review is cancelled. Commit 8193f22 clears the prior profile and membership fields before loading a newly connected account on the join screen.
- PASS: `npm.cmd --prefix app run lint`, `npm.cmd --prefix app run test:unit`, `npm.cmd --prefix app run build`, and `npm.cmd --prefix app run typecheck` after the build. An earlier concurrent typecheck failed with missing `.next/types` files while Next.js regenerated them; sequential retry passed.
- PASS: `cargo test --lib --locked --manifest-path contract-v2/Cargo.toml -j 3` with `TWOSEATS_V2_WASM` set to the built v2 Wasm: 17 passed, including the compiled Wasm flow. The SDK's deprecated event-publishing warning remains. A tracked-file search for Stellar secret-seed and private-key PEM patterns found no matches; this limited scan is not a comprehensive secret audit.
- NOT VERIFIED: interactive cancellation, review details, and profile clearing in a real browser; full six-role app flows; phone/desktop accessibility, separate devices and networks, and HTTPS deployment. Computer Use inventory again reported its native pipe and browser host unavailable. The local production app was restarted on `http://127.0.0.1:3000`. Shane agreed to create an unfunded event through the actual app; confirmation is pending. Phase 3 and Phase 4 remain PARTIAL.

### Application-created event

- Shane reported creating an event through the actual app. Testnet RPC independently confirmed [transaction c2ea6f7fc2013dc29215d31f35beb2a18e2758c83eac3c397da295996d07ea64](https://stellar.expert/explorer/testnet/tx/c2ea6f7fc2013dc29215d31f35beb2a18e2758c83eac3c397da295996d07ea64), ledger 6525316, event `54ea9c8025c533d9e10248f10408afde86e00f652f401d629bd731f9c7711331`. The organizer's signature verified; the vendor matched the reviewed Testnet address, price was 10,000,000 stroops, funding was zero, and the actual fee was 2,893,623 stroops. Saved public metadata and the event route both returned HTTP 200. `node app/tests/verify-app-event.cjs` and `evidence/v2-app-event.json` record the chain check (commit d3f4c16).
- The event opens 2026-12-31 17:02 UTC and expires 2027-01-08 17:02 UTC. It remains unfunded; funding would create an escrow obligation and requires an explicit wallet signature. This one app action does not establish all role flows, cancellation behavior or independent-device/accessibility tests. Phase 3 and Phase 4 remain PARTIAL.

- During the live walkthrough, Shane identified that funding was hidden behind the organizer dashboard. Commit 24ea0ed adds direct funding buttons on the event page and event-creation confirmation. `npm.cmd --prefix app run build` passed; an HTTP read of the current event returned 200 with the funding button. Browser interaction still needs confirmation.

### Six-wallet application walkthrough in progress

- Shane created event `67383e8376ebe84cb10ca1af4a59f4436d4bf94a208f72aaa981f18e51bd9924` with a 1 test XLM voucher price and expiry 2026-12-31 17:10 UTC. He funded it through the app. RPC confirmed [funding transaction f05943c4136368678b648a070c91fe2995efd6000d815e073622370c94ec0f21](https://stellar.expert/explorer/testnet/tx/f05943c4136368678b648a070c91fe2995efd6000d815e073622370c94ec0f21), ledger 6525483, `fund_event` on the v2 contract for exactly 10,000,000 stroops. Live state showed funded = available = 10,000,000 and reserved = 0. The fee was 8,943 stroops. Remaining escrow must either be paid on authorized redemption or reclaimed by the organizer after expiry.
- Next: the two distinct community admins register, then the organizer approves their communities; attendees request membership and the admins approve. Pair consent, vendor redemption, device and accessibility checks remain unverified in this application walkthrough.
- Community A `8a8394cb2a40d5b78ea00d991d4736d7d72126ca8a7237e30c3d05dded543fb8` was registered through the application by admin `GAKH7W2CQIOGACPPVPEKQXUDS4SPNOEPS5WEFP7UPQYPUHECJVPT4REV`. RPC confirmed [transaction 232b36b3d37b293a22856a6609c23f8d4e79da06dc2256c683dae2aaac1b44d4](https://stellar.expert/explorer/testnet/tx/232b36b3d37b293a22856a6609c23f8d4e79da06dc2256c683dae2aaac1b44d4) at ledger 6525515 and its returned community ID; live state shows it awaits organizer approval. Fee: 2,491,198 stroops.
- Community B `1dac63eb40330f83f53b2a9e96045c305fe870399b7ae006fbf83bf66b10da85` was registered by distinct admin `GBC3ELR72GIAGNDRJSDNDKUQZFQZYFQGKGI22QU4G4XCHAADVCP7IOGI`. RPC confirmed [transaction 9eebd713467cbc79d20e09fb5f925004301f9d4ebc3bc3e00f75b950ab9e4db1](https://stellar.expert/explorer/testnet/tx/9eebd713467cbc79d20e09fb5f925004301f9d4ebc3bc3e00f75b950ab9e4db1), ledger 6525543, and the returned ID. It also awaits organizer approval. Fee: 2,491,198 stroops.
- Both communities were subsequently approved by the organizer. RPC decoded `approve_community` for the correct event and IDs in [Community A approval](https://stellar.expert/explorer/testnet/tx/8414669143822239cb5416b68a8d995331044ec3bde7024c43bd218a5e977363), ledger 6525588, and [Community B approval](https://stellar.expert/explorer/testnet/tx/c2d33d399acf3b4ff890ae4696a0cd0dd4a299a1d6e8221e066bcd0e26b2c8e9), ledger 6525596. Each fee was 4,572 stroops; both contract records now show approved.
- Attendee A `GAO2DKYKDPBD2HBF3YQ5OUIG2VW6SAG3OISNBIGBRHKXGHANEFYG4PPC` requested Community A membership. RPC decoded the correct event, community and attendee in [transaction 19e5fc6c8f075477ffc313f1d2af917cb2f75bea82a67c615de88d7a25500d69](https://stellar.expert/explorer/testnet/tx/19e5fc6c8f075477ffc313f1d2af917cb2f75bea82a67c615de88d7a25500d69), SUCCESS at ledger 6525626. The community admin must approve this request.
- Community A's admin approved Attendee A in [transaction f40e53e1064e818e2ad1e93754dd4907b321298079caa28cf228004418f704d0](https://stellar.expert/explorer/testnet/tx/f40e53e1064e818e2ad1e93754dd4907b321298079caa28cf228004418f704d0), ledger 6525661, fee 5,230 stroops. RPC decoded the intended `approve_member` arguments; live membership is approved and unused.
- Attendee B `GALAS3T5OBCIBE4CEGRA2ASW3WUQACUMXETTMLDTHYTFXUOLHMSUXJDU` requested Community B membership in [transaction f368a36695f77dd8a5dd9bf2890924bd53f03a27c2c53e2c4b704578b266d69a](https://stellar.expert/explorer/testnet/tx/f368a36695f77dd8a5dd9bf2890924bd53f03a27c2c53e2c4b704578b266d69a), ledger 6525681. The contract's join event identifies the correct event, community and distinct attendee. Community B's admin must approve it.
- Community B's admin approved Attendee B in [transaction 29dbb9961aa2e5d676b6a62f9978f70988dd3a50be9670ad48df86fd18986882](https://stellar.expert/explorer/testnet/tx/29dbb9961aa2e5d676b6a62f9978f70988dd3a50be9670ad48df86fd18986882), ledger 6525700, fee 5,230 stroops. RPC decoded the intended `approve_member` arguments; the live membership is approved and unused. Next: both attendees opt in through the app and test matching.
- Shane reported saving both attendee profiles through the app. A read-only local database check of profile existence and opt-in flags (without retrieving profile contents) confirmed both approved attendee addresses have `opted_in = 1` for this event. This checks stored state, not yet the match or invitation flow.
- Through the app Attendee A proposed pair `cc4e0238ec2cae975907146688843b9c2fbed79b2b2d12a708bac5186b1904be` to Attendee B. [Transaction 3ae041204555c20fa798a2af0154a53db64565460da1363397d9481f98d36328](https://stellar.expert/explorer/testnet/tx/3ae041204555c20fa798a2af0154a53db64565460da1363397d9481f98d36328) returned the pair ID at ledger 6525751; live state confirms the intended distinct attendees and pending status. Fee: 3,763,395 stroops. Event state still showed 10,000,000 available and zero reserved prior to second consent.
- Attendee B accepted through [transaction 1fa5a87f5d7e19976da54dcc22f839a502753b781ed8c47f4d78e83128ea7158](https://stellar.expert/explorer/testnet/tx/1fa5a87f5d7e19976da54dcc22f839a502753b781ed8c47f4d78e83128ea7158), ledger 6525772, fee 9,685 stroops. RPC decoded the intended `accept_pair` arguments; pair is Accepted, voucher Unlocked, and event state is available 0, reserved 10,000,000 stroops. Vendor `GAV663NW44P3Z3W77LTZSVP3OZ3MYKYHYEAFH7PUU4TUHTTAHHGJC2BN` had 10,000.0000000 test XLM before redemption, checked via Horizon. No payout has been asserted yet.
- The designated vendor redeemed through [transaction 92e6cb000da38cb8a10c55de1a9a1eaba339d6bebaf71cd328a20990c9c60939](https://stellar.expert/explorer/testnet/tx/92e6cb000da38cb8a10c55de1a9a1eaba339d6bebaf71cd328a20990c9c60939), SUCCESS at ledger 6525790. RPC decoded the correct `redeem` event and voucher; contract state showed voucher Redeemed and available = reserved = 0. Horizon showed vendor balance before 10,000.0000000 and after 10,000.9989225 test XLM. Adding the 0.0010775 XLM fee yields an exact 1 test XLM payout. The local receipt route returned HTTP 200 and contained the confirmed transaction hash.
- This establishes the reported six-distinct-wallet application happy path on one laptop, with chain evidence for every core approval and payout. It does not establish an interactive expiry reclaim, negative-flow UI, refresh/recovery walkthrough, mobile device, accessibility or public HTTPS. Phase 3 and Phase 4 remain PARTIAL pending those gates. The funded event has no outstanding available or reserved funds after redemption.

### Deferred checks and design handoff

- Shane confirmed that the receipt still displayed Redeemed and linked to the transaction after refresh. He cannot sign further transactions now and requested skipping the remaining checks. Expiry reclaim through the app, negative UI flows, desktop accessibility walkthrough and separate-phone checks were not completed. Prior contract-host tests and Testnet CLI rejection/refund proofs remain valid within their documented scope, but do not establish these application/device checks. Phase 3 and Phase 4 remain PARTIAL; public HTTPS remains NOT VERIFIED.
- At this checkpoint the team was waiting for the Phase 5 recording. Shane subsequently supplied it and limited the review to the landing page.

### Phase 5 landing review

Shane supplied `full (1).mp4`. [DESIGN_NOTES.md](DESIGN_NOTES.md) maps the 15.33-second clip to the landing animation and links the before and after captures. The initial local commits are `9cb7a3b` for analysis, baselines and dependencies, `c32f092` for the composition and links and `52e4256` for scroll-driven motion. No other route was redesigned. The existing Testnet wallet component is available in the landing dialog.

During development a duplicate React key, a mobile transform conflict, the gallery spacing and the abrupt gray transition were corrected. Lint caught an unused import. The first production browser test interrupted a wheel animation with a scripted scroll. It now waits for scrolling to settle. Chrome also reported a missing favicon, addressed with an original SVG in the landing metadata.

Commit `04eed06` refined the fade, poster spacing and tab icon. Commit `bac083b` added repeatable browser checks and screenshots.

| Command from repository root | Result |
| --- | --- |
| `npm.cmd --prefix app run test:unit` | PASS for existing unit suites during landing work |
| `npm.cmd --prefix app run build` | PASS for production webpack build |
| `npm.cmd --prefix app run typecheck` and `npm.cmd --prefix app run lint` | PASS |
| `npm.cmd --prefix app run start -- --hostname 127.0.0.1 --port 3000` | Local preview at [127.0.0.1:3000](http://127.0.0.1:3000/) |
| `node app/tests/landing.mjs --capture` | PASS in installed Chrome, no recorded console or page errors. Omit `--capture` to leave the screenshots unchanged. |

The landing checks cover overflow, heading placement and reduced motion at 1280×800, 360×800, 768×900, 844×390 and 320×640. At 1280 and 360 px they also check the menu links, Escape and focus return, wallet panel, pause/resume, rolling letters, all three steps, gray transition, gallery, final links and return to top. A separate check loaded the static reading order with JavaScript off. Desktop and narrow captures were reviewed visually.

Shane approved extending the landing design to other screens on December 31. The recording alone cannot establish precise input speed or easing.

### December 31 · Shared wallet and all screens

The local production preview is at [TwoSeats](http://127.0.0.1:3000/). The event directory also returned HTTP 200. All 17 routes keep their separate workflows. The landing layout informed the new header, art, type, actions and motion. One Connect wallet button opens the browser and mobile choices. A disconnected action opens that dialog and requires a retry after connection.

| Local commit | Scope |
| --- | --- |
| `53f9642` | Seven original views at two widths |
| `16c74bc` | Shared wallet dialog, navigation, visuals and invalid-link handling |
| `9433934` | Live discovery, direct actions, event setup and financial reviews |
| `be6762a` | Communities, membership, opt-in, matching, invitations, voucher, vendor, receipt and Help |
| `a3c18a6` | Prior-day discovery and extension detection |
| `f8a37c8` | Mobile action order, approved communities and browser checks |
| `7efe697` | Community toggle regression and [review screenshots](DESIGN_NOTES.md) |

The first production run timed out waiting for Varial in Chrome without an extension. The app now reads a selected provider only after a connection choice, and the chooser reports an unavailable extension. The previous event was beyond the first 10,000 ledgers. Three bounded ranges recovered its listing, both approved communities and both receipt links. The community toggle test initially reused the opening label after expansion. The corrected test closes it by its new label and checks the collapsed state.

| Command | Result |
| --- | --- |
| `npm.cmd --prefix app run lint`, `npm.cmd --prefix app run typecheck`, `npm.cmd --prefix app run test:unit`, `npm.cmd --prefix app run build` | PASS including disconnected chooser checks and dynamic event discovery |
| `node app/tests/landing.mjs --capture` | PASS at five viewport sizes, reduced motion, static fallback, navigation and dialog focus |
| `node app/tests/screens.mjs --capture` | PASS for 16 further routes at widths 1280, 360 and 320, with reduced motion. Checked listing controls, ID input and errors, community lookup, browser extension absence, HTTP mobile restriction, wallet choice from a disconnected action, accepted invitation, redeemed state, absence of repeat redemption, receipt reload and invalid event route. No recorded Chrome errors. |

Read-only Testnet regression used event `67383e8376ebe84cb10ca1af4a59f4436d4bf94a208f72aaa981f18e51bd9924` and pair/voucher `cc4e0238ec2cae975907146688843b9c2fbed79b2b2d12a708bac5186b1904be`. The receipt still showed Redeemed and linked to [acceptance](https://stellar.expert/explorer/testnet/tx/1fa5a87f5d7e19976da54dcc22f839a502753b781ed8c47f4d78e83128ea7158) and [vendor redemption](https://stellar.expert/explorer/testnet/tx/92e6cb000da38cb8a10c55de1a9a1eaba339d6bebaf71cd328a20990c9c60939). The original payout and fee evidence above remains historical. No new transfer or wallet signature occurred.

**NOT VERIFIED** — New six-role signatures, rejection and expiry reclaim through the redesigned app, physical phone, assistive technology walkthrough, independent networks and public HTTPS. When available, use Connect wallet in a Varial-enabled Testnet browser and repeat the six-role flow with a new event plus a separate funded expiry test. Public release requires separate approval, an HTTPS origin with persistent storage, a matching Reown allowlist and a real phone for the mobile signature. No repository push or deployment was performed.

## Phase 5 follow-up for profile navigation, 31 December 2026

Local commits `06f30f9` (dropdown and tabs), `d005d53` (session checks, SQLite discovery and live reads), `8f71b0f` (browser regression and captures). Existing specification edits and unrelated test files remain untouched.

| Check | Result |
| --- | --- |
| `npm.cmd --prefix app run lint`, `npm.cmd --prefix app run typecheck`, `npm.cmd --prefix app run test:unit`, `npm.cmd --prefix app run build` | PASS. Replaced an ES2024 grouping call after the initial ES2022 test compile failed. |
| `node --env-file=app/.env.local app/tests/activity.mjs` | PASS at ledgers 6536389–6536391. Queried the server reader for six public wallets on Testnet. Both admins saw their own communities, both members saw their approved event and community, and only the two participants had the invitation in their respective lists. Both participants and the vendor saw the redeemed 1.0000000 test XLM voucher. |
| In-memory SQLite cold discovery with real RPC, followed by incremental refresh | One scan reported incomplete history. Two subsequent cold scans and refreshes recovered nine distinct lookup rows for the walkthrough event without duplicates, through ledgers 6536394 and 6536397. Failed ranges leave the checkpoint available for retry. |
| `node app/tests/profile.mjs --capture` | PASS at 1280, 360, 320, 844, 401, 431 and 901 px. Fixed a header wrap at 901 and a small icon before rerunning. Checked keyboard navigation, dismissal, tabs, reload and wallet chooser. An unsigned request with the real attendee address returned 401 and no-store. |
| `node app/tests/landing.mjs`, `node app/tests/screens.mjs` | PASS on the local production build, including the existing 16 inner routes, profile trigger presence, live receipt reload and transaction links. |

Event `67383e8376ebe84cb10ca1af4a59f4436d4bf94a208f72aaa981f18e51bd9924`, invitation and voucher `cc4e0238ec2cae975907146688843b9c2fbed79b2b2d12a708bac5186b1904be`. [Acceptance](https://stellar.expert/explorer/testnet/tx/1fa5a87f5d7e19976da54dcc22f839a502753b781ed8c47f4d78e83128ea7158) and [redemption](https://stellar.expert/explorer/testnet/tx/92e6cb000da38cb8a10c55de1a9a1eaba339d6bebaf71cd328a20990c9c60939) are historical. No new transaction, balance change, push or public deployment.

**NOT VERIFIED** — Signed-in profile rendering in a real wallet browser and physical phone use. To check locally, open [My Vouchers](http://127.0.0.1:3000/profile?tab=vouchers) in the Varial browser with either attendee on Stellar Testnet. If requested, review and sign the free login message. Open the redeemed voucher, then check the corresponding Sent or Incoming invitation. The outstanding Phase 3–5 gates above remain open.

## Phase 5 UX refinement · 31 December 2026

**PARTIAL — implementation and CLI proof passed, human browser gates open.** See [onboarding report](docs/phase5-onboarding-report.md) for the before/after measurements, IDs, captures, failures and human checks. Phase 0–2 evidence stands. Phase 3–4 device and signature gaps remain. Phases 6 and 7 have not started. No deployment, push, mainnet or paid service. The local production build is at http://127.0.0.1:3000 while running.

Baseline `c9a8949` on main. Read the seven current workspace specs, [provided addendum](docs/phase5_onboarding_ux.md) and existing video notes. The versioned contracts, deployed instance, auth challenges and escrow are unchanged. Updated the affected sections of `docs/screens.md` and `docs/phases.md` in place. Both already contained Shane’s replacement specs, so those two working copies stay out of commits. Other pre-existing edits and untracked tests remain untouched.

| Local commit | Files and scope |
| --- | --- |
| `f485128` | Stellar onboarding/session helpers, shared transaction review, event and community links, registration, join, matching and account checks on session/profile/match APIs |
| `aace3b4` | Admin roster API, approval queue, shared organizer review, community dashboard, invite QR, Help and styles |
| `4c055b4` | Recovery on stale decisions, review guard, automated onboarding, browser and signed API checks |
| `fcab3d5` | Testnet proof and readback scripts, public transaction logs and [29 screenshots](evidence/onboarding/) |

### Commands and evidence

- **PASS** with Windows GNU Rust 1.99.1, CARGO_HOME set to `.tools/cargo`. Direct Cargo Wasm build rejected without the required CLI. With CARGO_TARGET_DIR set to `.tools/v2-wasm-target`, ran `.\.tools\stellar.exe contract build --manifest-path contract-v2/Cargo.toml --locked`. Unset that target override and set TWOSEATS_V2_WASM to the absolute path of `.tools/v2-wasm-target/wasm32v1-none/release/twoseats_v2.wasm`. Ran `cargo test --lib --locked --manifest-path contract-v2/Cargo.toml -j 3` with 17/17 passing. Existing deprecated SDK publish warning. Wasm SHA-256 `7056ae08e79c14a62a8baa9fb207d565588faa0fab43f8d3f5139f32b3724640` matched Testnet contract `CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV`.
- **PASS** for `npm.cmd --prefix app run lint`, `npm.cmd --prefix app run typecheck`, `npm.cmd --prefix app run test:unit`, `npm.cmd --prefix app run build`, `node app/tests/deployment-live.cjs` and `node --env-file=app/.env.local app/tests/activity.mjs`. Checked changed sources and proof logs for Stellar seed and private key markers. No matches in that limited search.
- **PASS** for `node app/tests/landing.mjs`, `node app/tests/screens.mjs`, `node app/tests/profile.mjs`, `node app/tests/onboarding-browser.mjs --capture` and a subsequent keyboard-enabled rerun. Desktop and narrow Chrome only. OpenCV decoded both final member dashboard QR screenshots to the clipboard URL. Earlier desktop scaling failed that check.
- **PASS** for the six disposable Testnet accounts. With approval for new events only, ran `node app/tests/live-v2.cjs <contract> <local-cli-config> <mode>` with `--onboarding`, `--negative`, `--insufficient` and `--partial`. Used 4 of the allowed 6 test XLM in new pools, plus network fees. A CLI path quoting error occurred before signing. Corrected the path and continued. The existing proof build used the same v2 bindings. Future runs use the unit compile output to also record submission time bounds. No further signed transactions were made for that logging change.
- **PASS** for `node --env-file=app/.env.local app/tests/verify-onboarding.mjs`. Rechecked 29 transaction outcomes, ledger fees, both event balances, both vouchers and the interrupted approval sequence. [Vendor payout](https://stellar.expert/explorer/testnet/tx/d6abcabf2719ebc23bb5298c1bf224ab43bbd61fee4470ba199c1e9cd294254d) was 1 test XLM. [Refund](https://stellar.expert/explorer/testnet/tx/233228ee77e5098000a7635f043a11cc1ed93a0b3ba0076bf5d3d040b8f34bfa) was 3 test XLM. Both funded events had zero remaining available and reserved. The initial partial-queue test lacked a contract environment setting. Resumed only the verified unfunded test event. One unconfirmed request remained NOT_FOUND beyond the SDK time bound and was absent from membership state. Retried only that request. A subsequent wrong-admin failure on the second approval preserved the first and a correct retry succeeded.
- **PASS** for `node app/tests/profile-http-live.cjs <local-cli-config> ca7b65c24b6161f1812ab4b73fb33d381158271c201595afb2739644ca847faa a738b12a7b14dcb6898edb56ece50a7ef79b2571fe9036b1201ee981c2576b5c` against an isolated database and origin http://127.0.0.1:3042 with fresh signed CLI challenges. This historical event expires. Future tests need fresh eligible memberships.

**BLOCKED** on the revised human Varial walkthrough, declined-signature retry, wallet account switch and mobile HTTPS return. Shane confirmed he cannot sign now and lacks a separate phone and approved HTTPS test origin. Use the [manual checklist](docs/phase5-onboarding-report.md#checks-and-handoff) with fresh independent roles when available. Keep Phase 6 on hold until the Phase 5 checks pass.

## Phase 6 Public Testnet release

Shane authorized the GitHub push and Vercel + Render deployment with the Phase 5 wallet and phone checks outstanding. The first push preserved history through `19a13ac`. Scanned 482 reachable blobs for common key, token and credential patterns before pushing. Kept existing uncommitted files local. No public transaction or external-device pass is claimed.

- Added an isolated Postgres option for free Render hosting. SQLite remains available locally. All session, metadata, activity, profile and rate-limit operations now await storage. Database binding and single-use challenges are retained.
- PASS locally for `npm.cmd --prefix app run lint`, `npm.cmd --prefix app run typecheck`, `npm.cmd --prefix app run test:unit` including concurrent challenge redemption. The live checks follow below.

### Production deployment on 31 December 2026

[Public frontend](https://twoseats-shane2512.vercel.app) | [API health through Vercel](https://twoseats-shane2512.vercel.app/api/health) | [Direct Render health](https://twoseats-api-shane2512.onrender.com/api/health) | [Public GitHub origin](https://github.com/shane2512/Twoseats)

- PASS. GitHub main is connected to both providers. Both built the committed `app` directory. The public root returned HTTP 200 without hosting credentials. Visiting the Render root redirected to the frontend. Both health endpoints reported Testnet, the canonical frontend and contract `CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV`. Health checks verify database binding. Separate ledger reads verify RPC access.
- `5af90d6` introduced durable hosted storage, transactional rate limiting and session tests. `d790c9b` introduced routing, readiness and verified server-rendered metadata. Initial Vercel deployment `dpl_Enh1ysWNRxWygXscgDXT2njrYJB8` and Render deploy `dep-dcr7p5ec6qcc738p47rg` exposed a WalletConnect cancellation failure. `2f4f3c7` fixed it and added release regressions. Production Vercel `dpl_B8jmnhTAWGq4zmJJLHDmxujHViuw` was READY and Render `dep-dcr86o0m7kps73b107pg` was live at **2f4f3c764111cda288650f35d447d69e523fe755**. The subsequent report and screenshot commit can be located with `git log -1 --oneline -- evidence/phase6`.
- Vercel Hobby project `twoseats-shane2512` uses Next.js, Node 26.x, `npm ci --include=dev` and `npm run build`. Set the public v2 address, Wasm hash and WalletConnect project ID on both services. Only Vercel uses `TWOSEATS_BACKEND_URL=https://twoseats-api-shane2512.onrender.com`. Render free service `srv-dcr7p56c6qcc738p441g` in Singapore runs `npm ci --include=dev && npm run build` and `npm run start -- --hostname 0.0.0.0 --port $PORT`. Only Render receives the private Postgres URL in `TWOSEATS_DATABASE_URL` and `TWOSEATS_ORIGIN=https://twoseats-shane2512.vercel.app`. Leave `TWOSEATS_DB_PATH` unset on both hosts. No paid resources selected.
- **Storage deadline**. Render free Postgres 17 `twoseats-testnet` expires **2027-01-30 15:58 UTC** according to the provider. Before then export privately, restore to approved durable storage, change only Render's database URL, redeploy and verify the binding, profiles and published metadata. Do not commit a dump. Until migration, free service idle starts and database expiry remain availability risks. [Render's limits](https://render.com/docs/free).
- PASS. Copied just the existing walkthrough's public event and Alpha and Beta descriptions by signed API session after checking each hash against live contract state. Re-read and rehashed all three after deployment of the fix. The HTML event description and both approved names survived. No private local records migrated. Pre-existing uncommitted docs and tests remain local, so GitHub's spec files may lag the working copy.

### Verification evidence

- PASS. Local production build and screen regression. `node app/tests/deployment-live.cjs` verified the deployed Wasm hash and mismatch behavior. `node --env-file=app/.env.local app/tests/activity.mjs` verified the local six-role index. `node --env-file=app/.env.local app/tests/verify-onboarding.mjs` rechecked the prior 29 transaction outcomes and partial approval recovery.
- PASS. `node app/tests/public-session.cjs <disposable-cli-config-directory>` verified six different Testnet keys with real signed challenges through Vercel and Render. The first run read ledgers 6541902 through 6541913. The post-fix run read 6542235 through 6542247. Anonymous, wrong-origin, wrong-admin, mismatched-wallet and replay requests failed. Verified host-only Secure HttpOnly SameSite=Strict cookies, roster access, role-specific voucher visibility, sign-out and token revocation. These are message signatures only.
- PASS. The [previous desktop receipt](https://twoseats-shane2512.vercel.app/events/67383e8376ebe84cb10ca1af4a59f4436d4bf94a208f72aaa981f18e51bd9924/receipts/cc4e0238ec2cae975907146688843b9c2fbed79b2b2d12a708bac5186b1904be) displayed Redeemed on reload and linked to [actual settlement](https://stellar.expert/explorer/testnet/tx/92e6cb000da38cb8a10c55de1a9a1eaba339d6bebaf71cd328a20990c9c60939). In the separate Phase 5 CLI proof, event `7e37a8b9509d282b7dad2a8071cc475d5767873314aa20eb2a731971ea7d2af6` paid [1 test XLM](https://stellar.expert/explorer/testnet/tx/d6abcabf2719ebc23bb5298c1bf224ab43bbd61fee4470ba199c1e9cd294254d) for pair and voucher `3b05d0346299180752c01b3a2807bf256cb14d8c2ecaa8065d18356cefe56f29`. Event `88e9e71407e8579f55a833195336d956100d8c860d3892a09f2db39a9c779b74` returned [3 test XLM](https://stellar.expert/explorer/testnet/tx/233228ee77e5098000a7635f043a11cc1ed93a0b3ba0076bf5d3d040b8f34bfa). Both had zero available and reserved. These earlier transactions were rechecked. No new on-chain writes, spending or contract changes in Phase 6.

### Browsers and device gate

- PASS on one laptop. With `$env:TWOSEATS_TEST_ORIGIN='https://twoseats-shane2512.vercel.app'` and `$env:TWOSEATS_BROWSER='msedge'`, `node app/tests/screens.mjs` passed the 15 public screens including the new event form, wallet selection, lookup, matching, pair, voucher, receipt reload and help. Local Chrome also passed. Public Chrome `node app/tests/profile.mjs` passed menu navigation and anonymous access checks at seven widths after a navigation timeout on the initial run.
- PASS with network caveats. Public Edge `node app/tests/onboarding-browser.mjs` passed at 1280 and 360 CSS pixels using HTTP/1.1. From the event, registration and joining each took two clicks and one route change to the wallet chooser. The direct invite took one click and zero route changes (68 ms desktop, 65 ms narrow after loading). Organizer review, admin wallet choice and matching each took one click. This measurement includes **zero wallet approvals**. Checked duplicate, invalid, mismatched and expired links, keyboard focus, invite return, QR display and cancellation. Chrome `node app/tests/landing.mjs` passed five sizes, reduced motion and the static fallback with the same transport setting.
- Separate Playwright checks in Chrome 1280 and Edge 360 used the public invite. Each generated and cancelled two genuine WalletConnect pairing requests, kept the URL, signed a server challenge with a disposable CLI identity, verified browser-managed HttpOnly cookie persistence on refresh and sign-out, then opened the prior receipt. An OpenCV decode of the [invitation screenshot](evidence/phase6/invite-chrome-1280.png) matched the exact HTTPS link and both IDs. [Desktop join](evidence/phase6/join-chrome-1280.png), [narrow join](evidence/phase6/join-msedge-360.png), [desktop receipt](evidence/phase6/receipt-chrome-1280.png) and [narrow receipt](evidence/phase6/receipt-msedge-360.png). These were browser contexts on the same computer. No pairing secrets were saved.
- FAIL on some runs. Initial mobile cancellation left the QR visible because the SDK method did nothing. Fixed in `2f4f3c7` and verified after release. Some default Chrome and Edge navigations timed out after 60 seconds, including the landing page and directory. Observed connection resets and one stalled font request. Disabling QUIC alone did not resolve it. Diagnostic runs passed for the landing page and onboarding with Chromium launch arguments `--disable-quic --disable-http2`. One HTTP/1.1 screen run timed out waiting for a QR. The full screen suite subsequently passed with normal Edge settings. No browser security warnings were bypassed. The intermittent transport failure remains unresolved.
- **NOT VERIFIED** and needed to close Phase 6. Use [Create an event](https://twoseats-shane2512.vercel.app/events/new) on Testnet with a real organizer and vendor, two community admins and two attendees. Verify the production origin in Reown, open one community QR on an independent phone over mobile data, confirm the correct event after wallet return, decline a prompt and retry. Capture transaction links for a fresh funded event, admin approvals, member requests, opt-in and both consents, one vendor redemption and duplicate denial, plus a separate expired funded event reclaimed by its organizer. Record wallet prompts, device/network, restart and balance evidence without signing secrets. QR generation alone cannot prove pairing, late approval behavior, human consent or phone return. Keep Phase 7 pending.

## Phase 7 release checks and community navigation

**PARTIAL · 1 January 2027.** [Audit, PRD matrix, reproduction commands and next actions](docs/phase7-audit.md). Shane excluded demo and submission preparation. The December audit began at `5273cf6`. No new production contract or database migration.

| Area | Commits and result |
| --- | --- |
| Earlier checkpoints | Phase 0 `8f07d4b`. Phase 1 v1 `29cada7` through `91f9624`, v2 `702a82e` through `780e25c` and `a0ef732`, `787a441`. Phase 2 `73d1275`, `1c1bd82`, `d06edc1`, `522489e`, `5ad2171`. |
| UI and verification | Phase 3 `94d3e4b`, `e23fdfe`, `51478c6`, `df91f10`. Phase 4 `47df708`, `1ee6c88`, `8193f22`, `06b4396`. Phase 5 `9cb7a3b` through `19a13ac`. Phase 6 `5af90d6`, `d790c9b`, `2f4f3c7`, `5273cf6`. |
| Phase 7 contract and dependencies | `4efc96a` authorization and failed transfer regression, `483ca3b` patched npm dependencies, `d73ee1b` locked Rust patch. PASS 19 v2 tests per mode, 7 legacy, byte-identical Wasm, npm audit clean. Three transitive host advisories remain. |
| Sessions and ledger evidence | `1017694` sign-in validation and opt-in checks. `c03024e` live reconciliation, membership proof and ledger-aware browser tests. PASS six signed public API sessions at 6542863–6542876. Ten new receipts verified by `node --env-file=app/.env.local app/tests/verify-release.mjs`. |
| Community navigation | `9459a96` direct registration, copy action and role guidance. `c5b0e37` closed-event history and explicit matching opt-out. Both published via GitHub main. [Vercel](https://twoseats-shane2512.vercel.app) `dpl_414xJzG2tdGJi2SG2SBHMaP2fsfV` READY and Render `dep-dcrkgojncjis73bqia90` live at `c5b0e37`. Both API health checks returned the expected Testnet binding. |

The [expired reclaim](https://stellar.expert/explorer/testnet/tx/08559dd6427b1ecca7a21dbb1a10e4094e72ac7dc3f11434fa9a8eff3ace1bf7) returned 3 test XLM to its organizer, 98,909,476,184 → 98,939,467,561 stroops after 8,623 fee. The [separate unfunded event](https://stellar.expert/explorer/testnet/tx/56d1acd84a2425eda001e52d9dbe267aa547145d69c83ae7ca2ff8f066c7ce00) approved two groups and two attendees. No new voucher or payout. The 31 December zero-liability snapshot was superseded by a read on 1 January. `node --env-file=app/.env.local app/tests/escrow-live.mjs` at 6552250–6552252 found 19 recent events, 20 test XLM outstanding, 20 held. No January writes.

PASS local lint, types, unit tests, production build, 16 screen routes, closed invitation checks, profile menu and activity for all six historical roles. The active event's description was missing from the local database. Verified the event ID fallback locally and the exact public title over HTTPS. Public Chrome reached the live registration wallet chooser from My Communities at 1280 and 360 px. Public Edge profile navigation passed seven widths. Public Chrome also passed the full 16-route screen suite including the registration clipboard test.

Signed browser registration, history and matching opt-out with a connected wallet, deliberate refusal, separate phone and network, end-to-end public settlement and refund remain NOT VERIFIED on the latest release. Previous evidence remains scoped to its original release. An approved on-chain membership cannot be removed on v2. Back up and migrate the private Render database before 30 January 2027 at 15:58 UTC.

### Registration validation fix · 1 January 2027

Commit `0a170c5` fixes the community form's empty description being rejected before a wallet preview. The previous disconnected browser check stopped at wallet selection and missed this error. Reproduced with a valid name and an empty description in `node app/tests/metadata.cjs`. Only the community description now accepts an empty string. Event descriptions, required names, character and length limits, sign-in checks and existing metadata hashes are preserved.

PASS after the fix. Ran `npm.cmd --prefix app run` with `test:unit`, `lint`, `typecheck` and `build`. Ran `node app/tests/metadata-http.cjs` on an isolated loopback production server with a fresh SQLite database on port 3040. Verified anonymous denial, authenticated save, matching metadata hash and readback. A read-only Stellar Testnet registration simulation against the intended event and public admin address produced an unsigned fee preview at ledger 6552581. No transaction was submitted. Final wallet confirmation still requires the admin.

### Varial mobile handoff · 1 January 2027

Commit `f8f18f5` adds **Connect wallet → Mobile wallet → Open Varial** on the [public site](https://twoseats-shane2512.vercel.app). Vercel production `dpl_FvbaschtjUaXzs28huW3yfyhYFXK` READY and Render `dep-dcrlaatbedkc73d9tjm0` live at this revision. The app uses Varial's registered Stellar WalletConnect redirect. Desktop extension, QR and manual copy remain available. Inside Varial the mobile hint hides the extension and QR. The marker cannot grant access. Testnet account, session, method and signing checks still apply.

PASS. `npm.cmd --prefix app run test:unit`, lint, typecheck, production build and `node app/tests/screens.mjs` locally. Local browser refused HTTP pairing. Public Chrome at 360 px generated a real WC v2 request and native link, showed the QR and cancelled without connecting. A separate isolated browser test supplied only the Varial browser marker. The first Edge run timed out waiting for the dialog and Chrome timed out navigating. Edge over HTTPS with HTTP/1.1 after load passed the in-app layout, real pairing URL shape, no QR, no horizontal overflow and cancellation. No pairing link was saved or published.

NOT VERIFIED on a physical phone. In Varial select Testnet, open the public site, tap Mobile wallet then Open Varial, verify the exact site and account, approve and return. Check reconnect and signed message and transaction separately. If the handoff is blocked, copy the link into Varial's scanner. Do not send the link or a screenshot of the QR. No signature or ledger write was performed in these checks.

### Android Chrome sign-in and button alignment · 1 January 2027

Shane reported that **Sign in to find people** remained at “Checking your wallet session” on Android Chrome. Previously that status covered the session lookup, WalletConnect approval and profile read. Only the initial pairing had a link to open Varial. The exact step that stalled on the phone remains unknown.

- `ee62aa6` separates session, message, signature verification and profile loading. WalletConnect message and transaction requests have an explicit **Open Varial** handoff for the already paired wallet, with no pairing data in that link. **Stop waiting** discards a later response locally. Decline any stale wallet prompt before retrying. Session reads time out after 30 seconds and the app stops waiting for a signature after two minutes. The wallet may still show an old request. Verify the origin, Testnet account and message before signing.
- `6f23eca` anchors action arrows to the leading edge and limits the hover animation to fine pointers. At 360 px the four event actions previously had left insets of 55, 40, 68 and 67 px. All four now measure 4 px with the SVG centered in its circle.
- PASS locally. Ran npm typecheck, lint, test:unit and production build, then `node app/tests/wallet-config.cjs` with the expanded isolated request lifecycle tests and `node app/tests/screens.mjs` across 16 routes. Isolated dialog checks covered pending, sent, cancellation and Escape at widths 320, 360, 390 and 430. Unit fixtures checked duplicate requests, rejection, session changes, late responses, unsupported signing and wrong network. No wallet or signature fixtures in the product.
- NOT VERIFIED on the physical Android device. Reload the original matches tab with Varial on Testnet. Sign in, tap Open Varial, review the free TwoSeats authentication message and return to the same Chrome tab. Check that Display name appears. If stuck, note the exact progress label. Keep signing details, pairing codes and session data private.

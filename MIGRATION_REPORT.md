# Migration report

## Audit

On the existing main branch at 12d95f6, the v2 documents and prior Phase 2 work were already uncommitted. Preserve those edits and the v1 Git history. The old deployed contract is CAGPEQ66JCWPHJIPOVWWFHECAJXPVQ4VQG43HIT2MT3XJMTDJADT6X3O on Testnet. Its Wasm SHA-256 is 0c651ff602b7a73d5d0c96c82e065f54399d4809e40a064c565be3861b8d1972. It must remain separate from the incompatible event/voucher model.

Phase 0 and v1 Phase 1 are evidenced by commits 8f07d4b through 91f9624. On this audit, cargo test --lib --locked --manifest-path contract/Cargo.toml -j 3 passed all seven tests. The existing Wasm hash matches the recorded build. These are v1 results.

Phase 2 used five local Testnet identities. The recorded settlement transferred 35,802,467 stroops before the provider fee in transaction c90a351838bbb4d23f77e9d4a43a720b9555bb1b6d11aff4e8baa99b48acbce7. The expired booking independently refunded 23,456,789 stroops in f2e67a67e7c6b2bcb7a51e47812e8fe7621a71475f8eb757c3bb1e4bb3dd5e32 and 12,345,678 stroops in 63fc1c6b04cfdf8b0d547075dfa43719bae02398ad381194b1553d6fbb73b9f0. RPC reads during this audit confirmed the settlement booking settled and both expiry shares reclaimed. Another recorded booking is unfunded. The prior script recorded a zero contract balance after refund; this does not prove the absence of any other unknown liabilities. Preserve the old contract and its recovery path.

## Mapping

| Classification | Existing work | v2 treatment |
| --- | --- | --- |
| Unchanged or reusable | Pinned Rust, Soroban SDK, Stellar CLI, React/Next, TypeScript and real Testnet wallet client | Retain and reverify integration. |
| Unchanged or reusable | Testnet-only guard, asset transfer and auth patterns, persistent storage, rollback and expiry test patterns | Reuse concepts with v2 liability tests. |
| Must adapt | v1 bindings, wallet transaction client, evidence scripts and test wallet page | Bind to the separate v2 contract and six roles. Existing uncommitted files are preserved. |
| Must adapt | Booking state and escrow | Implement event budgets, communities, membership, pair consent, vouchers and sponsor refund in a separate contract. |
| Obsolete for v2 | Club-funded mentor clinic, provider confirmation, learner nominations and v1 transaction evidence | Retain for v1 recovery and history, never label as v2 proof. |
| Unverified | v2 contract, live six-role voucher, private profile backend, browser wallets, mobile, public HTTPS | All remain open. |

At the initial audit there was no production frontend or profile backend, and the existing screen was a local wallet proof page. Subsequent v2 deployment and implementation evidence is maintained in BUILD_REPORT.md.

The unverified row describes the initial audit. Since then a separate v2 contract, live CLI six-role payout and refund, and a Varial browser-signed unfunded event have been verified. Full application role flows, phone use, independent device checks and public HTTPS remain unverified. Current transaction identifiers, balance evidence, implementation commits and next actions are recorded in BUILD_REPORT.md. Original v1 contract and recovery evidence remain preserved.

## Landing review checkpoint

The later six-wallet walkthrough on one laptop reached redemption and Shane confirmed the receipt survived refresh. See [BUILD_REPORT.md](BUILD_REPORT.md) for the event, pair, voucher, payout and open application checks. Only the v2 landing route has been redesigned. It reuses the existing wallet panel and links to discovery, ID lookup, creation and Help. Contract code, deployed instances, escrow, databases, wallet signing and separate role screens are unchanged. No transaction was submitted during the landing review.

## December 31 · Remaining screens

Shane approved the remaining design work. All 17 routes now share the landing design and a single wallet chooser. Event discovery runs on request. The recent-record queries cover three adjacent ledger ranges to recover prior-day entries. The v1 and v2 contracts, storage, Testnet deployment, signature checks and role-specific routes are preserved. No new chain write or data migration was performed. See [design notes](DESIGN_NOTES.md) for screen captures and [the build report](BUILD_REPORT.md) for retest scope.

## Phase 6 hosting migration

The public [Testnet app](https://twoseats-shane2512.vercel.app) retains the separate v2 contract and Wasm. Local SQLite stays bound to loopback. Public storage starts with an isolated Render Postgres database bound to the production origin and v2 address. Only the published walkthrough event and its two approved community descriptions were copied through the authenticated metadata API after matching their contract hashes. No profiles, session tokens, signing credentials or v1 funds were migrated. Other historical listings may show IDs or unavailable descriptions. See [release checks](BUILD_REPORT.md#phase-6-public-testnet-release) for deployment identifiers, the database expiry and remaining gates.

## Phase 7 verification

The [audit](docs/phase7-audit.md) records hosted checks, the organizer refund and the unfunded v2 community check. The public API also received the verified descriptions for that event and two groups. Neither contract was replaced. No v1 balance or identity was reused for a v2 deposit. Community history uses ledger time and event state. Switching views preserves the original membership, metadata and voucher records. No database migration is required.

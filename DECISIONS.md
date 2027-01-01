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

## v2 migration

- Keep v1 deployed escrow and source untouched. The event and voucher schema is implemented in a separate package and Testnet contract. Pair and voucher share one ID, with a voucher valid only after the pair reaches accepted state.
- On Testnet, the event contract is CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV with Wasm hash 7056ae08e79c14a62a8baa9fb207d565588faa0fab43f8d3f5139f32b3724640. Client transaction preparation and signing verify both the Testnet passphrase and configured deployed Wasm hash.
- Use SQLite on an explicitly configured persistent path for public hash-addressed metadata and private profiles. Bind each database to the exact configured origin and contract to prevent cross-deployment session/profile confusion. Use SEP-53 signed, expiring, nonce-bound wallet challenges and HttpOnly, SameSite cookies. A production host must provide persistent storage and HTTPS. SQLite is a single-node choice; multi-node deployment requires a shared transactional backend.
- The first 10,000-ledger search missed the prior day's active event. Read three adjacent ranges of up to 10,000 ledgers each for recent events, registration, membership and receipt links. Each query returns at most 100 records. Direct event and community IDs still work independently of the bounded lists. [Stellar RPC getEvents](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getEvents) describes range bounds and retention.
- Matching reads only opted-in profile records and rechecks current chain membership and voucher use. Interests and availability stay off chain. This does not prove identity or guard against multiple accounts controlled by one person.
- The Varial extension adapter supports desktop wallet signing. The mobile WalletConnect path requires a project ID and approved HTTPS origin, and remains unverified on a real device. The requested Phase 5 visual inspiration gate remains mandatory.
- Shane supplied the Phase 5 recording and requested a landing-only review before any other redesign. The recording ends during the gallery and shows no phone view, so the final action and portrait layout are adaptations. On December 31 Shane approved extending the landing design to every route. Use short entrance animations with native scrolling around forms, fee reviews and confirmations. Keep the deferred Phase 3 and 4 checks open.
- Use one Connect wallet button and a native dialog for both providers. Remember a chosen provider in the current tab. Disconnected actions open the chooser and require an explicit retry. Choosing a wallet alone cannot request a message or transaction signature.

- Profile history requires an authenticated wallet session. The selected account header only checks for mismatches. The session determines whose records the server reads. Reuse the existing wallet challenge, provide explicit sign-in and keep private profile fields out of history.
- Store public discovery keys from the configured v2 contract in the deployment-bound SQLite database. Refresh on demand and read current roles, membership, pair and voucher status from Testnet. Only approved memberships enter Joined events. My Events also includes organizers, vendors, admins and pending requests. Records outside RPC retention before indexing can be absent. Keep direct links and show a retry when reads fail.

### Phase 5 UX refinement

- An invite is an event-scoped link. Reuse the join route, verify the pair of IDs, show validated metadata or shortened identifiers and require a separate attendee signature. A pending or unapproved community has no invite control. Contract v2 has no rejected-community flag. Only member requests can be rejected. A missing member record alone cannot prove why it disappeared.
- Use the current origin for both copy and QR. Loopback is a labeled development preview. Public mobile use requires HTTPS. Retain URL context through connection and reload. Approval leads to the matching screen without changing opt-in or signing automatically.
- Preview Testnet fees on valid input before the explicit submission. Check membership again before joining. Reuse an existing signed session only for the same selected wallet. Every member decision remains individually signed. The [Stellar transaction model](https://developers.stellar.org/docs/learn/fundamentals/transactions/operations-and-transactions) permits a single smart contract operation per transaction and the deployed contract accepts one member at a time. Stop a queue at uncertainty, increased fee, changed request or rejection. Refresh against the ledger before retry.
- Preserve the existing contract, database binding and phase gates. The extra CLI proof uses only the authorized disposable identities. The previous laptop walkthrough and the new CLI run do not establish revised browser signatures or mobile usability.

## Phase 6 hosting and scope

- Shane explicitly authorized publishing to shane2512/Twoseats and starting Phase 6 while the earlier phone and browser signature checks remain open. Preserve those outstanding gates. Use the existing main history and leave pre-existing uncommitted work on the laptop.
- Use Vercel Hobby for the UI and a free Render API in Singapore. Route API requests through the frontend origin to preserve host-only Secure, HttpOnly, SameSite=Strict cookies. Keep the exact Origin check for writes. The service redirects UI visits to the canonical site.
- [Render free web services](https://render.com/docs/free) discard local files on restart. Keep SQLite for local use and use an isolated free Postgres instance with external IP access disabled for the public site. Never connect an unrelated database. Expiry requires migration before 2027-01-30 15:58 UTC. No automatic paid upgrade.
- Use only existing disposable accounts for validated authentication messages. No new on-chain transactions in this release. The WalletConnect SDK in this lockfile implements abortPairingAttempt as a no-op. Cancel pending UI work with an AbortSignal, expire the pairing topic and disconnect a late approval.

## Phase 7 · 31 December 2026 and 1 January 2027

- Shane excluded demo and submission preparation. Publish the authorized Phase 7 fixes and evidence on the existing main branch, excluding local specifications and untracked wallet files.
- Reclaim only the approved expired disposable event and use a separate unfunded event for the membership check. Keep profiles from automated matching tests in isolated local storage. No new signing for the community navigation changes.
- Keep closed communities in history. Removing metadata cannot revoke a Soroban membership. The deployed v2 contract permits an admin to reject a pending request only. A true exit would need new contract behavior, including guards against stale invitations and voucher reuse. Preserve all public records and show the off-chain opt-out explicitly.
- Keep the deployed Wasm unchanged. Patch compatible dependencies and document outstanding host advisories in the [release audit](docs/phase7-audit.md).

### Varial on one phone

Use the existing Stellar WalletConnect provider for Varial’s in-app browser. [Solana Mobile Wallet Adapter](https://docs.solanamobile.com/get-started/mobile-wallet-adapter) targets Solana signing. [Varial documents WalletConnect for Stellar mobile](https://github.com/stellar/freighter-developer-docs/blob/main/mobile/connecting.md). The WalletConnect registry returned Varial’s native redirect `freighterwallet://wc-redirect`. Follow [Reown’s native link format](https://github.com/reown-com/appkit/blob/main/packages/controllers/src/utils/CoreHelperUtil.ts) and the [Varial pairing handler](https://github.com/stellar/freighter-mobile/blob/main/src/hooks/useWalletKitEventsManager.ts). Use the injected mobile marker for presentation only. Require explicit wallet consent and verify the session, account, network and signing methods independently. Do not log, publish or capture live pairing URIs.

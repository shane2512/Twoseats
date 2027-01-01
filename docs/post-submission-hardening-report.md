# Post-submission hardening

Local branch `post-submission-hardening`. Baseline and judging revision `82d62c9f35adb911a6f5e7540280ee5992675b8c` matched local and GitHub main. Six modified spec files, docs/resume_prompt.md and untracked wallet tests excluded. No writes to the hosted app, submitted evidence or contract code. This is engineering verification, not a formal audit.

## Phase 0

Inspected README, BUILD_REPORT, master prompt, app routes, deployment rewrites, auth/session, matching, storage, activity, tests and contract-v2. Baseline unit and type checks passed. Use a disposable export of 82d62c9, copy app/tests/{baseline,discovery-bench}.cjs from this branch, run `npm --prefix app ci`, `npm --prefix app run test:unit`, then `node --permission --allow-fs-read=* app/tests/baseline.cjs` and the same command for discovery-bench.cjs. Node 26.12.1, npm 11.11.0.

Reproduced five challenges denying the named account and 100 denying all, discarded recovery fields, sender-free proposal key and recipient-only check (source assertions), and a checkpoint moving from 10 to 25 while skipping 11–19. Initial SDK instrumentation patched CommonJS instead of ESM and made an unintended normal read-only activity sync against Testnet. Discarded that result and repeated with ESM and networking disabled. No public load testing.

The controlled benchmark uses SQLite and a 4 ms requested timer for each membership read, synthetic accounts, local event/clock and no network. Counts include the requester, exclude the event and clock, and measure time to first response. Windows timer granularity affects latency.

## Phase 1 · Sign-in

1582bca makes attempts durable across nonce use and restart. The existing SQLite immediate transaction and PostgreSQL advisory transaction lock admit all buckets or none. Per rolling minute per endpoint, allow 5 per network/account combination, 180 per network (IPv4 or IPv6 /64), 40 per supplied wallet across networks, 10 per verify nonce and 3,000 emergency total. Shared venues can still reach a cap and distributed clients can exhaust a wallet budget. An address is only a secondary throttle, never authentication.

e24368d routes only challenge and verify through server handlers on Vercel. They use the [platform header](https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for), not caller forwarding chains. Render verifies a 30-second signed origin, endpoint, network pseudonym, timestamp and body. Internal proofs never go to clients. TLS and protected server secrets are required. A captured internal proof could repeat the identical request inside that window. The sign-in nonce still cannot be consumed twice. Loopback uses a fixed local bucket. Real proxy routing requires staging verification before rollout. No production probing.

Local unit tests include 20 parallel attempts, shared venue, separate network, restart, spoofed ingress, stale attestations, replay and expiry. Local HTTP on port 3039 via `node app/tests/session-http.cjs` initially returned 400 on throttle because route bundles have separate class identities. Switched to a named error with a checked integer field. Retest passed including 429, Retry-After and preserved session checks. The UI reports the explicit wait and requires a deliberate retry.

## Phase 2 · Matching

6286332 replaces serial full-population membership reads with 16 ranked candidates per page, four at a time, six RPC slots and 36 queued reads per server process. Eight page jobs per service, eight-second caller deadline, maximum 2,048 entries cached four seconds by network/contract/event/address. Hung calls retain slots until settled. Ranking reads only opted-in address/interest pairs via an index (hard ceiling 4,096 candidates, overload beyond this returns 503). Candidate order is shared-interest count then address. Changes to snapshot invalidate cursors. Failed reads mark the page partial, withhold those records and offer retry. Pagination bounds individual responses, not total work for reading all pages.

a61c73c adds fresh targeted eligibility checks during preparation and immediately before opening the wallet. Current opt-in is checked again after ledger reads. A user can still change their mind while the wallet prompt is open. On-chain authorization remains independent of app discovery.

| Candidates | Before ms / member reads / peak | After ms / member reads / peak |
| ---: | ---: | ---: |
| 35 | 534 / 36 / 1 | 82 / 17 / 4 |
| 100 | 1567 / 101 / 1 | 83 / 17 / 4 |
| 500 | 7803 / 501 / 1 | 74 / 17 / 4 |

`node app/tests/discovery.cjs` passed including 60 simultaneous requests for the same page, order, stale cursor, withdrawal during read, used/same-community, error and deadline. `node app/tests/live-v2.cjs <contract> <private-config-dir> --membership-only` created unfunded event ee7b1d642498f69c925a0edcdb6c97eb0905256f260696d0cea191f39412dff5. With a local server on 3042, `node app/tests/profile-http-live.cjs <private-config-dir> <event>` passed real CLI message signatures, discovery, direct target recheck, opt-out denial and profile deletion. No production profile changes.

## Phases 3 and 4 · Recovery and wallet isolation

2adde29 decodes the exact unsigned operation, including its nonce, arguments, source and time bounds, and binds it to the current contract, Testnet passphrase and transaction hash. The unsigned envelope is retained for revalidation, never a signed transaction or key. Verified deterministic IDs and hashes against submitted creation, proposal and redemption envelopes via read-only RPC. c22c0c7 covers event creation, generic actions and member decisions. Web Locks serialize signing per scoped key. The browser writes before broadcast, keeps uncertain records and requires a deliberate retry. ea8d0e5 tests interrupted acknowledgement, timeout, missing history and definitive failure/expiry. The previous record format dropped operation data. History gaps cannot prove non-payment. An observed contract state provides a separate link and never a successful transaction claim.

ff09aa1 and 8b1e4b7 isolate views by account and network, check proposal sender and recipient, and scope join hints. The wallet mode is a tab-local connection preference only. Wallet options can inspect saved operations after their original controls disappear. The legacy key is consulted only as a guard. Display requires an authoritative matching transaction, otherwise retain and block. Old wrapped admin decisions require manual reconciliation. In an isolated test with a shared storage map, two senders targeting one recipient had distinct IDs and keys. Wrong network/contract, wrong sender, malformed record and cross-account legacy cases passed. Physical wallet switching mid-request, browser crashes, cross-device concurrent deposits and continuous human signing remain unverified. Browser storage can be lost or modified and cannot coordinate two devices.

Manual recovery: do not sign again or clear storage. In Wallet options choose Check saved transactions, inspect the original hash, account, event and call on an independent Testnet history service. For an old ambiguous record use a private local storage inspection and the original signer’s own records. If confirmed, reconcile the actual operation and retain its receipt. If the outcome cannot be proved, keep the record blocked. Never infer a missing deposit from balance or automatically replay an action.

## Phase 5 · Activity integrity

907e33a replaces the single watermark with network/contract-specific durable gaps, contiguous progress and idempotent lookup keys. Retained old tables are never trusted as proof of completeness. The first expected ledger is [deployment 6523568](https://stellar.expert/explorer/testnet/tx/f642abe73e1d913b46845b69e656348eb6a0a53230725c1104fabf7fb43f61ee), verified from Testnet. Other instances conservatively start at 1. Health and network validation, inclusive gaps, exclusive [RPC windows](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getEvents), cursor pages, one retry and atomic window commits protect progress across failures. Scans do not hold a DB lock during RPC. Overlapping workers merge against the latest gap set in the write transaction. Consumers report ledger range, check time, partial results and direct lookup. A fresh local SQLite index reached 6558511 with no gaps. Six role reads passed at ledgers 6558513–6558516.

`node app/tests/index.cjs` verifies retention on first sync and after restart, duplicates, pagination, partial responses, retries, failure, concurrent sync and later coverage. The initial admin UI import had one extra directory traversal. Corrected and typechecked again.

### Index recovery

1. Preserve a private database backup. Inspect activity_progress for the expected scope, head, through and inclusive missing ranges. A refresh retries up to five 10,000-ledger windows, 16 pages per window. Do not edit a checkpoint or infer completeness from a member count.
2. For retention gaps use a trusted historical Stellar Testnet RPC with coverage of the exact ranges. Independently check passphrase, deployment hash, immutable ledger hashes and transaction/event inclusion against a second trusted history source. Never use an arbitrary endpoint supplied by a user. First work on a private database copy bound to the same deployment.
3. After the unit compile, in a private operator script import services from app/.test-build/server/services.js and syncActivity from app/.test-build/server/activity-index.js. Call `await syncActivity((await services()).db, verifiedArchiveHttpsUrl, 500)` for smaller historical windows. Repeat only while gaps shrink. The endpoint must serve getNetwork, getHealth and getEvents. Vendor lookups still require readable contract state. Compare known receipts and keys before an approved restore. Re-run the default sync through the current head. External archive backfill was tested with controlled fixtures only. Without a verifiable source retain the gaps, partial label and manual lookups indefinitely.

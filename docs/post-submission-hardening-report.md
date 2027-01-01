# Post-submission hardening

**Publication update · 1 January 2027.** After the local review, the owner approved publishing and updating the existing services. [GitHub Actions](https://github.com/shane2512/Twoseats/actions/runs/53159273293) passed both jobs at `bfb9eab`. The Vercel preview built successfully. Both production services have the private relay setting. The results and proposed rollout below describe the earlier local checkpoint. See the [release notes](../BUILD_REPORT.md) for the database backup limitation. No contract code changed.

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

## Phase 6 · Local gates and CI

- PASS on Windows with Node 26.12.1 and npm 11.11.0. Run `npm --prefix app ci` on a clean checkout, then `npm --prefix app run lint`, `npm --prefix app run typecheck`, `npm --prefix app run test:unit`, `npm --prefix app run build`. The local run used installed dependencies. `npm --prefix app audit --audit-level=high` reported zero known npm advisories at check time. No new runtime dependencies. Rust advisory scanning was not performed.
- PASS on SQLite and a disposable local PostgreSQL 18.7 instance. With an empty loopback database named twoseats_ci and TEST_DATABASE_URL set only for these processes, run `node app/tests/limits.cjs` and `node app/tests/index.cjs`. Includes separate workers. Never point tests at a shared or deployed database.
- PASS following the [pinned build instructions](../contract-v2/README.md) with Rust 1.99.1 Windows GNU and Stellar CLI 30.1.0. Locked build, 23,040 bytes, SHA-256 `7056ae08e79c14a62a8baa9fb207d565588faa0fab43f8d3f5139f32b3724640`. Both native and TWOSEATS_TEST_COMPILED=1 runs passed 19/19. Constructor coverage includes native setup. SDK event publishing deprecation and CLI environment lookup warnings remain. Contract sources unchanged.
- Added [CI](../.github/workflows/hardening.yml) with read-only permissions, locked installs, PostgreSQL and Wasm hash verification. YAML parsed locally. Linux and hosted Actions execution unverified pending publication approval.
- Reviewed signer flows, duplicate pending logic, live status announcements, dialog labels and runtime logs. Kept the earlier contract bindings for compatibility. App server logs found only a generic idle DB error. Candidate revalidation now uses a request header, and access logs must exclude cookies, proof headers, wallet headers, message bodies and signed envelopes. Added frame, MIME, referrer and permissions restrictions. This policy does not restrict script sources. Production-mode loopback HTTP on 3042 passed CLI-signed admin lookup, wrong admin and switched-account rejection, member discovery, targeted recheck and withdrawal after the header change. Added routing and real Web Locks contention assertions.

## Phase 7 · Local production build and Stellar Testnet

### Reproduction

Use the [submitted demo manifest](../evidence/tech-conference-27.json) for the two public contract settings. All commands below run from the repo root after the unit compile. Use a private local DB per origin. In PowerShell for a standalone local production build:

```powershell
$demo = Get-Content evidence/tech-conference-27.json -Raw | ConvertFrom-Json
$env:NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID = $demo.contract
$env:NEXT_PUBLIC_TWOSEATS_V2_WASM_HASH = $demo.wasm
$env:TWOSEATS_ORIGIN = 'http://127.0.0.1:3000'
$env:TWOSEATS_DB_PATH = Join-Path $env:TEMP ('two-' + [guid]::NewGuid() + '.db')
$env:TWOSEATS_DATABASE_URL = ''
$env:TWOSEATS_BACKEND_URL = ''
$env:NEXT_TELEMETRY_DISABLED = '1'
npm.cmd --prefix app run build
node app/tests/ingress-http.cjs
npm.cmd --prefix app run start -- --hostname 127.0.0.1 --port 3000
```

In a second shell set TWOSEATS_TEST_ORIGIN to the loopback URL. Run `node app/tests/landing.mjs`, `node app/tests/profile.mjs`, `node app/tests/screens.mjs` without --capture. PASS twice in Chrome, including 320px layouts, wallet options, reduced motion, route availability and the no-script landing fallback. The historical event was closed. Recent receipt links there were empty. Separately opened the unfunded membership event’s approved group A link in Chrome at 360 and 1280px. Request membership, wallet chooser, dismiss and reload preserved the invitation. No wallet extension or phone signed during browser tests. An automated accessibility or screen reader audit was not run.

PASS on port 3058 against the production server with a random HTTPS origin and private ephemeral relay secret. Direct requests carrying caller IP headers failed, valid relay requests passed, a nonce could not be reused, the secure cookie flag was set and a separate network could still sign in. This used local HTTP, not real edge routing or TLS. SQLite and fresh isolated PostgreSQL schema retests passed including the emergency-budget race. WSL startup required correcting argument quoting and waiting for loopback forwarding. A clean temporary lockfile-only `npm ci --dry-run --ignore-scripts --no-audit --no-fund` resolved 306 packages. The submitted demo still passed all 14 transaction checks via `node app/tests/verify-demo.mjs`, including the original 20 test XLM payout.

### Transaction evidence

Testnet contract `CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV`. New events only. CLI aliases provider, club-a, club-b, learner-a, learner-b and vendor correspond to organizer, admins A/B, attendees A/B and vendor. The six disposable accounts are distinct. The original public demo and contract were left intact.

Commands executed with explicit Testnet permission were `node app/tests/live-v2.cjs <contract> <private-config-dir> --membership-only` and `node app/tests/live-v2.cjs <contract> <private-config-dir> --hardening`. These sign and spend test funds. Do not repeat using the previous approval. The default mode has a different budget. Read-only verification after the unit compile is `node app/tests/verify-hardening.mjs`. RPC retention or a Testnet reset can make old records unverifiable. Keep the manifest and independently consult historical records rather than reissuing payments.

PASS for all 38 fresh Testnet transactions, 37 successful and one expected ledger failure. The [public manifest](../evidence/post-submission-hardening.json) lists hashes, roles, groups and separate simulation results. The read-only verifier checks deployment, transaction hashes, fees, signatures, action arguments and participants, account changes, voucher state and settled balances. It does not replay negative simulations.

| Flow | Event | Pair and voucher | Evidence |
| --- | --- | --- | --- |
| Matching only | `ee7b1d642498f69c925a0edcdb6c97eb0905256f260696d0cea191f39412dff5` | None | [approve learner-b · 6558380](https://stellar.expert/explorer/testnet/tx/5a94106f31bef11c9a558efae35beaac1d43e3f8a895f69f225925c3c295ec69) |
| Settlement | `f0ce198a9e678469d8aebf2fbe07ec57449779c2978cffff50e5a1d6d332c871` | `f05a9d307039772a146f8d186f375753bcf93053f0cae0730e987f00f83134af` | [vendor redeem · 6558651](https://stellar.expert/explorer/testnet/tx/264cc434a090204cf87949c08a9eef7b0ffd290af12eff294177011b211f9457) |
| Expiry | `582b5737dc4b6aed594ac355805a0bd72973a283188c20112ed6791712d5bf23` | `e4f15bfa81e011f0dbd193d74f2c4a030aa860f8773a4a0d4ea5640176c589d3` | [refund available and reserved · 6558724](https://stellar.expert/explorer/testnet/tx/fb7f497233f82e9c1a635faded21b4194bd5ea11652bf1ac314cb5fe06ef4ed2) |

- Vendor balance in stroops moved from 100039956900 to 100049946125. Add 10775 fee to the net change for exactly 10,000,000 stroops. Paid once, 0 remaining.
- Organizer balance moved from 98884666532 to 98914657909. Add 8623 fee for exactly 30,000,000 stroops refunded including the unused reservation. No payout or remaining liability for this event.
- [wrong admin · 6558640](https://stellar.expert/explorer/testnet/tx/3b0bd4143f166ceb53724ae9fdc2931c9a461985b603039494a1946dcd8857d6) failed on-chain. The request remained pending. The correct admin rejected it, then approved a fresh request. Attendee A proposed and attendee B accepted. Testnet RPC simulations rejected duplicate request (#4), missing member after rejection (#3), unilateral redemption (#10), insufficient pool (#8), duplicate acceptance and redemption (#10), early refund (#7), expired redemption (#6) and duplicate refund (#10). These simulations have no submitted hashes.

The first read-only verifier failed on the absolute vendor balances even though the operation delta was correct. Its comparison omitted the unused fee refund. For these envelopes, operation metadata showed a fee debit of 15,731 and 13,564 stroops respectively. After [resource fee reconciliation](https://developers.stellar.org/docs/learn/fundamentals/fees-resource-limits-metering), the unused amounts were 4,956 and 4,941. Corrected both absolute balance checks, retained the independent operation delta assertion and rechecked all 38 receipts successfully without any further signing.

### Scope of the result

| Finding | Local result | Outstanding |
| --- | --- | --- |
| Sign-in exhaustion | PASS for isolated HTTP, concurrency and both databases | Hosted relay, plan-specific header trust and venue sizing |
| Serial discovery | PASS for bounded first page, queue limits, real members and stale consent | Multi-instance capacity and events beyond the cap |
| Ambiguous recovery | PASS for fixtures and real envelope decoding, vendor and reclaim state | Physical interrupted signing, archival history and lost storage |
| Account crossover | PASS for namespace, invalid signer, view lifecycle and session tests | Physical account switching and cross-device coordination |
| Missing activity | PASS for interval tests and retained Testnet coverage | Historical archive access, post-reset history and large member lists |
| Build and regression | PASS for local gates and six distinct CLI roles | Hosted CI, actual edge routing, phone and extension checks |

All thresholds are local implementation choices to review during isolated staging. Discovery limits operate per process. Account profile views and member reads can still take time on large events even though index ingestion is paged. An unsigned draft now survives first connection, while subsequent account or network changes reset the view. The production build and Chrome checks passed again after the change. The extra app/AGENTS.md generated by Next dev remains untracked. User edits are excluded.

## Rollout and rollback for review only

1. Hold main, Vercel, Render and every deployment hook at the submitted revision. Obtain separate approval before any push or staging deployment. Use an isolated free staging origin, separate Testnet database and no judging data. Run hosted CI, verify the pinned Linux binary/hash and review all checks. Block rollout on failures.
2. Configure one high-entropy server-only TWOSEATS_INGRESS_SECRET on both services via protected settings. Keep it out of NEXT_PUBLIC variables, logs and the repo. Keep TWOSEATS_BACKEND_URL on Vercel, TWOSEATS_ORIGIN and TWOSEATS_DATABASE_URL on Render. Verify [Vercel client header behavior](https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for) on the actual plan and ensure the [public Render endpoint](https://render.com/docs/web-services#connecting-from-the-public-internet) rejects direct unauthenticated relay calls. Check missing secret fails closed, cookie forwarding, same-origin requests, 429 backoff, body binding, header overwrite, and correct routing using isolated staging only. Do not use a client-supplied proxy chain or expose raw relay proofs. Plan rotation together.
3. Take a private consistent DB snapshot. Verify additive schema startup, storage binding and index backfill on staging. Compare missing ranges and last checked head with independent history. Keep the incomplete label wherever coverage is uncertain. Check physical Android handoff, extension approval/decline, two-account switch during a pending request and reload during submission, with fresh explicit signing approval. Confirm Web Locks support. Keep limited discovery and shared-network thresholds under observation.
4. After explicit rollout approval use a coordinated cutover with a short sign-in maintenance window. Do not mix incompatible relay versions. Monitor aggregated 4xx/5xx, retry times, DB lock wait, discovery timeouts, receipt uncertainty and missing ranges. Never collect raw cookies, addresses or signed data for monitoring.
5. If the new build fails, pause writes and preserve outstanding transaction records. Reconcile all uncertain deposits by hash before enabling a client that cannot see the new keys. Restore the paired previously approved frontend/backend artifacts and environment settings only when safe. Keep additive tables and evidence. Do not blindly restore a stale DB, remove browser keys, downgrade contract state or replay any actions. A return to the submitted code also reintroduces its throttling and indexing limitations. Recheck health, signing, receipt lookup and pending records before reopening.

## Local history

| Phase | Commits in order |
| --- | --- |
| 0 | c12cde1 |
| 1 | 1582bca, e24368d, 72049d9 |
| 2 | 6286332, a61c73c, f11c225 |
| 3 | 2adde29, c22c0c7, ea8d0e5 |
| 4 | ff09aa1, 8b1e4b7, 2d4f20f |
| 5 | 907e33a, ba91231, d4e92d6 |
| 6 | 4226ba5, af64da9, 5d7f791 |
| 7 | 1009cd4, 3c8276d, 3e0c45b, 1f5e8ce, 8b007a2 |

Use `git log --reverse --oneline 82d62c9..post-submission-hardening` for all commits including the report itself. No merge, push, deployment, upgrade or paid service change. No claim of production readiness.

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

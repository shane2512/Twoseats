# TwoSeats v2 release audit · 31 December 2026 – 1 January 2027

**Audit completed with exceptions.** [Public Testnet site](https://twoseats-shane2512.vercel.app) · [Build report](../BUILD_REPORT.md) · [Migration](../MIGRATION_REPORT.md) · [Design notes](../DESIGN_NOTES.md)

## Final review · January 1, 2027

[Video](https://youtu.be/reY_Gy3ZXXk) · [Signed demo transactions](demo-transactions.md) · [Runbook](../DEMO_RUNBOOK.md) · [Submission copy](../SUBMISSION.md)

The public application, contract and recorded settlement were audited without new signed writes, deployment or submission. The public GitHub main revision was `f79d99a4ced0f801f40ac623edd053e78e940d3e`. Vercel reported `dpl_45s2bp52XkmcYStXMUqeMp3bud8H` Ready. Render reported `dep-dcrlqu2fngtc73ec9e3g` live at that Git revision. Both health endpoints returned the correct Testnet network, contract ID and public origin. YouTube oEmbed returned the TwoSeats title and channel. Full playback and the precise uploaded narration are unverified.

| Check | January 1 result |
|---|---|
| Contract | PASS. Locked Stellar build matched the deployed Wasm hash below. 19 tests in each v2 mode and 7 legacy tests passed. The targeted compiled one-time payout case passed separately. |
| Settlement | PASS. `node app/tests/verify-demo.mjs` verified all 14 signed calls, including both invitations, memberships, acceptance and redemption. At ledger 6556072, unsigned vendor redemption simulations on the pending and spent IDs both returned contract error 10. |
| Earlier evidence | PASS. Reran the deployment, profile, browser and event verifiers, six-role activity reads, 29 onboarding outcomes plus partial recovery, ten release receipts and escrow reconciliation. 19 discovered events, zero outstanding and zero held at 6555973–6555975. This supersedes the earlier funded snapshot. |
| Application | PASS. Existing Node 26.12.1 installation. Lint, typecheck, unit suite, production build and isolated session and metadata HTTP tests passed. No reinstall or new signed profile walkthrough. |
| Hosted UI | PASS with retries. Normal Chrome passed 16 screen routes, active registration and closed onboarding. The conference receipt showed Redeemed, Vendor paid, 20.0000000 test XLM and the correct explorer hash before and after reload at 1280 and 360 px over HTTPS with HTTP/1.1. Edge passed active Alpha onboarding, QR generation and cancellation at both widths over HTTP/1.1. Direct invitations took one click to wallet choice with no additional navigation. |
| Transport | Intermittent failures remain. Normal Chrome and Edge landing loads, Chrome profile and closed invitation checks timed out initially. Chrome passed five landing sizes, static fallback and seven profile widths with `--disable-quic --disable-http2`. A DOM-ready diagnostic run timed out waiting for a QR. The standard active suite passed on Edge with the two transport flags. No certificate exceptions. |
| Dependencies and secrets | npm audit returned zero. A new OSV query across 227 distinct registry package versions in both Rust locks matched the three advisories below. Neither normal Wasm tree includes those packages, checked with `cargo tree --locked --offline -e normal --target wasm32v1-none` per manifest. A redacted `gitleaks git --log-opts="--all" --redact` scan flagged one generic API key in `app/tests/profiles-live.cjs:13` at `47df708`. The value exactly matches the public event ID in the build report’s unauthorized-vendor proof. It is a test input, not a credential. No suppression added. |

**Release decision.** Suitable for reviewing the documented Testnet demo. The deferred physical-device, rejection and independent-network checks remain open. The kit is ready for manual entry. No entry has been filed. The following sections retain earlier checks and reproduce their commands.

## Community navigation

The directory opens on active events. Select **Create community** directly on the event card, on its details page, or start in [My Communities](https://twoseats-shane2512.vercel.app/profile?tab=communities) and choose an event. Each event starts with independent registrations. Each community requires a distinct admin. Organizers and vendors can copy the registration link and must switch wallets to register. Once the organizer approves the registration, share the dashboard invitation with attendees. Each attendee requests membership with their own wallet. Admins sign each approval.

**Past events** preserves prior communities outside the default profile list. The deployed contract exposes no membership exit or group deletion. Only the admin can reject a pending request. **Networking settings → Save & leave matching** stores the profile with discovery disabled. Deleting the profile removes the private data. Both actions preserve public membership and the original invitation and voucher terms. No existing funds, metadata, active groups or approvals were cleared.

## PRD and contract checks

| Requirement | Result and scope |
| --- | --- |
| Public responsive creation, two independent groups, reload | PASS for HTTPS, actual CLI creation and approvals, hosted forms and receipt reload. NOT VERIFIED for all operations signed by new visitors on separate devices. |
| Six roles, navigation and recovery | PASS for six signed hosted sessions, the earlier laptop redemption and partial approval recovery. NOT VERIFIED for public wallet rejection, switching during an approval or real mobile handoff. |
| Authorization, escrow, consent and one-time payout | PASS in contract tests for same-community, unapproved and duplicate roles, competing claims, unilateral consent, insufficient balance, wrong signers, time boundaries, replay, failed transfers and isolated refunds. Actual settlement and reclaim below. Simulations have no transaction ID. |
| Genuine Testnet deployment | PASS for network, bytecode and transaction evidence. No real funds or paid services. Signatures establish authorization. They cannot prove identity, delivery or attendance. |
| Voluntary networking and accessibility | PASS for shared interests and opt-out using live memberships in isolated storage, plus tested layout, keyboard, reduced motion and static fallback. NOT VERIFIED for a first-time user study, full assistive technology coverage or a physical phone. |
| Product scope | PASS by review. One organizer, vendor, price and expiry per event. One voucher per attendee per event. |
| Contest timing and eligibility | NOT VERIFIED. The [official rules](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/rules) and detail page returned a human check. The [submission checklist](../SUBMISSION.md) records the conflicting dates and sources. |

## Release and ledger evidence

The [application revision c03024e](https://github.com/shane2512/Twoseats/commit/c03024e623804a94a37180ac5ee555d682e5e338) reached Vercel production `dpl_74qUcrQeY31N5g3id3xoDwtvN6pC` and Render `dep-dcr8v8u1egvs73f1pue0` on 31 December. The [forwarded API](https://twoseats-shane2512.vercel.app/api/health) and [direct API](https://twoseats-api-shane2512.onrender.com/api/health) both returned 200 with the expected Testnet contract and public origin. Health verifies the Postgres binding. Contract state comes from Stellar RPC.

The v2 Testnet deployment remains `CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV`. Rebuilt Wasm, 23,040 bytes, SHA-256 `7056ae08e79c14a62a8baa9fb207d565588faa0fab43f8d3f5139f32b3724640`, matched the deployed executable.

- **Prior settlement rechecked**. Event `7e37a8b9509d282b7dad2a8071cc475d5767873314aa20eb2a731971ea7d2af6`, pair and voucher `3b05d0346299180752c01b3a2807bf256cb14d8c2ecaa8065d18356cefe56f29`. [Vendor payout](https://stellar.expert/explorer/testnet/tx/d6abcabf2719ebc23bb5298c1bf224ab43bbd61fee4470ba199c1e9cd294254d) took the balance from 100,029,967,675 to 100,039,956,900 stroops. Adding back the 10,775 fee confirms 1 test XLM paid once. [Separate reclaim](https://stellar.expert/explorer/testnet/tx/233228ee77e5098000a7635f043a11cc1ed93a0b3ba0076bf5d3d040b8f34bfa) returned 3 test XLM including a reserve. [Rejection and retry evidence](phase5-onboarding-report.md).
- **Authorized refund**. At ledgers 6542764–6542766, 17 discovered events had 30,000,000 stroops outstanding and the contract held exactly that. [Event a1a28b67…](https://twoseats-shane2512.vercel.app/events/a1a28b673ce944bd31fcf1c98952cf663b1192e2e0b8c75845b224074b0dcf5b) had expired with 3 test XLM available and none reserved. [Ledger 6542782](https://stellar.expert/explorer/testnet/tx/08559dd6427b1ecca7a21dbb1a10e4094e72ac7dc3f11434fa9a8eff3ace1bf7) returned it to the original organizer. Balance 98,909,476,184 → 98,939,467,561 stroops, net +29,991,377 after 8,623 fee. [Receipt](../evidence/phase7-reclaim.jsonl).
- **Authorized unfunded check**. [Creation](https://stellar.expert/explorer/testnet/tx/56d1acd84a2425eda001e52d9dbe267aa547145d69c83ae7ca2ff8f066c7ce00) plus eight registrations, requests and approvals at ledgers 6542791–6542800 cost 13,280,164 stroops in fees. [Event](https://twoseats-shane2512.vercel.app/events/2e3faf64e6084217fb2caa8c9d7ff3e84f8b8562d4318e4ce69e55906f62c5d9) ended 31 December at 18:20:07 UTC. [Six public roles, hashes and community IDs](../evidence/phase7-members.jsonl). The vendor had no signing step here. No deposit, pair, voucher or payout.
- **Reconciliation**. At 6542822–6542823 and 6542904–6542905 the 18 discovered events had zero outstanding and zero held. On 1 January at 6552250–6552252, 19 recent events had **20 test XLM outstanding and 20 held**. [Tech Conference ’27](https://twoseats-shane2512.vercel.app/events/e6b5ab339e6d95a6a76e2e26884dada8eafbf532d1458d8e9b3d4bf2c7d14c72) had 20 available and zero reserved. All checked events satisfied `funded = available + reserved + paid + refunded`. Snapshots cover bounded discovery and can change with new transactions.

Only the two approved CLI operations used `app/tests/live-v2.cjs` with `--cleanup` and `--membership-only`. Do not rerun those writes for verification. The read-only verifier checks source signatures, ledger, network hash, fee, contract, function and resulting state. [RPC history is limited](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getTransaction). Keep direct links and private backups.

## Verification log and repeatable checks

Use [Windows setup](../README.md) and the [locked v2 build](../contract-v2/README.md). Keep CLI configuration, session cookies, pairing codes and database files private.

- **PASS**. Built actual Soroban Wasm with Stellar CLI 30.1.0. Ran 19 v2 tests in each mode. The second pass repeats the shared cases against Wasm. The wrong-network constructor test runs natively. Legacy `cargo test --lib --locked --manifest-path contract/Cargo.toml -j 3` passed 7. TTL extension passed. Recovery after actual archival remains unverified.
- **PASS**. Node 26.12.1 and npm 11.11.0. The following checks rebuild test imports, recheck two historical signatures, verify 29 prior transaction outcomes including the approval retry, and verify the ten new receipts. Activity refreshes the local index. Keep local database settings pointed at loopback. Incomplete RPC history required a retry. Initial XDR decoding errors were fixed without resubmission.

```powershell
npm.cmd --prefix app ci
npm.cmd --prefix app audit
npm.cmd --prefix app run lint
npm.cmd --prefix app run typecheck
npm.cmd --prefix app run test:unit
npm.cmd --prefix app run build
node app/tests/deployment-live.cjs
node app/tests/profiles-live.cjs
node app/tests/verify-v2-browser.cjs
node app/tests/verify-app-event.cjs
node --env-file=app/.env.local app/tests/activity.mjs
node --env-file=app/.env.local app/tests/verify-onboarding.mjs
node --env-file=app/.env.local app/tests/verify-release.mjs
node --env-file=app/.env.local app/tests/escrow-live.mjs
```

- **PASS, isolated HTTP**. With a fresh private SQLite database per server, exact loopback origin and no hosted database URL, run `npm.cmd --prefix app run start -- --hostname 127.0.0.1 --port <port>`. Ran `node app/tests/session-http.cjs` on 3039, `node app/tests/metadata-http.cjs` on 3040 and `node app/tests/profile-http-live.cjs <CLI-directory> <event-ID> <community-A-ID>` on 3042. The last used the active December event and verified signed sessions, real memberships, wrong admin, swapped wallet, shared interests, withdrawal and deletion. Test profiles stayed local.
- **PASS, hosted sessions**. `node app/tests/public-session.cjs <CLI-directory>` used six existing disposable identities for message signatures on c03024e, ledgers 6542863–6542876. Anonymous requests, invalid origins, replay, wrong admins, absent and swapped wallet headers failed as expected. Verified profile reads, roster permissions, role-specific redeemed voucher visibility, logout and revocation.
- **Browser checks**. Start the production server on 127.0.0.1 port 3000 for local checks. To test HTTPS, set `$env:TWOSEATS_TEST_ORIGIN='https://twoseats-shane2512.vercel.app'` and `$env:TWOSEATS_BROWSER='chrome'` or `'msedge'`. Run each script below. The active onboarding test requires an open event and approved group. After expiration it checks closed controls.

```powershell
node app/tests/landing.mjs
node app/tests/profile.mjs
node app/tests/screens.mjs
$env:TWOSEATS_TEST_EVENT='2e3faf64e6084217fb2caa8c9d7ff3e84f8b8562d4318e4ce69e55906f62c5d9'
$env:TWOSEATS_TEST_COMMUNITY='b1f14a2ff2f0dcd6e012b0d1a0d9f39f35763e84b28f7df5c0f5ea52c9a63c5e'
$env:TWOSEATS_TEST_GROUP_NAME='Testnet group A'
node app/tests/onboarding-browser.mjs
```

- **PASS on retry, one laptop**. December Chrome checks covered 18 page files. Landing passed five sizes with static fallback. Profile menu passed seven widths. The 16 other routes passed at 1280, 360 and 320 px covering directory, creation, overview, manage, fund, register, review, members, join, matches, pair, voucher, redeem, reclaim, receipt and help. Verified QR generation and cancellation, missing extension fallback, keyboard focus, invalid ID and [redeemed receipt reload](https://twoseats-shane2512.vercel.app/events/67383e8376ebe84cb10ca1af4a59f4436d4bf94a208f72aaa981f18e51bd9924/receipts/cc4e0238ec2cae975907146688843b9c2fbed79b2b2d12a708bac5186b1904be).
- Active invitation passed locally and publicly at 1280 and emulated 360 px. From event details, registration and ordinary join took two clicks and one route change to wallet choice. Direct invitation, admin wallet, organizer inspection and matching each took one click and zero route changes. Measurements exclude signing. Verified invite QR, copy/open, invalid, duplicate, mismatched and expired links. Two public metadata 404s matched an older expired event and its community by ledger hash. Join stayed closed.
- **FAIL on initial attempts**. Chrome timed out loading the directory with connection resets. A standalone retry loaded in 1.68 seconds and a full normal Chrome run passed. Edge timed out during active onboarding. Edge passed the 16-route suite using HTTPS over HTTP/1.1, also used for public Chrome landing and profile checks. No certificate exceptions or mocked responses. The cause of the intermittent failures remains unresolved.
- **January update**. Lint, types, unit tests, build, six-role activity reads, receipt verification, holdings, seven profile widths, closed invitations and 16 local screens passed. The new active registration check initially flagged a local metadata 404. The event description exists only on the public host. The test now verifies the exact error response and fallback event ID on loopback and requires HTTP 200 for that description on the public host. Checked copy and destination against the active event. On c5b0e37, hosted Chrome passed all 16 screen routes and the profile-to-registration path at 1280 and 360 px. Hosted Edge passed seven profile widths. The new signed button paths still require a wallet holder.

## Security and remaining actions

- Sign-in validates origin, Testnet message, wallet, nonce and expiry before prompting. Profile and matching operations require wallet/session agreement and revalidate the session after RPC. Candidate visibility uses a fresh opt-in snapshot after membership checks. Public wallet addresses and membership can be read on-chain.
- npm reported six high and two moderate findings before pinning axios 1.23.0, es-toolkit 1.54.0 and semver 7.8.6. Clean install and audit returned zero findings. OSV review of both Rust locks led to curve25519-dalek 4.1.4. Three upstream advisories remain outside the normal Wasm guest tree. Track [chrono 0.4.46](https://rustsec.org/advisories/RUSTSEC-2026-0543.html), [paste 1.0.15](https://rustsec.org/advisories/RUSTSEC-2024-0436.html) and [crypto-bigint 0.5.5](https://rustsec.org/advisories/RUSTSEC-2026-0387.html). Retest with a compatible updated host toolchain when available. This is an engineering review.
- A pattern scan of reachable Git history found no matching Stellar seeds, private key files, database credentials, provider tokens, JWTs or pairing secrets. Heuristics cannot exclude every secret. Local specification changes and untracked wallet files remain unpublished.
- Checking stable rustfmt caused rustup to download stable Windows MSVC 1.101.0. Formatting used the installed MSVC 1.99.1 rustfmt because the pinned GNU toolchain lacked rustfmt. Project pins and stable GNU default were unchanged. The event deprecation warning remains to preserve deployed byte identity.
- **Owner checks**. On the public site, use six independent Testnet wallets. Check event creation, funding, two registrations, organizer approvals, independent joins, admin approvals, voluntary matching, opt-out after reload and both consents. Decline a prompt, switch accounts and reconnect. Confirm one redemption, denied replay and a separate expired refund. Record public links, balances and reload results. Verify invitation and wallet handoff on another network with a physical phone and check first-time usability. Never share credentials or pairing codes.
- **Storage deadline**. Privately back up and migrate Render Postgres before **30 January 2027, 15:58 UTC**. Check the origin and contract binding, metadata and sign-in after migration. Losing the database disrupts off-chain profiles, sessions, descriptions and activity history. [Free hosting limits](https://render.com/docs/free) include cold starts.

# TwoSeats | Phase 0 through Phase 7
Execute sequentially until all gates pass. After each nonzero phase make at least 3 meaningful LOCAL Git commits (target 3–4; no empty/artificial commits; explain if a phase cannot justify three). Phase 0 exempt. Continue automatically rather than pausing for routine reports. Stop only for required human resources, explicit approval, safety/persistent technical blockers or the mandatory UI inspiration gate. No deadline-based shortcuts.

## Phase 0 — Audit and setup
Inspect existing repo, Git status, docs and user work; preserve changes. Verify current compatible Stellar CLI, Rust/Soroban SDK, Node and TS SDK/wallet versions against official sources; pin dependencies, choose stack and metadata persistence, confirm testnet RPC and native XLM asset address. Use WSL for Linux tooling from Windows Codex if needed, one source tree, no destructive OS changes. Set up test strategy, secure env template, phase tracking.
Gate: documented architecture, tools/version and run commands, no secrets, no unresolved dependency assumption.

## Phase 1 — Soroban contract
Implement creation, exact deposits with nominations, seat acceptance, provider settlement, individual expiry reclaim, storage/TTL, events and checked arithmetic per contract_spec.md. Add positive, negative, balance conservation, replay and expiry tests using actual local Soroban host. Compile Wasm. Validate token sub-invocation authorization and transaction rollback.
Gate: tests and Wasm pass; no money/auth defect, hidden bypass or critical TODO. Commits: model/create; funding/acceptance; settlement/reclaim/tests.

## Phase 2 — Real testnet proof
Deploy Wasm using disposable testnet-only accounts and approved free funding; record verified program/contract ID and deployment proof. Build typed Stellar client with real simulate, prepare, sign, submit, poll and state read. Prove exact testnet wallet signing/network selection. Complete real five-role booking and a separate expire/reclaim scenario; capture transaction hashes, state and deltas. Test rejected early/unauthorized settlement; failed simulation may have no hash.
Gate: real testnet proof, no fake data, accurate errors and both reclaim paths. Commits: deployment; bindings and wallet client; integration and evidence.

## Phase 3 — Complete functional frontend
Implement all screens.md routes with real on-chain reads and actions, actual signed wallet flows, durable metadata or bounded on-chain storage, verified links and listing/ID lookup. No fake listings. Separate role screens; shareable URLs; no wallet required for public read-only views. Await and re-read chain finality on every write.
Gate: all roles interact via UI without CLI, real end-to-end test, loading/empty/errors visible. Commits: navigation/landing; role flows; receipts and integration.

## Phase 4 — Security, reliability and accessibility
Test role matrix, duplicate/retry, race, clock cutoff, incorrect network, pending/failed tx, insufficient funds, session reload, independent refunds, metadata hash mismatch, keyboard and phone-size viewport. Verify escrow totals and liability invariants; implement TTL restoration/maintenance as needed. Fix regressions; check secret leaks, lint/typecheck and production build.
Gate: real negative tests and regression suite pass, no critical issue. Commits: reliability; security/adversarial tests; accessibility/responsive baseline.

## Phase 5 — Dedicated UI improvement using inspiration video (MANDATORY HUMAN GATE)
On entering this phase, STOP and ask Shane: "Please upload the UI design inspiration video you want TwoSeats to follow." Wait for actual video or explicit written alternative approval. Do not invent design inspiration or silently skip the phase. Analyze reference typography, palette, layout, spacing, navigation, motion, interaction and mobile behavior; write timestamped design observations and mapping in DESIGN_NOTES.md. Adapt into a coherent original design system; don't copy protected brand/assets. Implement polished responsive UI, usable transitions, keyboard/focus, accessible contrast and reduced-motion. Keep all routes and real integrations intact.
Gate: user-supplied design reference documented, design implemented, actual desktop/mobile screenshots reviewed and all core real actions re-tested. Commits: design tokens/components; screen redesign; motion/accessibility/visual QA.

## Phase 6 — Public release and live verification
Deploy public HTTPS frontend using actual testnet RPC/contract ID and durable metadata. Free tier if viable; pause for necessary credential/paid resource or publication approval. Verify public direct links from fresh browsers, actual wallets across distinct browser profiles/devices, real booking and independent reclaim. If separate devices/networks unavailable ask for human help; don't claim unperformed tests. No public repo push without authorization.
Gate: reachable verified URL and contract, real external-device handoff and transaction evidence, no critical blocker. Commits: config/deploy; live tests; reproducibility docs.

## Phase 7 — Final release audit and handoff
Review every PRD criterion with PASS/FAIL/NOT VERIFIED. Produce README (setup, architecture, roles, testnet, deployment and real proof), evidence, short real demo storyboard, BUILD_REPORT (changes, exact commands/results, hashes, commit list, unresolved risks, actions). Verify current Full Orbit rules independently; don't submit without authorization or invent win odds/demand. Re-run regressions, secret scan, typecheck, lint, production build.
Gate: all critical acceptance criteria verified; report even if blocked. Commits: documentation; evidence; final audit/regression.

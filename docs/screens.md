# TwoSeats | Screen-by-screen requirements
Real testnet data only. Public landing and read-only routes require no wallet. Each role action has its own route, not one overloaded dashboard. Dedicated final visual improvements use user-provided inspiration video in Phase 5.

## 1. Landing (/)
Header/logo, hero “One opportunity. Two communities.”, short illustrated explanation flagged as illustrative, benefits for clubs/learners/provider, Browse and Create CTAs, network and honest limitations. Navigate to actual explorer and create. No fake user counts, partner logos or transaction examples passed off as real.

## 2. Opportunities (/opportunities)
Actual event-backed list with status filter if implemented, direct ID/link input, create CTA, confirmed cards, loading/empty/invalid ID/error states. Cards show actual price and two seats, deadline, status. If indexer unavailable use honest real direct-ID lookup instead of pretend listing. No wallet needed.

## 3. Create (/opportunities/new)
Provider wallet, two community wallet addresses, contribution A/B in test XLM, public title/description, session UTC time/timezone and booking cutoff, immutable terms preview, submit button. Validate distinct wallets, exact amounts/date; commit metadata hash, simulate/sign/send, wait for actual creation; show ID and copy public URL. On cancellation or failure show real error and safe retry.

## 4. Opportunity overview (/opportunities/:id)
Exact terms, provider, slot A/B funded/accepted status, total, cutoff, chain-derived effective state, share link, role-aware navigation. Detect wrong wallet, metadata mismatch, loading and unknown IDs. Refresh canonical state after every tx. Expired links to reclaim, settled links to receipt. Public read.

## 5. Community funding (/opportunities/:id/fund)
Matching club only. Its exact share, counterpart progress, nominee address, immutable terms and fee preview, wallet balance, deposit action, status/confirmed tx. Bind nominee and transfer exact share atomically; reject role/duplicate/expired; disable while pending. No edits after funding, no secret entry.

## 6. Learner acceptance (/opportunities/:id/accept)
Matching nominated wallet only; exact booking terms, own seat/club, funded indicator, optional testnet fee, accept button, status. No service price charged, no hidden transfer. Wrong nominee/expired/repeat disabled AND rejected contract-side. Acceptance not proof of attendance.

## 7. Provider confirm (/opportunities/:id/confirm)
Provider only; verified two deposits and acceptances, full combined amount and recipient, expiry and confirm CTA, transaction progress. Before full readiness show why blocked. Simulate, sign and submit atomic settlement; after finality redirect to receipt. Never trigger on the wrong network.

## 8. Expired/reclaim (/opportunities/:id/reclaim)
Expiry reason, per-community share and refund state, original recipient, reclaim CTA. Matching contributor only; no early or repeated refunds; other club's absence must not block reclaim. Actual refund amounts and tx links.

## 9. Receipt (/opportunities/:id/receipt)
Canonical booking status, ID, immutable terms hash, two contributions, abbreviated public wallets, payment/refund states, actual tx hashes/explorer links, share/copy. Derive from chain/events, not cached fiction; if receipt hash unavailable say unverified. Explicitly: proves authorized settlement, not clinic quality or attendance.

## 10. Help (/help)
Wallet setup, how to obtain legitimate free testnet XLM, role explanations, troubleshooting network/fees/rejected tx, privacy and booking limitations. No seed phrase/private key collection.

## Global behavior
Header nav, wallet connect/disconnect, verified selected TESTNET network badge, truncated address; responsive layouts, readable typography, focus/keyboard, accessibility, reduced motion. Loading/error/empty/404, retry and refresh, no spinner treated as finality. Separate signing review, wallet prompt, pending ledger and confirmed states. Opportunity direct link usable on fresh browser and mobile. Read state again after confirmation or timeout before retrying, avoid duplicate deposits. No private identity or contact data on public ledger.

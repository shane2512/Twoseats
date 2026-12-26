# TwoSeats | Normative contract spec
Design target, not tested implementation. Verify current SDK APIs via official documentation:
https://developers.stellar.org/docs/learn/fundamentals/contract-development/authorization
https://developers.stellar.org/docs/learn/fundamentals/transactions/operations-and-transactions
https://developers.stellar.org/docs/build/guides/testing/test-environment

## Model and invariant
Fixed native testnet XLM Stellar Asset Contract address, immutable initializer/constructor (prevent takeover/reinit). No arbitrary tokens, admin sweep or unrestricted upgrades. Checked positive integer stroops, bounded terms. Unique ID (checked monotonic or provider/nonce). Persistent record: provider; club A/B; shares; terms hash; start and expiry ledger seconds (expiry < start); nominees A/B optional; funded, accepted, reclaimed flags per slot; settled flag. All five parties distinct; validate when nominees bound. Clubs independently attest eligibility, no membership proof beyond that. Public terms hash only, no contact details/PII. All conditions contract-side; before cutoff means ledger timestamp strictly less than expiry. Expired at equality. TTL/archival restoration and longevity of funds must be covered.

For each unsettled opportunity, escrow liability equals sum of funded and not-reclaimed shares; settlement or reclaim reduces only that opportunity's liability by exact transfer. No unauthorized withdrawals or spending other opportunities' funds. Unsolicited transfers not attributed to grants. State mutation and token transfer in one atomic invocation; failure rolls back all changes.

## Entry points (names illustrative)
- create(provider, club_a, club_b, share_a, share_b, terms_hash, starts_at, expiry, nonce) -> id: provider.require_auth, validate distinct roles, amounts and dates, immutable record, emit Created.
- fund(id, club, nominee): club.require_auth; matches slot, active, not previously funded, nominee distinct from all existing roles, derive amount from record, transfer exact share from club wallet to contract with actual token sub-invocation authorization, set nominee/funded atomically; emit Funded(id, slot, nominee, amount). No arbitrary recipient/partial deposit.
- accept(id, learner): learner.require_auth; matching funded nominee, active/unsettled, not already accepted, set own flag only, emit Accepted; no payment.
- confirm_booking(id, provider): provider.require_auth; matches immutable provider; now < expiry; both funded and accepted, none reclaimed, not settled; checked sum, transfer exact total to provider and mark settled in same transaction. Emit Settled; transfer failure rollbacks, no duplicate. Verify contract authorization semantics with official token client.
- reclaim(id, club): club.require_auth; matching original funded contributor; now >= expiry; unsettled and not reclaimed; transfer exact original share to same club, mark reclaimed atomically; emit Reclaimed. Independent of any other slot. No arbitrary recipient or repeat refund.
- get(id): canonical record + derived effective state; missing id explicit error. Config read and bounded events/index; no unbounded scans.

## Tests
Positive five-account deposit/accept/settle, no premature settlement; real expected balance changes (fees paid externally), wrong role and same nominee, invalid amount/date/nonce, duplicate actions, freeze/expired attempts, simulated/actual transfer failure rollback, integer bounds, additional opportunity conservation, at cutoff confirm fails and reclaim works. Partial funding refunds; both funded expire and each independently reclaims in both orders; repeat and settled reclaim fail. TTL/archival handling verified or explicit blocker. Run local Soroban tests/compiled Wasm AND actual testnet flow with hashes/balances. Do not fake transaction history; negative simulation may leave no tx. Use distinct test accounts; no mainnet.
Trust limits: contract verifies authorizations and transfers only, not attendance or quality. Provider paid at booking confirmation, not after delivery. Real-money deployment requires separate review and approval.

# TwoSeats | Product Requirements
Version 1.0 — One opportunity, two communities.

## Product and problem
Two independent communities co-fund access to a single shared learning opportunity; one nominated learner from each accepts a seat, and the provider confirms the booking. Stellar atomically pays the provider the combined contributions. Neither club need trust the other or a central custodian. Unspent funds can be reclaimed independently at expiry. Start with a shared project clinic/mentor session, not coffee. Other workshops and shared facilities may reuse this mechanism, but are not additional first-release features.

Example: an AI club and a design club each contribute to one mentor clinic. One student from each club joins; their two approvals and the mentor's confirmation unlock payment. The students get a concrete opportunity to collaborate, not a token for meeting. Demo currency is native testnet XLM, not dollars; no real value or real financial services are promised.

Existing inclusive learning and sponsor initiatives establish a category, not validated demand: https://codebar.io/faq ; https://beyondconference.org/news/2026/pay-it-forward/ ; https://forum.giveth.io/t/stellar-community-growth-qf-round-results-september-21-october-4-2026/2292 . Validate demand with two independent community operators and a provider. No invented adoption or win guarantees.

## Roles and journey
1. Provider connects a real Stellar testnet wallet, sets two distinct community funding wallets, shares, title, description, session start, booking deadline, and creates immutable on-chain opportunity. Shares public URL/ID.
2. Each club operator authorizes its own exact XLM deposit and nominates one eligible learner in the same call. Nomination is immutable once funded. Membership is attested by the club, not independently proven. No club can spend funds of the other.
3. Each distinct nominee opens the opportunity link, reviews exact terms, accepts their own seat using their wallet. No service payment required from learners; network fees may apply. Each may accept after their own slot is funded.
4. Both deposits and both acceptances required. Provider confirms exact booking before cutoff; funds transfer directly from contract to provider atomically. Receipt shows actual on-chain state and transaction.
5. If the booking expires without settlement, each funded club can independently reclaim its own amount. No one can settle at/after expiry. No automated refund claim before it occurs.
6. Visitor can read opportunity and receipt without a wallet. Contact/meeting links remain privately exchanged; no personal data on chain. Approval proves consent to booking, not attendance, friendship, quality, identity, or completed mentoring. Service disputes/refunds after settlement outside scope.

## Must have
Public landing page; real opportunity discovery/open-by-ID and invitation links; separate creation, overview, funding, acceptance, confirmation, reclaim, receipt and help screens; supported real wallet integration; actual testnet contract and persistent state; transaction finality and useful error states; recovery on reload; publicly accessible HTTPS frontend; mobile and desktop; accessibility; security and reproducibility. No marketplace, social feed, AI matching, NFT, transferable incentive, token speculation, fiat or mainnet operations. Avoid feature creep. All core actions must actually work.

## Acceptance
- A new visitor can access public app and see accurate testnet disclosure, navigate actual opportunity and inspect receipt.
- Five distinct real testnet wallets (provider, clubs A/B, learners A/B) complete the flow. One club/seat alone cannot release money; after all requirements, exact combined XLM payout confirmed. Unauthorized role, same nominee, wrong amount, repeated action and post-expiry settlement rejected contract-side.
- Both deposited shares independently recoverable once after expiry; partial funding also recoverable. Cannot refund settled booking. No arbitrary third-party withdrawal.
- Real balances, chain state and transaction evidence, including transfer amounts and explorer links. Simulation failures clearly marked. No fake data, mock wallet or fabricated success.
- Testnet-only, no private keys in frontend/repo/logs, no real funds, no paid infrastructure without authorization, no mainnet until separate security review and approval.
- Reload on different browser/device recovers real state. Unavailable tests reported as NOT VERIFIED. Keyboard, touch, responsive layouts, contrast, clear network/rejection/failed transaction/timeout handling.
- Product is one complete flow, useful beyond a hackathon. No deadline-based shortcuts. Measure working product, actual originality and demand, code quality and usability; verify current organizer rules independently.

See phases.md for order, screens.md for separate routes, requirements.md for engineering, contract_spec.md for authoritative funds rules, master_prompt.md for autonomous execution.

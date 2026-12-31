# Phase 5 UX refinement

**31 December 2026 · PARTIAL.** Shane reported a complete earlier walkthrough. The repository at `c9a8949` documented a six-wallet laptop payout and a receipt reload. Its remaining signature, phone and release gates still apply. Phase 6 has not started.

## What changed

- The event now offers registration and a Join action per approved community. A single name field leads to a fee preview and explicit submission. Verified registration opens the dashboard. Organizer review works in place and the direct review route remains available.
- The dashboard checks organizer approval before showing the QR and link. An invitation carries only event and community IDs. Joining rechecks the relationship, window, wallet and existing request. Pending screens poll every 15 seconds. Confirmed membership opens optional matching. Profiles, opt-out and deletion now live with suggestions.
- Signed-in admins can search, review or reject requests and select multiple approvals. Each signature is separate. Unknown settlement, fee increases, changed requests and declined signatures interrupt the queue. Refresh checks pending ledger state. A signed wallet session limits roster access.
- V2 has no rejected-community state. An unapproved group remains pending. Rejection removes a pending **member** request. The app identifies a previously observed removal without attributing a reason. Archived data and RPC errors block joining. Retention gaps can hide older requests, so the dashboard retains direct wallet lookup.

## Measured navigation

Chrome against the local production app using the existing live event `67383e8376ebe84cb10ca1af4a59f4436d4bf94a208f72aaa981f18e51bd9924` and Alpha group `8a8394cb2a40d5b78ea00d991d4736d7d72126ca8a7237e30c3d05dded543fb8`. Timings are single runs in milliseconds at 1280 and 360 px, with reduced motion. They start after the initial page settles, include capture overhead and stop at the wallet chooser or the displayed admin for organizer inspection. Registration included filling the fields. Counted distinct route changes, excluding hydration, focus and fragment changes. These measurements exclude human signing and ledger confirmation.

| Task | Clicks before → after | Routes before → after | Desktop ms | Narrow ms |
| --- | --- | --- | --- | --- |
| Event to registration wallet chooser | 2 → 2 | 1 → 1 | 710 → 2954 | 433 → 2725 |
| Event to Alpha membership chooser | 3 → 2 | 1 → 1 | 2800 → 2255 | 2620 → 2132 |
| Direct invitation to chooser | unavailable → 1 | unavailable → 0 | — → 229 | — → 147 |
| Organizer dashboard to inspect a listed admin | 3 → 1 | 1 → 0 | 2619 → 1110 | 2533 → 1033 |
| Community dashboard to admin chooser | 1 → 1 | 0 → 0 | 246 → 261 | 188 → 194 |

Registration took longer to reach the chooser because the page now verifies the event first. Its intended saving is after submission, when the dashboard opens automatically. Matching now starts on a different screen, so there is no equivalent before/after timing.

**Wallet prompts measured separately.** Clean Chrome reached the chooser without invoking any wallet signatures. The full connected task and real prompt counts remain NOT VERIFIED. The direct path is designed for three app actions from a disconnected browser — choose wallet, select provider, request membership. Registration needs a sign-in message and a transaction. Joining needs a transaction. Authorizing a group or approving a member still requires a transaction per decision. The roster and profile each reuse a valid signed session or require explicit sign-in. A selected queue has one review and one wallet request per member. No auto-signing.

[Before and after screenshots](../evidence/onboarding/) · [Design mapping](../DESIGN_NOTES.md) · [Direct invite](../evidence/onboarding/after-direct-360.png) · [Dashboard](../evidence/onboarding/after-members-1280.png) · [Closed invitation](../evidence/onboarding/after-closed-360.png).

## Fresh Stellar Testnet evidence

Contract `CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV`. Six distinct disposable CLI identities under Shane’s authorization. No Varial keys, previous event funds or production profile edits. [Complete deposit, membership and settlement log](../evidence/phase5-onboarding.jsonl) includes the public role addresses, fees and IDs.

| Check | Evidence |
| --- | --- |
| Paid event | `7e37a8b9509d282b7dad2a8071cc475d5767873314aa20eb2a731971ea7d2af6` · [1 test XLM funded](https://stellar.expert/explorer/testnet/tx/b6ba1812d75a211c60e75c8044d3591317cafb85270e45181f1ba4e2021ba23d) |
| Two communities | `09bcc3bb70f04638ba24e67855485c97c9d910873a0e66d25b5da1f74731ff43` and `f4ceb2e2fde8b5ce599f95f5d822b428257309cc6e79b150ceef7ae70db97241` |
| Admin authorization | [Wrong admin failed](https://stellar.expert/explorer/testnet/tx/317158f961aad13258fb1727ca12af372c4ed8948b660bfdd602c88fe3e2fe4f). [Correct admin rejected](https://stellar.expert/explorer/testnet/tx/ee2942bb090f8afe73526b2ce52658600963f22d25c50b2054730d934657fbc3). Membership was missing until [a fresh request](https://stellar.expert/explorer/testnet/tx/f3e2f1c3cdc64b933618491b2922c80c1a1718f67cd83fc01e0e614d2518e98c). |
| Pair and voucher | `3b05d0346299180752c01b3a2807bf256cb14d8c2ecaa8065d18356cefe56f29` · [Proposal](https://stellar.expert/explorer/testnet/tx/b11247ec6e23ccdb933c8b7f523d62343a745b7846a2be1f052291fe431b61c7) · [Acceptance](https://stellar.expert/explorer/testnet/tx/54a676470a5aad3822e66899c80e04706cf13783245b9a7ef9aec863cb277803) |
| [Redemption, ledger 6540973](https://stellar.expert/explorer/testnet/tx/d6abcabf2719ebc23bb5298c1bf224ab43bbd61fee4470ba199c1e9cd294254d) | Vendor balance 100029967675 → 100039956900 stroops. Add back 10775 stroops of fees to confirm 10000000 stroops paid exactly once. |
| Expired event | `88e9e71407e8579f55a833195336d956100d8c860d3892a09f2db39a9c779b74` · expired voucher `5961bd7594869d5a155916b10debd2c03f62e9dea877e322ee8013e2a22ac196` |
| [Reclaim, ledger 6541047](https://stellar.expert/explorer/testnet/tx/233228ee77e5098000a7635f043a11cc1ed93a0b3ba0076bf5d3d040b8f34bfa) | Organizer 98886739529 → 98916730906 stroops. Add back 8623 fee to confirm 30000000 refunded, including the 10000000 reserve. |

Contract simulations rejected duplicate membership, unilateral redemption, repeated acceptance and payout, early and repeated refunds, expired redemption, [same-community pairing](../evidence/phase5-same-community.jsonl) and [insufficient funds](../evidence/phase5-matching.jsonl). Failed simulations have no transaction hashes.

### Interrupted approval

The [unfunded queue event](../evidence/phase5-queue.jsonl) showed the pending dashboard updating without navigation. After fixing a missing contract ID in the test harness, the [second request](../evidence/phase5-queue-results.jsonl) returned NOT_FOUND. I waited past the SDK transaction timeout, checked RPC retention and read both memberships again. A was pending and B had no record. The original B hash is an attempted submission only. A [fresh B request](https://stellar.expert/explorer/testnet/tx/eafe9b63c9f2591c533d01bf7ca2a2191ba9b1209d14348b8352c3f67a6fb579) confirmed.

The shared queue runner used real CLI signatures. [A succeeded](https://stellar.expert/explorer/testnet/tx/dc11db5765fa5b1aab62cc3cce481d92a8dadf44dce23db8856f32fbd61d0eea), [the wrong admin failed on B](https://stellar.expert/explorer/testnet/tx/fd793f47ac1b239790af2c5d976895974f412e1664dbf3fb634956b041d575ff), and chain reads showed A approved and B pending. [Only B was retried](https://stellar.expert/explorer/testnet/tx/69204bacd860bc243efc6f5757d094f79c1c109b06de78eaef3ca81390fe63c3). [Recovery log](../evidence/phase5-queue-recovery.jsonl). The browser wallet prompt sequence still needs a human.

## Checks and handoff

- **PASS** on the local build for lint, TypeScript, unit tests, 17 contract tests including compiled Wasm, deployment hash validation, landing, 16 application routes, profile navigation and onboarding Chrome tests. Invalid, mismatched, duplicate-parameter and closed invitations offered no join action. Both screenshot QRs decoded to the copied loopback link after changing the QR scale. The [pending dashboard](../evidence/onboarding/pending-group.png) exposed no invitation before the organizer signed and updated in place afterwards.
- **PASS** for signed CLI sessions on isolated localhost port 3042. The first matching event expired during verification and returned HTTP 400. A [fresh unfunded event](../evidence/phase5-profile-check.jsonl) passed admin lookup, wrong-admin and wallet-header mismatch denial, cross-community suggestions, opt-out and profile deletion. Isolated profile test fields are excluded from live product evidence.
- **NOT VERIFIED** for a person declining a signature, real browser signing through the new UI, physical phone, separate network, public HTTPS and wallet return from another app. Queue interruption on declined signatures is covered by an isolated test. At the Phase 5 checkpoint no public URL existed. See [Phase 6](../BUILD_REPORT.md#phase-6-public-testnet-release) for subsequent HTTPS evidence. Shane reported the necessary devices and signatures unavailable.
- **Next human check**. On Stellar Testnet, use Varial with a fresh event and two community links. Decline one signature, reload a pending request, reconnect, switch roles and check approval opens optional matching. Review a queue with two pending members, decline the second prompt and retry only that member. Complete both consents, vendor redemption, duplicate denial and a separate expiry refund. Record actual clicks, wallet prompts, time and hashes. For mobile, use a separately authorized HTTPS origin with a matching Reown allowlist, a physical phone and a second network. Do not send keys.

[Implementation files, commits and commands](../BUILD_REPORT.md) · [Phase 5 addendum](phase5_onboarding_ux.md).

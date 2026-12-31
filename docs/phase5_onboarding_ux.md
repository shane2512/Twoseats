# TwoSeats — Phase 5 onboarding UX refinement

## Purpose and scope
Phase 5 has already been implemented and the user reports the full flow was tested. Reopen Phase 5 for targeted friction reduction before Phase 6. Keep the existing visual direction and inspiration video, deployed contract, authentic wallet flows, data and role boundaries. This addendum supersedes conflicting onboarding navigation in screens.md only. Do not restart or redesign the rest of TwoSeats.

## Core outcome
A workshop newcomer should go from a community invitation to an accepted introduction without hunting through pages or repeating event/community details. Community admins should manage requests without jumping between screens. Preserve explicit consent, organizer approval of communities, admin approval of memberships, distinct communities, and the one-voucher-per-attendee rule.

## 1. Community admin: register once
- Event page: prominent “Register a community” action; form prefilled with the event identity, wallet identity when connected; only required fields, inline validation, no unnecessary confirmation page.
- On submitting, show real transaction status and automatically land on the community dashboard. Pending organizer approval is explicit; never display the community as approved until verified. Organizer can review pending communities from their existing event dashboard without new navigation.
- On actual approval, show “Invite members” as primary action with copy-link and QR. Use a stable HTTPS route including validated event and community IDs or an opaque invite token resolved on the server. QR encodes the same URL. Links scope navigation, not authority, and reveal no secrets.
- Pending, rejected, closed, invalid and archived communities have explicit states. Disable join actions until eligibility is verified. Existing community and member data continues to work.

## 2. Attendee: invite-first membership
- Direct invitation opens a single join screen with event, community, wallet connect, minimal required information and one clear “Request to join” action. Do not require event discovery, redundant community selection, account-details re-entry or multi-page onboarding.
- Preserve the invitation across wallet connect, auth redirects, refresh, mobile deep links and reconnect. Validate event/community relationship, membership status, wallet identity and event window before submission. Require explicit authorization for every membership write.
- After submission, show “Waiting for community approval” with event/community, safe refresh and status updates. Never fake successful approval. If already approved, return to the member experience; if a request is pending, resume it rather than duplicate it.
- When confirmed approved, transition directly to the matching screen (no forced match). Explain the opt-in and interests; user chooses whether to participate. No repeated clicks for “continue” or “back to event.” A decline, opt-out or leave action remains easy.
- Retain public event discovery and join-by-browsing for visitors without invitations; make the same join component reusable.

## 3. Community dashboard: review intelligently
- Single dashboard shows approval status, invite link/QR, pending member requests and existing members. Search/filter, clearly distinguish awaiting approval and approved.
- Inline approve/reject individual requests. Multi-select pending members and review the selection in one confirmation. If the current verified contract/SDK supports safe batched signatures, use them after tests; otherwise queue discrete authorized transactions and present accurate progress, with retries only for failed items. Never bypass wallet consent, forge auth or mark whole batch successful after partial success. Avoid contract expansion unless existing semantics truly require it; an efficient single-screen approval flow is acceptable.
- Show per-member status and recover from rejected signatures, duplicate requests, errors, stale data, refresh and partial completion. Bad or expired invites must not allow new membership. No personal contact details made public.

## 4. UX and accessibility
Mobile-first, large touch targets, visible primary CTA, keyboard focus, readable status messages and screen-reader labels. Use the Phase 5 design language, avoid pop-up-heavy tutorials, keep a single progress state per task, preserve deep-linked history, support real slow/loading/offline/error states, distinguish transaction pending and final. Keep wallet prompts intelligible and honest. No auto-signing or custodial workaround.

## 5. Acceptance and measurement
Capture existing flow first (actual clicks, route transitions, wallet prompts, wall-clock time separately). Compare identical tasks after change using real roles. Aim to remove at least one unnecessary navigation step per path; aim for attendee invite -> request in <=3 in-app intentional actions excluding wallet approval, text entry and optional interest selections; admin -> pending community registration in one form submission; approval queue -> review and execute without leaving dashboard. Treat these as UX targets, not claims; report measured counts, explain deviations rather than weaken auth.
- Real Stellar testnet: organizer, vendor, two community admins and two attendees; different communities, independent addresses. Create fresh disposable event or use existing safe test data; no mainnet, paid services or real funds.
- Organizer approves community, both attendees request membership using independent links, admin reviews, users land in opt-in matching. Verify no repeated entry, one pending request per member, rejected/closed/invalid links fail, wrong admin cannot approve; same-community matching remains rejected, consent and vendor redemption remain unchanged, duplicate redemption fails.
- Browser: mobile + desktop, address/session switch, refresh/deep-link, pending approval resolves without navigation loop, failed signature retriable; regression test existing signup/discovery, match/accept, voucher, vendor settlement and expiry/reclaim. Verify the same actual testnet transaction IDs and balances, not simulator-only outputs. Unit test fixtures allowed only in tests, no mock live product.
- Before Phase 6, write a short UX report with baseline vs after counts, screenshots or recordings, relevant tests, real hashes, remaining manual checks and blockers. Mark Phase 5 complete only with evidence; if human resource needed report specifics and stop safely. Maintain Phase 5 design references and phase plan; no new phase, no feature bloat.

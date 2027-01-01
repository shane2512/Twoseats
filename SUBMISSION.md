# TwoSeats · Stellar Hacks Full Orbit

## Project name

TwoSeats

## Tagline

Two communities. One first conversation.

## Short description

TwoSeats helps attendees from different communities meet over sponsored coffee. Both choose to participate, both accept, and a Stellar smart contract pays the vendor once.

## Project description

Two students attend the same workshop. One has built a robot. The other wants to ask how it works. They leave with the same friends they arrived with.

TwoSeats gives them a reason to start that conversation. An organizer sets aside a budget for shared experiences. Community admins approve their own members. Attendees can join an event without appearing in discovery. Those who opt in can find someone from a different approved group with a shared interest.

One person invites, and the other can accept or decline. An invitation alone reserves nothing. Acceptance reserves the price of one experience and unlocks a shared voucher. The attendees show it to the designated vendor, who signs once to redeem it.

## Why Stellar

The organizer, community admins, attendees and vendor each control a different decision. A Rust contract on Soroban checks those authorizations, group membership, time limits and the available budget. A single transaction marks the voucher redeemed and transfers the exact amount to the vendor through Stellar’s native asset contract. If payment fails, redemption rolls back. After expiry, the organizer can reclaim the unused balance.

The web app handles profiles and discovery off-chain. Contract state and settlement can be checked independently of the app. Public account activity is visible on Testnet. A signed voucher establishes consent and payment, not attendance or service quality.

## What works today

At Tech Conference ’27, six distinct Testnet accounts signed 14 successful transactions across two communities. The organizer funded 20 test XLM, the attendees unlocked one voucher and the vendor received all 20 test XLM before the separate network fee. A second, unaccepted invitation paid nothing. Subsequent unsigned simulations rejected both unilateral redemption and redemption of the spent voucher.

Start with the public receipt. No wallet is needed to inspect the result. The recorded demonstration starts at 00:46 and the receipt appears at 02:33. This is a working Testnet prototype. Test XLM has no cash value.

## What comes next

Pilot with campus communities, simplify wallet onboarding, try more shared experiences, bring in organizers and vendors, and measure how often introductions lead to follow-up collaboration. These are plans. Adoption and market fit have not been established.

## Links for the entry form

- Project website — https://twoseats-shane2512.vercel.app
- Public source and README — https://github.com/shane2512/Twoseats
- Demo video — https://youtu.be/reY_Gy3ZXXk
- Public payment receipt — https://twoseats-shane2512.vercel.app/events/e6b5ab339e6d95a6a76e2e26884dada8eafbf532d1458d8e9b3d4bf2c7d14c72/receipts/b2011775029894876f05cb356181c99acfebf1b2a405c97406a8ad007113f3de
- Stellar Testnet contract — CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV
- Funding — https://stellar.expert/explorer/testnet/tx/eb2072c42b081baea3461bd17403a240ee523d28d67e9852d8e8f37d313a9009
- Acceptance — https://stellar.expert/explorer/testnet/tx/b9d229d8ed6ecb1fe8f2a454a85ceeb2cd84aac8d4d07a6a8ca7a4d3f317f95f
- Vendor payment — https://stellar.expert/explorer/testnet/tx/648bd7a709b96ffa175600d88117cc70257978f69a6d7d911cbb4aee8a009a62
- Technologies — Soroban, Rust, Stellar SDK, Next.js, TypeScript, PostgreSQL, Varial and WalletConnect
- Suggested tags — Consumer apps, event networking, payments, smart contracts

## Private checklist for the entrant

Keep this section out of the project description. This file is a draft for manual entry. No account consent or submission has been made.

- Check the [DoraHacks event](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail) and [official rules](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/rules) in your own browser. The portal showed a human check. Confirm the live deadline, open submission status, eligibility, time window for eligible work, team details, any disclosure requirements and required fields. Do not infer eligibility from the project dates.
- The [Rise In listing](https://www.risein.com/programs/stellar-hacks-full-orbit) shows December 29. [DevGrants Daily](https://devgrantsdaily.com/items/2026-12-11-stellar-hacks-full-orbit/) reports an extension to January 1, 2027 at 17:00 UTC (22:30 IST). The extension is unconfirmed by the portal. Use the official form as the authority.
- Keep the repository and demo accessible to reviewers. Check the YouTube link signed out. Its title resolved publicly. Full playback, the precise uploaded edit and usage rights were not independently established. The demo uses animated illustration and synthetic narration. The membership request and acceptance gesture occurred offscreen.
- The links above work independently of this local documentation. The public revision checked was `f79d99a`. New local reports and the verifier are unpublished. Do not send private configuration, wallet pairing URLs or database files. Only the entrant can confirm the declarations and submit.
